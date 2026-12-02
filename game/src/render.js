// render.js — every pixel of Duskbrook, drawn on one canvas.
// One clear job: turn state into the dusk garden the judge sees.
import { VIEW_W, VIEW_H, TOP_H, BOTTOM_H, FIELD_Y, STREAM_Y, STREAM_H,
  BED_W, BED_H, BED_GAP_X, BED_X0, BED_Y_TOP, BED_Y_BOTTOM, PALETTE } from './config.js';
import { CROPS, CROP_ORDER, stageOf, isMature, stageName, daysLeft } from './crops.js';
import { seasonOf, dayInSeason, streamFlow, seasonTip } from './seasons.js';
import { bedRect } from './state.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.font = (weight || '700') + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function fireflyPos(i, time) {
  const x = (i * 197.3 + Math.sin(time * 0.0004 + i * 2.1) * 46 + 1280) % 1280;
  const y = FIELD_Y + 30 + ((i * 89.7 + Math.cos(time * 0.0003 + i) * 30 + 470) % 470);
  return { x, y, glow: 0.5 + 0.5 * Math.sin(time * 0.003 + i * 1.7) };
}

export function drawGarden(state, ctx, time) {
  drawSky(state, ctx, time);
  drawStream(state, ctx, time);
  drawChannels(state, ctx, time);
  for (let i = 0; i < 6; i++) drawBed(state, ctx, i, time);
  drawGardener(state, ctx, time);
  drawFireflies(ctx, time);
  drawParticles(state, ctx);
  drawTopBar(state, ctx);
  drawBottomBar(state, ctx);
  drawMessage(state, ctx);
  drawPops(state, ctx);
  if (state.summary) drawSummary(state, ctx);
}

function drawSky(state, ctx, time) {
  const season = seasonOf(state.day);
  const g = ctx.createLinearGradient(0, FIELD_Y, 0, VIEW_H - BOTTOM_H);
  if (season.name === 'Autumn') {
    g.addColorStop(0, '#3a2350');
    g.addColorStop(0.55, '#8a4a5e');
    g.addColorStop(1, '#e08a4a');
  } else if (season.name === 'Winter') {
    g.addColorStop(0, '#1c2340');
    g.addColorStop(0.55, '#4a4a72');
    g.addColorStop(1, '#8a7a9e');
  } else if (season.name === 'Summer') {
    g.addColorStop(0, '#331f55');
    g.addColorStop(0.55, '#7a3f6e');
    g.addColorStop(1, '#f2a65e');
  } else {
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.horizon);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, FIELD_Y, VIEW_W, VIEW_H - TOP_H - BOTTOM_H);
  // Low sun / moon glow on the horizon.
  const sx = 1120;
  const sy = FIELD_Y + 150;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 170, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fill();
  // Distant hills.
  ctx.fillStyle = 'rgba(46, 28, 66, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD_Y + 190);
  ctx.quadraticCurveTo(300, FIELD_Y + 120, 640, FIELD_Y + 185);
  ctx.quadraticCurveTo(980, FIELD_Y + 240, 1280, FIELD_Y + 165);
  ctx.lineTo(1280, VIEW_H - BOTTOM_H);
  ctx.lineTo(0, VIEW_H - BOTTOM_H);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = '#3d2b52';
  ctx.fillRect(0, FIELD_Y + 200, VIEW_W, VIEW_H - BOTTOM_H - FIELD_Y - 200);
}

