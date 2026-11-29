// Lullock — deterministic scenes for the screenshots. The judge
// sees the session as it goes, so the three shots are: the puzzle
// near its start, the scene dimmed later on, and the closing
// breathing cue. Each shot sets the world to an exact state and
// the page draws one frame of it; ?seed= picks the star field.
import { PHASES } from './world.js';

export function applyShot(world, name, seed) {
  world.seed = seed;
  if (name === 'start') {
    // The beginning: the crescent at the top, no mote cradled yet,
    // the evening sky still bright.
    world.reset();
    world.phase = PHASES.PLAY;
    world.angle = -Math.PI / 2;
    world.targetAngle = -Math.PI / 2;
  } else if (name === 'mid') {
    // Later on: two motes cradled, the crescent turning toward
    // the last one, the scene already dimmed and quieted.
    world.reset();
    world.phase = PHASES.PLAY;
    world.angle = Math.PI * 0.85;
    world.targetAngle = Math.PI * 0.98;
    world.motes[0].cradled = true;
    world.motes[0].cradleAt = -10; // long settled: rides in the hollow
    world.motes[1].cradled = true;
    world.motes[1].cradleAt = -10;
    world.cradledCount = 2;
    world.dim = 0.32;
  } else if (name === 'breathe') {
    // The close: all three motes cradled, the piece settled at
    // the top, the breathing circle mid-breath in a dark room.
    world.reset();
    world.phase = PHASES.BREATHE;
    world.angle = -Math.PI / 2;
    world.targetAngle = -Math.PI / 2;
    for (const mote of world.motes) {
      mote.cradled = true;
      mote.cradleAt = -10; // long settled: rides in the hollow
    }
    world.cradledCount = 3;
    world.dim = 1;
    world.breatheAt = -2.2; // mid in-breath when the frame is drawn
    world.breathIndex = 0;
  }
  return world;
}
