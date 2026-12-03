import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Crosshair,
  FlaskConical,
  Gem,
  GitCompareArrows,
  Link2,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { ModpackPresetId } from '../data/presets';
import {
  computeGearBuild,
  computeRepairPerMaterial,
  createDefaultBuild,
} from '../engine/calculator';
import {
  GEAR_TYPE_BY_ID,
  GEAR_TYPES,
  GRADES,
  GRADE_BONUS_PERCENT,
  MISC_UPGRADE_PARTS,
  PART_TYPE_LABELS,
  REPAIR_KIT_TIERS,
  gearTypeMatches,
} from '../engine/data';
import {
  formatFixed,
  formatInt,
  formatPercent,
  formatSigned,
  getMainPartLabel,
  toRoman,
} from '../engine/format';
import type {
  GearBuild,
  GearCategory,
  MaterialDef,
  MaterialGrade,
  MaterialSlotEntry,
  PartTypeId,
  StarlightTier,
  TraitDef,
} from '../engine/types';
import { GearEmblem } from './GearEmblem';

interface ForgeSimulatorProps {
  build: GearBuild;
  onChangeBuild: (next: GearBuild) => void;
  compareBuild: GearBuild | null;
  onSetCompareBuild: (next: GearBuild | null) => void;
  savedBuilds: GearBuild[];
  onSaveBuild: (build: GearBuild) => void;
  onDeleteSavedBuild: (id: string) => void;
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  extraTraitMap: Map<string, TraitDef>;
  presetId: ModpackPresetId;
  onOpenAlloyWorkbench: () => void;
  onInspectTrait: (traitId: string) => void;
  onInspectMaterial: (materialId: string) => void;
  onCopyShareLink: (targetBuild?: GearBuild) => Promise<boolean>;
}

const CATEGORIES: { id: GearCategory; label: string; icon: typeof Sword }[] = [
  { id: 'melee', label: 'Melee', icon: Sword },
  { id: 'tool', label: 'Tools', icon: Wrench },
  { id: 'ranged', label: 'Ranged', icon: Crosshair },
  { id: 'armor', label: 'Armor', icon: Shield },
  { id: 'curio', label: 'Curios', icon: Gem },
];

function DeltaText({
  current,
  baseline,
  digits = 2,
  suffix = '',
}: {
  current: number;
  baseline: number | null;
  digits?: 0 | 1 | 2;
  suffix?: string;
}) {
  if (baseline === null) return null;
  const diff = current - baseline;
  if (Math.abs(diff) < 0.005) return null;
  const pos = diff > 0;
  return (
    <span className={`stat-delta ${pos ? 'stat-delta-pos' : 'stat-delta-neg'}`}>
      {formatSigned(diff, digits, suffix)}
    </span>
  );
}

interface LeadStat {
  label: string;
  value: string;
  unit?: string;
  current: number;
  baseline: number | null;
  digits: 0 | 1 | 2;
  suffix?: string;
}

