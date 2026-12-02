// config.js — tuning for Duskbrook: canvas size, layout, economy, stream flow.
// One clear job: every number the rest of the game reads lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOP_H = 92; // top HUD bar height
export const BOTTOM_H = 158; // bottom HUD bar height
export const FIELD_Y = TOP_H;
export const FIELD_H = VIEW_H - TOP_H - BOTTOM_H;

// The stream runs horizontally across the middle of the playfield.
export const STREAM_Y = FIELD_Y + 218;
export const STREAM_H = 46;

// Six beds: three above the stream, three below it.
export const BED_W = 236;
export const BED_H = 128;
export const BED_GAP_X = 34;
export const BED_X0 = 56;
export const BED_Y_TOP = FIELD_Y + 34;
export const BED_Y_BOTTOM = STREAM_Y + STREAM_H + 40;

// Dusk palette: plum sky, rose horizon, gold light.
export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#6b3a6e',
  skyLow: '#c65f6e',
  horizon: '#f2a65e',
  soil: '#4a2f28',
  soilDark: '#38221e',
  soilLight: '#6b4636',
  stream: '#3f8fd2',
  streamDeep: '#2563a8',
  streamLight: '#8fd0f5',
  panel: '#241631',
  panelEdge: '#4d3566',
  gold: '#ffc94d',
  cream: '#fff3d6',
  muted: '#cbb8e0',
  leaf: '#5da85c',
  leafDark: '#3c7a44',
};

// Economy: buy a seed, sell its harvest.
export const START_COINS = 60;
export const CHANNEL_COST = 5;
export const WATER_CAN_GAIN = 35;
export const STREAM_BASE_GAIN = 34;
export const MOISTURE_DECAY = 12;
export const GROW_MOISTURE_MIN = 25;

export const SEASON_LENGTH = 7; // days per season, 4 seasons = 28-day cycle
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ecb7a', '#ffd23e', '#ff9a3d', '#9fd8ff'];
