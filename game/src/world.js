// world.js — the fishing day itself: cast, wait, bite, reel, land, sell. Pure rules, no drawing.
import { nextFloat, nextInt, pickWeighted, reseed } from './random.js';
import { RARITY_WEIGHTS, speciesOfRarity } from './fishdata.js';

// Game phases.
export const PHASE_SHOP = 'shop';
export const PHASE_IDLE = 'idle';       // rod ready on the pier
export const PHASE_CAST = 'cast';       // bobber in the air
export const PHASE_WAIT = 'wait';       // bobber on the water, fish circling
export const PHASE_BITE = 'bite';       // fish hooked, strike window open
export const PHASE_REEL = 'reel';       // the tug-of-war minigame
export const PHASE_LANDED = 'landed';   // catch card showing

export const DAY_LENGTH = 150;          // seconds in a fishing day
export const WILD_MIN = 1.6, WILD_MAX = 3.4;  // idle wildlife crossing span (seconds)

export const SHOP = [
  { id: 'rod', name: 'Sturdier Rod', desc: 'Fight strength +18%', base: 60, mult: 1.9 },
  { id: 'bait', name: 'Shiny Bait', desc: 'Rarer fish bite much more', base: 50, mult: 1.8 },
  { id: 'boots', name: 'Lucky Boots', desc: 'Bite comes sooner, strike window wider', base: 45, mult: 1.7 },
];

export function freshState() {
  return {
    phase: PHASE_IDLE,
    time: 0,
    coins: 40,
    upgrades: { rod: 0, bait: 0, boots: 0 },
    casts: 0,
    caught: 0,
    bestValue: 0,
    bestName: '',
    log: [],            // {name, rarity, stars, coins, kg, perfect}
    seen: new Set(),
    bobber: { x: 0, y: 0, vx: 0, vy: 0 },
    waitAt: 0,          // day-time the bite lands (Infinity while waiting for a nibble)
    biteAt: 0,
    fish: null,         // species record for the hooked fish
    fishLen: 0, fishKg: 0, fishCoins: 0,
    struggle: 0,        // 0..1 progress toward landing (1 = landed, 0 = snapped)
    wildTimer: 2.2,
    wild: [],           // ambient birds / dolphins crossing the sky or water
    msg: 'Press SPACE or click CAST to throw your line.',
    msgT: 6,
  };
}

export function costOf(item, level) {
  return Math.round(item.base * Math.pow(item.mult, level));
}

/** A day run: reset rules, keep the coins and upgrades the shop sold. */
export function newDay(state, seed) {
  const keep = { coins: state.coins, upgrades: { ...state.upgrades } };
  Object.assign(state, freshState());
  state.coins = keep.coins;
  state.upgrades = keep.upgrades;
  reseed(seed);
  state.msg = 'A new day on the pier. SPACE casts, S opens the shop.';
  state.msgT = 6;
}

/** Buy one shop level if affordable; returns true on success. */
export function buyUpgrade(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item) return false;
  const level = state.upgrades[id];
  const cost = costOf(item, level);
  if (state.coins < cost) { state.msg = `Not enough coins for ${item.name} (${cost}).`; state.msgT = 3; return false; }
  state.coins -= cost;
  state.upgrades[id] += 1;
  state.msg = `${item.name} upgraded to level ${state.upgrades[id]}.`;
  state.msgT = 3;
  return true;
}

function rollFish(state) {
  const baitBoost = 1 + state.upgrades.bait * 0.55;
  const weights = RARITY_WEIGHTS.map(([rarity, w]) => [rarity, rarity >= 3 ? w * baitBoost : w]);
  const rarity = pickWeighted(weights);
  const pool = speciesOfRarity(rarity);
  const species = pool[nextInt(0, pool.length - 1)];
  const kg = species.weightKg[0] + nextFloat() * (species.weightKg[1] - species.weightKg[0]);
  const coins = nextInt(species.coins[0], species.coins[1]);
  return { species, kg, coins };
}

/** Throw the bobber: cast arc, then a wait whose length the boots shorten. */
export function castLine(state, power) {
  if (state.phase !== PHASE_IDLE) return false;
  state.phase = PHASE_CAST;
  state.casts += 1;
  state.bobber.x = 470; state.bobber.y = 300;
  const reach = 0.72 + power * 0.5;
  state.bobber.vx = 430 * reach;
  state.bobber.vy = -(330 + power * 130);
  const patience = WILD_MIN + nextFloat() * (WILD_MAX - WILD_MIN - state.upgrades.boots * 0.18);
  state.waitAt = Math.max(0.8, patience);
  state.msg = 'Line out… watch the bobber.';
  state.msgT = 3;
  return true;
}

