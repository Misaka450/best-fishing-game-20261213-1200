// shots.js — deterministic screenshot scenes (?shot=...&seed=N), staged through the real rules.
import { PHASE_BITE, PHASE_IDLE, PHASE_LANDED, PHASE_REEL, PHASE_WAIT, castLine, dismissCatch, stepWorld } from './world.js';
import { speciesByName } from './fishdata.js';
import { reseed } from './random.js';

const STEP = 1 / 60;
const IDLE = { reeling: false };

/** Run the world forward with `driver(state) -> input` until `seconds` pass or `until(state)` holds. */
function run(state, seconds, driver, until) {
  const frames = Math.round(seconds / STEP);
  for (let i = 0; i < frames; i++) {
    stepWorld(state, STEP, driver ? driver(state) : IDLE);
    if (until && until(state)) break;
  }
}

/** Cast with the given power and step until the bobber is waiting. */
function castAndWait(state, power) {
  castLine(state, power);
  run(state, 2.5, null, (s) => s.phase === PHASE_WAIT);
}

/** Strike the bite right now (staged play does what a fast player would). */
function strikeNow(state) {
  if (state.phase === PHASE_BITE) {
    state.phase = PHASE_REEL;
    state.struggle = 0.42;
  }
}

/** Auto-driver for staged shots: reel with judgement, ease off when the drag screams. */
function skilledDriver(state) {
  if (state.phase === PHASE_REEL) {
    const resistance = state.fish.fight * (0.85 + 0.3 * Math.sin(state.time * 2.1));
    return { reeling: resistance < 0.52 };
  }
  return IDLE;
}

/** One full staged catch attempt; returns when landed, snapped, or out of time. */
function stagedCatch(state, power) {
  castAndWait(state, power);
  run(state, 6, null, (s) => s.phase === PHASE_BITE);
  if (state.phase === PHASE_BITE) strikeNow(state);
  run(state, 45, skilledDriver, (s) => s.phase === PHASE_LANDED || s.phase === PHASE_IDLE);
}

/** Guaranteed staged fight: hook a Harbour Bass mid-battle, close to the surface. */
function forceFight(state) {
  const s = speciesByName('Harbour Bass');
  state.fish = s;
  state.fishKg = 3.4;
  state.fishCoins = 52;
  state.phase = PHASE_REEL;
  state.struggle = 0.55;
  state.bobber.x = 820;
  state.bobber.y = 452;
}

/** Guaranteed staged catch card (fallback if the auto-fight snapped off). */
function forceCatch(state) {
  forceFight(state);
  const s = state.fish;
  state.struggle = 1;
  state.phase = PHASE_LANDED;
  state.coins += state.fishCoins;
  state.caught += 1;
  state.log.unshift({ name: s.name, rarity: s.rarity, stars: s.stars, coins: state.fishCoins, kg: state.fishKg, perfect: true });
  state.seen.add(s.name);
  state.bestValue = state.fishCoins;
  state.bestName = s.name;
}

/**
 * Stage `name` scene into `state` and return the UI flags to show over it.
 * Names: fight (cover), landed, shop, catalog.
 */
export function stageShot(name, state, seed) {
  reseed(seed);
  if (name === 'landed') {
    stagedCatch(state, 0.55);
    if (state.phase !== PHASE_LANDED) forceCatch(state);
    return { shopOpen: false, logOpen: false };
  }
  if (name === 'shop') {
    stagedCatch(state, 0.5);
    if (state.phase === PHASE_LANDED) dismissCatch(state);
    if (state.phase !== PHASE_IDLE) { state.phase = PHASE_IDLE; state.fish = null; }
    // bank a solved day's coins so the shop scene shows a real purchase
    state.coins += 160;
    state.upgrades.rod = 1;
    state.coins -= 60;
    state.caught = Math.max(state.caught, 3);
    state.log.unshift({ name: 'Harbour Bass', rarity: 3, stars: 3, coins: 52, kg: 3.4, perfect: false });
    state.seen.add('Harbour Bass');
    state.bestValue = 52;
    state.bestName = 'Harbour Bass';
    state.msg = 'Sturdier Rod upgraded to level 1.';
    state.msgT = 99;
    return { shopOpen: true, logOpen: false };
  }
  if (name === 'catalog') {
    stagedCatch(state, 0.6);
    if (state.phase === PHASE_LANDED) dismissCatch(state);
    if (state.phase === PHASE_IDLE) castAndWait(state, 0.45);
    return { shopOpen: false, logOpen: true };
  }
  // default 'fight' (cover): skip the dice and stage the taut-line battle directly
  castLine(state, 0.62);
  forceFight(state);
  state.msg = 'HOOKED! Hold to reel — ease off in the red zone!';
  state.msgT = 99;
  return { shopOpen: false, logOpen: false };
}
