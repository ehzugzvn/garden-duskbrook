// shots.js — staged screenshot states, reachable by normal play.
// One clear job: turn ?shot=cover|plant|harvest|season into a mid-game save.
// Each state is a real game state the player can reach by playing.
import { newGame } from './state.js';

function base(day, coins) {
  const s = newGame();
  s.day = day;
  s.coins = coins;
  return s;
}

function setBed(s, i, crop, age, moisture, channel) {
  s.beds[i] = { crop, age, moisture, channel: !!channel };
}

export function shotState(shot) {
  if (shot === 'plant') {
    // Day 1, spring: gardener about to plant, Brookmint selected, one bed seeded.
    const s = base(1, 60);
    s.selectedSeed = 'mint';
    s.selectedBed = 1;
    s.message = 'Brookmint selected — click a bed to plant.';
    setBed(s, 0, 'mint', 0, 62, false);
    setBed(s, 3, null, 0, 55, false);
    return s;
  }
  if (shot === 'harvest') {
    // Day 8, summer: several crops mature and glowing, basket full.
    const s = base(8, 148);
    s.selectedSeed = 'berry';
    s.selectedBed = 4;
    s.message = 'Summer low water — Roseberry is ready, press H to harvest!';
    s.harvest = { mint: 4, berry: 3, plum: 1, pumpkin: 0 };
    s.seeds = { mint: 2, berry: 2, plum: 1, pumpkin: 1 };
    s.totalHarvested = 8;
    s.totalEarned = 148;
    setBed(s, 0, 'mint', 2, 70, true);
    setBed(s, 1, 'berry', 3, 66, true);
    setBed(s, 2, 'plum', 4, 58, false);
    setBed(s, 3, 'pumpkin', 4, 72, true);
    setBed(s, 4, 'berry', 3, 64, true);
    setBed(s, 5, 'mint', 2, 60, false);
    s.harvestAnim = 0.6;
    return s;
  }
  if (shot === 'season') {
    // Day 18, autumn: steady stream, plums and pumpkins thriving, new palette.
    const s = base(18, 96);
    s.selectedSeed = 'plum';
    s.selectedBed = 2;
    s.harvest = { mint: 6, berry: 5, plum: 2, pumpkin: 1 };
    s.seeds = { mint: 1, berry: 1, plum: 2, pumpkin: 1 };
    setBed(s, 0, 'plum', 2, 68, true);
    setBed(s, 1, 'pumpkin', 3, 74, true);
    setBed(s, 2, 'plum', 4, 62, true);
    setBed(s, 3, 'mint', 1, 55, false);
    setBed(s, 4, 'pumpkin', 5, 70, true);
    setBed(s, 5, 'berry', 2, 58, false);
    s.message = 'Autumn: Duskplum + Lantern Pumpkin thrive.';
    return s;
  }
  // cover (default): Day 3, spring melt — every growth stage visible,
  // water flowing through a dug channel, gardener mid-watering.
  const s = base(3, 84);
  s.selectedSeed = 'berry';
  s.selectedBed = 0;
  s.seeds = { mint: 2, berry: 3, plum: 1, pumpkin: 1 };
  s.harvest = { mint: 1, berry: 0, plum: 0, pumpkin: 0 };
  setBed(s, 0, 'mint', 2, 78, true);
  setBed(s, 1, 'berry', 1, 70, true);
  setBed(s, 2, 'plum', 0, 64, false);
  setBed(s, 3, 'pumpkin', 2, 72, true);
  setBed(s, 4, 'berry', 3, 66, true);
  setBed(s, 5, null, 0, 48, false);
  s.message = 'Spring melt — the stream waters the channels. Water the dry bed!';
  s.waterAnim = 0.8;
  return s;
}

export function readShotParam() {
  try {
    const q = new URLSearchParams(window.location.search);
    return q.get('shot') || 'cover';
  } catch {
    return 'cover';
  }
}

// shots.js (continued) — apply a staged state onto a live state object.
import { tickEffects } from './state.js';

// Re-seed particles for the harvest shot so the burst is mid-flight.
export function stageEffects(state, shot) {
  if (shot === 'harvest') {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      state.particles.push({
        x: 640 + Math.cos(a) * 60, y: 300 + Math.sin(a) * 40,
        vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 30,
        life: 0.8, color: i % 2 ? '#ffc94d' : '#ff4d7e', size: 4,
      });
    }
    state.pops.push({ x: 640, y: 250, text: '+20 coins!', color: '#ffc94d', life: 1 });
  }
  tickEffects(state, 0);
}
