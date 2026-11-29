// Lullock — every sound is synthesized with WebAudio: a low, slow
// hum that quiets as the session dims, and one soft chime each time
// a dream mote is cradled. No audio files, no network. Sound starts
// only after the player presses Begin, as browsers require.
export class LullabyAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padOsc = [];
    this.enabled = false;
    this.targetGain = 0;
    this.savedLevel = 0.1;
  }

  // Called from the Begin button (a user gesture), so the context
  // is allowed to start.
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    // The hum: two low sines a fifth apart, breathing almost
    // imperceptibly through a slow tremolo.
    const freqs = [110.0, 164.81, 220.0];
    const gains = [0.5, 0.28, 0.12];
    const tremolo = this.ctx.createGain();
    tremolo.gain.value = 1;
    tremolo.connect(this.master);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07; // one slow swell every ~14 seconds
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain);
    lfoGain.connect(tremolo.gain);
    lfo.start();
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freqs[i];
      const g = this.ctx.createGain();
      g.gain.value = gains[i];
      osc.connect(g);
      g.connect(tremolo);
      osc.start();
      this.padOsc.push(osc);
    }
    this.enabled = true;
    this.setTarget(this.targetGain);
  }

  // Ease the master gain toward a new level over a few seconds:
  // the quieting is always gradual, never a sudden drop.
  setTarget(level) {
    this.targetGain = level;
    if (level > 0) this.savedLevel = level;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(Math.max(0, level), now + 4);
  }

  // One soft chime when a mote settles into the crescent's hollow.
  chime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  // Silence everything at once (the sound toggle), and bring it
  // back at the level the session had reached when toggled off.
  toggle() {
    if (!this.ctx) return false;
    if (this.enabled) {
      this.enabled = false;
      this.setTarget(0);
      return false;
    }
    this.enabled = true;
    this.setTarget(this.savedLevel);
    return true;
  }
}
