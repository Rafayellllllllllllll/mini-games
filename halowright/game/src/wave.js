// Wave cadence: how many plates, how fast they arrive, and which kinds show up.

export function waveQuota(wave) {
  return 4 + Math.min(wave, 10) + Math.floor(Math.max(0, wave - 4) / 2);
}

export function spawnInterval(wave) {
  return Math.max(0.55, 1.55 - wave * 0.09);
}

export function waveHasTwins(wave) {
  return wave >= 3;
}

export function waveHasCrossSpin(wave) {
  return wave >= 2;
}

export function restAfterWave(wave) {
  return Math.max(0.7, 1.4 - wave * 0.05);
}

export function describeWave(wave) {
  if (wave <= 1) return 'The first plates drift into the halo.';
  if (wave === 2) return 'Counter-spin plates cross the orbit.';
  if (wave === 3) return 'Twin-lock plates need two rivets.';
  if (wave >= 6) return 'The halo shears. Temper peaks are brief.';
  return 'The orbit tightens. Pin at peak temper.';
}
