import { describe, expect, it } from 'vitest';
import { PRESET_BY_ID } from '../data/presetById';
import type { GearBuild, MaterialDef } from '../types/gear';
import { buildCompoundAlloy } from './alloys/buildCompoundAlloy';
import { computeGearBuild } from './builds/computeGearBuild';
import { computeGraderProbabilities } from './calculators/computeGraderProbabilities';
import { computeRepairPerMaterial } from './calculators/computeRepairPerMaterial';
import { BUILTIN_MATERIALS } from './catalog/builtinMaterials';
import { REPAIR_KIT_TIERS } from './catalog/repairKitTiers';
import { parseCustomMaterialJson } from './materials/parseCustomMaterialJson';
import { applyMaterialModifiers } from './properties/applyMaterialModifiers';
import { calculateSynergy } from './synergy/calculateSynergy';

const materialMap = new Map<string, MaterialDef>(BUILTIN_MATERIALS.map((m) => [m.id, m]));

describe('Silent Gear 1.21.1 Simulation Engine', () => {
  it('computes a standard Iron Sword accurately', () => {
    const build: GearBuild = {
      id: 't1',
      name: 'Iron Sword',
      gearTypeId: 'sword',
      parts: {
        main: [
          { materialId: 'iron', grade: 'NONE', starcharged: 0 },
          { materialId: 'iron', grade: 'NONE', starcharged: 0 },
        ],
        rod: [{ materialId: 'wood', grade: 'NONE', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    const res = computeGearBuild(build, materialMap);
    expect(res.valid).toBe(true);
    // Iron attack_damage = 2, sword_blade adds +3 -> total attribute = 5, plus 1 base hand = 6
    expect(res.displayAttackDamage).toBeCloseTo(6, 1);
    expect(res.displayAttackSpeed).toBeCloseTo(1.6, 2);
    expect(res.displayDurability).toBeGreaterThan(200);
  });

  it('applies Material Grade MAX (+30%) and softens negative modifiers', () => {
    const pos = applyMaterialModifiers(
      'durability',
      [{ value: 1000, operation: 'AVERAGE' }],
      'MAX',
      0,
      1
    );
    expect(pos[0].value).toBeCloseTo(1300, 5);

    // Negative modifier becomes less negative: -0.2 + |-0.2| * 0.30 = -0.14
    const neg = applyMaterialModifiers(
      'attack_damage',
      [{ value: -0.2, operation: 'MULTIPLY_BASE' }],
      'MAX',
      0,
      1
    );
    expect(neg[0].value).toBeCloseTo(-0.14, 5);
  });

  it('applies Starlight Charging exact 1.21.1 formulas', () => {
    // Crimson Steel charging_value = 0.9, Tier 3 => chargeValue = 2.7
    const dur = applyMaterialModifiers(
      'durability',
      [{ value: 2400, operation: 'AVERAGE' }],
      'NONE',
      3,
      0.9
    );
    expect(dur[0].value).toBeCloseTo(2400 * Math.pow(1.25, 2.7), 3);

    const dmg = applyMaterialModifiers(
      'attack_damage',
      [{ value: 6, operation: 'AVERAGE' }],
      'NONE',
      3,
      0.9
    );
    expect(dmg[0].value).toBeCloseTo(6 + 2.7, 4);

    const speed = applyMaterialModifiers(
      'harvest_speed',
      [{ value: 15, operation: 'AVERAGE' }],
      'NONE',
      3,
      0.9
    );
    expect(speed[0].value).toBeCloseTo(15 + 1.5 * 3 * 2.7, 4);
  });

  it('computes Synergy accurately for shared categories and rarity spread', () => {
    const crimson = materialMap.get('crimson_steel')!;
    const azure = materialMap.get('azure_electrum')!;
    const syn = calculateSynergy([crimson, azure], 'main', []);

    // x=2 unique, a=1.1 -> base = 1.1*(2/3.1) + 1/2.1 = 1.1858679...
    expect(syn.uniqueCount).toBe(2);
    expect(syn.noSharedCategoryPenalty).toBe(0); // both share metal & endgame
    expect(syn.sharedCategoryBonus).toBeGreaterThan(0);
    expect(syn.synergy).toBeGreaterThan(1.1);
  });

  it('penalizes Synergy when materials share no category', () => {
    const iron = materialMap.get('iron')!;
    const feather = materialMap.get('feather')!;
    const syn = calculateSynergy([iron, feather], 'main', []);
    expect(syn.noSharedCategoryPenalty).toBe(-0.2);
  });

  it('builds a Compound Alloy and applies Crude penalty in Crude Mixer', () => {
    const clean = buildCompoundAlloy(
      {
        id: 'alloy/test_clean',
        name: 'Clean Alloy',
        maker: 'metal_alloyer',
        subMaterialIds: ['crimson_steel', 'azure_electrum'],
      },
      materialMap
    );
    const crude = buildCompoundAlloy(
      {
        id: 'alloy/test_crude',
        name: 'Crude Alloy',
        maker: 'crude_mixer',
        subMaterialIds: ['crimson_steel', 'azure_electrum'],
      },
      materialMap
    );
    expect(clean).not.toBeNull();
    expect(crude).not.toBeNull();
    const cleanDur = clean!.parts.main.stats.durability[0].value;
    const crudeDur = crude!.parts.main.stats.durability[0].value;
    expect(crudeDur).toBeCloseTo(cleanDur * 0.8, 2);
  });

  it('computes armor durability multipliers and per-slot armor correctly', () => {
    const chestBuild: GearBuild = {
      id: 't-armor',
      name: 'Diamond Chestplate',
      gearTypeId: 'chestplate',
      parts: {
        main: [{ materialId: 'diamond', grade: 'NONE', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    const res = computeGearBuild(chestBuild, materialMap);
    expect(res.valid).toBe(true);
    // Diamond armor_durability = 33, chestplate multiplier = 16 -> 528
    expect(res.displayDurability).toBe(528);
    expect(res.displayArmor).toBeCloseTo(8, 1);
    expect(res.displayArmorToughness).toBeCloseTo(2, 1); // 8 / 4 = 2
  });

  it('computes Grader Gaussian probabilities summing to 1.0', () => {
    for (let tier = 0; tier <= 5; tier++) {
      const rows = computeGraderProbabilities(tier);
      expect(rows).toHaveLength(9);
      const sum = rows.reduce((acc, r) => acc + r.probability, 0);
      expect(sum).toBeCloseTo(1.0, 6);
      expect(rows[0].cumulativeAtLeast).toBeCloseTo(1.0, 6);
    }
    // Tier 3 (Glittery Dust) gives higher MAX chance than Tier 1 (Glowing Dust)
    const t1Max = computeGraderProbabilities(1).find((r) => r.grade === 'MAX')!.probability;
    const t3Max = computeGraderProbabilities(3).find((r) => r.grade === 'MAX')!.probability;
    expect(t3Max).toBeGreaterThan(t1Max);
  });

  it('computes Repair Kit efficiency accurately', () => {
    const build: GearBuild = {
      id: 't-rep',
      name: 'Diamond Pickaxe',
      gearTypeId: 'pickaxe',
      parts: {
        main: [{ materialId: 'diamond', grade: 'NONE', starcharged: 0 }],
        rod: [{ materialId: 'wood', grade: 'NONE', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    const res = computeGearBuild(build, materialMap);
    const azureKit = REPAIR_KIT_TIERS.find((k) => k.id === 'azure')!;
    const quick = computeRepairPerMaterial(materialMap.get('diamond')!, res, azureKit, 'quick');
    const anvil = computeRepairPerMaterial(materialMap.get('diamond')!, res, azureKit, 'anvil');
    expect(anvil.durabilityRestoredPerUnit).toBeGreaterThan(quick.durabilityRestoredPerUnit);
    expect(quick.unitsForFullRepair).toBeGreaterThan(0);
  });

  it('parses custom Silent Gear 1.21.1 JSON materials cleanly', () => {
    const sample = JSON.stringify({
      type: 'silentgear:simple',
      crafting: {
        categories: ['metal', 'endgame'],
        ingredient: { item: 'cataclysm:ignitium_ingot' },
      },
      display: {
        color: '#FFFF5500',
        name: { text: 'Ignitium' },
      },
      properties: {
        'silentgear:main': {
          durability: 3600,
          attack_damage: 9.0,
          harvest_speed: 14.0,
          armor: 24,
          'armor/chestplate': 9,
          traits: [{ trait: 'silentgear:flame_ward', level: 1, conditions: [] }],
        },
      },
    });
    const parsed = parseCustomMaterialJson(sample, 'ignitium');
    expect(parsed.error).toBeUndefined();
    expect(parsed.material?.name).toBe('Ignitium');
    expect(parsed.material?.color).toBe('#FF5500');
    expect(parsed.material?.parts.main.stats.durability[0].value).toBe(3600);
  });

  it('supports ProgTech and ATM10 modpack presets cleanly', () => {
    const progtech = PRESET_BY_ID.get('progtech')!;
    const ptMap = new Map(materialMap);
    for (const m of progtech.extraMaterials) ptMap.set(m.id, m);

    const ignitiumKatana: GearBuild = {
      id: 'pt-1',
      name: 'Ignitium Katana',
      gearTypeId: 'katana',
      parts: {
        main: [{ materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 }],
        rod: [{ materialId: 'blaze_rod', grade: 'NONE', starcharged: 0 }],
        coating: [{ materialId: 'progtech/ignitium', grade: 'NONE', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    const ptRes = computeGearBuild(ignitiumKatana, ptMap);
    expect(ptRes.valid).toBe(true);
    expect(ptRes.displayAttackDamage).toBeGreaterThan(20);
    expect(ptRes.traits.some((t) => t.traitId === 'flame_ward' && t.active)).toBe(true);

    const atm10 = PRESET_BY_ID.get('atm10')!;
    const atmMap = new Map(materialMap);
    for (const m of atm10.extraMaterials) atmMap.set(m.id, m);
    const atmTraits = new Map(atm10.extraTraits.map((t) => [t.id, t]));

    const unobChest: GearBuild = {
      id: 'atm-1',
      name: 'Unobtainium Chestplate',
      gearTypeId: 'chestplate',
      parts: {
        main: [{ materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    const atmRes = computeGearBuild(unobChest, atmMap, atmTraits);
    expect(atmRes.valid).toBe(true);
    expect(atmRes.displayArmor).toBeGreaterThan(30);
    expect(atmRes.traits.some((t) => t.traitId === 'advanced_flame_ward' && t.active)).toBe(true);
    // Helmet-only trait should be marked inactive on chestplate!
    expect(atmRes.traits.some((t) => t.traitId === 'advanced_aquatic' && !t.active)).toBe(true);
  });
});
