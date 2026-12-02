// input.js — keyboard and mouse for Duskbrook.
// One clear job: turn keys and clicks into game actions.
import { VIEW_H, BOTTOM_H, STREAM_Y, STREAM_H } from './config.js';
import { CROP_ORDER } from './crops.js';
import { bedRect } from './state.js';
import {
  plantSeed, waterBed, harvestBed, digChannel, buySeed,
  bedAction, endDay, dismissSummary,
} from './state.js';
import {
  playPlant, playWater, playHarvest, playCoin, playDig, playBuy,
  playError, playDayEnd, playSeason, playClick, unlockAudio,
  toggleMute, togglePad,
} from './audio.js';

function soundFor(result, action) {
  if (result === 'ok') {
    if (action === 'plant') playPlant();
    else if (action === 'water') playWater();
    else if (action === 'harvest') { playHarvest(); playCoin(); }
    else if (action === 'dig') playDig();
    else if (action === 'buy') playBuy();
    else playClick();
  } else if (result === 'poor' || result === 'noseed') {
    playError();
  }
}

export function bedAt(x, y) {
  for (let i = 0; i < 6; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// The dashed channel slot between a bed and the stream (see render.js).
export function channelSlotAt(x, y) {
  for (let i = 0; i < 6; i++) {
    const r = bedRect(i);
    const cx = r.x + r.w / 2;
    if (Math.abs(x - cx) > 20) continue;
    if (i < 3 && y >= r.y + r.h && y <= STREAM_Y - 8) return i;
    if (i >= 3 && y >= STREAM_Y + STREAM_H + 2 && y <= r.y) return i;
  }
  return -1;
}

export function packetAt(x, y) {
  const y0 = VIEW_H - BOTTOM_H + 38;
  if (y < y0 || y > y0 + 104) return -1;
  for (let i = 0; i < 4; i++) {
    const px = 18 + i * 158;
    if (x >= px && x <= px + 146) return i;
  }
  return -1;
}

export function installInput(canvas, state, getTime) {
  function scaleEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('click', (e) => {
    unlockAudio();
    const { x, y } = scaleEvent(e);
    if (state.summary) {
      dismissSummary(state);
      playClick();
      return;
    }
    const packet = packetAt(x, y);
    if (packet >= 0) {
      state.selectedSeed = CROP_ORDER[packet];
      state.message = CROP_ORDER[packet] + ' selected — click a bed to plant.';
      playClick();
      return;
    }
    if (state.digMode) {
      const slot = channelSlotAt(x, y);
      if (slot >= 0) {
        state.selectedBed = slot;
        const res = digChannel(state, slot);
        soundFor(res, 'dig');
        if (res === 'ok') state.digMode = false;
        return;
      }
    }
    const bed = bedAt(x, y);
    if (bed >= 0) {
      state.selectedBed = bed;
      if (state.digMode) {
        const res = digChannel(state, bed);
        soundFor(res, 'dig');
        if (res === 'ok') state.digMode = false;
        return;
      }
      const b = state.beds[bed];
      const wasCrop = b.crop;
      const res = bedAction(state, bed);
      if (res === 'ok') {
        if (!wasCrop) playPlant();
        else if (!state.beds[bed].crop) { playHarvest(); playCoin(); }
        else playWater();
      } else if (res === 'notready' || res === 'noseed') {
        playError();
      }
      return;
    }
    // Clicking the tools panel ends the day.
    if (y > VIEW_H - BOTTOM_H && x > 1072) {
      const s = endDay(state);
      playDayEnd();
      if (s.changed) playSeason();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    unlockAudio();
    const key = e.key.toLowerCase();
    if (state.summary) {
      if (key === 'e' || key === 'enter' || key === ' ') {
        dismissSummary(state);
        playClick();
        e.preventDefault();
      }
      return;
    }
    if (key >= '1' && key <= '4') {
      state.selectedSeed = CROP_ORDER[Number(key) - 1];
      state.message = state.selectedSeed + ' selected — click a bed to plant.';
      playClick();
      return;
    }
    switch (key) {
      case 'w':
      case ' ': {
        const res = waterBed(state, state.selectedBed);
        soundFor(res, 'water');
        e.preventDefault();
        break;
      }
      case 'h': {
        const res = harvestBed(state, state.selectedBed);
        soundFor(res, 'harvest');
        if (res === 'notready' || res === 'empty') playError();
        break;
      }
      case 'e': {
        const s = endDay(state);
        playDayEnd();
        if (s.changed) playSeason();
        break;
      }
      case 'c': {
        state.digMode = !state.digMode;
        state.message = state.digMode
          ? 'Dig mode: click a dashed channel slot (5 coins).'
          : 'Dig mode off.';
        playClick();
        break;
      }
      case 'b': {
        const res = buySeed(state, state.selectedSeed);
        soundFor(res, 'buy');
        break;
      }
      case 'm': {
        const m = toggleMute();
        state.message = m ? 'Sound muted.' : 'Sound on.';
        break;
      }
      case 'p': {
        togglePad();
        break;
      }
      case 'arrowleft':
      case 'a': {
        state.selectedBed = (state.selectedBed + 5) % 6;
        playClick();
        e.preventDefault();
        break;
      }
      case 'arrowright':
      case 'd': {
        state.selectedBed = (state.selectedBed + 1) % 6;
        playClick();
        e.preventDefault();
        break;
      }
      case 'arrowup': {
        state.selectedBed = (state.selectedBed + 3) % 6;
        playClick();
        e.preventDefault();
        break;
      }
      case 'arrowdown': {
        state.selectedBed = (state.selectedBed + 3) % 6;
        playClick();
        e.preventDefault();
        break;
      }
      default:
        break;
    }
  });
}
