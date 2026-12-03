import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  FlaskConical,
  GitCompareArrows,
  Link2,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  Wrench,
  Crosshair,
  Gem,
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
  onCopyShareLink: () => void;
}

const CATEGORIES: { id: GearCategory; label: string; icon: typeof Sword }[] = [
  { id: 'melee', label: 'Melee', icon: Sword },
  { id: 'tool', label: 'Tools', icon: Wrench },
  { id: 'ranged', label: 'Ranged', icon: Crosshair },
  { id: 'armor', label: 'Armor', icon: Shield },
  { id: 'curio', label: 'Curios', icon: Gem },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
function toRoman(n: number): string {
  return ROMAN[n] ?? String(n);
}

function fmtNum(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-4) return Math.round(v).toLocaleString();
  return v.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function DeltaBadge({
  current,
  baseline,
  digits = 2,
  suffix = '',
}: {
  current: number;
  baseline: number | null;
  digits?: number;
  suffix?: string;
}) {
  if (baseline === null) return null;
  const diff = current - baseline;
  if (Math.abs(diff) < 0.005) return null;
  const pos = diff > 0;
  return (
    <span className={`stat-delta ${pos ? 'stat-delta-pos' : 'stat-delta-neg'}`}>
      {pos ? '+' : '−'}
      {fmtNum(Math.abs(diff), digits)}
      {suffix}
    </span>
  );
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

  // Keep category synced if gearType changes externally (e.g. Command Palette or URL)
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
          // Put custom alloys & pack materials near top, then sort by name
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

  // Quick starter builds contextual to active modpack preset
  const starterTemplates = useMemo(() => {
    const base: { label: string; build: GearBuild }[] = [
      {
        label: 'Crimson Steel Katana (S · ★2)',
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
        label: 'Tyrian Paxel (MAX · ★3)',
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
        label: 'Tyrian Chestplate (MAX · ★3)',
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
        label: 'ProgTech Ignitium Katana (MAX · ★3)',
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
        label: 'ATM10 Unobtainium Katana (MAX)',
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
    // Preserve current main/rod material if compatible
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

  const handleCopyLink = () => {
    onCopyShareLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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

  return (
    <section aria-labelledby="forge-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="forge-heading">Forge Simulator</h1>
          <p className="workspace-subtitle">
            Simulate Silent Gear 1.21.1 tools, weapons, armor, and curios with exact material
            grading, Starlight charging, alloys, upgrades, and trait condition checks.
          </p>
        </div>

        <div className="workspace-controls">
          <button type="button" className="btn" onClick={onOpenAlloyWorkbench}>
            <FlaskConical size={15} aria-hidden="true" />
            Alloy Workbench
          </button>

          <button
            type="button"
            className={`btn ${compareBuild ? 'btn-primary' : ''}`}
            onClick={() =>
              compareBuild ? onSetCompareBuild(null) : onSetCompareBuild(structuredClone(build))
            }
          >
            <GitCompareArrows size={15} aria-hidden="true" />
            {compareBuild ? 'Clear Compare' : 'Compare vs Current'}
          </button>

          <button type="button" className="btn" onClick={() => onSaveBuild(build)}>
            <Bookmark size={15} aria-hidden="true" />
            Save Build
          </button>

          <button type="button" className="btn" onClick={handleCopyLink}>
            {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
            {copied ? 'Link Copied' : 'Share Link'}
          </button>
        </div>
      </div>

      {/* Gear Type Selector Bar */}
      <div className="forge-gear-bar">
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

      {/* Starter Templates Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          marginBottom: 'var(--space-5)',
        }}
      >
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)', fontWeight: 500 }}>
          Quick load:
        </span>
        {starterTemplates.map((tpl) => (
          <button
            key={tpl.label}
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ border: '1px solid var(--border-subtle)' }}
            onClick={() => onChangeBuild(structuredClone(tpl.build))}
          >
            {tpl.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => onChangeBuild(createDefaultBuild(build.gearTypeId))}
          title="Reset parts to default"
        >
          <RotateCcw size={13} aria-hidden="true" /> Reset
        </button>
      </div>

      {/* Main 2-column Workbench + Live Readout */}
      <div className="forge-grid">
        {/* LEFT: Part Slots & Upgrades */}
        <div className="slot-list">
          {/* Batch Grade / Starlight convenience strip */}
          <div
            className="well"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
              <strong>{gearType.name}</strong> — {gearType.description}
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                Quick set all:
              </span>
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
                S · ★1
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => applyEnhancementToAll('MAX', 3)}
              >
                MAX · ★3
              </button>
            </div>
          </div>

          {activePartSlots.map((pt) => {
            const isRequired = gearType.requiredParts.includes(pt);
            const entries = build.parts[pt] ?? [];
            const pool = materialsForPart.get(pt) ?? [];
            const meta = PART_TYPE_LABELS[pt];
            const maxSlots = pt === 'main' ? Math.max(4, gearType.mainMaterialCount) : 4;

            return (
              <div key={pt} className="slot-section">
                <div className="slot-header">
                  <div>
                    <div className="slot-title-row">
                      <h2 style={{ fontSize: 'var(--text-base)' }}>{meta?.label ?? pt}</h2>
                      <span className={`chip ${isRequired ? 'chip-accent' : ''}`}>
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

                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    {entries.length < maxSlots && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => addMaterialToSlot(pt)}
                      >
                        <Plus size={13} aria-hidden="true" /> Mix material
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
                            className="swatch"
                            style={{
                              backgroundColor: mat?.color ?? '#94A3B8',
                              border: 0,
                              padding: 0,
                              cursor: 'pointer',
                            }}
                            title={mat ? `Inspect ${mat.name} in Materials Codex` : undefined}
                            aria-label={mat ? `Inspect ${mat.name}` : 'Material swatch'}
                            onClick={() => mat && onInspectMaterial(mat.id)}
                          />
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
                                  ? `★ ${m.name} (Alloy)`
                                  : m.source === 'custom'
                                    ? `◆ ${m.name}`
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
                              {g === 'NONE' ? 'No Grade' : `${g} (+${GRADE_BONUS_PERCENT[g]}%)`}
                            </option>
                          ))}
                        </select>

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
                              {tier === 0 ? '0' : `★${tier}`}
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
                          <span style={{ width: 30 }} aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Add Optional Parts */}
          {unaddedOptionalSlots.length > 0 && (
            <div className="slot-section">
              <div
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  marginBottom: 8,
                }}
              >
                Add optional upgrade parts
              </div>
              <div className="optional-bar" style={{ paddingTop: 0 }}>
                {unaddedOptionalSlots.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => addMaterialToSlot(pt)}
                  >
                    <Plus size={13} aria-hidden="true" />
                    {PART_TYPE_LABELS[pt]?.short ?? pt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Misc Upgrades */}
          {validUpgrades.length > 0 && (
            <div className="slot-section">
              <div
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  marginBottom: 8,
                }}
              >
                Misc Upgrades ({gearType.name})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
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
            <div className="slot-section">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <label
                  htmlFor="damage-ratio-slider"
                  style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}
                >
                  Simulated Tool Wear (scales Accelerate / Brittle / Mighty)
                </label>
                <span className="num" style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                  {Math.round((build.damageRatio ?? 0) * 100)}% damaged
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
        <aside className="forge-sticky" aria-label="Calculated gear statistics">
          <div className="panel">
            <div className="readout-head">
              <div
                className="gear-emblem"
                style={{
                  background: `linear-gradient(135deg, ${result.primaryColor} 50%, ${result.accentColor} 50%)`,
                }}
                aria-hidden="true"
              />
              <div className="readout-title-wrap">
                <input
                  type="text"
                  className="readout-name-input"
                  aria-label="Build name"
                  value={build.name}
                  onChange={(e) => onChangeBuild({ ...build, name: e.target.value })}
                />
                <div className="readout-meta">
                  <span>{gearType.name}</span>
                  {result.harvestTier && (
                    <span className="chip chip-info num">
                      Tier {result.harvestTier.levelHint} · {result.harvestTier.name.replace(/_/g, ' ')}
                    </span>
                  )}
                  <span className="chip num">Rarity {result.displayRarity}</span>
                </div>
              </div>
            </div>

            {compareResult && (
              <div
                className="well"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 'var(--space-4)',
                  fontSize: 'var(--text-xs)',
                }}
              >
                <span>
                  Comparing against baseline: <strong>{compareBuild?.name}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => onSetCompareBuild(structuredClone(build))}
                >
                  Update baseline
                </button>
              </div>
            )}

            {/* Tailored Stat Readout */}
            <div className="stat-rows">
              {gearType.category !== 'curio' && (
                <div className="stat-row">
                  <span className="stat-label">Durability</span>
                  <span className="stat-value-group">
                    <DeltaBadge
                      current={result.displayDurability}
                      baseline={compareResult?.displayDurability ?? null}
                      digits={0}
                    />
                    <span className="stat-value stat-value-primary">
                      {fmtNum(result.displayDurability, 0)}
                    </span>
                  </span>
                </div>
              )}

              {(gearType.category === 'melee' || gearType.category === 'tool') && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Attack Damage</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayAttackDamage}
                        baseline={compareResult?.displayAttackDamage ?? null}
                      />
                      <span className="stat-value stat-value-primary">
                        {fmtNum(result.displayAttackDamage, 2)}
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Attack Speed</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayAttackSpeed}
                        baseline={compareResult?.displayAttackSpeed ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayAttackSpeed, 2)}/s</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Sustained DPS</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayDps}
                        baseline={compareResult?.displayDps ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayDps, 2)}</span>
                    </span>
                  </div>
                </>
              )}

              {gearType.category === 'tool' && (
                <div className="stat-row">
                  <span className="stat-label">Harvest Speed</span>
                  <span className="stat-value-group">
                    <DeltaBadge
                      current={result.displayHarvestSpeed}
                      baseline={compareResult?.displayHarvestSpeed ?? null}
                    />
                    <span className="stat-value stat-value-primary">
                      {fmtNum(result.displayHarvestSpeed, 2)}
                    </span>
                  </span>
                </div>
              )}

              {gearType.category === 'ranged' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Ranged Damage</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayRangedDamage}
                        baseline={compareResult?.displayRangedDamage ?? null}
                      />
                      <span className="stat-value stat-value-primary">
                        {fmtNum(result.displayRangedDamage, 2)}×
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Draw Speed</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayDrawSpeed}
                        baseline={compareResult?.displayDrawSpeed ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayDrawSpeed, 2)}×</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Projectile Speed</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayProjectileSpeed}
                        baseline={compareResult?.displayProjectileSpeed ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayProjectileSpeed, 2)}×</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Accuracy</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayProjectileAccuracy * 100}
                        baseline={
                          compareResult ? compareResult.displayProjectileAccuracy * 100 : null
                        }
                        digits={0}
                        suffix="%"
                      />
                      <span className="stat-value">
                        {Math.round(result.displayProjectileAccuracy * 100)}%
                      </span>
                    </span>
                  </div>
                </>
              )}

              {gearType.category === 'armor' && gearType.id !== 'shield' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Armor Points</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayArmor}
                        baseline={compareResult?.displayArmor ?? null}
                      />
                      <span className="stat-value stat-value-primary">
                        {fmtNum(result.displayArmor, 2)}
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Armor Toughness</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayArmorToughness}
                        baseline={compareResult?.displayArmorToughness ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayArmorToughness, 2)}</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Knockback Resistance</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayKnockbackResistance}
                        baseline={compareResult?.displayKnockbackResistance ?? null}
                      />
                      <span className="stat-value">
                        {fmtNum(result.displayKnockbackResistance, 2)}
                      </span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Magic Armor</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayMagicArmor}
                        baseline={compareResult?.displayMagicArmor ?? null}
                      />
                      <span className="stat-value">{fmtNum(result.displayMagicArmor, 1)}</span>
                    </span>
                  </div>
                </>
              )}

              {gearType.category !== 'curio' && (
                <>
                  <div className="stat-row">
                    <span className="stat-label">Enchantability</span>
                    <span className="stat-value-group">
                      <DeltaBadge
                        current={result.displayEnchantmentValue}
                        baseline={compareResult?.displayEnchantmentValue ?? null}
                        digits={0}
                      />
                      <span className="stat-value">{result.displayEnchantmentValue}</span>
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Repair Efficiency</span>
                    <span className="stat-value-group">
                      <span className="stat-value">
                        {Math.round(result.displayRepairEfficiency * 100)}%
                      </span>
                    </span>
                  </div>
                </>
              )}

              {Math.abs(result.displayAttackReach) > 0.01 && (
                <div className="stat-row">
                  <span className="stat-label">Attack Reach</span>
                  <span className="stat-value">
                    {result.displayAttackReach > 0 ? '+' : ''}
                    {fmtNum(result.displayAttackReach, 2)} blk
                  </span>
                </div>
              )}

              {Math.abs(result.displayBlockReach) > 0.01 && (
                <div className="stat-row">
                  <span className="stat-label">Block Reach</span>
                  <span className="stat-value">
                    {result.displayBlockReach > 0 ? '+' : ''}
                    {fmtNum(result.displayBlockReach, 2)} blk
                  </span>
                </div>
              )}
            </div>

            {repairPreview && primaryMat && (
              <div
                className="well"
                style={{
                  marginTop: 'var(--space-4)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <strong>Azure Kit Repair ({primaryMat.name}):</strong>{' '}
                <span className="num">
                  {repairPreview.quick.unitsForFullRepair.toFixed(2)}
                </span>{' '}
                units quick ·{' '}
                <span className="num">
                  {repairPreview.anvil.unitsForFullRepair.toFixed(2)}
                </span>{' '}
                units in Anvil for 0→100%
              </div>
            )}
          </div>

          {/* Active & Inactive Traits */}
          <div className="panel panel-tight">
            <div className="panel-header" style={{ marginBottom: 'var(--space-3)' }}>
              <h3 className="panel-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={15} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
                Traits ({activeTraits.length} active
                {inactiveTraits.length > 0 ? `, ${inactiveTraits.length} inactive` : ''})
              </h3>
            </div>

            {result.traits.length === 0 ? (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                Current material combination grants no special traits.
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
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      From: {t.sources.join(', ')}
                    </span>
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
              <div className="panel-header" style={{ marginBottom: 'var(--space-3)' }}>
                <h3 className="panel-title">Saved Builds ({savedBuilds.length})</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {savedBuilds.map((sb) => (
                  <div
                    key={sb.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-recessed)',
                    }}
                  >
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{
                        border: 0,
                        padding: 0,
                        background: 'transparent',
                        textAlign: 'start',
                        flex: 1,
                        minWidth: 0,
                      }}
                      onClick={() => onChangeBuild(structuredClone(sb))}
                    >
                      <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--ink-primary)' }}>
                        {sb.name}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                        {GEAR_TYPE_BY_ID.get(sb.gearTypeId)?.name ?? sb.gearTypeId}
                      </div>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onSetCompareBuild(structuredClone(sb))}
                      title="Compare against this build"
                    >
                      Compare
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      aria-label={`Delete saved build ${sb.name}`}
                      onClick={() => onDeleteSavedBuild(sb.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
