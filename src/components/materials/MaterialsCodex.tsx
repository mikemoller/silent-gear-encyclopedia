import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { PART_TABS } from '../../engine/catalog/partTabs';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import { getMaterialMainStat } from '../../engine/materials/getMaterialMainStat';
import { harvestTierRank } from '../../engine/materials/harvestTierRank';
import { useAppState } from '../../hooks/useAppState';
import type { MaterialDef, PartTypeId } from '../../types/gear';
import type { MaterialSortKey } from '../../types/materials';
import { formatInt } from '../../utils/formatInt';
import { handleRovingTabKeyDown } from '../../utils/handleRovingTabKeyDown';
import { ModalDialog } from '../ui/ModalDialog';
import { SearchInput } from '../ui/SearchInput';
import { WorkspaceHeader } from '../ui/WorkspaceHeader';
import { CustomMaterialImporter } from './CustomMaterialImporter';
import { MaterialInspector } from './MaterialInspector';
import { MaterialsDesktopTable } from './MaterialsDesktopTable';
import { MaterialsMobileList } from './MaterialsMobileList';

export function MaterialsCodex() {
  const {
    state: {
      materials,
      materialMap,
      traitMap,
      activePreset,
      materialsPartTab: partTab,
      selectedMaterialId,
      customMaterials,
    },
    actions: {
      setMaterialsPartTab: onPartTabChange,
      setSelectedMaterialId: onSelectMaterial,
      useMaterialInForge,
      inspectTrait,
      importCustomMaterial,
      deleteCustomMaterial,
    },
  } = useAppState();

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showVariants, setShowVariants] = useState(false);
  const [sortKey, setSortKey] = useState<MaterialSortKey>('durability');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const customMaterialIdSet = useMemo(
    () => new Set(customMaterials.map((c) => c.id)),
    [customMaterials]
  );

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

    return rows.toSorted((a, b) => {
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
        cmp = getMaterialMainStat(a, sortKey) - getMaterialMainStat(b, sortKey);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [materials, partTab, deferredQuery, categoryFilter, showVariants, sortKey, sortDir]);

  const selectedMaterial =
    (selectedMaterialId ? materialMap.get(selectedMaterialId) : null) ?? filtered[0] ?? null;

  const toggleSort = useCallback((key: MaterialSortKey) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prevKey;
      }
      setSortDir(key === 'name' ? 'asc' : 'desc');
      return key;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setQuery('');
    setCategoryFilter('all');
  }, []);

  const handleMobileSelect = useCallback(
    (id: string) => {
      onSelectMaterial(id);
      setMobileSheetOpen(true);
    },
    [onSelectMaterial]
  );

  const handleUseInForge = useCallback(
    (materialId: string, pt: PartTypeId) => {
      setMobileSheetOpen(false);
      useMaterialInForge(materialId, pt);
    },
    [useMaterialInForge]
  );

  const handleInspectTrait = useCallback(
    (traitId: string) => {
      setMobileSheetOpen(false);
      inspectTrait(traitId);
    },
    [inspectTrait]
  );

  const handleDeleteCustom = useCallback(
    (id: string) => {
      setMobileSheetOpen(false);
      deleteCustomMaterial(id);
    },
    [deleteCustomMaterial]
  );

  const handleImport = useCallback(
    (mat: MaterialDef) => {
      importCustomMaterial(mat);
      onSelectMaterial(mat.id);
      setShowImport(false);
    },
    [importCustomMaterial, onSelectMaterial]
  );

  return (
    <section aria-labelledby="materials-heading">
      <WorkspaceHeader
        headingId="materials-heading"
        title="Materials Codex"
        subtitle={`${activePreset.shortName} · ${filtered.length} materials for ${PART_TYPE_LABELS[partTab]?.label ?? partTab}.`}
      >
        <button
          type="button"
          className={`btn ${showImport ? 'btn-toggled' : ''}`}
          aria-expanded={showImport}
          onClick={() => setShowImport((v) => !v)}
        >
          <Upload size={15} aria-hidden="true" />
          Import JSON
        </button>
      </WorkspaceHeader>

      {showImport ? (
        <CustomMaterialImporter onImport={handleImport} onCancel={() => setShowImport(false)} />
      ) : null}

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
            onKeyDown={(e) => handleRovingTabKeyDown(e, PART_TABS, idx, onPartTabChange)}
          >
            {PART_TYPE_LABELS[pt]?.short ?? pt}
          </button>
        ))}
      </div>

      <div className="codex-toolbar">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Filter by material, ingredient, category, or trait…"
          ariaLabel="Filter materials"
        />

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

      <div
        id="materials-tabpanel"
        role="tabpanel"
        aria-labelledby={`mat-tab-${partTab}`}
        className="codex-layout"
      >
        <MaterialsDesktopTable
          materials={filtered}
          partTab={partTab}
          selectedMaterialId={selectedMaterial?.id ?? null}
          activePresetName={activePreset.shortName}
          traitMap={traitMap}
          sortKey={sortKey}
          sortDir={sortDir}
          query={query}
          onToggleSort={toggleSort}
          onSelectMaterial={onSelectMaterial}
          onClearFilters={clearFilters}
        />

        <MaterialsMobileList
          materials={filtered}
          partTab={partTab}
          selectedMaterialId={selectedMaterial?.id ?? null}
          traitMap={traitMap}
          query={query}
          onSelectMaterial={handleMobileSelect}
          onClearFilters={clearFilters}
        />

        <aside className="codex-desktop-inspector" aria-label="Material details">
          {selectedMaterial ? (
            <div className="panel panel-tight codex-pane-scroll">
              <MaterialInspector
                material={selectedMaterial}
                activePartTab={partTab}
                traitMap={traitMap}
                isCustomMaterial={customMaterialIdSet.has(selectedMaterial.id)}
                onUseInForge={handleUseInForge}
                onInspectTrait={handleInspectTrait}
                onDeleteCustomMaterial={handleDeleteCustom}
              />
            </div>
          ) : (
            <div className="panel empty-state">
              <p>Select any material from the table to inspect all part slots and traits.</p>
            </div>
          )}
        </aside>
      </div>

      {mobileSheetOpen && selectedMaterial ? (
        <ModalDialog.Root
          open
          onClose={() => setMobileSheetOpen(false)}
          ariaLabel={`${selectedMaterial.name} details`}
        >
          <ModalDialog.Header closeLabel="Close material details">
            <span className="panel-title">{selectedMaterial.name}</span>
          </ModalDialog.Header>
          <ModalDialog.Body>
            <MaterialInspector
              material={selectedMaterial}
              activePartTab={partTab}
              traitMap={traitMap}
              isCustomMaterial={customMaterialIdSet.has(selectedMaterial.id)}
              onUseInForge={handleUseInForge}
              onInspectTrait={handleInspectTrait}
              onDeleteCustomMaterial={handleDeleteCustom}
            />
          </ModalDialog.Body>
        </ModalDialog.Root>
      ) : null}
    </section>
  );
}
