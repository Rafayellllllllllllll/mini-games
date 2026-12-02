// Seeded mulberry-style generator so a shot URL with the same seed
// always rebuilds the same run, and two hand-ins stay byte-identical
// when they only copy these files.

export function hashSeed(value) {
  let seed = 0x9e3779b9;
  const text = String(value);
  for (let index = 0; index < text.length; index += 1) {
    seed = Math.imul(seed ^ text.charCodeAt(index), 0x85ebca77);
    seed = (seed << 13) | (seed >>> 19);
  }
  return seed >>> 0;
}

export function createStream(seed) {
  let state = (Number(seed) >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mix = state;
    mix = Math.imul(mix ^ (mix >>> 15), mix | 1);
    mix ^= mix + Math.imul(mix ^ (mix >>> 7), mix | 61);
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    float(min, max) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return Math.floor(this.float(min, max + 1));
    },
    sign() {
      return next() < 0.5 ? -1 : 1;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
