// random.js — one seeded stream for the whole game, so a seed always replays the same day.
let stream = mulberryFromSeed(1);

/** Replace the shared stream with a fresh one from `seed`. */
export function reseed(seed) {
  stream = mulberryFromSeed(seed >>> 0);
}

/** Next float in [0, 1) from the seeded stream. */
export function nextFloat() {
  return stream();
}

/** Integer in [min, max] inclusive from the seeded stream. */
export function nextInt(min, max) {
  return min + Math.floor(stream() * (max - min + 1));
}

/** One weighted pick: `items` are [value, weight] pairs. */
export function pickWeighted(items) {
  let total = 0;
  for (const [, weight] of items) total += weight;
  let roll = stream() * total;
  for (const [value, weight] of items) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return items[items.length - 1][0];
}

function mulberryFromSeed(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
