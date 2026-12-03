import type {
  ComputedGearResult,
  GearBuild,
  HarvestTier,
  MaterialDef,
  NumberPropertyValue,
  PartTypeId,
  TraitDef,
  TraitRef,
} from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { GEAR_TYPE_BY_ID } from '../catalog/gearTypeById';
import { PART_BY_ID } from '../catalog/partById';
import { PART_TYPE_LABELS } from '../catalog/partTypeLabels';
import { getMaterialChargingValue } from '../materials/getMaterialChargingValue';
import { getMaterialRawStatMods } from '../materials/getMaterialRawStatMods';
import { pickBestHarvestTier } from '../materials/pickBestHarvestTier';
import { applyMaterialModifiers } from '../properties/applyMaterialModifiers';
import { compressModifiers } from '../properties/compressModifiers';
import { computeNumberProperty } from '../properties/computeNumberProperty';
import { normalizeStatKey } from '../properties/normalizeStatKey';
import { PROPERTY_BOUNDS } from '../properties/propertyBounds';
import { aggregateTraitEntries } from '../traits/aggregateTraitEntries';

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
    let bucket = statBuckets.get(key);
    if (!bucket) {
      bucket = [];
      statBuckets.set(key, bucket);
    }
    bucket.push(mod);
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

    const partStatKeys = new Set<string>();
    const materialCountsInPart = new Map<string, number>();

    for (const item of resolvedMats) {
      materialCountsInPart.set(
        item.material.id,
        (materialCountsInPart.get(item.material.id) ?? 0) + 1
      );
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

    const totalInPart = resolvedMats.length;
    const partLabel = PART_TYPE_LABELS[pt]?.short ?? pt;
    for (const item of resolvedMats) {
      const pd = item.material.parts[pt];
      if (!pd) continue;
      const sameCount = materialCountsInPart.get(item.material.id) ?? 1;
      for (const tref of pd.traits) {
        allTraitEntries.push({
          ref: tref,
          sourceLabel: `${item.material.name} (${partLabel})`,
          materialCount: sameCount,
          totalMaterialsInPart: totalInPart,
        });
      }
    }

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

  for (const upgId of build.miscUpgrades) {
    const upg = PART_BY_ID.get(upgId);
    if (!upg) continue;
    for (const [sk, mods] of Object.entries(upg.properties.stats)) {
      const normKey = normalizeStatKey(sk);
      for (const m of mods) {
        addStatMod(normKey, m);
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

  // Pass 1: Base properties
  const baseStats: Record<string, number> = {};
  for (const propKey of Object.keys(PROPERTY_BOUNDS)) {
    const mods = statBuckets.get(propKey) ?? [];
    baseStats[propKey] = computeNumberProperty(propKey, mods, true);
  }

  const traits = aggregateTraitEntries(allTraitEntries, gearType.id, extraTraitMap);

  // Pass 2: Bonus properties from active NumberPropertyModifierTraitEffects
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

  // Pass 3: Combine base + trait bonuses
  for (const [pk, bonus] of Object.entries(traitBonuses)) {
    const bounds = PROPERTY_BOUNDS[pk] ?? {
      base: 0,
      min: -Number.MAX_SAFE_INTEGER,
      max: Number.MAX_SAFE_INTEGER,
    };
    finalStats[pk] = clamp((baseStats[pk] ?? bounds.base) + bonus, bounds.min, bounds.max);
  }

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
