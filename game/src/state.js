// state.js — game state, saving, and every action the player can take.
// One clear job: the single source of truth for a Duskbrook garden.
import { CROPS, CROP_ORDER, growthToday, isMature } from './crops.js';
import { seasonOf, streamFlow } from './seasons.js';
import {
  START_COINS, CHANNEL_COST, WATER_CAN_GAIN, STREAM_BASE_GAIN,
  MOISTURE_DECAY, GROW_MOISTURE_MIN,
} from './config.js';

const SAVE_KEY = 'duskbrook-save-v1';

export function bedRect(index) {
  // Beds are laid out in render.js; this mirrors that geometry for input.
  const { BED_W, BED_H, BED_GAP_X, BED_X0, BED_Y_TOP, BED_Y_BOTTOM } = BED_GEOM;
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: BED_X0 + col * (BED_W + BED_GAP_X),
    y: row === 0 ? BED_Y_TOP : BED_Y_BOTTOM,
    w: BED_W,
    h: BED_H,
  };
}

// Geometry constants shared with render.js (kept here so input and render agree).
import { BED_W, BED_H, BED_GAP_X, BED_X0, BED_Y_TOP, BED_Y_BOTTOM, STREAM_Y, STREAM_H } from './config.js';
export const BED_GEOM = { BED_W, BED_H, BED_GAP_X, BED_X0, BED_Y_TOP, BED_Y_BOTTOM, STREAM_Y, STREAM_H };

export function newGame() {
  return {
    day: 1,
    coins: START_COINS,
    seeds: { mint: 3, berry: 2, plum: 1, pumpkin: 1 },
    harvest: { mint: 0, berry: 0, plum: 0, pumpkin: 0 },
    selectedSeed: 'mint',
    selectedBed: 0,
    digMode: false,
    beds: Array.from({ length: 6 }, () => ({
      crop: null, age: 0, moisture: 55, channel: false,
    })),
    particles: [],
    pops: [],
    message: 'Plant a seed — click a bed, or press 1-4 then click.',
    summary: null,
    waterAnim: 0,
    harvestAnim: 0,
    totalHarvested: 0,
    totalEarned: 0,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.beds) || data.beds.length !== 6) return null;
    const fresh = newGame();
    return { ...fresh, ...data, particles: [], pops: [], summary: null, digMode: false };
  } catch {
    return null;
  }
}

export function saveGame(state) {
  try {
    const { particles, pops, summary, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...rest, digMode: false }));
  } catch {
    // Storage full or blocked: the game keeps playing unsaved.
  }
}

// ---- player actions: each answers at once with a pop + particles + sound hook ----

export function addPop(state, x, y, text, color) {
  state.pops.push({ x, y, text, color: color || '#ffc94d', life: 1 });
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < (n || 10); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.7 + Math.random() * 0.4, color, size: 3 + Math.random() * 4,
    });
  }
}

export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const crop = CROPS[state.selectedSeed];
  if (!bed || bed.crop) return 'occupied';
  if ((state.seeds[state.selectedSeed] || 0) <= 0) return 'noseed';
  state.seeds[state.selectedSeed]--;
  bed.crop = crop.id;
  bed.age = 0;
  const r = bedRect(bedIndex);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, crop.seedColor, 12);
  addPop(state, r.x + r.w / 2, r.y + 18, crop.name + ' planted!', '#8fe6a8');
  state.message = crop.name + ' planted — keep its soil moist to grow.';
  saveGame(state);
  return 'ok';
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return 'none';
  bed.moisture = Math.min(100, bed.moisture + WATER_CAN_GAIN);
  state.waterAnim = 1;
  const r = bedRect(bedIndex);
  for (let i = 0; i < 14; i++) {
    state.particles.push({
      x: r.x + r.w / 2 + (Math.random() - 0.5) * 90, y: r.y + 8,
      vx: (Math.random() - 0.5) * 30, vy: 120 + Math.random() * 80,
      life: 0.55, color: '#8fd0f5', size: 3 + Math.random() * 3,
    });
  }
  addPop(state, r.x + r.w / 2, r.y + 18, '+' + WATER_CAN_GAIN + '% water', '#8fd0f5');
  state.message = 'Watered! Soil moisture carries to tomorrow.';
  saveGame(state);
  return 'ok';
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return 'empty';
  const crop = CROPS[bed.crop];
  if (!isMature(crop, bed.age)) return 'notready';
  state.harvest[bed.crop] = (state.harvest[bed.crop] || 0) + 1;
  state.coins += crop.sell;
  state.totalHarvested++;
  state.totalEarned += crop.sell;
  state.harvestAnim = 1;
  const r = bedRect(bedIndex);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, '#ffc94d', 18);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, crop.fruitColor, 12);
  addPop(state, r.x + r.w / 2, r.y + 18, '+' + crop.sell + ' coins!', '#ffc94d');
  state.message = crop.name + ' harvested — sold for ' + crop.sell + ' coins.';
  bed.crop = null;
  bed.age = 0;
  saveGame(state);
  return 'ok';
}

