import type {
  CustomAlloyRecipe,
  MaterialDef,
  MaterialPartData,
  NumberPropertyValue,
  PartTypeId,
  TraitRef,
} from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { pickBestHarvestTier } from '../materials/pickBestHarvestTier';
import { AFFECTED_BY_SYNERGY } from '../properties/affectedBySynergy';
import { compressModifiers } from '../properties/compressModifiers';
import { calculateSynergy } from '../synergy/calculateSynergy';
import { aggregateTraitEntries } from '../traits/aggregateTraitEntries';

function blendHexColors(hexes: string[]): string {
  if (hexes.length === 0) return '#94A3B8';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const h of hexes) {
    const clean = h.replace('#', '');
    const n = parseInt(clean.length === 6 ? clean : '94A3B8', 16);
    r += (n >> 16) & 255;
    g += (n >> 8) & 255;
    b += n & 255;
  }
  const len = hexes.length;
  const toHex = (x: number) =>
    clamp(Math.round(x / len), 0, 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Build a CompoundMaterial (Alloy) faithful to CompoundMaterial.java (1.21.1).
 * Sub-material enhancements (grade/starcharge) are stripped during alloying.
 */
export function buildCompoundAlloy(
  recipe: CustomAlloyRecipe,
  materialMap: Map<string, MaterialDef>
): MaterialDef | null {
  const subs = recipe.subMaterialIds
    .map((id) => materialMap.get(id))
    .filter((m): m is MaterialDef => Boolean(m));

  if (subs.length < 2) return null;

  const isCrude = recipe.maker === 'crude_mixer';

  const countById = new Map<string, number>();
  for (const m of subs) {
    countById.set(m.id, (countById.get(m.id) ?? 0) + 1);
  }

  // Intersection of valid part types across sub-materials
  const firstParts = Object.keys(subs[0].parts);
  const validPartTypes = firstParts.filter((pt) => {
    const allHave = subs.every((m) => Boolean(m.parts[pt]));
    const notAllAdditive = subs.some((m) => !m.parts[pt]?.additive);
    return allHave && notAllAdditive;
  }) as PartTypeId[];

  const categories = Array.from(new Set(subs.flatMap((m) => m.categories)));
  const color = blendHexColors(subs.map((m) => m.color));

  const mainTraitEntries = subs.flatMap((m) => {
    const countOfM = countById.get(m.id) ?? 1;
    return (m.parts.main?.traits ?? []).map((ref) => ({
      ref,
      sourceLabel: m.name,
      materialCount: countOfM,
      totalMaterialsInPart: subs.length,
    }));
  });
  const mainResolvedTraits = aggregateTraitEntries(mainTraitEntries, 'all');
  const mainSynergy = calculateSynergy(
    subs,
    'main',
    mainResolvedTraits
      .filter((t) => t.active)
      .map((t) => ({ traitId: t.traitId, level: t.level }))
  );

  const parts: Record<string, MaterialPartData> = {};

  for (const pt of validPartTypes) {
    const statKeys = new Set<string>();
    for (const m of subs) {
      for (const k of Object.keys(m.parts[pt]?.stats ?? {})) {
        statKeys.add(k);
      }
    }

    const partTraitEntries = subs.flatMap((m) => {
      const countOfM = countById.get(m.id) ?? 1;
      return (m.parts[pt]?.traits ?? []).map((ref) => ({
        ref,
        sourceLabel: m.name,
        materialCount: countOfM,
        totalMaterialsInPart: subs.length,
      }));
    });
    const partTraitsResolved = aggregateTraitEntries(partTraitEntries, 'all');
    const ptSynergy = calculateSynergy(
      subs,
      pt,
      partTraitsResolved
        .filter((t) => t.active)
        .map((t) => ({ traitId: t.traitId, level: t.level }))
    );

    const compressedStats: Record<string, NumberPropertyValue[]> = {};
    for (const sk of statKeys) {
      const allMods: NumberPropertyValue[] = [];
      for (const m of subs) {
        allMods.push(...(m.parts[pt]?.stats[sk] ?? []));
      }
      if (allMods.length === 0) continue;

      let comp = compressModifiers(allMods);
      if (AFFECTED_BY_SYNERGY.has(sk) && Math.abs(ptSynergy.synergy - 1.0) > 1e-6) {
        const mult = ptSynergy.synergy - 1.0;
        comp = comp.map((mod) => ({
          ...mod,
          value: mod.value + Math.abs(mod.value) * mult,
        }));
      }
      if (isCrude && AFFECTED_BY_SYNERGY.has(sk)) {
        comp = comp.map((mod) => ({
          ...mod,
          value: mod.value + Math.abs(mod.value) * -0.2,
        }));
      }
      compressedStats[sk] = comp;
    }

    const bestTier = pickBestHarvestTier(subs.map((m) => m.parts[pt]?.harvestTier));
    const mergedTraits: TraitRef[] = partTraitsResolved
      .filter((t) => t.active)
      .map((t) => ({
        trait: t.traitId,
        level: t.level,
        conditions: [],
      }));

    parts[pt] = {
      stats: compressedStats,
      traits: mergedTraits,
      harvestTier: bestTier,
      additive: false,
    };
  }

  return {
    id: recipe.id,
    name: recipe.name,
    parent: null,
    isVariant: false,
    source: 'alloy',
    color,
    textureType: 'HIGH_CONTRAST',
    categories,
    ingredient: `Custom Alloy (${subs.map((s) => s.name).join(' + ')})`,
    canSalvage: false,
    additive: false,
    gearTypeBlacklist: [],
    parts,
    alloyMeta: {
      maker: recipe.maker,
      subMaterialIds: recipe.subMaterialIds,
      synergy: mainSynergy.synergy,
      synergyBreakdown: mainSynergy,
      isCrude,
    },
  };
}
