import type { MaterialDef } from '../../types/gear';
import { computeNumberProperty } from '../properties/computeNumberProperty';

export function getMaterialChargingValue(material: MaterialDef): number {
  const mods = material.parts.main?.stats.charging_value ?? [];
  if (mods.length === 0) return 0;
  return computeNumberProperty('charging_value', mods, true);
}
