// main.js — frame loop and play rules wiring: charge a cast, strike, reel, shop, log, day end.
import { drawGame, drawShop, drawLogPanel } from './render.js';
import { attachInput, InputState } from './input.js';
import {
  PHASE_BITE, PHASE_IDLE, PHASE_LANDED, PHASE_REEL, SHOP,
  buyUpgrade, castLine, dayProgress, dismissCatch, freshState, newDay, stepWorld, strike,
} from './world.js';
import { reseed } from './random.js';
import { stageShot } from './shots.js';
import {
  ensureAudio, soundBite, soundBuy, soundCast, soundCaught, soundCoins, soundRatchet, soundSnap, soundSplash,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = new InputState();
attachInput(input, canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const state = freshState();
const ui = { shopOpen: false, logOpen: false, charging: false, power: 0 };
let chargeT = 0;
let dayEnded = false;
let ratchetT = 0;

reseed(seed);
if (shot) {
  const flags = stageShot(shot, state, seed);
  ui.shopOpen = flags.shopOpen;
  ui.logOpen = flags.logOpen;
  if (shot === 'fight') state.time = 42;
  if (shot === 'landed') state.time = 58;
  if (shot === 'shop') state.time = 74;
  if (shot === 'catalog') state.time = 96;
  drawGame(ctx, state, ui, 3.7);
  status.textContent = `Screenshot scene ${shot}: ${state.msg}`;
} else {
  newDay(state, seed);
  requestAnimationFrame(frame);
}

function frame(nowMs) {
  const now = nowMs / 1000;
  handleInput();
  const dt = Math.min(0.033, 1 / 60);
  const event = stepWorld(state, dt, { reeling: input.held });
  handleEvent(event);
  chargeCast(dt);
  if (dayProgress(state) >= 1 && !dayEnded) {
    dayEnded = true;
    state.coins += state.log.reduce((sum, e) => sum, 0); // coins already banked per catch; day summary just flips UI
    state.msg = 'Day over! Press R for a new day — the shop keeps your coins and gear.';
    state.msgT = 999;
    state.phase = PHASE_IDLE;
    ui.logOpen = true;
  }
  drawGame(ctx, state, ui, now);
  status.textContent = state.msg;
  input.endFrame();
  requestAnimationFrame(frame);
}

function handleEvent(event) {
  if (!event) return;
  if (event === 'splash') soundSplash();
  if (event === 'bite') { soundBite(); ensureAudio(); }
  if (event === 'caught') { soundCaught(); soundCoins(); }
  if (event === 'snapped') soundSnap();
  if (event === 'ratchet') {
    ratchetT -= 1 / 60;
    if (ratchetT <= 0) { soundRatchet(); ratchetT = 0.09; }
  }
}

function handleInput() {
  if (input.justPressed('KeyS')) { ui.shopOpen = !ui.shopOpen; if (ui.shopOpen) ui.logOpen = false; ensureAudio(); }
  if (input.justPressed('KeyL')) { ui.logOpen = !ui.logOpen; if (ui.logOpen) ui.shopOpen = false; }
  if (input.justPressed('KeyR')) {
    newDay(state, seed + Math.floor(performance.now() / 1000) % 997);
    dayEnded = false;
    ui.shopOpen = false;
    ui.logOpen = false;
    ui.charging = false;
    return;
  }
  if (ui.shopOpen) {
    const digits = ['Digit1', 'Digit2', 'Digit3'];
    digits.forEach((key, i) => {
      if (input.justPressed(key) && buyUpgrade(state, SHOP[i].id)) soundBuy();
    });
    // clicking a shop row buys it too
    if (input.mouseClick) {
      SHOP.forEach((item, i) => {
        const y = 236 + i * 96;
        if (input.mouseX >= 360 && input.mouseX <= 920 && input.mouseY >= y && input.mouseY <= y + 80) {
          if (buyUpgrade(state, item.id)) soundBuy();
        }
      });
    }
    return;
  }
  if (input.justPressed('Space') || input.mouseClick) ensureAudio();
  if (state.phase === PHASE_BITE && (input.justPressed('Space') || input.mouseClick)) strike(state);
  if (state.phase === PHASE_LANDED && (input.justPressed('Space') || input.mouseClick)) {
    dismissCatch(state);
    ui.charging = true;
    chargeT = 0;
  }
}

function chargeCast(dt) {
  if (state.phase !== PHASE_IDLE || ui.shopOpen || dayEnded) {
    ui.charging = false;
    ui.power = 0;
    chargeT = 0;
    return;
  }
  if (input.held) {
    ui.charging = true;
    chargeT = Math.min(1.15, chargeT + dt);
    ui.power = Math.min(1, chargeT / 1.15);
  } else if (ui.charging) {
    const power = ui.power;
    ui.charging = false;
    chargeT = 0;
    ui.power = 0;
    if (castLine(state, power)) soundCast();
  }
}
