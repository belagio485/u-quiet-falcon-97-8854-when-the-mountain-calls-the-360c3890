// rng.js — seeded randomness for NINEBELLS PASS.
// Every run is one seed: the same seed always builds the same nine regions,
// the same quest, the same clue and the same gear, so a run can be shared
// and replayed exactly. No Math.random anywhere in the game.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let state = hashSeed(seedText) || 2654435769;
  function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    int(n) { return Math.floor(next() * n); },
    range(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    // A child stream for one region, so region layouts do not depend on
    // the order the player visits them in.
    fork(label) { return makeRng(seedText + "::" + label); },
  };
}

export const SEED_WORDS = [
  "ash", "bell", "cinder", "drift", "ember", "frost", "gale", "hail",
  "iron", "juniper", "keel", "larch", "mist", "north", "onyx", "pine",
  "quartz", "ridge", "sleet", "thorn", "umbra", "vale", "wren", "yew",
  "zephyr", "alto", "birch", "cairn", "dusk", "eider", "flint", "grove",
];

export function seedName(rng) {
  return rng.pick(SEED_WORDS) + "-" + rng.pick(SEED_WORDS) + "-" + rng.range(10, 99);
}
