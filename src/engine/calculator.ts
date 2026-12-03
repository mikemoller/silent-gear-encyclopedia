import {
  GEAR_TYPE_BY_ID,
  GRADE_BONUS_PERCENT,
  GRADES,
  HARVEST_TIER_ORDER,
  PART_BY_ID,
  PART_TYPE_LABELS,
  TRAIT_BY_ID,
  gearTypeMatches,
} from './data';
import type {
  ComputedGearResult,
  CustomAlloyRecipe,
  GearBuild,
  GraderProbabilityRow,
  HarvestTier,
  MaterialDef,
  MaterialGrade,
  MaterialPartData,
  NumberPropertyValue,
  PartTypeId,
  RepairKitTier,
  ResolvedTrait,
  StarlightTier,
  StatOperation,
  SynergyBreakdown,
  TraitCondition,
  TraitDef,
  TraitRef,
} from './types';

// Exact sets from GearProperties.java (1.21.1)
export const AFFECTED_BY_GRADES = new Set<string>([
  'durability',
  'armor_durability',
  'enchantment_value',
  'harvest_speed',
  'attack_damage',
  'magic_damage',
  'ranged_damage',
  'armor',
  'armor/helmet',
  'armor/chestplate',
  'armor/leggings',
  'armor/boots',
  'armor_toughness',
  'knockback_resistance',
  'magic_armor',
]);

export const AFFECTED_BY_SYNERGY = new Set<string>([
  'durability',
  'armor_durability',
  'enchantment_value',
  'harvest_speed',
  'attack_damage',
  'magic_damage',
  'ranged_damage',
  'projectile_speed',
  'armor',
  'armor/helmet',
  'armor/chestplate',
  'armor/leggings',
  'armor/boots',
  'armor_toughness',
  'knockback_resistance',
  'magic_armor',
]);

const PROPERTY_BOUNDS: Record<string, { base: number; min: number; max: number }> = {
  durability: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  armor_durability: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  repair_efficiency: { base: 1, min: 0, max: 1000 },
  repair_value: { base: 1, min: 0, max: 1000 },
  enchantment_value: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  charging_value: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  rarity: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  harvest_speed: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  block_reach: { base: 0, min: -100, max: 100 },
  attack_damage: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  attack_speed: { base: 0, min: -3.9, max: 4.0 },
  attack_reach: { base: 0, min: -100, max: 100 },
  magic_damage: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  ranged_damage: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  draw_speed: { base: 0, min: -10, max: 10 },
  projectile_speed: { base: 1, min: 0, max: Number.MAX_SAFE_INTEGER },
  projectile_accuracy: { base: 1, min: 0, max: 10000 },
  armor: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  armor_toughness: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  knockback_resistance: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
  magic_armor: { base: 0, min: 0, max: Number.MAX_SAFE_INTEGER },
};

