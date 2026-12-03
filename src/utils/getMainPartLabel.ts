import type { GearCategory } from '../types/gear';

export function getMainPartLabel(
  gearTypeId: string,
  category: GearCategory,
  gearName: string
): string {
  if (category === 'armor') {
    if (gearTypeId === 'shield') return 'Shield Plate';
    if (gearTypeId === 'elytra') return 'Elytra Wings';
    return `${gearName} Plates`;
  }
  if (category === 'melee') {
    if (gearTypeId === 'mace') return 'Mace Head';
    if (gearTypeId === 'trident') return 'Trident Prongs';
    return `${gearName} Blade`;
  }
  if (category === 'ranged') {
    if (gearTypeId === 'arrow') return 'Arrowhead';
    if (gearTypeId === 'fishing_rod') return 'Rod Frame';
    return `${gearName} Limbs`;
  }
  if (category === 'curio') {
    return `${gearName} Band`;
  }
  return `${gearName} Head`;
}