export function digChannel(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.channel) return 'done';
  if (state.coins < CHANNEL_COST) return 'poor';
  state.coins -= CHANNEL_COST;
  bed.channel = true;
  const r = bedRect(bedIndex);
  burst(state, r.x + r.w / 2, r.y + (bedIndex < 3 ? r.h : 0), '#8fd0f5', 14);
  addPop(state, r.x + r.w / 2, r.y + 18, 'Channel dug!', '#8fd0f5');
  state.message = 'Channel dug — the stream now waters this bed every day.';
  saveGame(state);
  return 'ok';
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId || state.selectedSeed];
  if (!crop) return 'none';
  if (state.coins < crop.cost) return 'poor';
  state.coins -= crop.cost;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
  addPop(state, 640, 640, '+1 ' + crop.name + ' seed', '#8fe6a8');
  state.message = 'Bought 1 ' + crop.name + ' seed for ' + crop.cost + ' coins.';
  saveGame(state);
  return 'ok';
}

// Smart click: harvest if ready, plant if empty, water if growing.
export function bedAction(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return 'none';
  if (bed.crop && isMature(CROPS[bed.crop], bed.age)) return harvestBed(state, bedIndex);
  if (!bed.crop) return plantSeed(state, bedIndex);
  return waterBed(state, bedIndex);
}

// ---- the day cycle: stream waters channels, crops grow, moisture carries ----

export function endDay(state) {
  const season = seasonOf(state.day);
  const flow = streamFlow(season.name);
  let grew = 0;
  let watered = 0;
  let ready = 0;
  for (const bed of state.beds) {
    if (bed.channel) {
      bed.moisture = Math.min(100, bed.moisture + Math.round(STREAM_BASE_GAIN * flow.strength));
      watered++;
    }
    if (bed.crop) {
      const crop = CROPS[bed.crop];
      const g = growthToday(crop, season.name, bed.moisture);
      if (g > 0) {
        bed.age = Math.min(crop.days, bed.age + g);
        grew++;
      }
      if (isMature(crop, bed.age)) ready++;
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY);
  }
  state.day++;
  const next = seasonOf(state.day);
  const changed = next.name !== season.name;
  state.summary = {
    day: state.day - 1,
    season: season.name,
    grew,
    watered,
    ready,
    changed,
    nextSeason: next.name,
    flowLabel: flow.label,
  };
  state.message = changed
    ? 'A new season begins: ' + next.name + '! The stream runs ' + streamFlow(next.name).label.toLowerCase() + '.'
    : 'Day ' + state.day + ' — ' + next.name + ', stream ' + streamFlow(next.name).label.toLowerCase() + '.';
  saveGame(state);
  return state.summary;
}

export function dismissSummary(state) {
  state.summary = null;
}

// Per-frame decay of transient effects (frozen for staged screenshots).
export function tickEffects(state, dt) {
  if (state.freezeEffects) return;
  state.waterAnim = Math.max(0, state.waterAnim - dt * 1.6);
  state.harvestAnim = Math.max(0, state.harvestAnim - dt * 1.6);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.pops) {
    p.y -= 26 * dt;
    p.life -= dt * 0.45;
  }
  state.pops = state.pops.filter((p) => p.life > 0);
}
