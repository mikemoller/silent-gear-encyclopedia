import { useMemo, useState } from 'react';
import {
  Anvil,
  ArrowDown,
  ArrowUp,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  computeNumberProperty,
  harvestTierRank,
  parseCustomMaterialJson,
} from '../engine/calculator';
import {
  PART_TYPE_LABELS,
  getStatDisplayLabel,
} from '../engine/data';
import type {
  MaterialDef,
  NumberPropertyValue,
  PartTypeId,
  TraitDef,
} from '../engine/types';

interface MaterialsCodexProps {
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  traitMap: Map<string, TraitDef>;
  selectedMaterialId: string | null;
  onSelectMaterial: (id: string | null) => void;
  onUseInForge: (materialId: string, partType: PartTypeId) => void;
  onInspectTrait: (traitId: string) => void;
  customMaterials: MaterialDef[];
  onImportCustomMaterial: (material: MaterialDef) => void;
  onDeleteCustomMaterial: (id: string) => void;
}

const PART_TABS: PartTypeId[] = [
  'main',
  'rod',
  'tip',
  'coating',
  'grip',
  'binding',
  'lining',
  'cord',
  'fletching',
  'setting',
];

function formatMod(m: NumberPropertyValue): string {
  const v = m.value;
  const trim = (n: number) =>
    Math.abs(n - Math.round(n)) < 1e-4 ? String(Math.round(n)) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  switch (m.operation) {
    case 'ADD':
      return `${v >= 0 ? '+' : ''}${trim(v)}`;
    case 'MULTIPLY_BASE':
      return `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
    case 'MULTIPLY_TOTAL':
      return `×${trim(1 + v)}`;
    case 'MAX':
      return `↑${trim(v)}`;
    default:
      return trim(v);
  }
}

function getMainNum(m: MaterialDef, key: string): number {
  const mods = m.parts.main?.stats[key];
  if (!mods || mods.length === 0) return 0;
  return computeNumberProperty(key, mods, false);
}

type SortKey =
  | 'name'
  | 'tier'
  | 'durability'
  | 'attack_damage'
  | 'harvest_speed'
  | 'armor'
  | 'enchantment_value'
  | 'charging_value'
  | 'rarity';

export function MaterialsCodex({
  materials,
  materialMap,
  traitMap,
  selectedMaterialId,
  onSelectMaterial,
  onUseInForge,
  onInspectTrait,
  customMaterials,
  onImportCustomMaterial,
  onDeleteCustomMaterial,
}: MaterialsCodexProps) {
  const [partTab, setPartTab] = useState<PartTypeId>('main');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showVariants, setShowVariants] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('durability');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Custom JSON Importer state
  const [showImport, setShowImport] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonName, setJsonName] = useState('');
  const [importError, setImportError] = useState('');

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const m of materials) {
      if (!m.parts[partTab]) continue;
      for (const c of m.categories) set.add(c);
    }
    return ['all', ...Array.from(set).sort()];
  }, [materials, partTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = materials.filter((m) => {
      if (!showVariants && m.isVariant) return false;
      if (!m.parts[partTab]) return false;
      if (categoryFilter !== 'all' && !m.categories.includes(categoryFilter)) return false;
      if (!q) return true;
      const traitsStr = m.parts[partTab].traits.map((t) => t.trait).join(' ');
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.categories.join(' ').toLowerCase().includes(q) ||
        m.ingredient.toLowerCase().includes(q) ||
        traitsStr.toLowerCase().includes(q)
      );
    });

    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortKey === 'tier') {
        cmp =
          harvestTierRank(a.parts[partTab]?.harvestTier) -
          harvestTierRank(b.parts[partTab]?.harvestTier);
      } else {
        cmp = getMainNum(a, sortKey) - getMainNum(b, sortKey);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [materials, partTab, query, categoryFilter, showVariants, sortKey, sortDir]);

  const selectedMaterial =
    (selectedMaterialId ? materialMap.get(selectedMaterialId) : null) ??
    filtered[0] ??
    null;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp size={12} aria-hidden="true" />
    ) : (
      <ArrowDown size={12} aria-hidden="true" />
    );
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jsonDraft.trim()) {
      setImportError('Paste a Silent Gear 1.21.1 material JSON or pick a .json file first.');
      return;
    }
    const parsed = parseCustomMaterialJson(jsonDraft, jsonName.trim() || 'custom_material');
    if (parsed.error || !parsed.material) {
      setImportError(parsed.error ?? 'Could not import material JSON.');
      return;
    }
    onImportCustomMaterial(parsed.material);
    onSelectMaterial(parsed.material.id);
    setImportError('');
    setJsonDraft('');
    setJsonName('');
    setShowImport(false);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setJsonName(file.name.replace(/\.json$/i, ''));
    const reader = new FileReader();
    reader.onload = () => {
      setJsonDraft(String(reader.result ?? ''));
      setImportError('');
    };
    reader.readAsText(file);
  };

  return (
    <section aria-labelledby="materials-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="materials-heading">Materials Codex</h1>
          <p className="workspace-subtitle">
            Compare exact Silent Gear 1.21.1 stats across every part slot. Switch the Pack preset
            in the top bar for ProgTech or ATM10 materials, or import custom datapack JSONs.
          </p>
        </div>

        <div className="workspace-controls">
          <button
            type="button"
            className="btn"
            aria-expanded={showImport}
            onClick={() => setShowImport((v) => !v)}
          >
            <Upload size={15} aria-hidden="true" />
            Import Custom JSON
          </button>
        </div>
      </div>

      {/* Collapsible Custom JSON Importer */}
      {showImport && (
        <form
          onSubmit={handleImportSubmit}
          className="panel panel-tight"
          style={{ marginBottom: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-base)' }}>Import Custom Material JSON</h2>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                Load any Silent Gear 1.21.1 <code className="mono">silentgear_materials/*.json</code> file. Stored locally in your browser.
              </p>
            </div>
            <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
              Choose .json file
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="two-col">
            <div>
              <label htmlFor="custom-mat-id" style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}>
                Fallback ID (optional)
              </label>
              <input
                id="custom-mat-id"
                type="text"
                className="field-input"
                placeholder="e.g. mythril"
                value={jsonName}
                onChange={(e) => setJsonName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="custom-mat-json" style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}>
              Silent Gear 1.21.1 Material JSON
            </label>
            <textarea
              id="custom-mat-json"
              rows={5}
              className="field-input mono"
              style={{ padding: 10, fontSize: 'var(--text-xs)', resize: 'vertical' }}
              placeholder='{"type":"silentgear:simple","display":{"color":"#FF6B2B","name":{"text":"My Metal"}},"properties":{"silentgear:main":{"durability":2000,"attack_damage":7}}}'
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
            />
          </div>

          {importError && <div className="inline-error">{importError}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={() => setShowImport(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Import Material
            </button>
          </div>
        </form>
      )}

      {/* Part Slot Filter Tabs */}
      <div
        className="gear-pill-row"
        role="tablist"
        aria-label="Material part slots"
        style={{ marginBottom: 'var(--space-4)' }}
      >
        {PART_TABS.map((pt) => (
          <button
            key={pt}
            type="button"
            role="tab"
            aria-selected={partTab === pt}
            aria-pressed={partTab === pt}
            className="gear-pill"
            onClick={() => setPartTab(pt)}
          >
            {PART_TYPE_LABELS[pt]?.short ?? pt}
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="codex-toolbar">
        <div className="codex-search">
          <Search size={15} className="codex-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="field-input"
            placeholder="Filter by material, ingredient, category, or trait…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter materials"
          />
        </div>

        <select
          className="field-select"
          style={{ width: 'auto', minWidth: 150 }}
          aria-label="Filter by material category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          {availableCategories.map((c) => (
            <option key={c} value={c}>
              {c === 'all' ? 'All categories' : c.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <label className="check-row">
          <input
            type="checkbox"
            checked={showVariants}
            onChange={(e) => setShowVariants(e.target.checked)}
          />
          <span>Show color &amp; wood variants</span>
        </label>

        <span className="num" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
          {filtered.length} materials
        </span>
      </div>

      {/* Table + Sticky Inspector */}
      <div className="codex-layout">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th aria-sort={sortKey === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  <button
                    type="button"
                    className="sort-btn"
                    data-active={sortKey === 'name' ? 'true' : undefined}
                    onClick={() => toggleSort('name')}
                  >
                    Material {renderSortIcon('name')}
                  </button>
                </th>
                {partTab === 'main' ? (
                  <>
                    <th className="num-col" aria-sort={sortKey === 'tier' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'tier' ? 'true' : undefined}
                        onClick={() => toggleSort('tier')}
                      >
                        Tier {renderSortIcon('tier')}
                      </button>
                    </th>
                    <th className="num-col" aria-sort={sortKey === 'durability' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'durability' ? 'true' : undefined}
                        onClick={() => toggleSort('durability')}
                      >
                        Durability {renderSortIcon('durability')}
                      </button>
                    </th>
                    <th className="num-col" aria-sort={sortKey === 'attack_damage' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'attack_damage' ? 'true' : undefined}
                        onClick={() => toggleSort('attack_damage')}
                      >
                        Damage {renderSortIcon('attack_damage')}
                      </button>
                    </th>
                    <th className="num-col" aria-sort={sortKey === 'harvest_speed' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'harvest_speed' ? 'true' : undefined}
                        onClick={() => toggleSort('harvest_speed')}
                      >
                        Speed {renderSortIcon('harvest_speed')}
                      </button>
                    </th>
                    <th className="num-col" aria-sort={sortKey === 'armor' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'armor' ? 'true' : undefined}
                        onClick={() => toggleSort('armor')}
                      >
                        Armor {renderSortIcon('armor')}
                      </button>
                    </th>
                    <th className="num-col" aria-sort={sortKey === 'charging_value' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'charging_value' ? 'true' : undefined}
                        onClick={() => toggleSort('charging_value')}
                      >
                        Charge {renderSortIcon('charging_value')}
                      </button>
                    </th>
                  </>
                ) : (
                  <>
                    <th>Part Modifiers ({PART_TYPE_LABELS[partTab]?.short})</th>
                    <th>Traits</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={partTab === 'main' ? 7 : 3}>
                    <div className="empty-state">
                      <p>No materials match your current filters.</p>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setQuery('');
                          setCategoryFilter('all');
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const pd = m.parts[partTab];
                  const isSel = selectedMaterial?.id === m.id;
                  return (
                    <tr
                      key={m.id}
                      data-selected={isSel}
                      onClick={() => onSelectMaterial(m.id)}
                    >
                      <td>
                        <div className="mat-cell">
                          <span className="swatch" style={{ backgroundColor: m.color }} />
                          <div>
                            <div className="mat-name">
                              {m.name}{' '}
                              {m.source === 'custom' && (
                                <span className="chip chip-accent" style={{ marginInlineStart: 4 }}>
                                  Pack
                                </span>
                              )}
                              {m.source === 'alloy' && (
                                <span className="chip chip-info" style={{ marginInlineStart: 4 }}>
                                  Alloy
                                </span>
                              )}
                            </div>
                            <div className="mat-sub">
                              {m.categories.slice(0, 3).join(', ')}
                            </div>
                          </div>
                        </div>
                      </td>

                      {partTab === 'main' ? (
                        <>
                          <td className="num num-col">
                            {pd?.harvestTier ? pd.harvestTier.levelHint : '—'}
                          </td>
                          <td className="num num-col">
                            {Math.round(getMainNum(m, 'durability')).toLocaleString()}
                          </td>
                          <td className="num num-col">
                            {getMainNum(m, 'attack_damage').toFixed(1)}
                          </td>
                          <td className="num num-col">
                            {getMainNum(m, 'harvest_speed').toFixed(1)}
                          </td>
                          <td className="num num-col">
                            {getMainNum(m, 'armor') > 0 ? getMainNum(m, 'armor').toFixed(1) : '—'}
                          </td>
                          <td className="num num-col">
                            {getMainNum(m, 'charging_value').toFixed(1)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {pd?.harvestTier && (
                                <span className="chip chip-info num">
                                  Tier {pd.harvestTier.levelHint}
                                </span>
                              )}
                              {Object.entries(pd?.stats ?? {})
                                .filter(([k]) => !k.startsWith('armor/') && k !== 'rarity')
                                .slice(0, 5)
                                .map(([k, mods]) => (
                                  <span key={k} className="chip num">
                                    {getStatDisplayLabel(k)}: {mods.map(formatMod).join(', ')}
                                  </span>
                                ))}
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {(pd?.traits ?? []).map((t, i) => (
                                <span key={i} className="chip">
                                  {traitMap.get(t.trait)?.name ?? t.trait} {t.level}
                                </span>
                              ))}
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Sticky Material Inspector */}
        <aside className="forge-sticky" aria-label="Material details">
          {selectedMaterial ? (
            <div className="panel panel-tight" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    className="swatch swatch-lg"
                    style={{ backgroundColor: selectedMaterial.color }}
                  />
                  <div>
                    <h2 style={{ fontSize: 'var(--text-lg)' }}>{selectedMaterial.name}</h2>
                    <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      {selectedMaterial.ingredient || selectedMaterial.id}
                    </div>
                  </div>
                </div>
                {customMaterials.some((c) => c.id === selectedMaterial.id) && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    aria-label={`Delete custom material ${selectedMaterial.name}`}
                    onClick={() => onDeleteCustomMaterial(selectedMaterial.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedMaterial.categories.map((c) => (
                  <span key={c} className="chip">
                    {c}
                  </span>
                ))}
                <span className="chip">
                  {selectedMaterial.canSalvage ? 'Salvageable' : 'Non-salvageable'}
                </span>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onUseInForge(
                    selectedMaterial.id,
                    selectedMaterial.parts[partTab]
                      ? partTab
                      : (Object.keys(selectedMaterial.parts)[0] as PartTypeId)
                  )
                }
              >
                <Anvil size={15} aria-hidden="true" />
                Build with {selectedMaterial.name} in Forge
              </button>

              {/* Show all supported part slots for this material */}
              {Object.entries(selectedMaterial.parts).map(([pt, pd]) => (
                <div
                  key={pt}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ fontSize: 'var(--text-sm)' }}>
                      {PART_TYPE_LABELS[pt]?.label ?? pt}
                    </h3>
                    {pd.harvestTier && (
                      <span className="chip chip-info num">
                        Harvest Tier {pd.harvestTier.levelHint}
                      </span>
                    )}
                  </div>

                  <div className="stat-rows">
                    {Object.entries(pd.stats)
                      .filter(([k]) => !k.startsWith('armor/'))
                      .map(([k, mods]) => (
                        <div key={k} className="stat-row" style={{ paddingBlock: 5 }}>
                          <span className="stat-label" style={{ fontSize: 'var(--text-xs)' }}>
                            {getStatDisplayLabel(k)}
                          </span>
                          <span className="num" style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>
                            {mods.map(formatMod).join(', ')}
                          </span>
                        </div>
                      ))}
                  </div>

                  {pd.traits.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                      {pd.traits.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="chip"
                          style={{ cursor: 'pointer' }}
                          onClick={() => onInspectTrait(t.trait)}
                        >
                          {traitMap.get(t.trait)?.name ?? t.trait} Lv.{t.level}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="panel empty-state">
              <p>Select any material from the table to inspect all part slots and traits.</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
