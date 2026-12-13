// fishdata.js — the tidepool catalogue: every species that can bite, what it pays, how hard it fights.
export const SPECIES = [
  { name: 'Mud Minnow',    rarity: 1, stars: 1, coins: [6, 12],   fight: 0.10, weightKg: [0.1, 0.4],  color: '#b8c4ce', fin: '#7d8b96', blurb: 'Small, proud, unbothered.' },
  { name: 'Sunny Perch',   rarity: 1, stars: 1, coins: [9, 18],   fight: 0.16, weightKg: [0.4, 1.2],  color: '#f2b84b', fin: '#e07b39', blurb: 'Bright as a dropped coin.' },
  { name: 'Reed Trout',    rarity: 2, stars: 2, coins: [16, 30],  fight: 0.26, weightKg: [0.8, 2.4],  color: '#7fc97f', fin: '#3f7d4e', blurb: 'Hides in the reeds, bites anyway.' },
  { name: 'Lantern Koi',   rarity: 2, stars: 2, coins: [22, 42],  fight: 0.34, weightKg: [1.2, 3.4],  color: '#f28c5a', fin: '#ffd166', blurb: 'Glows faintly near dusk.' },
  { name: 'Harbour Bass',  rarity: 3, stars: 3, coins: [34, 64],  fight: 0.46, weightKg: [2.0, 5.2],  color: '#6fa8c9', fin: '#2e5f86', blurb: 'The pier regular since 1998.' },
  { name: 'Moonfin Carp',  rarity: 3, stars: 3, coins: [45, 85],  fight: 0.54, weightKg: [3.0, 7.0],  color: '#c9b8e8', fin: '#8a6fc9', blurb: 'Rarely seen before the moon is up.' },
  { name: 'Gilded Pike',   rarity: 4, stars: 4, coins: [80, 150], fight: 0.68, weightKg: [4.0, 9.5],  color: '#e8c84a', fin: '#b8860b', blurb: 'A golden strike, teeth and all.' },
  { name: 'Old One-Eye',   rarity: 5, stars: 5, coins: [180, 320], fight: 0.85, weightKg: [7.0, 14.0], color: '#9fb4c7', fin: '#54677a', blurb: 'The legend under the pier. Still hungry.' },
];

export const RARITY_LABEL = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'LEGENDARY'];

// How often each rarity shows up on a cast, before rod and bait bonuses.
export const RARITY_WEIGHTS = [[1, 46], [2, 28], [3, 16], [4, 7], [5, 3]];

/** Species by name (the catalogue is small; a linear scan is fine). */
export function speciesByName(name) {
  return SPECIES.find((s) => s.name === name) ?? SPECIES[0];
}

/** All species of one rarity tier. */
export function speciesOfRarity(rarity) {
  return SPECIES.filter((s) => s.rarity === rarity);
}
