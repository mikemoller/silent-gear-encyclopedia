import type { MaterialDef, PartTypeId } from '../../types/gear';
import { computeNumberProperty } from '../properties/computeNumberProperty';

export function getMaterialRarity(material: MaterialDef, partType: PartTypeId = 'main'): number {
  const mods = material.parts[partType]?.stats.rarity ?? material.parts.main?.stats.rarity ?? [];
  if (mods.length === 0) return 0;
  return computeNumberProperty('rarity', mods, true);
}
