// Lullock — input: drag the crescent slowly around the ring with
// the mouse or a finger, or turn it with the arrow keys. Dragging
// asks the piece for an angle; the piece itself always moves at
// its own gentle pace, so a fast flick can never spin it.
import { wrapAngle } from './world.js';

export class Input {
  constructor(canvas, world, onBegin) {
    this.canvas = canvas;
    this.world = world;
    this.onBegin = onBegin;
    this.dragging = false;
    this.keys = new Set();

    canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key));
  }

  // The angle of a pointer position around the dial's centre.
  angleOf(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.52;
    return Math.atan2(clientY - cy, clientX - cx);
  }

  onPointerDown(e) {
    if (this.world.phase === 'title') {
      this.onBegin();
      return;
    }
    this.dragging = true;
    this.canvas.setPointerCapture?.(e.pointerId);
    this.world.dragTo(this.angleOf(e.clientX, e.clientY));
  }

  onPointerMove(e) {
    if (!this.dragging) return;
    this.world.dragTo(this.angleOf(e.clientX, e.clientY));
  }

  onKeyDown(e) {
    if (e.key === 'Enter' && this.world.phase === 'title') {
      this.onBegin();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.keys.add(e.key);
    }
  }

  // Called every frame: held arrow keys turn the piece slowly.
  update(dt) {
    let dir = 0;
    if (this.keys.has('ArrowLeft')) dir -= 1;
    if (this.keys.has('ArrowRight')) dir += 1;
    if (dir !== 0) this.world.nudge(dir, dt);
  }
}

// The crescent starts at the top of the ring; keep a dragged angle
// continuous with it so the piece never jumps across the dial.
export function nearestAngle(target, reference) {
  return reference + wrapAngle(target - reference);
}
