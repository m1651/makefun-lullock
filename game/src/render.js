// Lullock — drawing: a deep indigo night, one wide ring, a gold
// crescent moon piece that turns slowly around it, three lavender
// dream motes, and, at the end, a breathing circle. Everything is
// drawn with canvas gradients and soft glows; there are no images.
import { CONFIG } from './config.js';
import { PHASES } from './world.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(320, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  unit() {
    return Math.min(this.width, this.height);
  }

  center() {
    return { x: this.width / 2, y: this.height * 0.52 };
  }

  draw(world, now) {
    const ctx = this.ctx;
    const { width, height } = this;
    const C = CONFIG.colors;
    const dark = world.darkness();

    // The sky: a vertical gradient that deepens as the night does.
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, shade(C.skyTop, dark));
    sky.addColorStop(1, shade(C.skyBottom, dark));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    this.drawStars(world, now, dark);
    this.drawRing(world, dark);
    this.drawMotes(world, now, dark);
    this.drawPiece(world, now, dark);
    if (world.phase === PHASES.BREATHE) this.drawBreath(world, now, dark);
    if (world.phase === PHASES.GOODNIGHT) this.drawGoodnight(world, dark);

    // The dimming veil: the whole scene darkens smoothly, never
    // in a jump, as motes are cradled and the piece settles.
    if (dark > 0.01) {
      ctx.fillStyle = `rgba(6, 8, 20, ${dark * 0.5})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  drawStars(world, now, dark) {
    const ctx = this.ctx;
    const dim = 1 - dark * 0.55;
    for (const star of world.stars) {
      const tw = 0.7 + 0.3 * Math.sin(now * star.twinkleSpeed + star.twinkle);
      const alpha = Math.max(
        CONFIG.starMinAlpha,
        0.75 * tw * dim,
      );
      ctx.fillStyle = `rgba(232, 228, 242, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * this.width, star.y * this.height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRing(world, dark) {
    const ctx = this.ctx;
    const { x, y } = this.center();
    const R = CONFIG.dialRadius * this.unit();
    const C = CONFIG.colors;
    const dim = 1 - dark * 0.45;

    ctx.save();
    ctx.strokeStyle = hexWithAlpha(C.ring, 0.85 * dim);
    ctx.lineWidth = Math.max(2, this.unit() * 0.012);
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.stroke();

    // A faint glow along the ring, and a soft marker at the top
    // where the crescent comes to rest.
    ctx.strokeStyle = hexWithAlpha(C.ringGlow, 0.35 * dim);
    ctx.lineWidth = Math.max(6, this.unit() * 0.02);
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hexWithAlpha(C.moon, 0.8 * dim);
    ctx.beginPath();
    ctx.arc(x, y - R, Math.max(3, this.unit() * 0.008), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMotes(world, now, dark) {
    const ctx = this.ctx;
    const { x, y } = this.center();
    const R = CONFIG.dialRadius * this.unit();
    const C = CONFIG.colors;
    const dim = 1 - dark * 0.35;

    for (let i = 0; i < world.motes.length; i++) {
      const mote = world.motes[i];
      const mx = x + Math.cos(mote.angle) * R;
      const my = y + Math.sin(mote.angle) * R;
      const r = CONFIG.moteRadius * this.unit();
      const pulse = 1 + 0.12 * Math.sin(now * 0.8 + mote.driftPhase);
      if (mote.cradled) {
        // A cradled mote rides inside the crescent's hollow: it
        // sits just inside the piece, glowing softly. Cradled
        // motes fan out a little so each one stays visible.
        const px = x + Math.cos(world.angle) * R;
        const py = y + Math.sin(world.angle) * R;
        const settle = Math.min(1, (now - mote.cradleAt) / 1.5);
        const ix = mx + (px - mx) * easeOut(settle);
        const iy = my + (py - my) * easeOut(settle);
        const spread = (i - 1) * r * 0.55;
        const tx = -Math.sin(world.angle);
        const ty = Math.cos(world.angle);
        ctx.save();
        ctx.globalAlpha = 0.9 * dim;
        ctx.shadowColor = C.mote;
        ctx.shadowBlur = 18;
        ctx.fillStyle = C.moteCore;
        ctx.beginPath();
        ctx.arc(ix + tx * spread, iy + ty * spread, r * 0.7 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.95 * dim;
        ctx.shadowColor = C.mote;
        ctx.shadowBlur = 14;
        ctx.fillStyle = C.mote;
        ctx.beginPath();
        ctx.arc(mx, my, r * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.moteCore;
        ctx.beginPath();
        ctx.arc(mx, my, r * 0.45 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawPiece(world, now, dark) {
    const ctx = this.ctx;
    const { x, y } = this.center();
    const R = CONFIG.dialRadius * this.unit();
    const r = CONFIG.pieceRadius * this.unit();
    const C = CONFIG.colors;
    const dim = 1 - dark * 0.3;

    const px = x + Math.cos(world.angle) * R;
    const py = y + Math.sin(world.angle) * R;

    ctx.save();
    ctx.globalAlpha = dim;
    // The crescent: a gold disc with an offset disc taken out of
    // it, filled with the even-odd rule so only the crescent
    // remains — the hollow faces along the ring, cradling motes.
    const cutX = px + Math.cos(world.angle + Math.PI / 2) * r * 0.55;
    const cutY = py + Math.sin(world.angle + Math.PI / 2) * r * 0.55;
    ctx.shadowColor = C.moon;
    ctx.shadowBlur = 24;
    ctx.fillStyle = C.moon;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.arc(cutX, cutY, r * 0.82, 0, Math.PI * 2);
    ctx.fill('evenodd');
    ctx.restore();

    // A thin gold rim so the crescent stays readable as the
    // scene darkens.
    ctx.save();
    ctx.globalAlpha = dim;
    ctx.strokeStyle = hexWithAlpha(C.moonShadow, 0.9);
    ctx.lineWidth = Math.max(1.5, this.unit() * 0.003);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // A whisper of guidance while the piece is being turned.
    if (world.phase === PHASES.PLAY && world.cradledCount === 0) {
      ctx.save();
      ctx.globalAlpha = 0.5 * dim;
      ctx.strokeStyle = C.textSoft;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 8]);
      ctx.beginPath();
      ctx.arc(px, py, r + this.unit() * 0.02, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBreath(world, now, dark) {
    const ctx = this.ctx;
    const { x, y } = this.center();
    const C = CONFIG.colors;
    const state = world.breathState(now);
    const base = this.unit() * 0.10;
    const swell = this.unit() * 0.075;
    const radius = base + swell * state.eased;

    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = hexWithAlpha(C.breathRing, 0.85);
    ctx.lineWidth = Math.max(2, this.unit() * 0.006);
    ctx.shadowColor = C.breathRing;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = hexWithAlpha(C.breathRing, 0.12);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const label = state.breathingIn ? 'breathe in…' : 'breathe out…';
    this.drawCenterText(label, y - this.unit() * 0.22, 30, C.text);
    this.drawCenterText(
      `breath ${state.breath} of ${CONFIG.breaths}`,
      y + this.unit() * 0.24,
      16,
      C.textSoft,
    );
  }

  drawGoodnight(world, dark) {
    const { x, y } = this.center();
    const C = CONFIG.colors;
    this.drawCenterText('Good night.', y - this.unit() * 0.06, 40, C.text);
    this.drawCenterText(
      'The moon is settled. Sleep well.',
      y + this.unit() * 0.02,
      18,
      C.textSoft,
    );
  }

  drawCenterText(text, cy, sizePx, color) {
    const ctx = this.ctx;
    const size = Math.max(13, Math.min(sizePx, this.unit() * 0.055));
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `300 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, this.width / 2, cy);
    ctx.restore();
  }
}

// Darken a hex colour toward near-black by factor 0..1.
function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - factor * 0.7));
  const g = Math.round(((n >> 8) & 255) * (1 - factor * 0.7));
  const b = Math.round((n & 255) * (1 - factor * 0.7));
  return `rgb(${r}, ${g}, ${b})`;
}

function hexWithAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function easeOut(t) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
}
