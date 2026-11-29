// Lullock — boot and the main loop. The page is static files only:
// game/index.html and its modules, no network, no library.
//   ?shot=start|mid|breathe&seed=N  draws one deterministic scene
//   (used for the screenshots) instead of starting the game.
import { CONFIG } from './config.js';
import { World, PHASES } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { LullabyAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const titleEl = document.getElementById('title');
const beginBtn = document.getElementById('begin');
const hintEl = document.getElementById('hint');
const soundBtn = document.getElementById('sound');
const againBtn = document.getElementById('again');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const world = new World(seed);
const renderer = new Renderer(canvas);
const audio = new LullabyAudio();
const input = new Input(canvas, world, beginSession);

let soundOn = true;
let lastStatus = '';

function beginSession() {
  audio.start();
  audio.setTarget(CONFIG.gainStart);
  world.begin();
  titleEl.classList.add('hidden');
  hintEl.classList.remove('hidden');
  updateSoundButton();
}

// The sound toggle: quiet the hum, or bring it back at the level
// the session had reached.
soundBtn.addEventListener('click', () => {
  if (!audio.ctx) {
    audio.start();
    audio.setTarget(CONFIG.gainStart);
    soundOn = true;
  } else {
    soundOn = audio.toggle();
  }
  updateSoundButton();
});

function updateSoundButton() {
  soundBtn.textContent = soundOn ? 'sound: on' : 'sound: off';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
}

beginBtn.addEventListener('click', beginSession);
againBtn.addEventListener('click', () => {
  world.reset();
  againBtn.classList.add('hidden');
  titleEl.classList.remove('hidden');
  hintEl.classList.add('hidden');
  audio.setTarget(0);
});

function setStatus(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  statusEl.textContent = text;
}

// Announce the session's progress to screen readers, in words,
// never in numbers: there is no score here.
function announce(world) {
  if (world.phase === PHASES.TITLE) {
    setStatus('Lullock, a bedtime puzzle. Press Begin to start the wind-down.');
  } else if (world.phase === PHASES.PLAY) {
    const left = world.motes.length - world.cradledCount;
    setStatus(
      left === 3
        ? 'Turn the moon slowly and gather the three dream motes.'
        : left === 0
          ? 'All three motes are gathered. The moon is settling.'
          : `A dream mote is cradled. ${left} still drift${left === 1 ? 's' : ''} on the ring.`,
    );
  } else if (world.phase === PHASES.SETTLING) {
    setStatus('The moon is settling. The night is growing quiet.');
  } else if (world.phase === PHASES.BREATHE) {
    setStatus('Breathe in, breathe out. Three slow breaths, then good night.');
  } else {
    setStatus('Good night. The moon is settled. Sleep well.');
  }
}

function drainEvents() {
  for (const [kind] of world.events.splice(0)) {
    if (kind === 'cradle') {
      audio.chime();
      const level = Math.max(
        CONFIG.gainSettled,
        CONFIG.gainStart - CONFIG.gainPerMote * world.cradledCount,
      );
      audio.setTarget(level);
    } else if (kind === 'settled') {
      audio.setTarget(CONFIG.gainSettled);
    } else if (kind === 'breath') {
      audio.setTarget(CONFIG.gainBreathe);
    }
  }
}

function resize() {
  renderer.resize();
}

window.addEventListener('resize', resize);
resize();

if (shotName) {
  // Screenshot mode: one exact frame, no loop, no audio.
  applyShot(world, shotName, seed);
  renderer.draw(world, 0);
  document.body.classList.add('shot');
  titleEl.classList.add('hidden');
  hintEl.classList.add('hidden');
  soundBtn.classList.add('hidden');
} else {
  let last = performance.now();
  function frame(nowMs) {
    const now = nowMs / 1000;
    const dt = Math.min(0.1, Math.max(0.001, (nowMs - last) / 1000));
    last = nowMs;
    input.update(dt);
    world.update(dt, now);
    drainEvents();
    renderer.draw(world, now);
    announce(world);
    if (world.phase === PHASES.GOODNIGHT) {
      againBtn.classList.remove('hidden');
      hintEl.classList.add('hidden');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
