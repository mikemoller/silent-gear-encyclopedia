import type { MaterialDef, PartTypeId, SynergyBreakdown } from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { TRAIT_BY_ID } from '../catalog/traitById';
import { getMaterialRarity } from '../materials/getMaterialRarity';

/**
 * Exact SynergyUtils.java implementation for 1.21.1
 */
export function calculateSynergy(
  materials: MaterialDef[],
  partType: PartTypeId = 'main',
  resolvedTraits: { traitId: string; level: number }[] = []
): SynergyBreakdown {
  if (materials.length < 2) {
    return {
      synergy: 1.0,
      uniqueCount: materials.length,
      totalCount: materials.length,
      baseSynergy: 1.0,
      sharedCategoryBonus: 0,
      noSharedCategoryPenalty: 0,
      rarityPenalty: 0,
      traitAdjustment: 0,
      sharedCategories: materials[0]?.categories ?? [],
    };
  }

  const uniqueMap = new Map<string, MaterialDef>();
  const catCounts = new Map<string, number>();
  let maxRarity = 0;

  for (const m of materials) {
    if (!uniqueMap.has(m.id)) uniqueMap.set(m.id, m);
    for (const cat of m.categories) {
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
    const r = getMaterialRarity(m, partType);
    if (r > maxRarity) maxRarity = r;
  }

  const uniques = Array.from(uniqueMap.values());
  const uniqueCount = uniques.length;
  const totalCount = materials.length;

  // Base synergy: a * (x / (x + a)) + (1 / (1 + a)), a = 1.1
  const a = 1.1;
  const baseSynergy = a * (uniqueCount / (uniqueCount + a)) + 1 / (1 + a);
  let synergy = baseSynergy;

  const sharedCategories: string[] = [];
  let hasSharedAll = false;
  let sharedCategoryBonus = 0;
  const uniquenessScale = totalCount - uniqueCount + 1;

  for (const [cat, k] of catCounts.entries()) {
    if (k === totalCount) {
      hasSharedAll = true;
      sharedCategories.push(cat);
    }
    if (k > 1) {
      sharedCategoryBonus += 0.015 * (k / uniquenessScale);
    }
  }

  const noSharedCategoryPenalty = hasSharedAll ? 0 : -0.2;
  synergy += noSharedCategoryPenalty + sharedCategoryBonus;

  // Rarity difference penalty
  const primaryRarity = getMaterialRarity(materials[0], partType);
  let rarityPenalty = 0;
  if (maxRarity > 0) {
    for (const m of uniques) {
      const r = getMaterialRarity(m, partType);
      rarityPenalty -= 0.001 * Math.abs(primaryRarity - r);
    }
    synergy += rarityPenalty;
  }

  // Synergy trait effects (SynergyTraitEffect.java)
  let traitAdjustment = 0;
  for (const t of resolvedTraits) {
    const def = TRAIT_BY_ID.get(t.traitId);
    if (!def) continue;
    for (const eff of def.effects) {
      if (eff.type === 'silentgear:synergy_multiplier') {
        const mult = Number(eff.multiplier ?? 0);
        const min = eff.range_min !== undefined ? Number(eff.range_min) : 0;
        const max =
          eff.range_max !== undefined ? Number(eff.range_max) : Number.MAX_VALUE;
        if (synergy > min && synergy < max) {
          const delta = t.level * mult;
          synergy += delta;
          traitAdjustment += delta;
        }
      }
    }
  }

  return {
    synergy: clamp(synergy, 0.1, 2.0),
    uniqueCount,
    totalCount,
    baseSynergy,
    sharedCategoryBonus,
    noSharedCategoryPenalty,
    rarityPenalty,
    traitAdjustment,
    sharedCategories,
  };
}
