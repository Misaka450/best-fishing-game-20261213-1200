// render.js — canvas drawing: pier, water, line, fish, HUD, shop and day log. Big type on purpose.
import { PHASE_BITE, PHASE_CAST, PHASE_IDLE, PHASE_LANDED, PHASE_REEL, PHASE_WAIT, SHOP, costOf, dayProgress } from './world.js';
import { RARITY_LABEL, SPECIES } from './fishdata.js';

const W = 1280, H = 720;
const WATER_Y = 452;

export function drawGame(ctx, state, ui, now) {
  drawSky(ctx, state, now);
  drawWater(ctx, state, now);
  drawPierAndAngler(ctx, state, ui, now);
  drawWildlife(ctx, state);
  drawLineAndBobber(ctx, state, ui, now);
  drawFishUnderwater(ctx, state, now);
  drawHUD(ctx, state, ui);
  if (state.phase === PHASE_REEL) drawReelBar(ctx, state);
  if (state.phase === PHASE_BITE) drawBiteBanner(ctx, state);
  if (state.phase === PHASE_LANDED) drawCatchCard(ctx, state);
  if (ui.shopOpen) drawShop(ctx, state, ui);
  drawLogPanel(ctx, state, ui);
}

function drawSky(ctx, state, now) {
  const p = dayProgress(state);
  const top = lerpColor([58, 110, 175], [250, 160, 90], p);
  const mid = lerpColor([140, 190, 235], [255, 205, 140], p);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, rgb(top));
  g.addColorStop(1, rgb(mid));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);
  // sun on its arc
  const sx = 120 + p * 1040;
  const sy = 330 - Math.sin(p * Math.PI) * 240;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,176,0.35)';
  ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
  // clouds drifting
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((now * (8 + i * 3) + i * 340) % 1500) - 120;
    const cy = 56 + i * 42;
    cloud(ctx, cx, cy, 1);
  }
  // distant headland + lighthouse
  ctx.fillStyle = '#5b7fa6';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 400); ctx.lineTo(180, 368); ctx.lineTo(330, 408); ctx.lineTo(430, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(236, 330, 26, 46);
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(236, 342, 26, 10);
  ctx.fillRect(236, 362, 26, 10);
  ctx.fillStyle = '#333';
  ctx.fillRect(232, 322, 34, 10);
  const beam = 0.5 + 0.5 * Math.sin(now * 1.4);
  ctx.fillStyle = `rgba(255,240,170,${0.10 + beam * 0.16})`;
  ctx.beginPath();
  ctx.moveTo(249, 330);
  ctx.lineTo(249 + 260, 300 + Math.sin(now * 1.4) * 26);
  ctx.lineTo(249 + 260, 352 + Math.sin(now * 1.4) * 26);
  ctx.closePath(); ctx.fill();
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y + 4 * s, 17 * s, 0, Math.PI * 2);
  ctx.arc(x - 28 * s, y + 5 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawWater(ctx, state, now) {
  const p = dayProgress(state);
  const deep = lerpColor([14, 90, 130], [20, 70, 110], p);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, rgb(lerpColor([38, 140, 180], [30, 120, 165], p)));
  g.addColorStop(1, rgb(deep));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = WATER_Y + 14 + i * 30;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + now * 2 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // sparkles
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 14; i++) {
    const x = (i * 173 + Math.floor(now * 30) * 7) % W;
    const y = WATER_Y + 18 + ((i * 61) % 200);
    ctx.fillRect(x, y, 10, 3);
  }
}

