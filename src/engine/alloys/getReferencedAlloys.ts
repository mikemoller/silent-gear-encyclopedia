import type { CustomAlloyRecipe, GearBuild } from '../../types/gear';

export function getReferencedAlloys(
  savedAlloys: readonly CustomAlloyRecipe[],
  ...builds: (GearBuild | null | undefined)[]
): CustomAlloyRecipe[] {
  const neededIds = new Set<string>();
  for (const b of builds) {
    if (!b) continue;
    for (const entries of Object.values(b.parts)) {
      if (!entries) continue;
      for (const entry of entries) {
        neededIds.add(entry.materialId);
      }
    }
  }
  const alloyById = new Map(savedAlloys.map((a) => [a.id, a]));
  const result: CustomAlloyRecipe[] = [];
  const seen = new Set<string>();

  const visit = (id: string) => {
    if (seen.has(id)) return;
    const recipe = alloyById.get(id);
    if (!recipe) return;
    seen.add(id);
    for (const subId of recipe.subMaterialIds) {
      visit(subId);
    }
    result.push(recipe);
  };

  for (const id of neededIds) visit(id);
  return result;
}