/** Strike inside the window: the reel fight begins. */
export function strike(state) {
  if (state.phase !== PHASE_BITE) return;
  state.phase = PHASE_REEL;
  state.struggle = 0.42;
  state.msg = 'HOOKED! Hold SPACE / mouse to reel, ease off in the red zone!';
  state.msgT = 3;
}

/** Advance the day by dt seconds. `input.reeling` is held, `input.power` is 0..1 cast power. */
export function stepWorld(state, dt, input) {
  state.time += dt;
  if (state.msgT > 0) state.msgT -= dt;
  stepWildlife(state, dt);

  if (state.phase === PHASE_CAST) {
    const b = state.bobber;
    b.vy += 900 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= 452) {
      b.y = 452;
      state.phase = PHASE_WAIT;
      state.waitAt = Math.max(0.6, state.waitAt);
      return 'splash';
    }
  } else if (state.phase === PHASE_WAIT) {
    state.waitAt -= dt;
    if (state.waitAt <= 0) {
      const rolled = rollFish(state);
      state.fish = rolled.species;
      state.fishKg = rolled.kg;
      state.fishCoins = rolled.coins;
      state.phase = PHASE_BITE;
      const window = 0.85 + state.upgrades.boots * 0.06;
      state.biteAt = window;
      state.msg = '🎣 BITE! Strike now — SPACE or click!';
      state.msgT = 3;
      return 'bite';
    }
  } else if (state.phase === PHASE_BITE) {
    state.biteAt -= dt;
    if (state.biteAt <= 0) {
      state.phase = PHASE_IDLE;
      state.fish = null;
      state.msg = 'It slipped the hook. Cast again!';
      state.msgT = 3;
      return 'missed';
    }
  } else if (state.phase === PHASE_REEL) {
    return stepReel(state, dt, input);
  }
  return null;
}

const ROD_POWER = 0.30;

function stepReel(state, dt, input) {
  const s = state.fish;
  const rodBonus = ROD_POWER + state.upgrades.rod * 0.045;
  const resistance = s.fight * (0.85 + 0.3 * Math.sin(state.time * 2.1));
  let delta = 0;
  if (input.reeling) {
    delta = (rodBonus - resistance) * 0.55 * dt;
    if (resistance > rodBonus + 0.12) delta -= 0.34 * dt; // screaming drag: line burns away
  } else {
    delta = (0.10 - resistance * 0.5) * dt; // easing off: fish tires, progress creeps
  }
  state.struggle = Math.min(1, Math.max(0, state.struggle + delta));
  if (state.struggle >= 1) return landFish(state);
  if (state.struggle <= 0) {
    state.phase = PHASE_IDLE;
    state.fish = null;
    state.msg = 'The line snapped! 💥 It got away.';
    state.msgT = 4;
    return 'snapped';
  }
  return input.reeling ? 'ratchet' : null;
}

function landFish(state) {
  const s = state.fish;
  const perfect = state.struggle >= 0.999;
  state.coins += state.fishCoins;
  state.caught += 1;
  const entry = {
    name: s.name, rarity: s.rarity, stars: s.stars,
    coins: state.fishCoins, kg: state.fishKg, perfect,
  };
  state.log.unshift(entry);
  state.seen.add(s.name);
  if (state.fishCoins > state.bestValue) { state.bestValue = state.fishCoins; state.bestName = s.name; }
  state.phase = PHASE_LANDED;
  state.msg = `Landed a ${s.name}! +${state.fishCoins} coins.`;
  state.msgT = 5;
  return 'caught';
}

/** Dismiss the catch card and get ready for the next cast. */
export function dismissCatch(state) {
  if (state.phase === PHASE_LANDED) {
    state.phase = PHASE_IDLE;
    state.fish = null;
  }
}

function stepWildlife(state, dt) {
  state.wildTimer -= dt;
  if (state.wildTimer <= 0) {
    state.wildTimer = 3 + nextFloat() * 5;
    const kind = nextFloat() < 0.55 ? 'gull' : 'dolphin';
    state.wild.push({
      kind,
      x: kind === 'gull' ? -40 : state.bobber.x + 140 + nextFloat() * 220,
      y: kind === 'gull' ? 60 + nextFloat() * 80 : 452,
      vx: kind === 'gull' ? 55 + nextFloat() * 40 : -(60 + nextFloat() * 30),
      vy: 0, t: 0,
    });
  }
  for (const w of state.wild) {
    w.t += dt;
    w.x += w.vx * dt;
    if (w.kind === 'gull') w.y += Math.sin(w.t * 3) * 14 * dt;
    else w.y = 452 - Math.abs(Math.sin(w.t * 1.7)) * 34;
  }
  state.wild = state.wild.filter((w) => w.x > -80 && w.x < 1500 && w.t < 14);
}

/** Day progress 0..1 for the sun arc and the day-end check. */
export function dayProgress(state) {
  return Math.min(1, state.time / DAY_LENGTH);
}
