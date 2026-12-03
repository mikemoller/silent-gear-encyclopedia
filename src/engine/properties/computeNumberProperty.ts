import type { NumberPropertyValue } from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { getWeightedAverage } from './getWeightedAverage';
import { normalizeStatKey } from './normalizeStatKey';
import { PROPERTY_BOUNDS } from './propertyBounds';

const DEFAULT_BOUNDS = {
  base: 0,
  min: -Number.MAX_SAFE_INTEGER,
  max: Number.MAX_SAFE_INTEGER,
};

/**
 * Exact NumberProperty.compute from NumberProperty.java (single-pass bucketed).
 */
export function computeNumberProperty(
  statKey: string,
  mods: NumberPropertyValue[],
  clampResult = true
): number {
  const bounds = PROPERTY_BOUNDS[normalizeStatKey(statKey)] ?? DEFAULT_BOUNDS;
  if (mods.length === 0) return bounds.base;

  const avgMods: NumberPropertyValue[] = [];
  let maxVal = -Infinity;
  let hasMax = false;
  let mulBaseSum = 0;
  let mulTotalFactor = 1;
  let addSum = 0;

  for (const mod of mods) {
    switch (mod.operation) {
      case 'AVERAGE':
        avgMods.push(mod);
        break;
      case 'MAX':
        if (!hasMax || mod.value > maxVal) {
          maxVal = mod.value;
          hasMax = true;
        }
        break;
      case 'MULTIPLY_BASE':
        mulBaseSum += mod.value;
        break;
      case 'MULTIPLY_TOTAL':
        mulTotalFactor *= 1 + mod.value;
        break;
      case 'ADD':
        addSum += mod.value;
        break;
    }
  }

  let f0 = bounds.base;
  if (avgMods.length > 0) {
    f0 += getWeightedAverage(avgMods, 'AVERAGE');
  }
  if (hasMax) {
    f0 = Math.max(f0, maxVal);
  }

  const f1 = (f0 + f0 * mulBaseSum) * mulTotalFactor + addSum;
  return clampResult ? clamp(f1, bounds.min, bounds.max) : f1;
}
