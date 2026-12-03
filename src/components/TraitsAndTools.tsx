import { useDeferredValue, useMemo, useState } from 'react';
import {
  Dices,
  FlaskConical,
  Search,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  applyMaterialModifiers,
  calculateSynergy,
  computeGearBuild,
  computeGraderProbabilities,
  computeNumberProperty,
  computeRepairPerMaterial,
  createDefaultBuild,
  getMaterialChargingValue,
} from '../engine/calculator';
import {
  GEAR_TYPES,
  GRADER_CATALYSTS,
  PART_TYPE_LABELS,
  REPAIR_KIT_TIERS,
  STARLIGHT_TIERS,
  getStatDisplayLabel,
} from '../engine/data';
import { formatCompact, formatFixed, formatInt, formatPercent, formatSigned } from '../engine/format';
import type { MaterialDef, PartTypeId, StarlightTier, TraitDef } from '../engine/types';

export type ToolsSubTab = 'traits' | 'grader' | 'starlight' | 'repair';

interface TraitsAndToolsProps {
  subTab: ToolsSubTab;
  onSubTabChange: (tab: ToolsSubTab) => void;
  traits: TraitDef[];
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  selectedTraitId: string | null;
  onSelectTrait: (id: string | null) => void;
  onInspectMaterial: (materialId: string) => void;
}

const SUB_TABS: { id: ToolsSubTab; label: string; icon: typeof Sparkles }[] = [
  { id: 'traits', label: 'Traits', icon: Sparkles },
  { id: 'grader', label: 'Grader odds', icon: Dices },
  { id: 'starlight', label: 'Starlight', icon: Zap },
  { id: 'repair', label: 'Repair & synergy', icon: Wrench },
];

const STARLIGHT_PREVIEW_STATS = [
  'durability',
  'armor_durability',
  'attack_damage',
  'harvest_speed',
  'ranged_damage',
  'armor',
  'armor_toughness',
  'magic_armor',
  'enchantment_value',
];

