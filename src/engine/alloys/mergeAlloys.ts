import type { CustomAlloyRecipe } from '../../types/gear';

export function mergeAlloys(
  existing: CustomAlloyRecipe[],
  incoming: CustomAlloyRecipe[]
): CustomAlloyRecipe[] {
  if (incoming.length === 0) return existing;
  const existingIds = new Set(existing.map((a) => a.id));
  const additions = incoming.filter((a) => !existingIds.has(a.id));
  return additions.length > 0 ? [...additions, ...existing] : existing;
}
