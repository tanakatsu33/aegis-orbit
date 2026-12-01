// Seeded randomness (a mulberry32 generator): every spawn, drop and spark in the simulation draws
// from one stream, so the same seed replays the same game and the screenshot scenes repeat exactly.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number between `low` and `high`. */
export function between(random, low, high) {
  return low + random() * (high - low);
}

/** One item of `list`, uniformly. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}