export function TraitsAndTools({
  subTab,
  onSubTabChange,
  traits,
  materials,
  materialMap,
  selectedTraitId,
  onSelectTrait,
  onInspectMaterial,
}: TraitsAndToolsProps) {
  const [traitQuery, setTraitQuery] = useState('');
  const deferredTraitQuery = useDeferredValue(traitQuery);

  const [catalystTier, setCatalystTier] = useState(3);
  const [stdDev, setStdDev] = useState(1.5);

  const [starMatId, setStarMatId] = useState('crimson_steel');
  const [starTier, setStarTier] = useState<StarlightTier>(3);

  const [repairMatId, setRepairMatId] = useState('crimson_steel');
  const [repairGearId, setRepairGearId] = useState('pickaxe');
  const [synMatIds, setSynMatIds] = useState<string[]>([
    'crimson_steel',
    'azure_electrum',
    'tyrian_steel',
  ]);

  const traitSourcesMap = useMemo(() => {
    const map = new Map<
      string,
      { material: MaterialDef; partType: PartTypeId; level: number }[]
    >();
    for (const m of materials) {
      if (m.isVariant || m.source === 'alloy') continue;
      for (const [pt, pd] of Object.entries(m.parts)) {
        for (const tref of pd.traits) {
          if (!map.has(tref.trait)) map.set(tref.trait, []);
          map.get(tref.trait)!.push({
            material: m,
            partType: pt as PartTypeId,
            level: tref.level,
          });
        }
      }
    }
    return map;
  }, [materials]);

  const cleanTraitDesc = (desc: string) => {
    if (!desc || /todo|not tested/i.test(desc)) {
      return 'Defined in Silent Gear 1.21.1 trait registry (no base material uses it in this pack).';
    }
    return desc;
  };

  const filteredTraits = useMemo(() => {
    const q = deferredTraitQuery.trim().toLowerCase();
    return traits
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aHas = (traitSourcesMap.get(a.id)?.length ?? 0) > 0 ? 0 : 1;
        const bHas = (traitSourcesMap.get(b.id)?.length ?? 0) > 0 ? 0 : 1;
        if (aHas !== bHas) return aHas - bHas;
        return a.name.localeCompare(b.name);
      });
  }, [traits, deferredTraitQuery, traitSourcesMap]);

  const selectedTrait =
    (selectedTraitId ? traits.find((t) => t.id === selectedTraitId) : null) ??
    filteredTraits[0] ??
    null;

  // Grader probabilities & truthful scale denominator
  const graderRows = useMemo(
    () => computeGraderProbabilities(catalystTier, 3, stdDev),
    [catalystTier, stdDev]
  );
  const maxGraderProb = useMemo(
    () => Math.max(0.01, ...graderRows.map((r) => r.probability)),
    [graderRows]
  );

  // Starlight preview
  const nonVariantMainMats = useMemo(
    () =>
      materials
        .filter((m) => !m.isVariant && m.source !== 'alloy' && Boolean(m.parts.main))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [materials]
  );

  const starMat = materialMap.get(starMatId) ?? nonVariantMainMats[0];
  const starChargingVal = starMat ? getMaterialChargingValue(starMat) : 0;
  const starRarity = starMat
    ? computeNumberProperty('rarity', starMat.parts.main?.stats.rarity ?? [], true)
    : 20;
  const starWorkTicks = Math.round(5 * Math.max(5, Math.min(500, starRarity)));
  const starDrain = starTier > 0 ? 150 + 50 * starTier * starTier : 0;

  // Repair preview
  const repairMat = materialMap.get(repairMatId) ?? nonVariantMainMats[0];
  const repairGearRes = useMemo(() => {
    const b = createDefaultBuild(repairGearId);
    if (repairMat) {
      b.parts.main = [{ materialId: repairMat.id, grade: 'NONE', starcharged: 0 }];
    }
    return computeGearBuild(b, materialMap);
  }, [repairGearId, repairMat, materialMap]);

  // Synergy sandbox
  const synMaterials = useMemo(
    () => synMatIds.map((id) => materialMap.get(id)).filter((m): m is MaterialDef => Boolean(m)),
    [synMatIds, materialMap]
  );
  const synBreakdown = useMemo(() => calculateSynergy(synMaterials, 'main', []), [synMaterials]);

  const handleSubTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSubTabChange(SUB_TABS[(idx + 1) % SUB_TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSubTabChange(SUB_TABS[(idx - 1 + SUB_TABS.length) % SUB_TABS.length].id);
    }
  };

  return (
    <section aria-labelledby="tools-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="tools-heading">Traits &amp; Tools</h1>
          <p className="workspace-subtitle">
            Reverse trait lookup, Gaussian Material Grader odds, Starlight scaling, and Repair/Synergy calculators.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Trait and calculator views">
          {SUB_TABS.map(({ id, label, icon: Icon }, idx) => (
            <button
              key={id}
              id={`tools-tab-${id}`}
              type="button"
              role="tab"
              className="segmented-item"
              aria-selected={subTab === id}
              aria-controls="tools-tabpanel"
              tabIndex={subTab === id ? 0 : -1}
              onClick={() => onSubTabChange(id)}
              onKeyDown={(e) => handleSubTabKeyDown(e, idx)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{id === 'traits' ? `${label} (${traits.length})` : label}</span>
            </button>
          ))}
        </div>
      </div>

      <div id="tools-tabpanel" role="tabpanel" aria-labelledby={`tools-tab-${subTab}`}>
        {/* TAB 1: TRAITS INDEX */}
        {subTab === 'traits' && (
          <div>
            <div className="codex-toolbar">
              <div className="codex-search">
                <Search size={15} className="codex-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  enterKeyHint="search"
                  className="field-input"
                  placeholder="Search traits by name or effect (Malleable, Flame Ward, Bastion)…"
                  value={traitQuery}
                  onChange={(e) => setTraitQuery(e.target.value)}
                  aria-label="Search traits"
                />
              </div>
              <span className="num meta-text">{formatInt(filteredTraits.length)} traits</span>
            </div>

            <div className="traits-grid">
              <div className="trait-list-panel traits-pane-scroll">
                {filteredTraits.length === 0 ? (
                  <div className="empty-state">
                    <p>No traits match “{traitQuery}”.</p>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setTraitQuery('')}
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  filteredTraits.map((t) => {
                    const sourcesCount = traitSourcesMap.get(t.id)?.length ?? 0;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className="trait-row-btn"
                        data-selected={selectedTrait?.id === t.id}
                        onClick={() => onSelectTrait(t.id)}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                            {t.name}
                          </div>
                          <p className="secondary-text" style={{ marginTop: 2 }}>
                            {cleanTraitDesc(t.description)}
                          </p>
                        </div>
                        <div
                          className="stack-xs"
                          style={{ alignItems: 'flex-end', flexShrink: 0 }}
                        >
                          <span className="chip num">Max {t.maxLevel}</span>
                          <span className="meta-text num">
                            {sourcesCount} {sourcesCount === 1 ? 'source' : 'sources'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <aside aria-label="Trait details and material sources">
                {selectedTrait && (
                  <div className="panel panel-tight traits-pane-scroll stack-md">
                    <div className="row-between">
                      <h2 style={{ fontSize: 'var(--text-lg)' }}>{selectedTrait.name}</h2>
                      <span className="chip chip-neutral-strong num">
                        Max level {selectedTrait.maxLevel}
                      </span>
                    </div>

                    <p style={{ color: 'var(--ink-primary)', lineHeight: 1.55 }}>
                      {cleanTraitDesc(selectedTrait.description)}
                    </p>

                    {selectedTrait.extraInfo.length > 0 && (
                      <div className="well stack-xs">
                        {selectedTrait.extraInfo.map((line, i) => (
                          <div key={i} className="secondary-text">
                            {line}
                          </div>
                        ))}
                      </div>
                    )}

                    <div
                      className="stack-sm"
                      style={{
                        borderTop: '1px solid var(--border-subtle)',
                        paddingTop: 'var(--space-3)',
                      }}
                    >
                      <h3 style={{ fontSize: 'var(--text-sm)' }}>
                        Materials granting {selectedTrait.name}
                      </h3>
                      {(traitSourcesMap.get(selectedTrait.id) ?? []).length === 0 ? (
                        <p className="secondary-text">
                          Granted by a specialty upgrade, part, or modpack material rather than base
                          materials in this pack.
                        </p>
                      ) : (
                        <div className="stack-xs">
                          {(traitSourcesMap.get(selectedTrait.id) ?? [])
                            .sort((a, b) => b.level - a.level)
                            .map((src, idx) => (
                              <button
                                key={`${src.material.id}-${src.partType}-${idx}`}
                                type="button"
                                className="btn btn-sm"
                                style={{ justifyContent: 'space-between' }}
                                onClick={() => onInspectMaterial(src.material.id)}
                              >
                                <span className="row-wrap">
                                  <span
                                    className="swatch"
                                    style={{ backgroundColor: src.material.color }}
                                  />
                                  <span>{src.material.name}</span>
                                </span>
                                <span className="num meta-text">
                                  {PART_TYPE_LABELS[src.partType]?.short ?? src.partType} · Lv.
                                  {src.level}
                                </span>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* TAB 2: MATERIAL GRADER ODDS */}
        {subTab === 'grader' && (
          <div className="panel stack-lg">
            <div className="row-between" style={{ alignItems: 'flex-end' }}>
              <div>
                <h2 style={{ fontSize: 'var(--text-lg)' }}>Material Grader Probability Calculator</h2>
                <p className="secondary-text" style={{ marginTop: 4 }}>
                  Exact Gaussian curve from <code className="mono">MaterialGrade.java</code>.
                  Re-rolling never downgrades an existing grade.
                </p>
              </div>
              <div className="row-wrap">
                <label htmlFor="grader-stddev" className="meta-text">
                  Std dev (default 1.5)
                </label>
                <input
                  id="grader-stddev"
                  type="number"
                  inputMode="decimal"
                  step={0.1}
                  min={0.5}
                  max={4}
                  className="field-input num"
                  style={{ width: 88 }}
                  value={stdDev}
                  onChange={(e) => setStdDev(Math.max(0.1, Number(e.target.value) || 1.5))}
                />
              </div>
            </div>

            {/* Desktop pills / Mobile select so chart starts above the fold */}
            <div className="grader-catalyst-desktop" role="group" aria-label="Grader catalyst tier">
              {GRADER_CATALYSTS.map((c) => (
                <button
                  key={c.tier}
                  type="button"
                  className="gear-pill"
                  aria-pressed={catalystTier === c.tier}
                  onClick={() => setCatalystTier(c.tier)}
                >
                  {c.name} (median {c.median})
                </button>
              ))}
            </div>

            <div className="grader-catalyst-mobile">
              <label htmlFor="grader-catalyst-select" className="field-label">
                Catalyst tier
              </label>
              <select
                id="grader-catalyst-select"
                className="field-select"
                value={catalystTier}
                onChange={(e) => setCatalystTier(Number(e.target.value))}
              >
                {GRADER_CATALYSTS.map((c) => (
                  <option key={c.tier} value={c.tier}>
                    {c.name} (median {c.median})
                  </option>
                ))}
              </select>
            </div>

            <div className="bar-chart">
              <div className="bar-row meta-text" style={{ fontWeight: 600 }}>
                <span>Grade</span>
                <span>Single-roll probability (scaled to peak)</span>
                <span style={{ textAlign: 'end' }}>Exact %</span>
                <span className="bar-rolls" style={{ textAlign: 'end' }}>
                  Avg rolls ≥
                </span>
              </div>
              {graderRows.map((row) => {
                const ratio = row.probability <= 0.00005 ? 0 : row.probability / maxGraderProb;
                return (
                  <div key={row.grade} className="bar-row">
                    <span className="bar-grade-cell num">
                      <strong style={{ fontWeight: 600 }}>{row.grade}</strong>
                      <span className="meta-text">+{row.bonusPercent}%</span>
                    </span>
                    <div className="bar-track" aria-hidden="true">
                      <div
                        className="bar-fill"
                        style={{ transform: `scaleX(${Math.min(1, ratio)})` }}
                      />
                    </div>
                    <span className="num" style={{ textAlign: 'end' }}>
                      {formatPercent(row.probability, 2)}
                    </span>
                    <span
                      className="bar-rolls num secondary-text"
                      style={{ textAlign: 'end' }}
                      title={`Cumulative P(Grade >= ${row.grade}) = ${formatPercent(row.cumulativeAtLeast, 2)}`}
                    >
                      {row.expectedRolls > 9999 ? '>9,999' : `~${formatFixed(row.expectedRolls, 1)}×`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: STARLIGHT CHARGER PREVIEW */}
        {subTab === 'starlight' && (
          <div className="panel stack-lg">
            <div className="row-between">
              <div>
                <h2 style={{ fontSize: 'var(--text-lg)' }}>Starlight Charger Stat Simulator</h2>
                <p className="secondary-text" style={{ marginTop: 4 }}>
                  Exact <code className="mono">StarchargedMaterialModifier.java</code> stat scaling
                  for any material at Tier I, II, or III.
                </p>
              </div>
              <div className="segmented" role="group" aria-label="Starlight charge tier">
                {([1, 2, 3] as StarlightTier[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="segmented-item"
                    aria-pressed={starTier === t}
                    onClick={() => setStarTier(t)}
                  >
                    Tier {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="starlight-controls-row">
              <div>
                <label htmlFor="star-mat-select" className="field-label">
                  Material
                </label>
                <select
                  id="star-mat-select"
                  className="field-select"
                  value={starMat?.id ?? ''}
                  onChange={(e) => setStarMatId(e.target.value)}
                >
                  {nonVariantMainMats.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (charging {formatFixed(getMaterialChargingValue(m), 2)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="well row-wrap" style={{ gap: 'var(--space-5)' }}>
                <div>
                  <div className="meta-text">Charging value</div>
                  <div className="num" style={{ fontWeight: 600 }}>
                    {formatFixed(starChargingVal, 2)}
                  </div>
                </div>
                <div>
                  <div className="meta-text">Effective charge</div>
                  <div className="num" style={{ fontWeight: 600 }}>
                    {formatFixed(starTier * starChargingVal, 2)}
                  </div>
                </div>
                <div>
                  <div className="meta-text">Charge time / energy</div>
                  <div className="num" style={{ fontWeight: 600 }}>
                    {formatFixed(starWorkTicks / 20, 1)} s · {formatInt(starWorkTicks * starDrain)}{' '}
                    starlight
                  </div>
                </div>
              </div>
            </div>

            {starMat && (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Main property</th>
                      <th className="num-col">Base</th>
                      <th className="num-col">{STARLIGHT_TIERS[starTier].name}</th>
                      <th className="num-col">Gain</th>
                    </tr>
                  </thead>
                  <tbody>
                    {STARLIGHT_PREVIEW_STATS.map((sk) => {
                      const raw = starMat.parts.main?.stats[sk];
                      if (!raw || raw.length === 0) return null;
                      const baseVal = computeNumberProperty(sk, raw, true);
                      const chargedMods = applyMaterialModifiers(
                        sk,
                        raw,
                        'NONE',
                        starTier,
                        starChargingVal
                      );
                      const chargedVal = computeNumberProperty(sk, chargedMods, true);
                      const delta = chargedVal - baseVal;
                      const isIntStat =
                        sk === 'durability' ||
                        sk === 'armor_durability' ||
                        sk === 'enchantment_value';
                      const digits: 0 | 2 = isIntStat ? 0 : 2;
                      return (
                        <tr key={sk}>
                          <td>
                            <strong>{getStatDisplayLabel(sk)}</strong>
                          </td>
                          <td className="num num-col">{formatFixed(baseVal, digits)}</td>
                          <td className="num num-col" style={{ fontWeight: 600 }}>
                            {formatFixed(chargedVal, digits)}
                          </td>
                          <td className="num num-col">
                            <span className={delta > 0 ? 'stat-delta stat-delta-pos' : 'meta-text'}>
                              {delta > 0 ? formatSigned(delta, digits) : '0'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: REPAIR KIT & SYNERGY SANDBOX */}
        {subTab === 'repair' && (
          <div className="two-col-equal">
            {/* Repair Kit Calculator */}
            <div className="panel stack-md">
              <div>
                <h2 style={{ fontSize: 'var(--text-lg)' }}>Repair Kit Calculator</h2>
                <p className="secondary-text" style={{ marginTop: 4 }}>
                  Durability restored per stored material unit across all 5 kit tiers (Quick vs
                  Anvil +10% bonus).
                </p>
              </div>
              <div className="two-col">
                <div>
                  <label htmlFor="rep-mat" className="field-label">
                    Primary material
                  </label>
                  <select
                    id="rep-mat"
                    className="field-select"
                    value={repairMat?.id ?? ''}
                    onChange={(e) => setRepairMatId(e.target.value)}
                  >
                    {nonVariantMainMats.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rep-gear" className="field-label">
                    Gear type
                  </label>
                  <select
                    id="rep-gear"
                    className="field-select"
                    value={repairGearId}
                    onChange={(e) => setRepairGearId(e.target.value)}
                  >
                    {GEAR_TYPES.filter((g) => g.category !== 'curio').map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {repairMat && (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Repair kit</th>
                        <th className="num-col">Quick / unit</th>
                        <th className="num-col">Anvil / unit</th>
                        <th className="num-col">Full repairs / kit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {REPAIR_KIT_TIERS.map((kit) => {
                        const q = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'quick');
                        const a = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'anvil');
                        return (
                          <tr key={kit.id}>
                            <td>
                              <strong>{kit.name.replace(' Repair Kit', '')}</strong>
                            </td>
                            <td className="num num-col">+{formatInt(q.durabilityRestoredPerUnit)}</td>
                            <td className="num num-col">+{formatInt(a.durabilityRestoredPerUnit)}</td>
                            <td className="num num-col">
                              {formatCompact(q.fullRepairsPerFullKit, 1)}×
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Synergy Sandbox */}
            <div className="panel stack-md">
              <div className="row-between">
                <h2 className="row-wrap" style={{ fontSize: 'var(--text-lg)' }}>
                  <FlaskConical size={17} aria-hidden="true" />
                  <span>Synergy Sandbox</span>
                </h2>
                <span
                  className={`chip num ${
                    synBreakdown.synergy > 1
                      ? 'chip-positive'
                      : synBreakdown.synergy < 1
                        ? 'chip-negative'
                        : ''
                  }`}
                >
                  {formatPercent(synBreakdown.synergy, 0)} Synergy
                </span>
              </div>
              <p className="secondary-text">
                Test 2–4 alloy ingredients to optimize category overlap and minimize rarity spread
                before crafting in an Alloy Forge or Super Alloyer.
              </p>

              <div className="stack-sm">
                {synMatIds.map((id, idx) => (
                  <div key={idx} className="mat-select-wrap">
                    <span
                      className="swatch"
                      style={{
                        backgroundColor: materialMap.get(id)?.color ?? 'var(--swatch-fallback)',
                      }}
                    />
                    <select
                      className="field-select"
                      aria-label={`Synergy material ${idx + 1}`}
                      value={id}
                      onChange={(e) => {
                        const next = [...synMatIds];
                        next[idx] = e.target.value;
                        setSynMatIds(next);
                      }}
                    >
                      {nonVariantMainMats.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.categories.slice(0, 2).join(', ')})
                        </option>
                      ))}
                    </select>
                    {synMatIds.length > 2 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => setSynMatIds(synMatIds.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                {synMatIds.length < 4 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setSynMatIds([...synMatIds, 'blaze_gold'])}
                  >
                    + Add ingredient ({synMatIds.length} / 4)
                  </button>
                )}
              </div>

              <div className="stat-rows well">
                <div className="stat-row">
                  <span className="stat-label">Base ({synBreakdown.uniqueCount} unique)</span>
                  <span className="stat-value num">
                    {formatPercent(synBreakdown.baseSynergy, 1)}
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Shared category bonus</span>
                  <span className="stat-value num stat-delta-pos">
                    {formatSigned(synBreakdown.sharedCategoryBonus * 100, 1, '%')}
                  </span>
                </div>
                {synBreakdown.noSharedCategoryPenalty < 0 && (
                  <div className="stat-row">
                    <span className="stat-label">No shared category penalty</span>
                    <span className="stat-value num stat-delta-neg">
                      {formatSigned(synBreakdown.noSharedCategoryPenalty * 100, 1, '%')}
                    </span>
                  </div>
                )}
                <div className="stat-row">
                  <span className="stat-label">Rarity spread penalty</span>
                  <span className="stat-value num">
                    {formatSigned(synBreakdown.rarityPenalty * 100, 1, '%')}
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Final Synergy</span>
                  <span className="stat-value num" style={{ fontWeight: 600 }}>
                    {formatPercent(synBreakdown.synergy, 1)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
