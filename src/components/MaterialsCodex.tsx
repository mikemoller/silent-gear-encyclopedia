import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anvil,
  ArrowDown,
  ArrowUp,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  computeNumberProperty,
  harvestTierRank,
  parseCustomMaterialJson,
} from '../engine/calculator';
import { PART_TYPE_LABELS, getStatDisplayLabel } from '../engine/data';
import { formatCompact, formatFixed, formatInt } from '../engine/format';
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
  activePresetName: string;
  partTab: PartTypeId;
  onPartTabChange: (pt: PartTypeId) => void;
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
  switch (m.operation) {
    case 'ADD':
      return `${v >= 0 ? '+' : '−'}${formatCompact(Math.abs(v), 2)}`;
    case 'MULTIPLY_BASE':
      return `${v >= 0 ? '+' : '−'}${formatInt(Math.abs(v * 100))}%`;
    case 'MULTIPLY_TOTAL':
      return `×${formatCompact(1 + v, 2)}`;
    case 'MAX':
      return `≥${formatCompact(v, 2)}`;
    default:
      return formatCompact(v, 2);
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
  activePresetName,
  partTab,
  onPartTabChange,
  selectedMaterialId,
  onSelectMaterial,
  onUseInForge,
  onInspectTrait,
  customMaterials,
  onImportCustomMaterial,
  onDeleteCustomMaterial,
}: MaterialsCodexProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showVariants, setShowVariants] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('durability');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Mobile detail sheet (<dialog>)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  // Custom JSON Importer state
  const [showImport, setShowImport] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonName, setJsonName] = useState('');
  const [importError, setImportError] = useState('');
  const jsonInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const dlg = mobileDialogRef.current;
    if (!dlg) return;
    if (mobileSheetOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [mobileSheetOpen]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const m of materials) {
      if (!m.parts[partTab]) continue;
      for (const c of m.categories) set.add(c);
    }
    return ['all', ...Array.from(set).sort()];
  }, [materials, partTab]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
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
      // On non-Main tabs, sort by Name unless the user explicitly toggled Name direction
      if (partTab !== 'main') {
        const cmp = a.name.localeCompare(b.name);
        return sortKey === 'name' && sortDir === 'desc' ? -cmp : cmp;
      }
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
  }, [materials, partTab, deferredQuery, categoryFilter, showVariants, sortKey, sortDir]);

  const selectedMaterial =
    (selectedMaterialId ? materialMap.get(selectedMaterialId) : null) ?? filtered[0] ?? null;

  const orderedSelectedParts = useMemo(() => {
    if (!selectedMaterial) return [];
    const entries = Object.entries(selectedMaterial.parts);
    return entries.sort(([a], [b]) => {
      if (a === partTab) return -1;
      if (b === partTab) return 1;
      return 0;
    });
  }, [selectedMaterial, partTab]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (partTab !== 'main' && key !== 'name') return null;
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp size={12} aria-hidden="true" />
    ) : (
      <ArrowDown size={12} aria-hidden="true" />
    );
  };

  const handlePartTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onPartTabChange(PART_TABS[(idx + 1) % PART_TABS.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onPartTabChange(PART_TABS[(idx - 1 + PART_TABS.length) % PART_TABS.length]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onPartTabChange(PART_TABS[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      onPartTabChange(PART_TABS[PART_TABS.length - 1]);
    }
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jsonDraft.trim()) {
      setImportError('Paste a Silent Gear 1.21.1 material JSON or choose a .json file.');
      jsonInputRef.current?.focus();
      return;
    }
    const parsed = parseCustomMaterialJson(jsonDraft, jsonName.trim() || 'custom_material');
    if (parsed.error || !parsed.material) {
      setImportError(parsed.error ?? 'Could not parse material JSON. Check syntax and try again.');
      jsonInputRef.current?.focus();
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

  const renderInspectorContent = (mat: MaterialDef) => (
    <div className="stack-md">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="row-wrap" style={{ alignItems: 'center' }}>
          <span className="swatch swatch-lg" style={{ backgroundColor: mat.color }} />
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)' }}>{mat.name}</h2>
            <div className="mono meta-text">{mat.ingredient || mat.id}</div>
          </div>
        </div>
        {customMaterials.some((c) => c.id === mat.id) && (
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            aria-label={`Remove custom material ${mat.name}`}
            onClick={() => {
              onDeleteCustomMaterial(mat.id);
              setMobileSheetOpen(false);
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="row-wrap">
        {mat.categories.map((c) => (
          <span key={c} className="chip">
            {c}
          </span>
        ))}
        <span className="chip">{mat.canSalvage ? 'Salvageable' : 'Non-salvageable'}</span>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          setMobileSheetOpen(false);
          onUseInForge(
            mat.id,
            mat.parts[partTab] ? partTab : (Object.keys(mat.parts)[0] as PartTypeId)
          );
        }}
      >
        <Anvil size={15} aria-hidden="true" />
        Build with {mat.name} in Forge
      </button>

      {orderedSelectedParts.map(([pt, pd]) => (
        <div
          key={pt}
          className="stack-sm"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 'var(--space-3)',
          }}
        >
          <div className="row-between">
            <h3 style={{ fontSize: 'var(--text-sm)' }}>
              {PART_TYPE_LABELS[pt]?.label ?? pt}
              {pt === partTab && partTab !== 'main' && (
                <span className="chip chip-neutral-strong" style={{ marginInlineStart: 8 }}>
                  Active slot
                </span>
              )}
            </h3>
            {pd.harvestTier && (
              <span className="chip chip-info num">Tier {pd.harvestTier.levelHint}</span>
            )}
          </div>

          <div className="stat-rows">
            {Object.entries(pd.stats)
              .filter(([k]) => !k.startsWith('armor/'))
              .map(([k, mods]) => (
                <div key={k} className="stat-row" style={{ paddingBlock: 6 }}>
                  <span className="stat-label">{getStatDisplayLabel(k)}</span>
                  <span className="stat-value num">{mods.map(formatMod).join(', ')}</span>
                </div>
              ))}
          </div>

          {pd.traits.length > 0 && (
            <div className="row-wrap">
              {pd.traits.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onInspectTrait(t.trait);
                  }}
                >
                  {traitMap.get(t.trait)?.name ?? t.trait} Lv.{t.level}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <section aria-labelledby="materials-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="materials-heading">Materials Codex</h1>
          <p className="workspace-subtitle">
            {activePresetName} · {filtered.length} materials for{' '}
            {PART_TYPE_LABELS[partTab]?.label ?? partTab}.
          </p>
        </div>

        <div className="workspace-controls">
          <button
            type="button"
            className={`btn ${showImport ? 'btn-toggled' : ''}`}
            aria-expanded={showImport}
            onClick={() => setShowImport((v) => !v)}
          >
            <Upload size={15} aria-hidden="true" />
            Import JSON
          </button>
        </div>
      </div>

      {/* Collapsible Custom JSON Importer */}
      {showImport && (
        <form
          onSubmit={handleImportSubmit}
          className="panel panel-tight stack-md"
          style={{ marginBottom: 'var(--space-5)' }}
        >
          <div className="row-between">
            <div>
              <h2 style={{ fontSize: 'var(--text-base)' }}>Import custom material JSON</h2>
              <p className="meta-text">
                Load any Silent Gear 1.21.1 <code className="mono">silentgear_materials/*.json</code>{' '}
                file into local browser storage.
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

          <div style={{ maxWidth: 340 }}>
            <label htmlFor="custom-mat-id" className="field-label">
              Fallback ID (optional)
            </label>
            <input
              id="custom-mat-id"
              type="text"
              className="field-input"
              placeholder="mythril"
              value={jsonName}
              onChange={(e) => setJsonName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="custom-mat-json" className="field-label">
              Material JSON
            </label>
            <textarea
              ref={jsonInputRef}
              id="custom-mat-json"
              rows={5}
              className="field-input mono"
              aria-invalid={Boolean(importError)}
              aria-describedby={importError ? 'custom-mat-error' : undefined}
              style={{ padding: 10, fontSize: 'var(--text-xs)', resize: 'vertical' }}
              placeholder={'{\n  "type": "silentgear:simple",\n  "display": { "color": "#FF6B2B", "name": { "text": "My Metal" } }\n}'}
              value={jsonDraft}
              onChange={(e) => {
                setJsonDraft(e.target.value);
                if (importError) setImportError('');
              }}
            />
          </div>

          {importError && (
            <div id="custom-mat-error" role="alert" className="inline-error">
              {importError}
            </div>
          )}

          <div className="row-end">
            <button type="button" className="btn btn-sm" onClick={() => setShowImport(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Import material
            </button>
          </div>
        </form>
      )}

      {/* Part Slot Filter Tabs (WAI-ARIA APG Tabs) */}
      <div
        className="gear-pill-row"
        role="tablist"
        aria-label="Material part slots"
        style={{ marginBottom: 'var(--space-4)' }}
      >
        {PART_TABS.map((pt, idx) => (
          <button
            key={pt}
            id={`mat-tab-${pt}`}
            type="button"
            role="tab"
            aria-selected={partTab === pt}
            aria-controls="materials-tabpanel"
            tabIndex={partTab === pt ? 0 : -1}
            className="gear-pill"
            onClick={() => onPartTabChange(pt)}
            onKeyDown={(e) => handlePartTabKeyDown(e, idx)}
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
            type="search"
            enterKeyHint="search"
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

        <span className="num meta-text">{formatInt(filtered.length)} materials</span>
      </div>

      {/* Desktop Split-Pane Table + Inspector */}
      <div
        id="materials-tabpanel"
        role="tabpanel"
        aria-labelledby={`mat-tab-${partTab}`}
        className="codex-layout"
      >
        {/* Desktop Table */}
        <div className="table-scroll codex-pane-scroll codex-desktop-table">
          <table className="data-table">
            <thead>
              <tr>
                <th
                  aria-sort={
                    sortKey === 'name'
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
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
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'tier'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'tier' ? 'true' : undefined}
                        onClick={() => toggleSort('tier')}
                      >
                        Tier {renderSortIcon('tier')}
                      </button>
                    </th>
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'durability'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'durability' ? 'true' : undefined}
                        onClick={() => toggleSort('durability')}
                      >
                        Durability {renderSortIcon('durability')}
                      </button>
                    </th>
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'attack_damage'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'attack_damage' ? 'true' : undefined}
                        onClick={() => toggleSort('attack_damage')}
                      >
                        Damage {renderSortIcon('attack_damage')}
                      </button>
                    </th>
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'harvest_speed'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'harvest_speed' ? 'true' : undefined}
                        onClick={() => toggleSort('harvest_speed')}
                      >
                        Speed {renderSortIcon('harvest_speed')}
                      </button>
                    </th>
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'armor'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        data-active={sortKey === 'armor' ? 'true' : undefined}
                        onClick={() => toggleSort('armor')}
                      >
                        Armor {renderSortIcon('armor')}
                      </button>
                    </th>
                    <th
                      className="num-col"
                      aria-sort={
                        sortKey === 'charging_value'
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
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
                    <th>Part modifiers ({PART_TYPE_LABELS[partTab]?.short})</th>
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
                      <p>
                        {query.trim()
                          ? `No materials match “${query.trim()}”.`
                          : 'No materials match your current filters.'}
                      </p>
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
                      className="selectable-row"
                      data-selected={isSel}
                      onClick={() => onSelectMaterial(m.id)}
                    >
                      <td>
                        <button
                          type="button"
                          className="row-select-btn"
                          aria-pressed={isSel}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectMaterial(m.id);
                          }}
                        >
                          <span className="swatch" style={{ backgroundColor: m.color }} />
                          <div>
                            <div className="mat-name">
                              {m.name}{' '}
                              {m.source === 'custom' && (
                                <span
                                  className="chip chip-neutral-strong"
                                  style={{ marginInlineStart: 4 }}
                                >
                                  {activePresetName}
                                </span>
                              )}
                              {m.source === 'alloy' && (
                                <span className="chip chip-info" style={{ marginInlineStart: 4 }}>
                                  Alloy
                                </span>
                              )}
                            </div>
                            <div className="mat-sub">{m.categories.slice(0, 3).join(', ')}</div>
                          </div>
                        </button>
                      </td>

                      {partTab === 'main' ? (
                        <>
                          <td className="num num-col">
                            {pd?.harvestTier ? pd.harvestTier.levelHint : '—'}
                          </td>
                          <td className="num num-col">
                            {formatInt(getMainNum(m, 'durability'))}
                          </td>
                          <td className="num num-col">
                            {formatFixed(getMainNum(m, 'attack_damage'), 1)}
                          </td>
                          <td className="num num-col">
                            {formatFixed(getMainNum(m, 'harvest_speed'), 1)}
                          </td>
                          <td className="num num-col">
                            {getMainNum(m, 'armor') > 0
                              ? formatFixed(getMainNum(m, 'armor'), 1)
                              : '—'}
                          </td>
                          <td className="num num-col">
                            {formatFixed(getMainNum(m, 'charging_value'), 1)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td>
                            <div className="row-wrap" style={{ gap: 4 }}>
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
                            <div className="row-wrap" style={{ gap: 4 }}>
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

        {/* Mobile 2-line List (<= 640px — tap row opens Detail Sheet) */}
        <div className="mobile-material-list" aria-label="Materials list">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <p>
                {query.trim()
                  ? `No materials match “${query.trim()}”.`
                  : 'No materials match your current filters.'}
              </p>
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
          ) : (
            filtered.map((m) => {
              const pd = m.parts[partTab];
              const isSel = selectedMaterial?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className="mobile-list-row"
                  data-selected={isSel}
                  onClick={() => {
                    onSelectMaterial(m.id);
                    setMobileSheetOpen(true);
                  }}
                >
                  <span className="row-wrap" style={{ minWidth: 0, alignItems: 'center' }}>
                    <span className="swatch" style={{ backgroundColor: m.color }} />
                    <span className="stack-xs" style={{ minWidth: 0 }}>
                      <span className="mat-name">{m.name}</span>
                      <span className="mat-sub">
                        {partTab === 'main'
                          ? `Tier ${pd?.harvestTier?.levelHint ?? '—'} · Dmg ${formatFixed(getMainNum(m, 'attack_damage'), 1)} · Spd ${formatFixed(getMainNum(m, 'harvest_speed'), 1)}`
                          : (pd?.traits ?? [])
                              .map((t) => `${traitMap.get(t.trait)?.name ?? t.trait} ${t.level}`)
                              .join(', ') || m.categories.slice(0, 2).join(', ')}
                      </span>
                    </span>
                  </span>
                  <span className="num" style={{ fontWeight: 600, flexShrink: 0 }}>
                    {partTab === 'main' ? formatInt(getMainNum(m, 'durability')) : 'Inspect'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Desktop Bounded Inspector */}
        <aside className="codex-desktop-inspector" aria-label="Material details">
          {selectedMaterial ? (
            <div className="panel panel-tight codex-pane-scroll">
              {renderInspectorContent(selectedMaterial)}
            </div>
          ) : (
            <div className="panel empty-state">
              <p>Select any material from the table to inspect all part slots and traits.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Material Detail Sheet */}
      <dialog
        ref={mobileDialogRef}
        className="app-dialog"
        aria-label={selectedMaterial ? `${selectedMaterial.name} details` : 'Material details'}
        onCancel={(e) => {
          e.preventDefault();
          setMobileSheetOpen(false);
        }}
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) setMobileSheetOpen(false);
        }}
      >
        {selectedMaterial && (
          <div className="dialog-inner">
            <div className="dialog-head">
              <span className="panel-title">{selectedMaterial.name}</span>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close material details"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="dialog-body">{renderInspectorContent(selectedMaterial)}</div>
          </div>
        )}
      </dialog>
    </section>
  );
}
