// audio.js — WebAudio synth sounds for Duskbrook, no audio files.
// One clear job: every blip, splash, chime and chord the game plays.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Call from any user gesture so the browser unlocks audio.
export function unlockAudio() {
  ensureCtx();
}

function tone(freq, dur, type, vol, when, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playPlant() {
  tone(320, 0.12, 'triangle', 0.14, 0, 520);
  tone(640, 0.1, 'sine', 0.08, 0.06, 880);
}

export function playWater() {
  tone(900, 0.28, 'sine', 0.07, 0, 300);
  tone(1200, 0.22, 'sine', 0.05, 0.08, 420);
  tone(700, 0.3, 'triangle', 0.05, 0.14, 260);
}

export function playHarvest() {
  tone(523, 0.12, 'triangle', 0.14);
  tone(659, 0.12, 'triangle', 0.14, 0.07);
  tone(784, 0.2, 'triangle', 0.16, 0.14);
  tone(1047, 0.24, 'sine', 0.1, 0.2);
}

export function playCoin() {
  tone(988, 0.09, 'square', 0.05);
  tone(1319, 0.16, 'square', 0.05, 0.07);
}

export function playDig() {
  tone(180, 0.1, 'sawtooth', 0.08, 0, 90);
  tone(140, 0.12, 'sawtooth', 0.07, 0.09, 70);
}

export function playBuy() {
  tone(440, 0.1, 'triangle', 0.12);
  tone(587, 0.14, 'triangle', 0.12, 0.08);
}

export function playError() {
  tone(160, 0.16, 'square', 0.06, 0, 120);
}

export function playDayEnd() {
  tone(392, 0.22, 'triangle', 0.12);
  tone(494, 0.22, 'triangle', 0.12, 0.12);
  tone(587, 0.3, 'triangle', 0.12, 0.24);
}

export function playSeason() {
  tone(523, 0.2, 'sine', 0.12);
  tone(659, 0.2, 'sine', 0.12, 0.14);
  tone(784, 0.2, 'sine', 0.12, 0.28);
  tone(1047, 0.4, 'sine', 0.12, 0.42);
}

// audio.js (continued) — one soft ambient pad the player can toggle.
let padNodes = null;

export function playClick() {
  tone(700, 0.05, 'sine', 0.07);
}

// A gentle two-note dusk pad, started once, stopped on toggle.
export function togglePad() {
  if (muted) return false;
  const ac = ensureCtx();
  if (!ac) return false;
  if (padNodes) {
    try { padNodes.gain.gain.setValueAtTime(0.0001, ac.currentTime); } catch { /* already gone */ }
    const nodes = padNodes;
    setTimeout(() => { try { nodes.osc1.stop(); nodes.osc2.stop(); } catch { /* already stopped */ } }, 600);
    padNodes = null;
    return false;
  }
  const osc1 = ac.createOscillator();
  const osc2 = ac.createOscillator();
  const gain = ac.createGain();
  osc1.type = 'sine';
  osc2.type = 'sine';
  osc1.frequency.value = 220;
  osc2.frequency.value = 329.63;
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.035, ac.currentTime + 1.2);
  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ac.destination);
  osc1.start();
  osc2.start();
  padNodes = { osc1, osc2, gain };
  return true;
}
