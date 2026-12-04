import { FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { World } from './world.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

// Guard every browser API so importing in a headless shim does not throw at import time
const win = typeof window !== 'undefined' ? window : globalThis;
const doc = typeof document !== 'undefined' ? document : {
  getElementById: () => null,
  addEventListener: () => {}
};
const loc = typeof location !== 'undefined' ? location : { search: '' };

const canvas = doc.getElementById('game');
const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
const statusEl = doc.getElementById('status');

if (canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
}

// Parse location.search for seed and shot params
const urlParams = new URLSearchParams(loc.search || '');
const seedParam = urlParams.get('seed');
const seed = seedParam !== null ? parseInt(seedParam, 10) || 7 : 7;
const shotParam = urlParams.get('shot');

const world = new World(seed);
const input = new Input();
const sound = new Sound();

let lastStatusText = '';
function updateStatus() {
  if (!statusEl) return;
  const text = 'Phase: ' + world.phase + ' | Score: ' + Math.floor(world.score) + ' | Charted: ' + world.surveyedCount + '/7';
  if (text !== lastStatusText) {
    lastStatusText = text;
    statusEl.textContent = text;
  }
}

if (shotParam) {
  stageShot(shotParam, world);
  if (ctx) {
    drawGame(ctx, world);
  }
  globalThis.__starfallShot = true;
  updateStatus();
} else {
  // Normal mode
  if (canvas) {
    input.attach(win, canvas);
  }

  const startGame = () => {
    if (world.phase === 'title') {
      world.start();
      sound.ensure();
    }
  };

  if (canvas) {
    canvas.addEventListener('mousedown', startGame);
  }

  if (typeof win.addEventListener === 'function') {
    win.addEventListener('keydown', (e) => {
      if (!e) return;
      if (world.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        startGame();
      }
      if ((world.phase === 'won' || world.phase === 'over') && e.code === 'KeyR') {
        const newSeed = world.seed + 1;
        // create a fresh World with seed + 1 and start it
        world.seed = newSeed;
        world.reset();
        world.start();
      }
    });
  }

  let lastTime = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
  let accumulator = 0;

  const frame = (currentTime) => {
    const now = currentTime || (typeof performance !== 'undefined' && performance.now ? performance.now() : 0);
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    accumulator += dt;
    while (accumulator >= STEP) {
      // Check title start on anyPressed
      if (world.phase === 'title' && input.anyPressed()) {
        startGame();
      }

      const worldInput = {
        axis: input.axis(),
        fire: input.fireHeld()
      };

      world.update(STEP, worldInput);

      // Drain world.events
      while (world.events.length > 0) {
        const ev = world.events.shift();
        if (ev === 'shoot') sound.shoot();
        else if (ev === 'pickup') sound.pickup();
        else if (ev === 'scan') sound.scanDone();
        else if (ev === 'hit') sound.hit();
        else if (ev === 'warn') sound.warn();
        else if (ev === 'stormhit') sound.stormHit();
        else if (ev === 'win') sound.win();
        else if (ev === 'lose') sound.lose();
      }

      accumulator -= STEP;
    }

    if (ctx) {
      drawGame(ctx, world);
    }
    updateStatus();
    input.endFrame();

    if (typeof win.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(frame);
    }
  };

  if (typeof win.requestAnimationFrame === 'function') {
    win.requestAnimationFrame(frame);
  }
}
