import { useMemo, useState } from 'react';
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
  // Trait search
  const [traitQuery, setTraitQuery] = useState('');

  // Grader calculator state
  const [catalystTier, setCatalystTier] = useState(3);
  const [stdDev, setStdDev] = useState(1.5);

  // Starlight calculator state
  const [starMatId, setStarMatId] = useState('crimson_steel');
  const [starTier, setStarTier] = useState<StarlightTier>(3);

  // Repair & Synergy sandbox state
  const [repairMatId, setRepairMatId] = useState('crimson_steel');
  const [repairGearId, setRepairGearId] = useState('pickaxe');
  const [synMatIds, setSynMatIds] = useState<string[]>([
    'crimson_steel',
    'azure_electrum',
    'tyrian_steel',
  ]);

  // Reverse lookup: traitId -> list of { material, partType, level }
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
    const q = traitQuery.trim().toLowerCase();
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
  }, [traits, traitQuery, traitSourcesMap]);

  const selectedTrait =
    (selectedTraitId ? traits.find((t) => t.id === selectedTraitId) : null) ??
    filteredTraits[0] ??
    null;

  // Grader probabilities
  const graderRows = useMemo(
    () => computeGraderProbabilities(catalystTier, 3, stdDev),
    [catalystTier, stdDev]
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

  return (
    <section aria-labelledby="tools-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="tools-heading">Traits &amp; Calculators</h1>
          <p className="workspace-subtitle">
            Browse every Silent Gear trait with reverse material lookup, calculate exact Material
            Grader odds, preview Starlight Charge gains, and test Repair Kits and Synergy.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Trait and calculator views">
          <button
            type="button"
            role="tab"
            className="segmented-item"
            aria-selected={subTab === 'traits'}
            onClick={() => onSubTabChange('traits')}
          >
            <Sparkles size={14} aria-hidden="true" />
            Traits ({traits.length})
          </button>
          <button
            type="button"
            role="tab"
            className="segmented-item"
            aria-selected={subTab === 'grader'}
            onClick={() => onSubTabChange('grader')}
          >
            <Dices size={14} aria-hidden="true" />
            Grader Odds
          </button>
          <button
            type="button"
            role="tab"
            className="segmented-item"
            aria-selected={subTab === 'starlight'}
            onClick={() => onSubTabChange('starlight')}
          >
            <Zap size={14} aria-hidden="true" />
            Starlight
          </button>
          <button
            type="button"
            role="tab"
            className="segmented-item"
            aria-selected={subTab === 'repair'}
            onClick={() => onSubTabChange('repair')}
          >
            <Wrench size={14} aria-hidden="true" />
            Repair &amp; Synergy
          </button>
        </div>
      </div>

      {/* TAB 1: TRAITS INDEX */}
      {subTab === 'traits' && (
        <div>
          <div className="codex-toolbar">
            <div className="codex-search">
              <Search size={15} className="codex-search-icon" aria-hidden="true" />
              <input
                type="text"
                className="field-input"
                placeholder="Search traits by name or effect (e.g. Malleable, Flame Ward, Bastion, Magnetic)…"
                value={traitQuery}
                onChange={(e) => setTraitQuery(e.target.value)}
                aria-label="Search traits"
              />
            </div>
            <span className="num" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
              {filteredTraits.length} traits
            </span>
          </div>

          <div className="traits-grid">
            <div className="trait-list-panel">
              {filteredTraits.length === 0 ? (
                <div className="empty-state">
                  <p>No traits match “{traitQuery}”.</p>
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
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--ink-primary)' }}>
                          {t.name}
                        </div>
                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginTop: 2 }}>
                          {cleanTraitDesc(t.description)}
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                        <span className="chip num">Max {t.maxLevel}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                          {sourcesCount} {sourcesCount === 1 ? 'source' : 'sources'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <aside className="forge-sticky" aria-label="Trait details and material sources">
              {selectedTrait && (
                <div className="panel panel-tight" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <h2 style={{ fontSize: 'var(--text-lg)' }}>{selectedTrait.name}</h2>
                    <span className="chip chip-accent num">Max Level {selectedTrait.maxLevel}</span>
                  </div>

                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                    {cleanTraitDesc(selectedTrait.description)}
                  </p>

                  {selectedTrait.extraInfo.length > 0 && (
                    <div className="well" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {selectedTrait.extraInfo.map((line, i) => (
                        <div key={i} style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                          {line}
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                    <h3 style={{ fontSize: 'var(--text-sm)', marginBottom: 8 }}>
                      Materials granting {selectedTrait.name}
                    </h3>
                    {(traitSourcesMap.get(selectedTrait.id) ?? []).length === 0 ? (
                      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                        Granted by a specialty upgrade, part, or modpack material rather than base materials in this preset.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <span
                                  className="swatch"
                                  style={{ backgroundColor: src.material.color }}
                                />
                                <span>{src.material.name}</span>
                              </span>
                              <span className="num" style={{ color: 'var(--ink-muted)' }}>
                                {PART_TYPE_LABELS[src.partType]?.short ?? src.partType} · Lv.{src.level}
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
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Material Grader Probability Calculator</h2>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', marginTop: 4 }}>
                Exact Gaussian bell curve from <code className="mono">MaterialGrade.java</code>.
                Re-rolling never downgrades an existing grade.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label htmlFor="grader-stddev" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                Std Dev (default 1.5)
              </label>
              <input
                id="grader-stddev"
                type="number"
                step={0.1}
                min={0.5}
                max={4}
                className="field-input num"
                style={{ width: 84 }}
                value={stdDev}
                onChange={(e) => setStdDev(Math.max(0.1, Number(e.target.value) || 1.5))}
              />
            </div>
          </div>

          <div className="gear-pill-row" role="group" aria-label="Grader catalyst tier">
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

          <div className="bar-chart">
            <div
              className="bar-row"
              style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--ink-muted)' }}
            >
              <span>Grade</span>
              <span>Single-roll probability</span>
              <span style={{ textAlign: 'end' }}>Exact %</span>
              <span className="bar-rolls" style={{ textAlign: 'end' }}>
                Avg rolls ≥
              </span>
            </div>
            {graderRows.map((row) => (
              <div key={row.grade} className="bar-row">
                <span className="num" style={{ fontWeight: 600 }}>
                  {row.grade}{' '}
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)', fontWeight: 400 }}>
                    +{row.bonusPercent}%
                  </span>
                </span>
                <div className="bar-track" aria-hidden="true">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.max(1, row.probability * 100 * 2.4)}%`, maxWidth: '100%' }}
                  />
                </div>
                <span className="num" style={{ textAlign: 'end', fontSize: 'var(--text-sm)' }}>
                  {(row.probability * 100).toFixed(2)}%
                </span>
                <span
                  className="bar-rolls num"
                  style={{ textAlign: 'end', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}
                  title={`Cumulative P(Grade ≥ ${row.grade}) = ${(row.cumulativeAtLeast * 100).toFixed(2)}%`}
                >
                  {row.expectedRolls > 9999 ? '>9,999' : `~${row.expectedRolls.toFixed(1)}×`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STARLIGHT CHARGER PREVIEW */}
      {subTab === 'starlight' && (
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Starlight Charger Stat Simulator</h2>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', marginTop: 4 }}>
                Preview exact <code className="mono">StarchargedMaterialModifier.java</code> stat
                scaling for any material at Tier I, II, or III.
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
                  ★ Tier {t}
                </button>
              ))}
            </div>
          </div>

          <div className="two-col">
            <div>
              <label htmlFor="star-mat-select" style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}>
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
                    {m.name} (charging value {getMaterialChargingValue(m).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
            <div className="well" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>Charging Value</div>
                <div className="num" style={{ fontWeight: 600 }}>{starChargingVal.toFixed(2)}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>Effective Charge</div>
                <div className="num" style={{ fontWeight: 600 }}>{(starTier * starChargingVal).toFixed(2)}</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>Time / Energy</div>
                <div className="num" style={{ fontWeight: 600 }}>
                  {(starWorkTicks / 20).toFixed(1)}s · {(starWorkTicks * starDrain).toLocaleString()} chg
                </div>
              </div>
            </div>
          </div>

          {starMat && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Main Property</th>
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
                    return (
                      <tr key={sk} style={{ cursor: 'default' }}>
                        <td>
                          <strong>{getStatDisplayLabel(sk)}</strong>
                        </td>
                        <td className="num num-col">{baseVal.toFixed(2)}</td>
                        <td className="num num-col" style={{ fontWeight: 600 }}>
                          {chargedVal.toFixed(2)}
                        </td>
                        <td className="num num-col">
                          <span className="stat-delta stat-delta-pos">+{delta.toFixed(2)}</span>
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
        <div className="two-col" style={{ alignItems: 'start' }}>
          {/* Repair Kit Calculator */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 'var(--text-lg)' }}>Repair Kit Calculator</h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
              Exact durability restored per stored material unit across all 5 kit tiers (Quick vs
              Anvil +10% bonus).
            </p>
            <div className="two-col">
              <div>
                <label htmlFor="rep-mat" style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}>
                  Primary Material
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
                <label htmlFor="rep-gear" style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}>
                  Gear Type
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
                      <th>Repair Kit</th>
                      <th className="num-col">Quick / Unit</th>
                      <th className="num-col">Anvil / Unit</th>
                      <th className="num-col">Full Repairs / Kit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {REPAIR_KIT_TIERS.map((kit) => {
                      const q = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'quick');
                      const a = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'anvil');
                      return (
                        <tr key={kit.id} style={{ cursor: 'default' }}>
                          <td>
                            <strong>{kit.name.replace(' Repair Kit', '')}</strong>
                          </td>
                          <td className="num num-col">+{q.durabilityRestoredPerUnit}</td>
                          <td className="num num-col">+{a.durabilityRestoredPerUnit}</td>
                          <td className="num num-col">{q.fullRepairsPerFullKit.toFixed(1)}×</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Synergy Sandbox */}
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <FlaskConical size={17} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
                Synergy Sandbox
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
                {Math.round(synBreakdown.synergy * 100)}% Synergy
              </span>
            </div>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
              Test 2–4 alloy ingredients to optimize category overlap and minimize rarity spread
              before crafting in an Alloy Forge or Super Alloyer.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {synMatIds.map((id, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className="swatch"
                    style={{ backgroundColor: materialMap.get(id)?.color ?? '#94A3B8' }}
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
                  + Add 4th ingredient
                </button>
              )}
            </div>

            <div className="stat-rows well">
              <div className="stat-row">
                <span className="stat-label">Base ({synBreakdown.uniqueCount} unique)</span>
                <span className="num">{(synBreakdown.baseSynergy * 100).toFixed(1)}%</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Shared category bonus</span>
                <span className="num" style={{ color: 'var(--color-positive)' }}>
                  +{(synBreakdown.sharedCategoryBonus * 100).toFixed(1)}%
                </span>
              </div>
              {synBreakdown.noSharedCategoryPenalty < 0 && (
                <div className="stat-row">
                  <span className="stat-label">No shared category penalty</span>
                  <span className="num" style={{ color: 'var(--color-negative)' }}>
                    {(synBreakdown.noSharedCategoryPenalty * 100).toFixed(1)}%
                  </span>
                </div>
              )}
              <div className="stat-row">
                <span className="stat-label">Rarity spread penalty</span>
                <span className="num">{(synBreakdown.rarityPenalty * 100).toFixed(1)}%</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Final Synergy</span>
                <span className="num" style={{ fontWeight: 700 }}>
                  {(synBreakdown.synergy * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