function drawPierAndAngler(ctx, state, ui, now) {
  // pier planks
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, 470, 560, 26);
  ctx.fillStyle = '#6e4525';
  for (let x = 0; x < 560; x += 56) ctx.fillRect(x, 470, 4, 26);
  ctx.fillStyle = '#5d3b20';
  for (const x of [40, 180, 320, 470]) ctx.fillRect(x, 496, 16, 70);
  // tackle box + bucket of today's catch
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(96, 432, 64, 38);
  ctx.fillStyle = '#96281f';
  ctx.fillRect(96, 432, 64, 10);
  ctx.fillStyle = '#7f8c8d';
  ctx.beginPath();
  ctx.moveTo(196, 470); ctx.lineTo(204, 436); ctx.lineTo(244, 436); ctx.lineTo(252, 470);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2980b9';
  ctx.fillRect(206, 442, 36, 10);
  // angler: hat, body, arm holding the rod; rod bends with the fight
  const ax = 402, ay = 470;
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ax - 8, ay - 62); ctx.lineTo(ax - 14, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 62); ctx.lineTo(ax + 20, ay); ctx.stroke();
  ctx.fillStyle = '#e67e22';
  ctx.fillRect(ax - 16, ay - 118, 36, 60);
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath(); ctx.arc(ax + 2, ay - 132, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16a085';
  ctx.fillRect(ax - 20, ay - 150, 44, 8);
  ctx.fillRect(ax - 12, ay - 162, 28, 14);
  // rod
  const bend = state.phase === PHASE_REEL ? 26 + state.struggle * 26 : state.phase === PHASE_BITE ? 14 : 0;
  const tipX = 470 + bend * 0.4, tipY = 300 - bend * 0.55;
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 14, ay - 96);
  ctx.quadraticCurveTo(ax + 44, ay - 140, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#f1c27d';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 102); ctx.lineTo(ax + 30, ay - 118); ctx.stroke();
  state._rodTip = { x: tipX, y: tipY };
  // idle bobbing hint arrow
  if (state.phase === PHASE_IDLE && !ui.shopOpen) {
    const bounce = Math.sin(now * 3) * 6;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼ SPACE to cast', ax + 60, ay - 190 + bounce);
  }
}