export function ForgeSimulator({
  build,
  onChangeBuild,
  compareBuild,
  onSetCompareBuild,
  savedBuilds,
  onSaveBuild,
  onDeleteSavedBuild,
  materials,
  materialMap,
  extraTraitMap,
  presetId,
  onOpenAlloyWorkbench,
  onInspectTrait,
  onInspectMaterial,
  onCopyShareLink,
}: ForgeSimulatorProps) {
  const [copied, setCopied] = useState(false);

  const gearType = GEAR_TYPE_BY_ID.get(build.gearTypeId) ?? GEAR_TYPES[0];
  const [activeCategory, setActiveCategory] = useState<GearCategory>(gearType.category);

  const displayedCategory =
    GEAR_TYPES.some((g) => g.id === build.gearTypeId && g.category === activeCategory)
      ? activeCategory
      : gearType.category;

  const gearTypesInCategory = useMemo(
    () => GEAR_TYPES.filter((g) => g.category === displayedCategory),
    [displayedCategory]
  );

  const result = useMemo(
    () => computeGearBuild(build, materialMap, extraTraitMap),
    [build, materialMap, extraTraitMap]
  );

  const compareResult = useMemo(
    () => (compareBuild ? computeGearBuild(compareBuild, materialMap, extraTraitMap) : null),
    [compareBuild, materialMap, extraTraitMap]
  );

  const compareGearType = compareBuild ? GEAR_TYPE_BY_ID.get(compareBuild.gearTypeId) : null;
  const compareTypeMismatch = Boolean(
    compareGearType && compareGearType.category !== gearType.category
  );

  // Materials eligible per partType
  const materialsForPart = useMemo(() => {
    const cache = new Map<PartTypeId, MaterialDef[]>();
    const partTypes: PartTypeId[] = [...gearType.requiredParts, ...gearType.optionalParts];
    for (const pt of partTypes) {
      const list = materials
        .filter((m) => {
          if (m.isVariant) return false;
          if (!m.parts[pt]) return false;
          if (m.gearTypeBlacklist.some((bl) => gearTypeMatches(gearType.id, bl))) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const rank = (s: MaterialDef['source']) =>
            s === 'alloy' ? 0 : s === 'custom' ? 1 : s === 'core' ? 2 : 3;
          const r = rank(a.source) - rank(b.source);
          return r !== 0 ? r : a.name.localeCompare(b.name);
        });
      cache.set(pt, list);
    }
    return cache;
  }, [materials, gearType]);

  // Valid misc upgrades for this gear type
  const validUpgrades = useMemo(() => {
    return MISC_UPGRADE_PARTS.filter((u) => {
      if (!u.upgradeGearTypes) return true;
      const { matchParents, types } = u.upgradeGearTypes;
      return types.some((t) =>
        matchParents ? gearTypeMatches(gearType.id, t) : gearType.id === t
      );
    });
  }, [gearType.id]);

  // Quick starter builds contextual to active pack (no emoji/star glyphs)
  const starterTemplates = useMemo(() => {
    const base: { id: string; label: string; build: GearBuild }[] = [
      {
        id: 'tpl-crimson-katana',
        label: 'Crimson Steel Katana (S · SC II)',
        build: {
          id: 'tpl-crimson-katana',
          name: 'Crimson Steel Katana',
          gearTypeId: 'katana',
          parts: {
            main: [
              { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
              { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
              { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
            ],
            rod: [{ materialId: 'blaze_rod', grade: 'A', starcharged: 0 }],
            grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
            tip: [{ materialId: 'quartz', grade: 'S', starcharged: 0 }],
            coating: [{ materialId: 'netherite', grade: 'S', starcharged: 1 }],
          },
          miscUpgrades: [],
        },
      },
      {
        id: 'tpl-tyrian-paxel',
        label: 'Tyrian Paxel (MAX · SC III)',
        build: {
          id: 'tpl-tyrian-paxel',
          name: 'Tyrian Endgame Paxel',
          gearTypeId: 'paxel',
          parts: {
            main: [
              { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
              { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
              { materialId: 'azure_electrum', grade: 'MAX', starcharged: 3 },
            ],
            rod: [{ materialId: 'blaze_gold', grade: 'MAX', starcharged: 3 }],
            binding: [{ materialId: 'fluffy_string', grade: 'NONE', starcharged: 0 }],
            grip: [{ materialId: 'wool', grade: 'NONE', starcharged: 0 }],
            tip: [{ materialId: 'redstone', grade: 'MAX', starcharged: 0 }],
            coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
          },
          miscUpgrades: ['magnetic_upgrade'],
        },
      },
      {
        id: 'tpl-tyrian-chest',
        label: 'Tyrian Chestplate (MAX · SC III)',
        build: {
          id: 'tpl-tyrian-chest',
          name: 'Tyrian Bastion Chestplate',
          gearTypeId: 'chestplate',
          parts: {
            main: [
              { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
              { materialId: 'crimson_steel', grade: 'MAX', starcharged: 3 },
            ],
            lining: [{ materialId: 'fluffy_fabric', grade: 'NONE', starcharged: 0 }],
            coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
          },
          miscUpgrades: [],
        },
      },
    ];

    if (presetId === 'progtech') {
      base.unshift({
        id: 'tpl-progtech-ignitium',
        label: 'ProgTech Ignitium Katana (MAX · SC III)',
        build: {
          id: 'tpl-progtech-ignitium',
          name: 'ProgTech Ignitium Katana',
          gearTypeId: 'katana',
          parts: {
            main: [
              { materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 },
              { materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 },
              { materialId: 'progtech/cursium', grade: 'MAX', starcharged: 3 },
            ],
            rod: [{ materialId: 'blaze_rod', grade: 'MAX', starcharged: 0 }],
            grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
            tip: [{ materialId: 'progtech/ancient_metal', grade: 'MAX', starcharged: 0 }],
            coating: [{ materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 }],
          },
          miscUpgrades: [],
        },
      });
    }

    if (presetId === 'atm10') {
      base.unshift({
        id: 'tpl-atm10-unob',
        label: 'ATM10 Unobtainium Katana (MAX · SC III)',
        build: {
          id: 'tpl-atm10-unob',
          name: 'ATM10 Unobtainium Katana',
          gearTypeId: 'katana',
          parts: {
            main: [
              { materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 3 },
              { materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 3 },
              { materialId: 'atm10/vibranium', grade: 'MAX', starcharged: 3 },
            ],
            rod: [{ materialId: 'atm10/vibranium', grade: 'MAX', starcharged: 0 }],
            grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
            tip: [{ materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 0 }],
            coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
          },
          miscUpgrades: [],
        },
      });
    }

    return base;
  }, [presetId]);

  const selectGearType = (nextId: string) => {
    const nextGt = GEAR_TYPE_BY_ID.get(nextId);
    if (!nextGt) return;
    setActiveCategory(nextGt.category);
    const nextDefault = createDefaultBuild(nextId, `${nextGt.name} Build`);
    const curMain = build.parts.main?.[0];
    if (curMain && materialMap.get(curMain.materialId)?.parts.main) {
      nextDefault.parts.main = [curMain];
    }
    if (
      nextGt.requiredParts.includes('rod') &&
      build.parts.rod?.[0] &&
      materialMap.get(build.parts.rod[0].materialId)?.parts.rod
    ) {
      nextDefault.parts.rod = [build.parts.rod[0]];
    }
    onChangeBuild(nextDefault);
  };

  const updateSlotEntries = (pt: PartTypeId, nextEntries: MaterialSlotEntry[]) => {
    const nextParts = { ...build.parts };
    if (nextEntries.length === 0) {
      delete nextParts[pt];
    } else {
      nextParts[pt] = nextEntries;
    }
    onChangeBuild({ ...build, parts: nextParts });
  };

  const addMaterialToSlot = (pt: PartTypeId) => {
    const pool = materialsForPart.get(pt) ?? [];
    if (pool.length === 0) return;
    const current = build.parts[pt] ?? [];
    const fallbackId = current[current.length - 1]?.materialId ?? pool[0].id;
    updateSlotEntries(pt, [
      ...current,
      {
        materialId: fallbackId,
        grade: current[0]?.grade ?? 'NONE',
        starcharged: current[0]?.starcharged ?? 0,
      },
    ]);
  };

  const toggleMiscUpgrade = (upgId: string) => {
    const exists = build.miscUpgrades.includes(upgId);
    onChangeBuild({
      ...build,
      miscUpgrades: exists
        ? build.miscUpgrades.filter((x) => x !== upgId)
        : [...build.miscUpgrades, upgId],
    });
  };

  const applyEnhancementToAll = (grade: MaterialGrade, starcharged: StarlightTier) => {
    const nextParts: GearBuild['parts'] = {};
    for (const [pt, entries] of Object.entries(build.parts)) {
      if (!entries) continue;
      nextParts[pt as PartTypeId] = entries.map((e) => ({
        ...e,
        grade,
        starcharged,
      }));
    }
    onChangeBuild({ ...build, parts: nextParts });
  };

  const handleCopyLink = async () => {
    const ok = await onCopyShareLink();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const activePartSlots: PartTypeId[] = [
    ...gearType.requiredParts,
    ...gearType.optionalParts.filter((pt) => (build.parts[pt]?.length ?? 0) > 0),
  ];
  const unaddedOptionalSlots = gearType.optionalParts.filter(
    (pt) => (build.parts[pt]?.length ?? 0) === 0
  );

  // Repair summary for primary material in Azure Kit
  const primaryMatId = build.parts.main?.[0]?.materialId;
  const primaryMat = primaryMatId ? materialMap.get(primaryMatId) : undefined;
  const azureKit = REPAIR_KIT_TIERS[REPAIR_KIT_TIERS.length - 1];
  const repairPreview = useMemo(() => {
    if (!primaryMat || !result.valid || result.displayDurability <= 0) return null;
    return {
      quick: computeRepairPerMaterial(primaryMat, result, azureKit, 'quick'),
      anvil: computeRepairPerMaterial(primaryMat, result, azureKit, 'anvil'),
    };
  }, [primaryMat, result, azureKit]);

  const hasDamageScalingTrait = result.traits.some(
    (t) =>
      t.active &&
      t.effects.some(
        (e) =>
          e.type === 'silentgear:number_property_modifier' &&
          Object.values(
            (e.property_modifiers as Record<string, { multiply_damage_ratio?: boolean }>) ?? {}
          ).some((m) => m.multiply_damage_ratio)
      )
  );

  const activeTraits = result.traits.filter((t) => t.active);
  const inactiveTraits = result.traits.filter((t) => !t.active);

  // Lead stat strip tailored to the active gear category (screen's answer figures)
  const leadStats: LeadStat[] = useMemo(() => {
    if (gearType.category === 'tool') {
      return [
        {
          label: 'Harvest speed',
          value: formatFixed(result.displayHarvestSpeed, 1),
          current: result.displayHarvestSpeed,
          baseline: compareResult?.displayHarvestSpeed ?? null,
          digits: 1,
        },
        {
          label: 'Durability',
          value: formatInt(result.displayDurability),
          current: result.displayDurability,
          baseline: compareResult?.displayDurability ?? null,
          digits: 0,
        },
        {
          label: 'Attack damage',
          value: formatFixed(result.displayAttackDamage, 1),
          current: result.displayAttackDamage,
          baseline: compareResult?.displayAttackDamage ?? null,
          digits: 1,
        },
      ];
    }
    if (gearType.category === 'melee') {
      return [
        {
          label: 'Sustained DPS',
          value: formatFixed(result.displayDps, 1),
          current: result.displayDps,
          baseline: compareResult?.displayDps ?? null,
          digits: 1,
        },
        {
          label: 'Attack damage',
          value: formatFixed(result.displayAttackDamage, 1),
          current: result.displayAttackDamage,
          baseline: compareResult?.displayAttackDamage ?? null,
          digits: 1,
        },
        {
          label: 'Durability',
          value: formatInt(result.displayDurability),
          current: result.displayDurability,
          baseline: compareResult?.displayDurability ?? null,
          digits: 0,
        },
      ];
    }
    if (gearType.category === 'ranged') {
      return [
        {
          label: 'Ranged damage',
          value: formatFixed(result.displayRangedDamage, 2),
          unit: '×',
          current: result.displayRangedDamage,
          baseline: compareResult?.displayRangedDamage ?? null,
          digits: 2,
          suffix: '×',
        },
        {
          label: 'Draw speed',
          value: formatFixed(result.displayDrawSpeed, 2),
          unit: '×',
          current: result.displayDrawSpeed,
          baseline: compareResult?.displayDrawSpeed ?? null,
          digits: 2,
          suffix: '×',
        },
        {
          label: 'Durability',
          value: formatInt(result.displayDurability),
          current: result.displayDurability,
          baseline: compareResult?.displayDurability ?? null,
          digits: 0,
        },
      ];
    }
    if (gearType.category === 'armor' && gearType.id !== 'shield') {
      return [
        {
          label: 'Armor',
          value: formatFixed(result.displayArmor, 1),
          current: result.displayArmor,
          baseline: compareResult?.displayArmor ?? null,
          digits: 1,
        },
        {
          label: 'Toughness',
          value: formatFixed(result.displayArmorToughness, 1),
          current: result.displayArmorToughness,
          baseline: compareResult?.displayArmorToughness ?? null,
          digits: 1,
        },
        {
          label: 'Durability',
          value: formatInt(result.displayDurability),
          current: result.displayDurability,
          baseline: compareResult?.displayDurability ?? null,
          digits: 0,
        },
      ];
    }
    if (gearType.id === 'shield') {
      return [
        {
          label: 'Durability',
          value: formatInt(result.displayDurability),
          current: result.displayDurability,
          baseline: compareResult?.displayDurability ?? null,
          digits: 0,
        },
        {
          label: 'Enchantability',
          value: formatInt(result.displayEnchantmentValue),
          current: result.displayEnchantmentValue,
          baseline: compareResult?.displayEnchantmentValue ?? null,
          digits: 0,
        },
        {
          label: 'Repair eff.',
          value: formatPercent(result.displayRepairEfficiency, 0),
          current: result.displayRepairEfficiency * 100,
          baseline: compareResult ? compareResult.displayRepairEfficiency * 100 : null,
          digits: 0,
          suffix: '%',
        },
      ];
    }
    return [
      {
        label: 'Active traits',
        value: formatInt(activeTraits.length),
        current: activeTraits.length,
        baseline: compareResult
          ? compareResult.traits.filter((t) => t.active).length
          : null,
        digits: 0,
      },
      {
        label: 'Rarity',
        value: formatInt(result.displayRarity),
        current: result.displayRarity,
        baseline: compareResult?.displayRarity ?? null,
        digits: 0,
      },
      {
        label: 'Part slots',
        value: formatInt(activePartSlots.length),
        current: activePartSlots.length,
        baseline: null,
        digits: 0,
      },
    ];
  }, [gearType.category, gearType.id, result, compareResult, activeTraits.length, activePartSlots.length]);

  const scrollToReadout = () => {
    document.getElementById('forge-readout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section aria-labelledby="forge-heading" className="forge-workspace-has-dock">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="forge-heading">Forge Simulator</h1>
          <p className="workspace-subtitle">
            {gearType.name} workbench: {gearType.description}
          </p>
        </div>

        <div className="workspace-controls">
          <button type="button" className="btn" onClick={onOpenAlloyWorkbench}>
            <FlaskConical size={15} aria-hidden="true" />
            Alloy workbench
          </button>

          <button
            type="button"
            className={`btn ${compareBuild ? 'btn-toggled' : ''}`}
            aria-pressed={Boolean(compareBuild)}
            onClick={() =>
              compareBuild ? onSetCompareBuild(null) : onSetCompareBuild(structuredClone(build))
            }
          >
            <GitCompareArrows size={15} aria-hidden="true" />
            {compareBuild ? 'Stop compare' : 'Compare'}
          </button>

          <button type="button" className="btn" onClick={handleCopyLink}>
            {copied ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Link2 size={15} aria-hidden="true" />
            )}
            {copied ? 'Link copied' : 'Share link'}
          </button>

          <button type="button" className="btn btn-primary" onClick={() => onSaveBuild(build)}>
            <Bookmark size={15} aria-hidden="true" />
            Save build
          </button>
        </div>
      </div>

      {/* Gear Type Selector Strip (Desktop pills / Mobile compact selects) */}
      <div className="forge-selector-strip">
        <div className="forge-gear-bar desktop-gear-picker">
          <div className="segmented" role="group" aria-label="Gear categories">
            {CATEGORIES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className="segmented-item"
                aria-pressed={displayedCategory === id}
                onClick={() => {
                  setActiveCategory(id);
                  const first = GEAR_TYPES.find((g) => g.category === id);
                  if (first && first.id !== build.gearTypeId) {
                    selectGearType(first.id);
                  }
                }}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="gear-pill-row" role="group" aria-label="Gear types">
            {gearTypesInCategory.map((g) => (
              <button
                key={g.id}
                type="button"
                className="gear-pill"
                aria-pressed={build.gearTypeId === g.id}
                onClick={() => selectGearType(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <div className="forge-mobile-picker">
          <select
            className="field-select"
            aria-label="Gear category"
            value={displayedCategory}
            onChange={(e) => {
              const nextCat = e.target.value as GearCategory;
              setActiveCategory(nextCat);
              const first = GEAR_TYPES.find((g) => g.category === nextCat);
              if (first) selectGearType(first.id);
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            className="field-select"
            aria-label="Gear type"
            value={build.gearTypeId}
            onChange={(e) => selectGearType(e.target.value)}
          >
            {gearTypesInCategory.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Unified Compact Utility Bar: Preset Builds + Batch Grade/Starlight + Reset */}
      <div className="forge-utility-bar">
        <div className="row-wrap">
          <label htmlFor="starter-template-select" className="meta-text">
            Example build
          </label>
          <select
            id="starter-template-select"
            className="field-select"
            style={{ width: 'auto', minHeight: 32, maxWidth: 250 }}
            value=""
            onChange={(e) => {
              const found = starterTemplates.find((t) => t.id === e.target.value);
              if (found) onChangeBuild(structuredClone(found.build));
            }}
          >
            <option value="">Load example…</option>
            {starterTemplates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label}
              </option>
            ))}
          </select>
        </div>

        <div className="row-wrap">
          <span className="meta-text">Set all slots</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => applyEnhancementToAll('NONE', 0)}
          >
            Base
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => applyEnhancementToAll('S', 1)}
          >
            Grade S · SC I
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => applyEnhancementToAll('MAX', 3)}
          >
            MAX · SC III
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onChangeBuild(createDefaultBuild(build.gearTypeId))}
            title="Reset parts to default"
          >
            <RotateCcw size={14} aria-hidden="true" /> Reset
          </button>
        </div>
      </div>

      {/* Main 2-column Workbench + Live Readout */}
      <div className="forge-grid">
        {/* LEFT: Flattened Part Slots & Upgrades */}
        <div className="slot-list">
          {activePartSlots.map((pt) => {
            const isRequired = gearType.requiredParts.includes(pt);
            const entries = build.parts[pt] ?? [];
            const pool = materialsForPart.get(pt) ?? [];
            const meta = PART_TYPE_LABELS[pt];
            const maxSlots = pt === 'main' ? Math.max(4, gearType.mainMaterialCount) : 4;
            const slotHeading =
              pt === 'main'
                ? getMainPartLabel(gearType.id, gearType.category, gearType.name)
                : (meta?.label ?? pt);

            return (
              <div key={pt} className="slot-section">
                <div className="slot-header">
                  <div>
                    <div className="slot-title-row">
                      <h2 className="slot-title">{slotHeading}</h2>
                      <span className={`chip ${isRequired ? 'chip-neutral-strong' : ''}`}>
                        {isRequired ? 'Required' : 'Optional'}
                      </span>
                      {pt === 'main' && (
                        <span className="chip num">
                          Blueprint uses {gearType.mainMaterialCount}
                        </span>
                      )}
                    </div>
                    <p className="slot-desc">{meta?.description}</p>
                  </div>

                  <div className="row-wrap">
                    {entries.length < maxSlots && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => addMaterialToSlot(pt)}
                      >
                        <Plus size={14} aria-hidden="true" /> Mix material
                      </button>
                    )}
                    {!isRequired && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => updateSlotEntries(pt, [])}
                      >
                        Remove slot
                      </button>
                    )}
                  </div>
                </div>

                <div className="slot-entries">
                  {entries.map((entry, idx) => {
                    const mat = materialMap.get(entry.materialId);
                    return (
                      <div key={idx} className="material-entry-row">
                        <div className="mat-select-wrap">
                          <button
                            type="button"
                            className="swatch-btn"
                            title={mat ? `Inspect ${mat.name} in Materials` : undefined}
                            aria-label={mat ? `Inspect ${mat.name}` : 'Inspect material'}
                            onClick={() => mat && onInspectMaterial(mat.id)}
                          >
                            <span
                              className="swatch"
                              style={{
                                backgroundColor: mat?.color ?? 'var(--swatch-fallback)',
                              }}
                            />
                          </button>
                          <select
                            className="field-select"
                            aria-label={`${meta?.short ?? pt} material ${idx + 1}`}
                            value={entry.materialId}
                            onChange={(e) => {
                              const next = [...entries];
                              next[idx] = { ...entry, materialId: e.target.value };
                              updateSlotEntries(pt, next);
                            }}
                          >
                            {pool.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.source === 'alloy'
                                  ? `[Alloy] ${m.name}`
                                  : m.source === 'custom'
                                    ? `[Pack] ${m.name}`
                                    : m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <select
                          className="field-select num"
                          aria-label={`${meta?.short ?? pt} material ${idx + 1} grade`}
                          value={entry.grade}
                          onChange={(e) => {
                            const next = [...entries];
                            next[idx] = {
                              ...entry,
                              grade: e.target.value as MaterialGrade,
                            };
                            updateSlotEntries(pt, next);
                          }}
                        >
                          {GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g === 'NONE' ? 'No grade' : `${g} (+${GRADE_BONUS_PERCENT[g]}%)`}
                            </option>
                          ))}
                        </select>

                        <div className="material-entry-controls">
                          <div
                            className="starlight-group"
                            role="group"
                            aria-label={`${meta?.short ?? pt} material ${idx + 1} starlight tier`}
                          >
                            {([0, 1, 2, 3] as StarlightTier[]).map((tier) => (
                              <button
                                key={tier}
                                type="button"
                                className="starlight-btn"
                                data-tier={tier}
                                aria-pressed={entry.starcharged === tier}
                                onClick={() => {
                                  const next = [...entries];
                                  next[idx] = { ...entry, starcharged: tier };
                                  updateSlotEntries(pt, next);
                                }}
                                title={
                                  tier === 0
                                    ? 'Uncharged'
                                    : `Starcharged ${toRoman(tier)}`
                                }
                              >
                                {tier === 0 ? '0' : toRoman(tier)}
                              </button>
                            ))}
                          </div>

                          {entries.length > 1 || !isRequired ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              aria-label={`Remove ${meta?.short ?? pt} material ${idx + 1}`}
                              onClick={() =>
                                updateSlotEntries(
                                  pt,
                                  entries.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          ) : (
                            <span style={{ width: 32, flexShrink: 0 }} aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Add Optional Parts */}
          {unaddedOptionalSlots.length > 0 && (
            <div className="slot-section stack-sm">
              <div className="meta-text" style={{ fontWeight: 600 }}>
                Add optional upgrade parts
              </div>
              <div className="optional-bar">
                {unaddedOptionalSlots.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => addMaterialToSlot(pt)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    {PART_TYPE_LABELS[pt]?.short ?? pt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Misc Upgrades */}
          {validUpgrades.length > 0 && (
            <div className="slot-section stack-sm">
              <div className="meta-text" style={{ fontWeight: 600 }}>
                Misc upgrades ({gearType.name})
              </div>
              <div className="row-wrap" style={{ gap: 'var(--space-4)' }}>
                {validUpgrades.map((u) => (
                  <label key={u.id} className="check-row">
                    <input
                      type="checkbox"
                      checked={build.miscUpgrades.includes(u.id)}
                      onChange={() => toggleMiscUpgrade(u.id)}
                    />
                    <span>{u.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Wear / Damage Ratio Simulator when damage-scaling traits are active */}
          {hasDamageScalingTrait && (
            <div className="slot-section stack-sm">
              <div className="row-between">
                <label htmlFor="damage-ratio-slider" className="field-label" style={{ marginBottom: 0 }}>
                  Simulated tool wear (scales Accelerate, Brittle, Mighty)
                </label>
                <span className="num" style={{ fontWeight: 600 }}>
                  {formatInt((build.damageRatio ?? 0) * 100)}% damaged
                </span>
              </div>
              <input
                id="damage-ratio-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round((build.damageRatio ?? 0) * 100)}
                onChange={(e) =>
                  onChangeBuild({ ...build, damageRatio: Number(e.target.value) / 100 })
                }
                style={{ width: '100%', accentColor: 'var(--color-accent)' }}
              />
            </div>
          )}
        </div>

        {/* RIGHT: Sticky Live Gear Readout */}
        <aside id="forge-readout" className="forge-sticky" aria-label="Calculated gear statistics">
          <div className="panel">
            <div className="readout-head">
              <GearEmblem
                gearTypeId={gearType.id}
                category={gearType.category}
                build={build}
                materialMap={materialMap}
              />
              <div className="readout-title-wrap">
                <input
                  type="text"
                  enterKeyHint="done"
                  className="readout-name-input"
                  aria-label="Build name"
                  value={build.name}
                  onChange={(e) => onChangeBuild({ ...build, name: e.target.value })}
                />
                <div className="readout-meta">
                  <span>{gearType.name}</span>
                  {result.harvestTier && (
                    <span className="chip chip-info num">
                      Tier {result.harvestTier.levelHint} ·{' '}
                      {result.harvestTier.name.replace(/_/g, ' ')}
                    </span>
                  )}
                  <span className="chip num">Rarity {formatInt(result.displayRarity)}</span>
                </div>
              </div>
            </div>

            {compareResult && (
              <div className="well stack-xs" style={{ marginBottom: 'var(--space-4)' }}>
                <div className="row-between">
                  <span className="meta-text">
                    Baseline: <strong style={{ color: 'var(--ink-primary)' }}>{compareBuild?.name}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => onSetCompareBuild(structuredClone(build))}
                  >
                    Update baseline
                  </button>
                </div>
                {compareTypeMismatch && compareGearType && (
                  <span className="chip chip-warning" style={{ alignSelf: 'flex-start' }}>
                    Comparing {gearType.name} against {compareGearType.name}
                  </span>
                )}
              </div>
            )}

            {/* Lead Stat Strip (screen's answer figures) */}
            <div className="lead-stat-strip">
              {leadStats.map((item) => (
                <div key={item.label} className="lead-stat-cell">
                  <span className="lead-stat-label">{item.label}</span>
                  <span className="lead-stat-val">
                    {item.value}
                    {item.unit && <span className="lead-stat-unit">{item.unit}</span>}
                  </span>
                  <DeltaText
                    current={item.current}
                    baseline={item.baseline}
                    digits={item.digits}
                    suffix={item.suffix}
                  />
                </div>
              ))}
            </div>

            {/* Secondary Stat Ledger */}
            <div className="stat-rows">
              {(gearType.category === 'melee' || gearType.category === 'tool') && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Attack speed</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayAttackSpeed}
                        baseline={compareResult?.displayAttackSpeed ?? null}
                        digits={2}
                      />
                      <span className="stat-value">
                        {formatFixed(result.displayAttackSpeed, 2)}/s
                      </span>
                    </span>
                  </div>
                  {gearType.category === 'tool' && (
                    <div className="stat-row">
                      <span className="stat-label">Sustained DPS</span>
                      <span className="stat-value-group">
                        <DeltaText
                          current={result.displayDps}
                          baseline={compareResult?.displayDps ?? null}
                          digits={2}
                        />
                        <span className="stat-value">{formatFixed(result.displayDps, 2)}</span>
                      </span>
                    </div>
                  )}
                </>
              )}

              {gearType.category === 'ranged' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Projectile speed</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayProjectileSpeed}
                        baseline={compareResult?.displayProjectileSpeed ?? null}
                        digits={2}
                      />
                      <span className="stat-value">
                        {formatFixed(result.displayProjectileSpeed, 2)}×
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Accuracy</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayProjectileAccuracy * 100}
                        baseline={
                          compareResult ? compareResult.displayProjectileAccuracy * 100 : null
                        }
                        digits={0}
                        suffix="%"
                      />
                      <span className="stat-value">
                        {formatPercent(result.displayProjectileAccuracy, 0)}
                      </span>
                    </span>
                  </div>
                </>
              )}

              {gearType.category === 'armor' && gearType.id !== 'shield' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Knockback resistance</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayKnockbackResistance}
                        baseline={compareResult?.displayKnockbackResistance ?? null}
                        digits={2}
                      />
                      <span className="stat-value">
                        {formatFixed(result.displayKnockbackResistance, 2)}
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Magic armor</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayMagicArmor}
                        baseline={compareResult?.displayMagicArmor ?? null}
                        digits={1}
                      />
                      <span className="stat-value">
                        {formatFixed(result.displayMagicArmor, 1)}
                      </span>
                    </span>
                  </div>
                </>
              )}

              {gearType.category !== 'curio' && gearType.id !== 'shield' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Enchantability</span>
                    <span className="stat-value-group">
                      <DeltaText
                        current={result.displayEnchantmentValue}
                        baseline={compareResult?.displayEnchantmentValue ?? null}
                        digits={0}
                      />
                      <span className="stat-value">{formatInt(result.displayEnchantmentValue)}</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Repair efficiency</span>
                    <span className="stat-value-group">
                      <span className="stat-value">
                        {formatPercent(result.displayRepairEfficiency, 0)}
                      </span>
                    </span>
                  </div>
                </>
              )}

              {Math.abs(result.displayAttackReach) > 0.01 && (
                <div className="stat-row">
                  <span className="stat-label">Attack reach</span>
                  <span className="stat-value">
                    {formatSigned(result.displayAttackReach, 2, ' blk')}
                  </span>
                </div>
              )}

              {Math.abs(result.displayBlockReach) > 0.01 && (
                <div className="stat-row">
                  <span className="stat-label">Block reach</span>
                  <span className="stat-value">
                    {formatSigned(result.displayBlockReach, 2, ' blk')}
                  </span>
                </div>
              )}
            </div>

            {repairPreview && primaryMat && (
              <div
                className="meta-text"
                style={{
                  marginTop: 'var(--space-3)',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <strong style={{ color: 'var(--ink-secondary)' }}>
                  Azure Repair Kit ({primaryMat.name}):
                </strong>{' '}
                <span className="num">{formatFixed(repairPreview.quick.unitsForFullRepair, 2)}</span>{' '}
                units quick ·{' '}
                <span className="num">{formatFixed(repairPreview.anvil.unitsForFullRepair, 2)}</span>{' '}
                units in Anvil (0 to 100%)
              </div>
            )}
          </div>

          {/* Active & Inactive Traits */}
          <div className="panel panel-tight">
            <div className="panel-header" style={{ marginBottom: 'var(--space-3)' }}>
              <h3 className="panel-title row-wrap">
                <Sparkles size={15} aria-hidden="true" />
                <span>
                  Traits ({activeTraits.length} active
                  {inactiveTraits.length > 0 ? `, ${inactiveTraits.length} inactive` : ''})
                </span>
              </h3>
            </div>

            {result.traits.length === 0 ? (
              <p className="secondary-text">
                No traits granted by this material mix. Add a Tip, Grip, or alloyed Main material to
                layer traits.
              </p>
            ) : (
              <div className="trait-stack">
                {activeTraits.map((t) => (
                  <div key={t.traitId} className="trait-item">
                    <div className="trait-item-top">
                      <button
                        type="button"
                        className="trait-name-btn"
                        onClick={() => onInspectTrait(t.traitId)}
                      >
                        {t.name} {toRoman(t.level)}
                      </button>
                      <span className="chip num">Max {toRoman(t.maxLevel)}</span>
                    </div>
                    <p className="trait-desc">{t.description}</p>
                    <span className="meta-text">From: {t.sources.join(', ')}</span>
                  </div>
                ))}

                {inactiveTraits.map((t) => (
                  <div key={t.traitId} className="trait-item trait-item-inactive">
                    <div className="trait-item-top">
                      <button
                        type="button"
                        className="trait-name-btn"
                        onClick={() => onInspectTrait(t.traitId)}
                      >
                        {t.name} {toRoman(t.level)}
                      </button>
                      <span className="chip chip-warning">Condition unmet</span>
                    </div>
                    <p className="trait-reason">{t.inactiveReasons.join(' · ')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Builds */}
          {savedBuilds.length > 0 && (
            <div className="panel panel-tight">
              <div className="panel-header" style={{ marginBottom: 'var(--space-2)' }}>
                <h3 className="panel-title">Saved builds ({savedBuilds.length})</h3>
              </div>
              <div className="stat-rows">
                {savedBuilds.map((sb) => (
                  <div key={sb.id} className="stat-row">
                    <button
                      type="button"
                      className="row-select-btn"
                      style={{ flex: 1, minWidth: 0, flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}
                      onClick={() => onChangeBuild(structuredClone(sb))}
                    >
                      <span className="mat-name">{sb.name}</span>
                      <span className="mat-sub">
                        {GEAR_TYPE_BY_ID.get(sb.gearTypeId)?.name ?? sb.gearTypeId}
                      </span>
                    </button>
                    <div className="row-wrap" style={{ flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onSetCompareBuild(structuredClone(sb))}
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label={`Copy shareable link for ${sb.name}`}
                        title="Copy shareable link"
                        onClick={() => void onCopyShareLink(sb)}
                      >
                        <Link2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label={`Remove saved build ${sb.name}`}
                        onClick={() => onDeleteSavedBuild(sb.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile / Tablet Sticky Live-Stat Dock */}
      <div className="mobile-readout-dock" aria-label="Live gear summary">
        <div className="dock-metrics">
          <GearEmblem
            gearTypeId={gearType.id}
            category={gearType.category}
            build={build}
            materialMap={materialMap}
            size="sm"
          />
          {leadStats.slice(0, 2).map((item) => (
            <div key={item.label} className="dock-metric-item">
              <span className="dock-metric-label">{item.label}</span>
              <span className="dock-metric-val">
                {item.value}
                {item.unit ?? ''}
              </span>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-sm" onClick={scrollToReadout}>
          Stats <ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
