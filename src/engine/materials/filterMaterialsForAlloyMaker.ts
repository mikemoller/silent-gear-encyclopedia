import type { MaterialDef } from '../../types/gear';

export function filterMaterialsForAlloyMaker(
  materials: readonly MaterialDef[],
  filterCat: string | null
): MaterialDef[] {
  return materials.filter((m) => {
    if (m.source === 'alloy' || m.isVariant) return false;
    if (!filterCat) return true;
    if (filterCat === 'organic') {
      return m.categories.includes('organic') || m.categories.includes('fabric');
    }
    return m.categories.includes(filterCat);
  });
}
