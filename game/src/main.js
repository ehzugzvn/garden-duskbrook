// main.js — boot and game loop for Duskbrook.
// One clear job: start the canvas, run the frame loop, wire input to state.
import { VIEW_W, VIEW_H } from './config.js';
import { newGame, loadSave, tickEffects, saveGame } from './state.js';
import { drawGarden } from './render.js';
import { installInput } from './input.js';
import { shotState, readShotParam, stageEffects } from './shots.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

let state;
const shot = readShotParam();
const hasShot = new URLSearchParams(window.location.search).has('shot');
if (hasShot) {
  state = shotState(shot);
  state.freezeEffects = true;
  stageEffects(state, shot);
} else {
  state = loadSave() || newGame();
  if (state.day === 1 && state.coins === 60 && !state.beds.some((b) => b.crop)) {
    // Fresh garden hint for a brand-new player.
    state.message = 'Welcome to Duskbrook! Plant a seed — click a bed.';
  }
}

installInput(canvas, state, () => performance.now());

// Expose a stable hook for the screenshot/playtest harness.
window.__duskbrook = {
  state,
  shot,
  ready: false,
};

let last = performance.now();
let announced = '';

function announce() {
  if (!statusEl) return;
  const line = 'Day ' + state.day + ', ' + state.coins + ' coins, ' +
    state.beds.filter((b) => b.crop).length + ' beds planted.';
  if (line !== announced) {
    announced = line;
    statusEl.textContent = line;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tickEffects(state, dt);
  drawGarden(state, ctx, now);
  announce();
  window.__duskbrook.ready = true;
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', unlockAudio, { once: true });
requestAnimationFrame(frame);

// main.js (continued) — keep the garden saved when the player leaves.
window.addEventListener('beforeunload', () => {
  saveGame(state);
});
