import type { NumberPropertyValue, StatOperation } from '../../types/gear';

/**
 * Exact weighted average from NumberProperty.java:
 * primaryMod = first mod with matching op if > 0 else 1
 * weight = 1 + mod.value / (1 + |primaryMod|)
 */
export function getWeightedAverage(mods: NumberPropertyValue[], op: StatOperation): number {
  let primaryMod = -1;
  for (const mod of mods) {
    if (mod.operation === op && primaryMod < 0) {
      primaryMod = mod.value;
    }
  }
  const primary = primaryMod > 0 ? primaryMod : 1;

  let sum = 0;
  let totalWeight = 0;
  for (const mod of mods) {
    if (mod.operation === op) {
      const weight = 1 + mod.value / (1 + Math.abs(primary));
      totalWeight += weight;
      sum += mod.value * weight;
    }
  }
  return totalWeight > 0 ? sum / totalWeight : sum;
}
