// Lullock — the puzzle itself: one crescent moon piece turning
// slowly around a ring, three dream motes waiting to be cradled,
// and a closing breathing cue. No score, no timer, no fail state:
// the only progress is the night getting quieter.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

export const PHASES = {
  TITLE: 'title',
  PLAY: 'play',
  SETTLING: 'settling',
  BREATHE: 'breathe',
  GOODNIGHT: 'goodnight',
};

// Keep an angle in (-PI, PI].
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

// Shortest signed distance between two angles.
export function angleDelta(a, b) {
  return wrapAngle(a - b);
}

export class World {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset();
    // The night sky: fixed stars, placed once from the seed.
    const rng = mulberry32(seed * 101 + 13);
    this.stars = [];
    for (let i = 0; i < CONFIG.starCount; i++) {
      this.stars.push({
        x: rng(),
        y: rng(),
        r: range(rng, 0.6, 1.8),
        twinkle: range(rng, 0, Math.PI * 2),
        twinkleSpeed: range(rng, 0.15, 0.5),
      });
    }
  }

  reset() {
    this.phase = PHASES.TITLE;
    this.angle = -Math.PI / 2; // the crescent starts at the top
    this.targetAngle = this.angle;
    this.angularVelocity = 0;
    this.motes = CONFIG.moteAngles.map((home) => ({
      home,
      angle: home,
      cradled: false,
      cradleAt: 0,
      driftPhase: home * 3,
    }));
    this.cradledCount = 0;
    this.dim = 0; // 0 = the evening sky, 1 = nearly dark
    this.settleAt = 0;
    this.breatheAt = 0;
    this.breathIndex = 0;
    this.time = 0;
    this.events = []; // ['cradle', moteIndex] / ['settled'] / ['breath', n]
  }

  begin() {
    if (this.phase === PHASES.TITLE) this.phase = PHASES.PLAY;
  }

  get progress() {
    return this.cradledCount / this.motes.length;
  }

  // The player drags the piece: ask for an angle, and the piece
  // eases toward it at its own unhurried pace.
  dragTo(angle) {
    if (this.phase !== PHASES.PLAY) return;
    this.targetAngle = angle;
  }

  // Arrow keys turn the piece slowly in either direction.
  nudge(direction, dt) {
    if (this.phase !== PHASES.PLAY) return;
    this.targetAngle = wrapAngle(
      this.targetAngle + direction * CONFIG.keyTurnSpeed * dt,
    );
  }

  update(dt, now) {
    this.time = now;
    // The piece eases toward where the player asked it to go, and
    // its speed is capped so it can never spin or snap.
    const delta = angleDelta(this.targetAngle, this.angle);
    const step = delta * Math.min(1, CONFIG.turnEase * dt * 60);
    const capped = Math.max(
      -CONFIG.maxTurnSpeed * dt,
      Math.min(CONFIG.maxTurnSpeed * dt, step),
    );
    this.angle = wrapAngle(this.angle + capped);
    this.angularVelocity = capped / Math.max(dt, 0.001);

    // Waiting motes sway almost imperceptibly around their homes.
    for (const mote of this.motes) {
      if (mote.cradled) continue;
      mote.angle =
        mote.home +
        Math.sin(now * CONFIG.moteDrift + mote.driftPhase) * CONFIG.moteSway;
    }

    if (this.phase === PHASES.PLAY) {
      // A mote is cradled when the crescent's hollow drifts over it
      // while the piece is moving gently, never in a rush.
      for (let i = 0; i < this.motes.length; i++) {
        const mote = this.motes[i];
        if (mote.cradled) continue;
        const d = Math.abs(angleDelta(mote.angle, this.angle));
        if (d < CONFIG.cradleTolerance && Math.abs(this.angularVelocity) < 0.9) {
          mote.cradled = true;
          mote.cradleAt = now;
          this.cradledCount++;
          this.events.push(['cradle', i]);
        }
      }
      // The night deepens a little with every mote that settles in.
      const targetDim =
        this.progress * CONFIG.dimPerMote * this.motes.length;
      this.dim += (targetDim - this.dim) * Math.min(1, dt * 0.5);
      if (this.cradledCount === this.motes.length) {
        this.phase = PHASES.SETTLING;
        this.settleAt = now;
        this.targetAngle = -Math.PI / 2; // ease back to the top
        this.events.push(['settled']);
      }
    } else if (this.phase === PHASES.SETTLING) {
      // The piece drifts home to the top of the ring and rests.
      this.targetAngle = -Math.PI / 2;
      const d = Math.abs(angleDelta(this.targetAngle, this.angle));
      this.dim += (1 - this.dim) * Math.min(1, dt * 0.4);
      if (d < 0.02 && now - this.settleAt > 1.2) {
        this.phase = PHASES.BREATHE;
        this.breatheAt = now;
        this.breathIndex = 0;
      }
    } else if (this.phase === PHASES.BREATHE) {
      const elapsed = now - this.breatheAt;
      const breath = Math.floor(elapsed / CONFIG.breathSeconds);
      if (breath !== this.breathIndex) {
        this.breathIndex = breath;
        this.events.push(['breath', breath]);
      }
      if (breath >= CONFIG.breaths) {
        this.phase = PHASES.GOODNIGHT;
      }
    }
  }

  // Where the breathing cue is inside the current breath: 0..1,
  // and whether this half is an in-breath.
  breathState(now) {
    const elapsed = now - this.breatheAt;
    const within = (elapsed % CONFIG.breathSeconds) / CONFIG.breathSeconds;
    const breathingIn = within < CONFIG.breatheInFraction;
    const t = breathingIn
      ? within / CONFIG.breatheInFraction
      : (within - CONFIG.breatheInFraction) / (1 - CONFIG.breatheInFraction);
    // Ease the circle in and out: slow at both ends, never a snap.
    const eased = breathingIn
      ? 0.5 - 0.5 * Math.cos(Math.PI * t)
      : 0.5 + 0.5 * Math.cos(Math.PI * t);
    return { breathingIn, eased, breath: this.breathIndex + 1 };
  }

  // How dark the scene is right now, 0..1.
  darkness() {
    if (this.phase === PHASES.BREATHE || this.phase === PHASES.GOODNIGHT) {
      return 1;
    }
    if (this.phase === PHASES.SETTLING) return this.dim;
    return this.dim;
  }
}