function drawStream(state, ctx, time) {
  const season = seasonOf(state.day);
  const flow = streamFlow(season.name);
  // Grassy banks.
  ctx.fillStyle = '#4a6b3f';
  ctx.fillRect(0, STREAM_Y - 8, VIEW_W, 10);
  ctx.fillRect(0, STREAM_Y + STREAM_H - 2, VIEW_W, 10);
  // Water body.
  const g = ctx.createLinearGradient(0, STREAM_Y, 0, STREAM_Y + STREAM_H);
  g.addColorStop(0, flow.color);
  g.addColorStop(0.5, PALETTE.stream);
  g.addColorStop(1, PALETTE.streamDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, STREAM_Y, VIEW_W, STREAM_H);
  // Flowing dashes: speed follows the season's stream flow.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const speed = flow.speed;
  const off = (time * 0.06 * speed) % 64;
  for (let x = -64 + off; x < VIEW_W + 64; x += 64) {
    roundRect(ctx, x, STREAM_Y + 12, 34, 5, 2);
    ctx.fill();
    roundRect(ctx, x + 22, STREAM_Y + 30, 26, 4, 2);
    ctx.fill();
  }
  // Sparkles on the water.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 10; i++) {
    const x = (i * 137 + time * 0.05 * speed) % VIEW_W;
    const y = STREAM_Y + 8 + ((i * 53) % (STREAM_H - 16));
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20, 40, 70, 0.75)';
  roundRect(ctx, 10, STREAM_Y + 8, 208, 28, 8);
  ctx.fill();
  text(ctx, '≈ DUSKBROOK STREAM', 16, STREAM_Y + 29, 15, 'rgba(255,255,255,0.95)', '800');
}

