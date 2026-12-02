// seasons.js — the 28-day calendar and the stream that runs through it.
// One clear job: which season a day falls in, and how strongly the stream flows.
import { SEASON_LENGTH, SEASON_NAMES, SEASON_COLORS } from './config.js';

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / SEASON_LENGTH) % 4;
  return { index: idx, name: SEASON_NAMES[idx], color: SEASON_COLORS[idx] };
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_LENGTH) + 1;
}

// Stream flow by season: spring melt is strong, summer runs low,
// autumn is steady, winter is a cold trickle. Flow scales how much
// water a dug channel carries into its bed each day.
export function streamFlow(seasonName) {
  switch (seasonName) {
    case 'Spring': return { label: 'STRONG', strength: 1.0, speed: 3.2, color: '#7ec8f5' };
    case 'Summer': return { label: 'LOW', strength: 0.4, speed: 1.1, color: '#5aa8dd' };
    case 'Autumn': return { label: 'STEADY', strength: 0.7, speed: 2.0, color: '#6db8e8' };
    case 'Winter': return { label: 'TRICKLE', strength: 0.3, speed: 0.8, color: '#a8d8f0' };
    default: return { label: 'STEADY', strength: 0.7, speed: 2.0, color: '#6db8e8' };
  }
}

// The season calendar strip: 28 day cells grouped by season.
export function calendarCells(day) {
  const cells = [];
  for (let d = 1; d <= 28; d++) {
    const s = seasonOf(d);
    cells.push({ day: d, season: s.name, color: s.color, current: d === day, past: d < day });
  }
  return cells;
}

// A one-line season tip shown under the calendar.
export function seasonTip(seasonName) {
  switch (seasonName) {
    case 'Spring': return 'Spring melt — plant Brookmint';
    case 'Summer': return 'Summer low water — use the can';
    case 'Autumn': return 'Autumn — Plum + Pumpkin thrive';
    case 'Winter': return 'Winter trickle — plan spring';
    default: return '';
  }
}

// seasons.js (continued) — small helpers the HUD and the day summary share.

// Season of the day after `day`, for the "tomorrow" line in the summary.
export function nextSeasonName(day) {
  return SEASON_NAMES[Math.floor(day / 7) % 4];
}

// How many days remain in the current season, including today.
export function daysLeftInSeason(day) {
  return 7 - ((day - 1) % 7);
}