function drawWildlife(ctx, state) {
  for (const w of state.wild) {
    if (w.kind === 'gull') {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      const flap = Math.sin(w.t * 9) * 8;
      ctx.beginPath();
      ctx.moveTo(w.x - 16, w.y + flap);
      ctx.quadraticCurveTo(w.x, w.y - 6, w.x + 16, w.y + flap);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#35586e';
      ctx.beginPath();
      ctx.arc(w.x, w.y, 13, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w.x - 4, w.y - 12);
      ctx.lineTo(w.x + 4, w.y - 24);
      ctx.lineTo(w.x + 10, w.y - 10);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawLineAndBobber(ctx, state, ui, now) {
  const tip = state._rodTip ?? { x: 470, y: 300 };
  const inWater = state.phase === PHASE_WAIT || state.phase === PHASE_BITE || state.phase === PHASE_REEL;
  if (state.phase === PHASE_IDLE || state.phase === PHASE_LANDED) return;
  let bx = state.bobber.x, by = state.bobber.y;
  if (inWater) {
    bx = state.bobber.x;
    by = WATER_Y + Math.sin(now * 3.2) * 3 - (state.phase === PHASE_BITE ? 4 : 0);
  }
  // ripples while waiting
  if (state.phase === PHASE_WAIT || state.phase === PHASE_BITE) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    const r = 12 + (now * 22) % 26;
    ctx.beginPath(); ctx.ellipse(bx, WATER_Y + 4, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // line with a sag that tightens under tension
  const tension = state.phase === PHASE_REEL ? 0.25 + state.struggle * 0.6 : 1;
  const sag = (inWater ? 46 : 12) * tension;
  const midX = (tip.x + bx) / 2, midY = Math.max(tip.y, by) + sag;
  ctx.strokeStyle = state.phase === PHASE_REEL ? '#ffd166' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = state.phase === PHASE_REEL ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, bx, by);
  ctx.stroke();
  // bobber
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath(); ctx.arc(bx, by, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#333';
  ctx.fillRect(bx - 2, by - 14, 4, 8);
}

function drawFishUnderwater(ctx, state, now) {
  if (state.phase !== PHASE_WAIT && state.phase !== PHASE_BITE && state.phase !== PHASE_REEL) return;
  const bx = state.bobber.x;
  // a shadow circling the bobber while we wait
  const s = state.fish;
  const col = s ? s.color : '#123043';
  const dart = state.phase === PHASE_REEL ? Math.sin(now * 7) * 22 : Math.sin(now * 1.6) * 46;
  const fx = bx + dart - 40;
  const fy = WATER_Y + 34 + Math.sin(now * 2.3) * 8 + (state.phase === PHASE_REEL ? -state.struggle * 30 : 0);
  ctx.fillStyle = col;
  ctx.globalAlpha = state.phase === PHASE_WAIT ? 0.5 : 0.92;
  fishShape(ctx, fx, fy, state.phase === PHASE_REEL ? 2.1 : 1.15, s ? s.fin : '#0a1e2c');
  ctx.globalAlpha = 1;
  // bright splash ring where the hooked fish thrashes at the surface
  if (state.phase === PHASE_REEL) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(fx + 30, WATER_Y + 6, 58 + Math.sin(now * 9) * 8, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.phase === PHASE_BITE) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', fx + 34, fy - 30 + Math.sin(now * 14) * 4);
  }
}

/** One side-on fish at (x, y); `scale` sizes the body. */
export function fishShape(ctx, x, y, scale, finColor) {
  const L = 64 * scale;
  ctx.beginPath();
  ctx.ellipse(x, y, L * 0.5, L * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - L * 0.48, y);
  ctx.lineTo(x - L * 0.78, y - L * 0.3);
  ctx.lineTo(x - L * 0.78, y + L * 0.3);
  ctx.closePath();
  ctx.fillStyle = finColor;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - L * 0.05, y - L * 0.2);
  ctx.lineTo(x + L * 0.12, y - L * 0.42);
  ctx.lineTo(x + L * 0.2, y - L * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(x + L * 0.3, y - L * 0.03, Math.max(2.5, L * 0.045), 0, Math.PI * 2);
  ctx.fill();
}

function drawHUD(ctx, state, ui) {
  // top bar: coins, catch counter, best, day clock
  ctx.fillStyle = 'rgba(8,24,38,0.78)';
  roundRect(ctx, 12, 12, 1256, 64, 12); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 28, 56);
  ctx.fillStyle = '#fff';
  ctx.fillText(`🎣 Caught ${state.caught}`, 270, 56);
  ctx.fillText(`Best: ${state.bestValue > 0 ? `${state.bestName} +${state.bestValue}` : '—'}`, 560, 56);
  const left = Math.max(0, Math.ceil((150 - state.time)));
  const mm = Math.floor(left / 60), ss = left % 60;
  ctx.textAlign = 'right';
  ctx.fillStyle = left <= 20 ? '#ff8a7a' : '#fff';
  ctx.fillText(`☀️ Day ${mm}:${String(ss).padStart(2, '0')}`, 1240, 56);
  ctx.textAlign = 'left';
  // day progress strip
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 12, 82, 1256, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 12, 82, 1256 * dayProgress(state), 10, 5); ctx.fill();
  // message line
  if (state.msgT > 0) {
    ctx.font = 'bold 27px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(state.msg).width + 36;
    ctx.fillStyle = 'rgba(8,24,38,0.72)';
    roundRect(ctx, W / 2 - w / 2, 104, w, 44, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(state.msg, W / 2, 136);
    ctx.textAlign = 'left';
  }
  // cast power meter while charging (idle)
  if (state.phase === PHASE_IDLE && !ui.shopOpen) {
    ctx.fillStyle = 'rgba(8,24,38,0.72)';
    roundRect(ctx, 12, 620, 330, 86, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('CAST POWER', 28, 650);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 28, 662, 298, 18, 9); ctx.fill();
    const g = ctx.createLinearGradient(28, 0, 326, 0);
    g.addColorStop(0, '#7fd069'); g.addColorStop(0.7, '#ffd166'); g.addColorStop(1, '#ff6b5e');
    ctx.fillStyle = g;
    roundRect(ctx, 28, 662, 298 * ui.power, 18, 9); ctx.fill();
    ctx.fillStyle = '#cfe3f5';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(ui.charging ? 'release SPACE / mouse to cast!' : 'hold SPACE or mouse…', 28, 698);
  }
  // bottom controls hint
  ctx.fillStyle = 'rgba(8,24,38,0.72)';
  roundRect(ctx, 900, 620, 368, 86, 12); ctx.fill();
  ctx.fillStyle = '#dfeefc';
  ctx.font = '19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPACE cast / reel   S shop', 920, 652);
  ctx.fillText('L log   R restart day', 920, 680);
  ctx.fillText('Mouse works for all four.', 920, 700);
}

function drawReelBar(ctx, state) {
  const x = 300, y = 612, w = 560, h = 34;
  ctx.fillStyle = 'rgba(8,24,38,0.92)';
  roundRect(ctx, x - 18, y - 64, w + 36, h + 92, 14); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🎣 ${state.fish.name} · ${state.fishKg.toFixed(1)} kg`, W / 2, y - 34);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('hold to reel — ease off in the red!', W / 2, y - 8);
  ctx.fillStyle = '#3d5a73';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = '#e74c3c';
  roundRect(ctx, x + w * 0.82, y, w * 0.18, h, 8); ctx.fill();
  ctx.fillStyle = '#7fd069';
  roundRect(ctx, x + w * 0.18, y + 4, w * 0.64, h - 8, 6); ctx.fill();
  const px = x + w * state.struggle;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(px, y + h + 2); ctx.lineTo(px - 10, y + h + 16); ctx.lineTo(px + 10, y + h + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 3, y - 4, 6, h + 8);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('◀ line snaps', x + 60, y + h + 24);
  ctx.fillText('landed ▶', x + w - 52, y + h + 24);
  ctx.textAlign = 'left';
}

function drawBiteBanner(ctx, state) {
  ctx.fillStyle = 'rgba(231,76,60,0.92)';
  roundRect(ctx, 380, 150, 520, 64, 14); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🎣 FISH ON! Strike — ${state.biteAt.toFixed(1)}s`, W / 2, 194);
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, state) {
  const s = state.fish;
  const entry = state.log[0];
  ctx.fillStyle = 'rgba(8,24,38,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 390, 170, 500, 370, 20); ctx.fill();
  ctx.fillStyle = '#173a52';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAUGHT!', W / 2, 224);
  ctx.save();
  ctx.fillStyle = s.color;
  ctx.translate(W / 2, 300);
  fishShape(ctx, 0, 0, 2.1, s.fin);
  ctx.restore();
  ctx.fillStyle = '#173a52';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(s.name, W / 2, 392);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${'★'.repeat(s.stars)} ${RARITY_LABEL[s.rarity]} · ${entry.kg.toFixed(1)} kg`, W / 2, 428);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`+${entry.coins} coins`, W / 2, 472);
  ctx.fillStyle = '#5a6b78';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(entry.perfect ? 'Perfect fight — not a scratch!' : s.blurb, W / 2, 504);
  ctx.fillText('SPACE / click to cast again', W / 2, 530);
  ctx.textAlign = 'left';
}

export function drawShop(ctx, state, ui) {
  ctx.fillStyle = 'rgba(8,24,38,0.94)';
  roundRect(ctx, 330, 120, 620, 430, 18); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, 330, 120, 620, 430, 18); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🛒 TACKLE SHOP', W / 2, 172);
  ctx.fillStyle = '#fff';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`Coins: ${state.coins}   ·   press S or click to close`, W / 2, 206);
  ctx.textAlign = 'left';
  SHOP.forEach((item, i) => {
    const y = 236 + i * 96;
    const level = state.upgrades[item.id];
    const cost = costOf(item, level);
    const afford = state.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, 360, y, 560, 80, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 27px system-ui, sans-serif';
    ctx.fillText(`${item.name}  Lv ${level}`, 384, y + 34);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#bcd6ee';
    ctx.fillText(item.desc, 384, y + 64);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#ffd166' : '#8a97a3';
    ctx.font = 'bold 27px system-ui, sans-serif';
    ctx.fillText(`🪙 ${cost}`, 896, y + 44);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(afford ? `[${i + 1}] buy` : 'not enough', 896, y + 68);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Earned coins buy better gear. Better gear, better fish.', W / 2, 528);
  ctx.textAlign = 'left';
}

export function drawLogPanel(ctx, state, ui) {
  if (!ui.logOpen) return;
  ctx.fillStyle = 'rgba(8,24,38,0.94)';
  roundRect(ctx, 700, 120, 560, 480, 16); ctx.fill();
  ctx.strokeStyle = '#7fd069';
  ctx.lineWidth = 3;
  roundRect(ctx, 700, 120, 560, 480, 16); ctx.stroke();
  ctx.fillStyle = '#7fd069';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('📖 DAY LOG', 728, 164);
  ctx.fillStyle = '#fff';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(`${state.caught} caught · ${state.casts} casts · best +${state.bestValue} (${state.bestName || '—'})`, 728, 196);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`${state.seen.size}/${SPECIES.length} species seen`, 728, 226);
  let y = 262;
  ctx.font = '21px system-ui, sans-serif';
  if (state.log.length === 0) {
    ctx.fillText('Nothing landed yet. The water is waiting.', 728, y);
  }
  for (const e of state.log.slice(0, 9)) {
    ctx.fillStyle = '#fff';
    ctx.fillText(`${'★'.repeat(e.stars)} ${e.name} — ${e.kg.toFixed(1)}kg`, 728, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`+${e.coins}`, 1232, y);
    ctx.textAlign = 'left';
    y += 34;
  }
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press L or click to close. Day ends at 0:00.', 728, 578);
  if (y < 470) ctx.fillText('Full catalogue progress is in the log header above.', 728, 470);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function rgb(c) {
  return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}