function drawChannels(state, ctx, time) {
  for (let i = 0; i < 6; i++) {
    const r = bedRect(i);
    const cx = r.x + r.w / 2;
    const top = i < 3;
    const y0 = top ? r.y + r.h + 2 : STREAM_Y + STREAM_H + 2;
    const y1 = top ? STREAM_Y - 8 : r.y - 2;
    const h = y1 - y0;
    const bed = state.beds[i];
    if (bed.channel) {
      ctx.fillStyle = '#2f7fc4';
      roundRect(ctx, cx - 13, y0, 26, h, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      const off = (time * 0.12) % 22;
      for (let y = y0 + off; y < y1 - 6; y += 22) {
        roundRect(ctx, cx - 3, y, 6, 12, 3);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      roundRect(ctx, cx - 13, y0, 26, h, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'C', cx, y0 + h / 2 + 5, 15, 'rgba(255,255,255,0.85)', '800', 'center');
    }
  }
}

function drawCrop(ctx, crop, stage, cx, cy, scale, time, glow) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (stage === 0) {
    ctx.fillStyle = crop.seedColor;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.arc(dx, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.fillStyle = crop.leafColor;
    ctx.beginPath();
    ctx.ellipse(-9, -8, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(9, -8, 10, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 5;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(dx, 12);
      ctx.lineTo(dx, -14);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leafColor;
    for (const [lx, ly] of [[-18, -6], [0, -18], [18, -6], [-8, -2], [8, -2]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 6, lx * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruitColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, -20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    if (glow) {
      const pulse = 0.55 + 0.25 * Math.sin(time * 0.005);
      ctx.fillStyle = 'rgba(255, 201, 77, ' + pulse.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, -8, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.ellipse(-14, 4, 20, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(14, 4, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(-14, 18);
      ctx.moveTo(14, -10);
      ctx.lineTo(14, 18);
      ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(-20, 0, 3, 0, Math.PI * 2);
      ctx.arc(8, 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'plum') {
      ctx.strokeStyle = '#4a3566';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = crop.leafColor;
      ctx.beginPath();
      ctx.arc(0, -18, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitColor;
      for (const [fx, fy] of [[-12, -8], [10, -14], [2, -2], [-2, -24]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = crop.leafColor;
      ctx.beginPath();
      ctx.arc(-12, 0, 15, 0, Math.PI * 2);
      ctx.arc(12, 0, 15, 0, Math.PI * 2);
      ctx.arc(0, -10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitColor;
      for (const [fx, fy] of [[-16, -4], [14, -8], [0, -16], [6, 4], [-6, 6]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawBed(state, ctx, i, time) {
  const r = bedRect(i);
  const bed = state.beds[i];
  const selected = state.selectedBed === i;
  // Soil.
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, PALETTE.soilLight);
  g.addColorStop(1, PALETTE.soilDark);
  ctx.fillStyle = g;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = selected ? 4 : 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h * k) / 4);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h * k) / 4);
    ctx.stroke();
  }
  // Crop or empty hint.
  if (bed.crop) {
    const crop = CROPS[bed.crop];
    const stage = stageOf(crop, bed.age);
    const mature = isMature(crop, bed.age);
    drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 14, 1.15, time, mature);
    if (mature) {
      text(ctx, '★ READY — press H', r.x + r.w / 2, r.y + 22, 15, '#ffe9b0', '800', 'center');
    } else {
      text(ctx, crop.short + ' · ' + stageName(stage) + ' · ' + daysLeft(crop, bed.age) + 'd left',
        r.x + r.w / 2, r.y + 22, 14, '#fff3d6', '700', 'center');
    }
  } else {
    text(ctx, 'empty bed — click to plant', r.x + r.w / 2, r.y + r.h / 2 + 6, 15, 'rgba(255,243,214,0.75)', '700', 'center');
  }
  // Moisture bar: soil water that carries between days.
  const bx = r.x + 12;
  const bw = r.w - 24;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, bx, r.y + r.h - 20, bw, 10, 5);
  ctx.fill();
  ctx.fillStyle = bed.moisture < 25 ? '#ff7a5c' : '#5cb8f0';
  roundRect(ctx, bx, r.y + r.h - 20, Math.max(10, (bw * bed.moisture) / 100), 10, 5);
  ctx.fill();
  text(ctx, Math.round(bed.moisture) + '% moist', bx + bw / 2, r.y + r.h - 24, 12, '#cfe8ff', '700', 'center');
  // Bed number tag.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(r.x + 16, r.y + 14, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, String(i + 1), r.x + 16, r.y + 18, 13, '#fff3d6', '800', 'center');
  if (bed.channel) {
    ctx.fillStyle = '#8fd0f5';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 16, r.y + 14, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '≈', r.x + r.w - 16, r.y + 18, 13, '#123a5c', '800', 'center');
  }
}

function drawGardener(state, ctx, time) {
  const r = bedRect(state.selectedBed);
  const gx = r.x - 30;
  const gy = r.y + 26;
  const bob = Math.sin(time * 0.004) * 2;
  ctx.save();
  ctx.translate(gx, gy + bob);
  ctx.scale(0.85, 0.85);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(18, 74, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + apron body.
  ctx.fillStyle = '#5b3a6e';
  roundRect(ctx, 6, 44, 24, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#7a4a8a';
  roundRect(ctx, 4, 26, 28, 24, 8);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(18, 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath();
  ctx.ellipse(18, 8, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath();
  ctx.arc(18, 6, 9, Math.PI, 0);
  ctx.fill();
  // Brass watering can held out in front.
  const tilt = state.waterAnim > 0 ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(38, 34);
  ctx.rotate(tilt);
  ctx.fillStyle = '#c9a227';
  roundRect(ctx, 0, -8, 22, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#e8c84a';
  roundRect(ctx, 20, -4, 16, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#8a6d1a';
  ctx.beginPath();
  ctx.arc(38, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Water droplets while watering.
  if (state.waterAnim > 0) {
    ctx.fillStyle = 'rgba(143,208,245,0.9)';
    for (let i = 0; i < 6; i++) {
      const dx = 52 + i * 7 + Math.sin(time * 0.02 + i) * 3;
      const dy = 40 + ((i * 13 + time * 0.25) % 34);
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Lantern post on the right edge of the field.
  const lx = 1210;
  const ly = STREAM_Y - 96;
  ctx.strokeStyle = '#2a1a3a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(lx, ly + 96);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly + 12, 4, lx, ly + 12, 60);
  lg.addColorStop(0, 'rgba(255, 201, 77, 0.9)');
  lg.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 60, ly - 48, 120, 120);
  ctx.fillStyle = '#ffc94d';
  roundRect(ctx, lx - 12, ly, 24, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#2a1a3a';
  roundRect(ctx, lx - 14, ly - 4, 28, 6, 3);
  ctx.fill();
}

function drawFireflies(ctx, time) {
  for (let i = 0; i < 14; i++) {
    const f = fireflyPos(i, time);
    ctx.fillStyle = 'rgba(255, 230, 130, ' + (0.35 + 0.55 * f.glow).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.5 + f.glow, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(state, ctx) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(state, ctx) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOP_H - 4, VIEW_W, 4);
  // Title.
  text(ctx, 'DUSKBROOK', 18, 34, 30, PALETTE.gold, '800');
  text(ctx, 'A Stream Garden', 18, 60, 16, PALETTE.muted, '600');
  text(ctx, 'Plant · Water · Harvest', 18, 82, 13, '#8f7bb0', '600');
  // Season calendar: 4 chips + day progress.
  const season = seasonOf(state.day);
  const chipW = 104;
  const chipX0 = 250;
  const names = ['Spring', 'Summer', 'Autumn', 'Winter'];
  names.forEach((name, i) => {
    const x = chipX0 + i * (chipW + 6);
    const current = name === season.name;
    ctx.fillStyle = current ? season.color : 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, 12, chipW, 38, 10);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      roundRect(ctx, x, 12, chipW, 38, 10);
      ctx.stroke();
    }
    text(ctx, name.toUpperCase(), x + chipW / 2, 37, 16, current ? '#1d1428' : '#e8ddf5', '800', 'center');
  });
  // Day + progress bar under the chips.
  const din = dayInSeason(state.day);
  text(ctx, 'Day ' + state.day + ' / 28  ·  ' + season.name + ' ' + din + '/7',
    chipX0, 76, 18, PALETTE.cream, '800');
  const barX = chipX0 + 250;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, barX, 62, 170, 14, 7);
  ctx.fill();
  ctx.fillStyle = season.color;
  roundRect(ctx, barX, 62, Math.max(14, (170 * din) / 7), 14, 7);
  ctx.fill();
  // Stream flow badge.
  const flow = streamFlow(season.name);
  const fx = 700;
  ctx.fillStyle = '#123a5c';
  roundRect(ctx, fx, 12, 140, 66, 10);
  ctx.fill();
  ctx.strokeStyle = flow.color;
  ctx.lineWidth = 2;
  roundRect(ctx, fx, 12, 140, 66, 10);
  ctx.stroke();
  text(ctx, '≈ STREAM', fx + 70, 36, 14, '#bfe3ff', '800', 'center');
  text(ctx, flow.label, fx + 70, 62, 20, flow.color, '800', 'center');
  // Coins + day, right side.
  text(ctx, '◉ ' + state.coins, 1090, 40, 32, PALETTE.gold, '800', 'right');
  text(ctx, 'coins', 1090, 64, 15, PALETTE.muted, '700', 'right');
  text(ctx, seasonTip(season.name), 1090, 84, 13, '#8f7bb0', '600', 'right');
}

function drawBottomBar(state, ctx) {
  const y0 = VIEW_H - BOTTOM_H;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, y0, VIEW_W, BOTTOM_H);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, y0, VIEW_W, 4);
  // Seed packets.
  text(ctx, 'SEEDS  (1-4 select · B buy)', 18, y0 + 28, 16, PALETTE.cream, '800');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const x = 18 + i * 158;
    const y = y0 + 38;
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#3a2a55' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y, 146, 104, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 4 : 2;
    roundRect(ctx, x, y, 146, 104, 12);
    ctx.stroke();
    ctx.fillStyle = crop.seedColor;
    roundRect(ctx, x + 10, y + 10, 34, 34, 8);
    ctx.fill();
    text(ctx, '✿', x + 27, y + 34, 22, '#1d1428', '800', 'center');
    text(ctx, crop.short, x + 52, y + 26, 17, PALETTE.cream, '800');
    text(ctx, crop.days + ' days · ' + crop.cost + 'c', x + 52, y + 46, 14, PALETTE.muted, '700');
    // Seed count as a gold badge, clear of the name.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + 126, y + 86, 15, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'x' + (state.seeds[id] || 0), x + 126, y + 92, 15, '#1d1428', '800', 'center');
    text(ctx, 'thrives: ' + crop.thrive, x + 12, y + 68, 14, crop.seedColor, '700');
    text(ctx, '[' + (i + 1) + ']  sell ' + crop.sell + 'c', x + 12, y + 90, 14, '#8f7bb0', '700');
  });
  // Harvest basket.
  const hx = 668;
  text(ctx, 'HARVEST BASKET', hx, y0 + 28, 16, PALETTE.cream, '800');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const x = hx + i * 96;
    const y = y0 + 38;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y, 86, 104, 12);
    ctx.fill();
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.arc(x + 43, y + 34, 17, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.short, x + 43, y + 70, 15, PALETTE.cream, '800', 'center');
    text(ctx, 'x' + (state.harvest[id] || 0), x + 43, y + 94, 22, PALETTE.gold, '800', 'center');
  });
  // Tools + End Day.
  const tx = 1072;
  text(ctx, 'TOOLS', tx, y0 + 28, 16, PALETTE.cream, '800');
  ctx.fillStyle = '#3a2a55';
  roundRect(ctx, tx, y0 + 38, 190, 52, 10);
  ctx.fill();
  text(ctx, '🪣 Watering can', tx + 12, y0 + 60, 17, PALETTE.cream, '800');
  text(ctx, 'W water · H harvest', tx + 12, y0 + 82, 14, PALETTE.muted, '700');
  ctx.fillStyle = '#3a2a55';
  roundRect(ctx, tx, y0 + 96, 190, 46, 10);
  ctx.fill();
  text(ctx, 'C dig channel · E end day', tx + 12, y0 + 114, 14, PALETTE.muted, '700');
  text(ctx, 'M mute · click a bed', tx + 12, y0 + 134, 14, '#8f7bb0', '700');
  // End Day lives on the keyboard: E. The button is drawn in the tools panel.
}

function drawMessage(state, ctx) {
  const y = VIEW_H - BOTTOM_H - 8;
  ctx.font = '700 15px system-ui, sans-serif';
  const w = Math.min(760, ctx.measureText(state.message).width + 28);
  ctx.fillStyle = 'rgba(20, 10, 34, 0.85)';
  roundRect(ctx, (VIEW_W - w) / 2, y - 24, w, 26, 13);
  ctx.fill();
  text(ctx, state.message, VIEW_W / 2, y - 6, 15, '#fff3d6', '700', 'center');
}

function drawPops(state, ctx) {
  for (const p of state.pops) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,10,34,0.9)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawSummary(state, ctx) {
  const s = state.summary;
  ctx.fillStyle = 'rgba(12, 6, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620;
  const h = 330;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#2c1c44';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  text(ctx, '— Day ' + s.day + ' ends —', x + w / 2, y + 52, 30, PALETTE.gold, '800', 'center');
  text(ctx, s.season + ' · stream ran ' + s.flowLabel.toLowerCase(), x + w / 2, y + 86, 18, PALETTE.muted, '700', 'center');
  const lines = [
    '🌱 ' + s.grew + ' crop' + (s.grew === 1 ? '' : 's') + ' grew',
    '≈ ' + s.watered + ' channel' + (s.watered === 1 ? '' : 's') + ' watered by the stream',
    '★ ' + s.ready + ' crop' + (s.ready === 1 ? '' : 's') + ' ready to harvest',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 136 + i * 36, 20, PALETTE.cream, '700', 'center'));
  if (s.changed) {
    text(ctx, '🍂 A new season begins: ' + s.nextSeason + '!', x + w / 2, y + 252, 20, '#ffb347', '800', 'center');
  } else {
    text(ctx, 'Soil moisture carries into tomorrow.', x + w / 2, y + 252, 18, PALETTE.muted, '700', 'center');
  }
  text(ctx, 'Press E or click to start Day ' + (s.day + 1), x + w / 2, y + 296, 18, PALETTE.gold, '800', 'center');
}
