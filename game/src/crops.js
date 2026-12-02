// crops.js — crop definitions and growth rules for Duskbrook.
// One clear job: what each crop is, how long it takes, what it pays.
export const CROP_ORDER = ['mint', 'berry', 'plum', 'pumpkin'];

export const CROPS = {
  mint: {
    id: 'mint',
    name: 'Brookmint',
    short: 'Mint',
    days: 2,
    cost: 5,
    sell: 12,
    seedColor: '#7ed491',
    leafColor: '#4da96a',
    fruitColor: '#8fe6a8',
    thrive: 'Spring',
    blurb: 'Fast mint, loves spring melt',
  },
  berry: {
    id: 'berry',
    name: 'Roseberry',
    short: 'Berry',
    days: 3,
    cost: 8,
    sell: 20,
    seedColor: '#ff8fb0',
    leafColor: '#3f8f5f',
    fruitColor: '#ff4d7e',
    thrive: 'Summer',
    blurb: 'Sweet berries, summer gold',
  },
  plum: {
    id: 'plum',
    name: 'Duskplum',
    short: 'Plum',
    days: 4,
    cost: 12,
    sell: 32,
    seedColor: '#b678e8',
    leafColor: '#5a4a8a',
    fruitColor: '#8b3fd9',
    thrive: 'Autumn',
    blurb: 'Deep plums for autumn dusk',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Lantern Pumpkin',
    short: 'Pumpkin',
    days: 5,
    cost: 15,
    sell: 45,
    seedColor: '#ffb347',
    leafColor: '#4d8a3f',
    fruitColor: '#ff8c1a',
    thrive: 'Autumn',
    blurb: 'Slow pumpkin, glows at dusk',
  },
};

// Growth stages shown on the bed: seed, sprout, growing, mature.
export function stageOf(crop, ageDays) {
  if (!crop) return -1;
  if (ageDays <= 0) return 0;
  const frac = ageDays / crop.days;
  if (frac < 0.4) return 1;
  if (frac < 0.9) return 2;
  return 3;
}

export function isMature(crop, ageDays) {
  return crop && ageDays >= crop.days;
}

export function stageName(stage) {
  return ['Seed', 'Sprout', 'Growing', 'Ready'][stage] || 'Empty';
}

// A crop planted in its thrive season grows one extra day per day-end,
// but only when the soil is moist enough to grow at all.
export function growthToday(crop, seasonName, moisture) {
  if (!crop) return 0;
  if (moisture < 25) return 0;
  return crop.thrive === seasonName ? 2 : 1;
}

// Days left until a crop is ready, for the bed label.
export function daysLeft(crop, ageDays) {
  if (!crop) return 0;
  return Math.max(0, crop.days - ageDays);
}