const OPERATIONS: StatOperation[] = [
  'AVERAGE',
  'MAX',
  'ADD',
  'MULTIPLY_BASE',
  'MULTIPLY_TOTAL',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeStatKey(statKey: string): string {
  return statKey.startsWith('armor/') ? 'armor' : statKey;
}

/**
 * Exact weighted average from NumberProperty.java:
 * primaryMod = first mod with matching op if > 0 else 1
 * weight = 1 + mod.value / (1 + |primaryMod|)
 */
export function getWeightedAverage(
  mods: NumberPropertyValue[],
  op: StatOperation
): number {
  let primaryMod = -1;
  for (const mod of mods) {
    if (mod.operation === op) {
      if (primaryMod < 0) {
        primaryMod = mod.value;
      }
    }
  }
  const primary = primaryMod > 0 ? primaryMod : 1;

  let sum = 0;
  let totalWeight = 0;
  for (const mod of mods) {
    if (mod.operation === op) {
      const weight = 1 + mod.value / (1 + Math.abs(primary));
      totalWeight += weight;
      sum += mod.value * weight;
    }
  }
  return totalWeight > 0 ? sum / totalWeight : sum;
}

/**
 * Exact compressModifiers from NumberProperty.java
 */
export function compressModifiers(mods: NumberPropertyValue[]): NumberPropertyValue[] {
  const result: NumberPropertyValue[] = [];
  for (const op of OPERATIONS) {
    const forOp = mods.filter((m) => m.operation === op);
    if (forOp.length === 1) {
      result.push(forOp[0]);
    } else if (forOp.length > 1) {
      if (op === 'MAX') {
        const best = forOp.reduce((a, b) => (b.value > a.value ? b : a));
        result.push({ value: best.value, operation: 'MAX' });
      } else {
        result.push({
          value: getWeightedAverage(forOp, op),
          operation: op,
        });
      }
    }
  }
  return result;
}

/**
 * Exact NumberProperty.compute from NumberProperty.java
 */
export function computeNumberProperty(
  statKey: string,
  mods: NumberPropertyValue[],
  clampResult = true
): number {
  const bounds = PROPERTY_BOUNDS[normalizeStatKey(statKey)] ?? {
    base: 0,
    min: -Number.MAX_SAFE_INTEGER,
    max: Number.MAX_SAFE_INTEGER,
  };
  if (mods.length === 0) return bounds.base;

  let f0 = bounds.base;

  // 1. Weighted AVERAGE
  const avgMods = mods.filter((m) => m.operation === 'AVERAGE');
  if (avgMods.length > 0) {
    f0 += getWeightedAverage(avgMods, 'AVERAGE');
  }

  // 2. MAX
  for (const mod of mods) {
    if (mod.operation === 'MAX') {
      f0 = Math.max(f0, mod.value);
    }
  }

  // 3. MULTIPLY_BASE (additive on f0)
  let f1 = f0;
  for (const mod of mods) {
    if (mod.operation === 'MULTIPLY_BASE') {
      f1 += f0 * mod.value;
    }
  }

  // 4. MULTIPLY_TOTAL (compounding)
  for (const mod of mods) {
    if (mod.operation === 'MULTIPLY_TOTAL') {
      f1 *= 1 + mod.value;
    }
  }

  // 5. ADD
  for (const mod of mods) {
    if (mod.operation === 'ADD') {
      f1 += mod.value;
    }
  }

  return clampResult ? clamp(f1, bounds.min, bounds.max) : f1;
}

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

export function getMaterialChargingValue(material: MaterialDef): number {
  const mods = material.parts.main?.stats.charging_value ?? [];
  if (mods.length === 0) return 0;
  return computeNumberProperty('charging_value', mods, true);
}

export function getMaterialRarity(material: MaterialDef, partType: PartTypeId = 'main'): number {
  const mods = material.parts[partType]?.stats.rarity ?? material.parts.main?.stats.rarity ?? [];
  if (mods.length === 0) return 0;
  return computeNumberProperty('rarity', mods, true);
}

/**
 * Apply Grade -> Starcharged -> Crude modifiers in exact MaterialModifiers.java registration order.
 */
export function applyMaterialModifiers(
  statKey: string,
  rawMods: NumberPropertyValue[],
  grade: MaterialGrade,
  starcharged: StarlightTier,
  chargingValue: number,
  isCrude = false
): NumberPropertyValue[] {
  if (rawMods.length === 0) return [];
  let mods = rawMods.map((m) => ({ ...m }));

  // 1. GradeMaterialModifier (Grade bonus applies to affectedByGrades)
  if (grade !== 'NONE' && AFFECTED_BY_GRADES.has(statKey)) {
    const bonus = GRADE_BONUS_PERCENT[grade] / 100;
    mods = mods.map((m) => ({
      ...m,
      value: m.value + Math.abs(m.value) * bonus,
    }));
  }

  // 2. StarchargedMaterialModifier (StarchargedMaterialModifier.java)
  if (starcharged > 0 && statKey !== 'charging_value') {
    const chargeValue = starcharged * chargingValue;
    const baseKey = normalizeStatKey(statKey);
    mods = mods.map((m) => {
      if (
        m.operation !== 'AVERAGE' &&
        m.operation !== 'MAX' &&
        m.operation !== 'ADD'
      ) {
        return m;
      }
      let nextVal = m.value;
      switch (baseKey) {
        case 'durability':
          nextVal = m.value * Math.pow(1.25, chargeValue);
          break;
        case 'armor_durability':
        case 'enchantment_value':
          nextVal = m.value * Math.pow(1.1, chargeValue);
          break;
        case 'harvest_speed':
          nextVal = m.value + 1.5 * starcharged * chargeValue;
          break;
        case 'attack_damage':
        case 'magic_damage':
          nextVal = m.value + chargeValue;
          break;
        case 'ranged_damage':
          nextVal = m.value + chargeValue / 2.0;
          break;
        case 'armor':
        case 'armor_toughness':
        case 'magic_armor':
          nextVal = m.value + chargeValue * 2.0;
          break;
        default:
          break;
      }
      return { ...m, value: nextVal };
    });
  }

  // 3. CrudeMaterialModifier (-20% on affectedBySynergy)
  if (isCrude && AFFECTED_BY_SYNERGY.has(statKey)) {
    const penalty = -0.2;
    mods = mods.map((m) => ({
      ...m,
      value: m.value + Math.abs(m.value) * penalty,
    }));
  }

  return mods;
}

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
  for (const m of materials) {
    if (!uniqueMap.has(m.id)) uniqueMap.set(m.id, m);
  }
  const uniques = Array.from(uniqueMap.values());
  const uniqueCount = uniques.length;
  const totalCount = materials.length;

  // Base synergy: a * (x / (x + a)) + (1 / (1 + a)), a = 1.1
  const a = 1.1;
  const baseSynergy = a * (uniqueCount / (uniqueCount + a)) + 1 / (1 + a);
  let synergy = baseSynergy;

  // Category counts
  const catCounts = new Map<string, number>();
  for (const m of materials) {
    for (const cat of m.categories) {
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
  }

  const sharedCategories: string[] = [];
  let hasSharedAll = false;
  for (const [cat, k] of catCounts.entries()) {
    if (k === totalCount) {
      hasSharedAll = true;
      sharedCategories.push(cat);
    }
  }

  let noSharedCategoryPenalty = 0;
  if (!hasSharedAll) {
    noSharedCategoryPenalty = -0.2;
    synergy += noSharedCategoryPenalty;
  }

  let sharedCategoryBonus = 0;
  for (const k of catCounts.values()) {
    if (k > 1) {
      sharedCategoryBonus += 0.015 * (k / (totalCount - uniqueCount + 1));
    }
  }
  synergy += sharedCategoryBonus;

  // Rarity difference penalty
  const primaryRarity = getMaterialRarity(materials[0], partType);
  const maxRarity = Math.max(
    0,
    ...materials.map((m) => getMaterialRarity(m, partType))
  );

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

export function harvestTierRank(tier: HarvestTier | null | undefined): number {
  if (!tier) return -1;
  const byName = HARVEST_TIER_ORDER[tier.name.toLowerCase()];
  if (byName !== undefined) return byName;
  const parsed = Number.parseInt(tier.levelHint, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function pickBestHarvestTier(tiers: (HarvestTier | null | undefined)[]): HarvestTier | null {
  let best: HarvestTier | null = null;
  for (const t of tiers) {
    if (!t) continue;
    if (!best || harvestTierRank(t) > harvestTierRank(best)) {
      best = t;
    }
  }
  return best;
}

/**
 * Evaluate a TraitCondition against a build / part context.
 */
export function evaluateTraitCondition(
  cond: TraitCondition,
  ctx: {
    gearTypeId: string;
    materialCount: number;
    totalMaterialsInPart: number;
  }
): { matched: boolean; reason: string } {
  const shortType = cond.type.replace('silentgear:', '');
  switch (shortType) {
    case 'gear_type': {
      const target = (cond.gear_type ?? '').replace('silentgear:', '');
      const ok = gearTypeMatches(ctx.gearTypeId, target);
      return {
        matched: ok,
        reason: `Requires gear type: ${target.replace(/_/g, ' ')}`,
      };
    }
    case 'material_count': {
      const req = cond.count ?? 1;
      const ok = ctx.materialCount >= req;
      return {
        matched: ok,
        reason: `Requires ≥ ${req} of this material in part (has ${ctx.materialCount})`,
      };
    }
    case 'material_ratio': {
      const req = cond.ratio ?? 0.5;
      const actual =
        ctx.totalMaterialsInPart > 0
          ? ctx.materialCount / ctx.totalMaterialsInPart
          : 0;
      const ok = actual >= req - 1e-6;
      return {
        matched: ok,
        reason: `Requires ≥ ${Math.round(req * 100)}% material share (has ${Math.round(actual * 100)}%)`,
      };
    }
    case 'and': {
      const children = (cond.values ?? []).map((c) => evaluateTraitCondition(c, ctx));
      const ok = children.every((c) => c.matched);
      const failed = children.filter((c) => !c.matched).map((c) => c.reason);
      return { matched: ok, reason: failed.join(' AND ') };
    }
    case 'or': {
      const children = (cond.values ?? []).map((c) => evaluateTraitCondition(c, ctx));
      const ok = children.some((c) => c.matched);
      const reasons = children.map((c) => c.reason);
      return { matched: ok, reason: reasons.join(' OR ') };
    }
    case 'not': {
      if (!cond.value) return { matched: true, reason: '' };
      const inner = evaluateTraitCondition(cond.value, ctx);
      return { matched: !inner.matched, reason: `Not (${inner.reason})` };
    }
    default:
      return { matched: true, reason: '' };
  }
}

/**
 * Exact TraitListProperty.computeTraits level aggregation formula.
 */
function aggregateTraitEntries(
  entries: {
    ref: TraitRef;
    sourceLabel: string;
    materialCount: number;
    totalMaterialsInPart: number;
  }[],
  gearTypeId: string,
  extraTraitMap?: Map<string, TraitDef>
): ResolvedTrait[] {
  if (entries.length === 0) return [];

  const lookupTrait = (id: string) => extraTraitMap?.get(id) ?? TRAIT_BY_ID.get(id);

  const levelSum = new Map<string, number>();
  const countMap = new Map<string, number>();
  const sourcesMap = new Map<string, Set<string>>();
  const condChecksMap = new Map<
    string,
    { cond: TraitCondition; ctx: { gearTypeId: string; materialCount: number; totalMaterialsInPart: number } }[]
  >();

  for (const e of entries) {
    const tid = e.ref.trait;
    levelSum.set(tid, (levelSum.get(tid) ?? 0) + e.ref.level);
    countMap.set(tid, (countMap.get(tid) ?? 0) + 1);
    if (!sourcesMap.has(tid)) sourcesMap.set(tid, new Set());
    sourcesMap.get(tid)!.add(e.sourceLabel);

    const def = lookupTrait(tid);
    const allConds = [...(e.ref.conditions ?? []), ...(def?.conditions ?? [])];
    if (!condChecksMap.has(tid)) condChecksMap.set(tid, []);
    for (const cond of allConds) {
      condChecksMap.get(tid)!.push({
        cond,
        ctx: {
          gearTypeId,
          materialCount: e.materialCount,
          totalMaterialsInPart: e.totalMaterialsInPart,
        },
      });
    }
  }

  const totalEntries = entries.length;
  const resolved: ResolvedTrait[] = [];

  for (const [tid, sum] of levelSum.entries()) {
    const def = lookupTrait(tid);
    const maxLevel = def?.maxLevel ?? 5;
    const matsWithTrait = countMap.get(tid) ?? 1;
    const divisor = Math.max(1, Math.min(totalEntries / 2, matsWithTrait));
    const level = clamp(Math.round(sum / divisor), 1, maxLevel);

    const checks = condChecksMap.get(tid) ?? [];
    const inactiveReasons: string[] = [];
    for (const c of checks) {
      const res = evaluateTraitCondition(c.cond, c.ctx);
      if (!res.matched && res.reason && !inactiveReasons.includes(res.reason)) {
        inactiveReasons.push(res.reason);
      }
    }

    resolved.push({
      traitId: tid,
      name: def?.name ?? tid.replace(/_/g, ' '),
      description: def?.description ?? '',
      level,
      maxLevel,
      active: inactiveReasons.length === 0,
      inactiveReasons,
      sources: Array.from(sourcesMap.get(tid) ?? []),
      effects: def?.effects ?? [],
    });
  }

  return resolved.sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Build a CompoundMaterial (Alloy) faithful to CompoundMaterial.java (1.21.1).
 * Note: Per CompoundMaterial.java line 138, sub-material enhancements (grade/starcharge)
 * are stripped during alloying; grade & starcharge the resulting alloy afterward!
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

  // Intersection of valid part types across sub-materials
  const firstParts = Object.keys(subs[0].parts);
  const validPartTypes = firstParts.filter((pt) => {
    const allHave = subs.every((m) => Boolean(m.parts[pt]));
    const notAllAdditive = subs.some((m) => !m.parts[pt]?.additive);
    return allHave && notAllAdditive;
  }) as PartTypeId[];

  const categories = Array.from(new Set(subs.flatMap((m) => m.categories)));
  const color = blendHexColors(subs.map((m) => m.color));

  // Compute main traits for synergy trait effects
  const mainTraitEntries = subs.flatMap((m) => {
    const countOfM = subs.filter((x) => x.id === m.id).length;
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
    mainResolvedTraits.filter((t) => t.active).map((t) => ({ traitId: t.traitId, level: t.level }))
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
      const countOfM = subs.filter((x) => x.id === m.id).length;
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
      partTraitsResolved.filter((t) => t.active).map((t) => ({ traitId: t.traitId, level: t.level }))
    );

    const compressedStats: Record<string, NumberPropertyValue[]> = {};
    for (const sk of statKeys) {
      const allMods: NumberPropertyValue[] = [];
      for (const m of subs) {
        allMods.push(...(m.parts[pt]?.stats[sk] ?? []));
      }
      if (allMods.length === 0) continue;

      let comp = compressModifiers(allMods);
      // Apply synergy (CompoundMaterial.java lines 161-170)
      if (AFFECTED_BY_SYNERGY.has(sk) && Math.abs(ptSynergy.synergy - 1.0) > 1e-6) {
        const mult = ptSynergy.synergy - 1.0;
        comp = comp.map((mod) => ({
          ...mod,
          value: mod.value + Math.abs(mod.value) * mult,
        }));
      }
      // Crude mixer applies CrudeMaterialModifier (-20% on affectedBySynergy)
      if (isCrude && AFFECTED_BY_SYNERGY.has(sk)) {
        comp = comp.map((mod) => ({
          ...mod,
          value: mod.value + Math.abs(mod.value) * -0.2,
        }));
      }
      compressedStats[sk] = comp;
    }

    const bestTier = pickBestHarvestTier(subs.map((m) => m.parts[pt]?.harvestTier));

    // Preserve active traits (and pass through conditional traits cleanly)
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

/**
 * Full Gear Build Simulator faithful to GearData.java + CoreGearPart.java + GearArmorItem.java + GearHelper.java
 */
export function computeGearBuild(
  build: GearBuild,
  materialMap: Map<string, MaterialDef>,
  extraTraitMap?: Map<string, TraitDef>
): ComputedGearResult {
  const gearType = GEAR_TYPE_BY_ID.get(build.gearTypeId) ?? GEAR_TYPE_BY_ID.get('pickaxe')!;
  const damageRatio = clamp(build.damageRatio ?? 0, 0, 1);

  const missingRequiredParts: PartTypeId[] = [];
  for (const req of gearType.requiredParts) {
    const entries = (build.parts[req] ?? []).filter((e) => materialMap.has(e.materialId));
    if (entries.length === 0) {
      missingRequiredParts.push(req);
    }
  }

  const allPartTypes: PartTypeId[] = [...gearType.requiredParts, ...gearType.optionalParts];
  const statBuckets = new Map<string, NumberPropertyValue[]>();
  const addStatMod = (key: string, mod: NumberPropertyValue) => {
    if (!statBuckets.has(key)) statBuckets.set(key, []);
    statBuckets.get(key)!.push(mod);
  };

  const harvestTiers: (HarvestTier | null)[] = [];
  const allTraitEntries: {
    ref: TraitRef;
    sourceLabel: string;
    materialCount: number;
    totalMaterialsInPart: number;
  }[] = [];

  const partBreakdown: ComputedGearResult['partBreakdown'] = [];
  let primaryColor = '#94A3B8';
  let accentColor = '#64748B';

  const corePartDefForType = (pt: PartTypeId) => {
    if (pt === 'main') return PART_BY_ID.get(gearType.mainPartId);
    return PART_BY_ID.get(pt);
  };

  for (const pt of allPartTypes) {
    const entries = (build.parts[pt] ?? []).filter((e) => materialMap.has(e.materialId));
    if (entries.length === 0) continue;

    const partDef = corePartDefForType(pt);
    const resolvedMats = entries.map((e) => ({
      material: materialMap.get(e.materialId)!,
      grade: e.grade,
      starcharged: e.starcharged,
    }));

    partBreakdown.push({
      partType: pt,
      label: PART_TYPE_LABELS[pt]?.short ?? pt,
      materials: resolvedMats,
    });

    if (pt === 'coating') {
      primaryColor = resolvedMats[0].material.color;
    } else if (pt === 'main' && !build.parts.coating?.length) {
      primaryColor = resolvedMats[0].material.color;
    }
    if (pt === 'tip' || pt === 'rod') {
      accentColor = resolvedMats[0].material.color;
    }

    // Collect all stat keys touched by these materials or the part definition itself
    const partStatKeys = new Set<string>();
    for (const item of resolvedMats) {
      const pd = item.material.parts[pt];
      if (!pd) continue;
      for (const rawKey of Object.keys(pd.stats)) {
        partStatKeys.add(normalizeStatKey(rawKey));
      }
      if (pd.harvestTier) {
        harvestTiers.push(pd.harvestTier);
      }
    }
    if (partDef) {
      for (const rawKey of Object.keys(partDef.properties.stats)) {
        partStatKeys.add(normalizeStatKey(rawKey));
      }
    }

    // Per CoreGearPart.getPropertyModifiers:
    // Collect modifiers from all materials (with their Grade/Starcharge) + base part properties, then compressModifiers!
    for (const sk of partStatKeys) {
      const partMods: NumberPropertyValue[] = [];
      for (const item of resolvedMats) {
        const raw = getMaterialRawStatMods(item.material, pt, sk, gearType.id);
        const chargingVal = getMaterialChargingValue(item.material);
        const modified = applyMaterialModifiers(
          sk === 'armor' && item.material.parts[pt]?.stats[`armor/${gearType.id}`]
            ? `armor/${gearType.id}`
            : sk,
          raw,
          item.grade,
          item.starcharged,
          chargingVal,
          false
        );
        partMods.push(...modified);
      }
      if (partDef?.properties.stats[sk]) {
        partMods.push(...partDef.properties.stats[sk]);
      }
      const compressed = compressModifiers(partMods);
      for (const cm of compressed) {
        addStatMod(sk, cm);
      }
    }

    // Traits from materials in this part
    const totalInPart = resolvedMats.length;
    for (const item of resolvedMats) {
      const pd = item.material.parts[pt];
      if (!pd) continue;
      const sameCount = resolvedMats.filter((x) => x.material.id === item.material.id).length;
      for (const tref of pd.traits) {
        allTraitEntries.push({
          ref: tref,
          sourceLabel: `${item.material.name} (${PART_TYPE_LABELS[pt]?.short ?? pt})`,
          materialCount: sameCount,
          totalMaterialsInPart: totalInPart,
        });
      }
    }

    // Traits from part definition itself
    if (partDef) {
      for (const tref of partDef.properties.traits) {
        allTraitEntries.push({
          ref: tref,
          sourceLabel: partDef.name,
          materialCount: 1,
          totalMaterialsInPart: 1,
        });
      }
    }
  }

  // Misc upgrades (e.g. Spoon, Road Maker, Wide Plate, Magnetic, Red Card)
  for (const upgId of build.miscUpgrades) {
    const upg = PART_BY_ID.get(upgId);
    if (!upg) continue;
    for (const [sk, mods] of Object.entries(upg.properties.stats)) {
      for (const m of mods) {
        addStatMod(normalizeStatKey(sk), m);
      }
    }
    for (const tref of upg.properties.traits) {
      allTraitEntries.push({
        ref: tref,
        sourceLabel: upg.name,
        materialCount: 1,
        totalMaterialsInPart: 1,
      });
    }
  }

  // Pass 1: Base properties (GearData.calculateBaseProperties)
  const baseStats: Record<string, number> = {};
  for (const propKey of Object.keys(PROPERTY_BOUNDS)) {
    const mods = statBuckets.get(propKey) ?? [];
    baseStats[propKey] = computeNumberProperty(propKey, mods, true);
  }

  // Resolve traits & conditions
  const traits = aggregateTraitEntries(allTraitEntries, gearType.id, extraTraitMap);

  // Pass 2: Bonus properties from active NumberPropertyModifierTraitEffects (GearData.calculateBonusProperties)
  const traitBonuses: Record<string, number> = {};
  const finalStats: Record<string, number> = { ...baseStats };

  for (const trait of traits) {
    if (!trait.active) continue;
    for (const eff of trait.effects) {
      if (eff.type === 'silentgear:number_property_modifier') {
        const pmods = eff.property_modifiers as
          | Record<
              string,
              {
                base_multiplier: number;
                multiply_damage_ratio: boolean;
                multiply_original_value: boolean;
              }
            >
          | undefined;
        if (!pmods) continue;
        for (const [rawPropKey, cfg] of Object.entries(pmods)) {
          const pk = rawPropKey.replace('silentgear:', '');
          const orig = baseStats[pk] ?? 0;
          let added = cfg.base_multiplier * trait.level;
          if (cfg.multiply_damage_ratio) added *= damageRatio;
          if (cfg.multiply_original_value) added *= orig;
          traitBonuses[pk] = (traitBonuses[pk] ?? 0) + added;
        }
      }
    }
  }

  // Pass 3: Combine base + trait bonuses (GearData.calculateFinalProperties)
  for (const [pk, bonus] of Object.entries(traitBonuses)) {
    const bounds = PROPERTY_BOUNDS[pk] ?? {
      base: 0,
      min: -Number.MAX_SAFE_INTEGER,
      max: Number.MAX_SAFE_INTEGER,
    };
    finalStats[pk] = clamp((baseStats[pk] ?? bounds.base) + bonus, bounds.min, bounds.max);
  }

  // Derived display values matching GearHelper.java & GearArmorItem.java
  const displayDurability =
    gearType.durabilityStat === 'armor_durability'
      ? Math.floor(gearType.armorDurabilityMultiplier * Math.floor(finalStats.armor_durability))
      : Math.round(finalStats.durability);

  const displayAttackDamage = finalStats.attack_damage > 0 ? 1 + finalStats.attack_damage : 1;
  const displayAttackSpeed = Math.max(0.1, finalStats.attack_speed);
  const displayDps = displayAttackDamage * displayAttackSpeed;

  return {
    gearType,
    valid: missingRequiredParts.length === 0,
    missingRequiredParts,
    stats: finalStats,
    baseStats,
    traitBonuses,
    displayDurability,
    displayAttackDamage,
    displayAttackSpeed,
    displayDps,
    displayArmor: finalStats.armor,
    displayArmorToughness: finalStats.armor_toughness / 4,
    displayKnockbackResistance: finalStats.knockback_resistance / 10,
    displayMagicArmor: finalStats.magic_armor,
    displayHarvestSpeed: finalStats.harvest_speed,
    displayEnchantmentValue: Math.round(finalStats.enchantment_value),
    displayRangedDamage: finalStats.ranged_damage,
    displayDrawSpeed: finalStats.draw_speed,
    displayProjectileSpeed: finalStats.projectile_speed,
    displayProjectileAccuracy: finalStats.projectile_accuracy,
    displayBlockReach: finalStats.block_reach,
    displayAttackReach: finalStats.attack_reach,
    displayRarity: Math.round(finalStats.rarity),
    displayRepairEfficiency: finalStats.repair_efficiency,
    harvestTier: pickBestHarvestTier(harvestTiers),
    traits,
    primaryColor,
    accentColor,
    partBreakdown,
  };
}

/**
 * Normal CDF using Abramowitz & Stegun approximation (error < 1.5e-7)
 */
function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

/**
 * Exact analytical grade probability distribution from MaterialGrade.selectWithCatalyst:
 * medianOrdinal = clamp(baseMedianOrdinal + catalystTier - 1, 1, 9)
 * val = clamp(round(stdDev * N(0,1) + medianOrdinal), 1, 9)
 */
export function computeGraderProbabilities(
  catalystTier: number,
  baseMedianOrdinal = 3, // C
  stdDev = 1.5
): GraderProbabilityRow[] {
  const maxOrd = GRADES.length - 1; // 9 (MAX)
  const medianOrd = clamp(baseMedianOrdinal + catalystTier - 1, 1, maxOrd);

  const probs: number[] = [];
  for (let k = 1; k <= maxOrd; k++) {
    let p: number;
    if (stdDev <= 0) {
      p = k === medianOrd ? 1 : 0;
    } else if (k === 1) {
      p = normalCdf((1.5 - medianOrd) / stdDev);
    } else if (k === maxOrd) {
      p = 1 - normalCdf((maxOrd - 0.5 - medianOrd) / stdDev);
    } else {
      p =
        normalCdf((k + 0.5 - medianOrd) / stdDev) -
        normalCdf((k - 0.5 - medianOrd) / stdDev);
    }
    probs.push(Math.max(0, p));
  }

  const rows: GraderProbabilityRow[] = [];
  for (let i = 0; i < probs.length; i++) {
    const grade = GRADES[i + 1];
    let cum = 0;
    for (let j = i; j < probs.length; j++) cum += probs[j];
    rows.push({
      grade,
      bonusPercent: GRADE_BONUS_PERCENT[grade],
      probability: probs[i],
      cumulativeAtLeast: cum,
      expectedRolls: cum > 1e-9 ? 1 / cum : Infinity,
    });
  }
  return rows;
}

/**
 * Exact Repair Kit calculation from RepairKitItem.java + MaterialInstance.getRepairValue
 */
export function computeRepairPerMaterial(
  repairMaterial: MaterialDef,
  gearResult: ComputedGearResult,
  kit: RepairKitTier,
  context: 'quick' | 'anvil',
  grade: MaterialGrade = 'NONE',
  starcharged: StarlightTier = 0
): {
  durabilityRestoredPerUnit: number;
  unitsForFullRepair: number;
  fullRepairsPerFullKit: number;
} {
  const durStat = gearResult.gearType.durabilityStat;
  const rawDur = getMaterialRawStatMods(repairMaterial, 'main', durStat, gearResult.gearType.id);
  const chargingVal = getMaterialChargingValue(repairMaterial);
  const modDur = applyMaterialModifiers(durStat, rawDur, grade, starcharged, chargingVal, false);
  const matDur = computeNumberProperty(durStat, modDur, true);

  const rawRepVal = getMaterialRawStatMods(repairMaterial, 'main', 'repair_value');
  const repairValueProp = rawRepVal.length > 0 ? computeNumberProperty('repair_value', rawRepVal, true) : 1;
  const repairValueMulti = 1 + repairValueProp;
  const itemRepairModifier =
    durStat === 'armor_durability' ? gearResult.gearType.armorDurabilityMultiplier : 1;
  const typeBonus = context === 'anvil' ? 1.1 : 1.0;

  const baseRepairValue = Math.round(matDur * repairValueMulti * itemRepairModifier * typeBonus) + 1;
  const kitEff = kit.efficiency + (context === 'anvil' ? 0.1 : 0);
  const gearEff = Math.max(0.01, gearResult.displayRepairEfficiency);

  const durabilityRestoredPerUnit = Math.max(1, Math.round(baseRepairValue * gearEff * kitEff));
  const unitsForFullRepair =
    gearResult.displayDurability > 0
      ? gearResult.displayDurability / durabilityRestoredPerUnit
      : 0;
  const fullRepairsPerFullKit =
    unitsForFullRepair > 0 ? kit.capacity / unitsForFullRepair : 0;

  return {
    durabilityRestoredPerUnit,
    unitsForFullRepair,
    fullRepairsPerFullKit,
  };
}

/**
 * Parse a user-provided Silent Gear 1.21.1 JSON material file (e.g. from KubeJS or a datapack).
 */
export function parseCustomMaterialJson(
  jsonText: string,
  fallbackId = 'custom_material'
): { material?: MaterialDef; error?: string } {
  try {
    const raw = JSON.parse(jsonText) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') {
      return { error: 'JSON root must be an object.' };
    }
    const properties = raw.properties as Record<string, Record<string, unknown>> | undefined;
    if (!properties || typeof properties !== 'object') {
      return { error: 'Missing "properties" object. Expected a Silent Gear 1.21.1 material JSON.' };
    }

    const display = (raw.display as Record<string, unknown>) ?? {};
    const crafting = (raw.crafting as Record<string, unknown>) ?? {};
    const nameObj = display.name as Record<string, string> | string | undefined;
    let name = fallbackId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    if (typeof nameObj === 'string') {
      name = nameObj;
    } else if (nameObj?.text) {
      name = nameObj.text;
    } else if (nameObj?.translate) {
      const tail = nameObj.translate.split('.').pop() ?? fallbackId;
      name = tail.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }

    let color = '#D97706';
    if (typeof display.color === 'string') {
      const hex = display.color.replace('#', '');
      color = `#${hex.length === 8 ? hex.slice(2) : hex.slice(0, 6)}`.toUpperCase();
    }

    const parts: Record<string, MaterialPartData> = {};
    for (const [rawPartKey, pmap] of Object.entries(properties)) {
      const pk = rawPartKey.replace('silentgear:', '');
      const stats: Record<string, NumberPropertyValue[]> = {};
      const traits: TraitRef[] = [];
      let harvestTier: HarvestTier | null = null;
      let additive = false;

      for (const [sk, sv] of Object.entries(pmap)) {
        if (sk === 'additive') {
          additive = Boolean(sv);
        } else if (sk === 'traits' && Array.isArray(sv)) {
          for (const t of sv) {
            if (t && typeof t === 'object' && 'trait' in t) {
              traits.push({
                trait: String((t as Record<string, unknown>).trait).replace('silentgear:', ''),
                level: Number((t as Record<string, unknown>).level ?? 1),
                conditions: ((t as Record<string, unknown>).conditions as TraitCondition[]) ?? [],
              });
            }
          }
        } else if (sk === 'harvest_tier' && sv && typeof sv === 'object') {
          const ht = sv as Record<string, string>;
          harvestTier = {
            name: ht.name ?? '0',
            levelHint: String(ht.level_hint ?? '0'),
            incorrectBlocksTag: ht.incorrect_blocks_for_tool ?? '',
          };
        } else {
          const norm = normalizeUnknownStatValue(sv);
          if (norm.length > 0) stats[sk] = norm;
        }
      }

      parts[pk] = { stats, traits, harvestTier, additive };
    }

    if (Object.keys(parts).length === 0) {
      return { error: 'No valid part properties found in this material JSON.' };
    }

    const ing = crafting.ingredient as Record<string, string> | undefined;
    const ingLabel = ing?.item ?? (ing?.tag ? `#${ing.tag}` : 'Custom JSON');

    const safeId = `custom/${fallbackId.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`;

    return {
      material: {
        id: safeId,
        name,
        parent: null,
        isVariant: false,
        source: 'custom',
        color,
        textureType: String(display.main_texture_type ?? 'HIGH_CONTRAST'),
        categories: Array.isArray(crafting.categories)
          ? (crafting.categories as string[])
          : ['custom'],
        ingredient: ingLabel,
        canSalvage: Boolean(crafting.can_salvage ?? true),
        additive: false,
        gearTypeBlacklist: Array.isArray(crafting.gear_type_blacklist)
          ? (crafting.gear_type_blacklist as string[]).map((s) => s.replace('silentgear:', ''))
          : [],
        parts,
      },
    };
  } catch (err) {
    return {
      error: `Could not parse JSON: ${err instanceof Error ? err.message : 'Invalid syntax'}.`,
    };
  }
}

function normalizeUnknownStatValue(v: unknown): NumberPropertyValue[] {
  if (typeof v === 'number') {
    return [{ value: v, operation: 'AVERAGE' }];
  }
  if (Array.isArray(v)) {
    return v.flatMap(normalizeUnknownStatValue);
  }
  if (v && typeof v === 'object' && 'value' in v) {
    const obj = v as { value: number; operation?: string };
    return [
      {
        value: Number(obj.value),
        operation: (obj.operation?.toUpperCase() as StatOperation) || 'AVERAGE',
      },
    ];
  }
  return [];
}

/**
 * Create a sensible default starter build for any gear type.
 */
export function createDefaultBuild(gearTypeId: string, name = 'Planned Build'): GearBuild {
  const gt = GEAR_TYPE_BY_ID.get(gearTypeId) ?? GEAR_TYPE_BY_ID.get('pickaxe')!;
  const parts: GearBuild['parts'] = {};

  const mainMat =
    gt.category === 'curio'
      ? 'gold'
      : gt.id === 'elytra'
        ? 'phantom_membrane'
        : 'diamond';

  parts.main = Array.from({ length: Math.min(gt.mainMaterialCount, 3) }, () => ({
    materialId: mainMat,
    grade: 'NONE' as MaterialGrade,
    starcharged: 0 as StarlightTier,
  }));

  if (gt.requiredParts.includes('rod')) {
    parts.rod = [{ materialId: 'wood', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('cord')) {
    parts.cord = [{ materialId: 'string', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('fletching')) {
    parts.fletching = [{ materialId: 'feather', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('binding')) {
    parts.binding = [{ materialId: 'flax', grade: 'NONE', starcharged: 0 }];
  }

  return {
    id: `build-${Date.now().toString(36)}`,
    name,
    gearTypeId: gt.id,
    parts,
    miscUpgrades: [],
    damageRatio: 0,
  };
}
