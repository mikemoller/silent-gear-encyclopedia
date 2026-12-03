import type { MaterialDef, NumberPropertyValue, PartTypeId } from '../../types/gear';

/**
 * Resolve most-specific property modifiers for a material + partType + gearType.
 * Example: for armor on helmet, prefer `armor/helmet` over `armor` if present.
 */
export function getMaterialRawStatMods(
  material: MaterialDef,
  partType: PartTypeId,
  statKey: string,
  gearTypeId?: string
): NumberPropertyValue[] {
  const partData = material.parts[partType];
  if (!partData) return [];

  if (gearTypeId) {
    const specificKey = `${statKey}/${gearTypeId}`;
    if (partData.stats[specificKey]) {
      return partData.stats[specificKey];
    }
  }
  return partData.stats[statKey] ?? [];
}
