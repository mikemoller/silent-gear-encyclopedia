import { memo } from 'react';
import { getStatDisplayLabel } from '../../engine/catalog/getStatDisplayLabel';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import { getMaterialMainStat } from '../../engine/materials/getMaterialMainStat';
import type { MaterialDef, PartTypeId, TraitDef } from '../../types/gear';
import type { MaterialSortKey } from '../../types/materials';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { formatStatModifier } from '../../utils/formatStatModifier';
import { EmptyState } from '../ui/EmptyState';
import { MaterialSwatch } from '../ui/MaterialSwatch';
import { SortableColumnHeader } from './SortableColumnHeader';

const MAIN_NUMERIC_COLUMNS: readonly { key: MaterialSortKey; label: string }[] = [
  { key: 'tier', label: 'Tier' },
  { key: 'durability', label: 'Durability' },
  { key: 'attack_damage', label: 'Damage' },
  { key: 'harvest_speed', label: 'Speed' },
  { key: 'armor', label: 'Armor' },
  { key: 'charging_value', label: 'Charge' },
];

interface MaterialsDesktopTableProps {
  materials: MaterialDef[];
  partTab: PartTypeId;
  selectedMaterialId: string | null;
  activePresetName: string;
  traitMap: Map<string, TraitDef>;
  sortKey: MaterialSortKey;
  sortDir: 'asc' | 'desc';
  query: string;
  onToggleSort: (key: MaterialSortKey) => void;
  onSelectMaterial: (id: string) => void;
  onClearFilters: () => void;
}

export const MaterialsDesktopTable = memo(function MaterialsDesktopTable({
  materials,
  partTab,
  selectedMaterialId,
  activePresetName,
  traitMap,
  sortKey,
  sortDir,
  query,
  onToggleSort,
  onSelectMaterial,
  onClearFilters,
}: MaterialsDesktopTableProps) {
  return (
    <div className="table-scroll codex-pane-scroll codex-desktop-table">
      <table className="data-table">
        <thead>
          <tr>
            <SortableColumnHeader
              columnKey="name"
              label="Material"
              activeSortKey={sortKey}
              sortDir={sortDir}
              onToggleSort={onToggleSort}
            />
            {partTab === 'main' ? (
              MAIN_NUMERIC_COLUMNS.map((col) => (
                <SortableColumnHeader
                  key={col.key}
                  columnKey={col.key}
                  label={col.label}
                  activeSortKey={sortKey}
                  sortDir={sortDir}
                  numeric
                  onToggleSort={onToggleSort}
                />
              ))
            ) : (
              <>
                <th>Part modifiers ({PART_TYPE_LABELS[partTab]?.short})</th>
                <th>Traits</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {materials.length === 0 ? (
            <tr>
              <td colSpan={partTab === 'main' ? 7 : 3}>
                <EmptyState
                  message={
                    query.trim()
                      ? `No materials match “${query.trim()}”.`
                      : 'No materials match your current filters.'
                  }
                >
                  <button type="button" className="btn btn-sm" onClick={onClearFilters}>
                    Clear filters
                  </button>
                </EmptyState>
              </td>
            </tr>
          ) : (
            materials.map((m) => {
              const pd = m.parts[partTab];
              const isSel = selectedMaterialId === m.id;
              const armorVal = partTab === 'main' ? getMaterialMainStat(m, 'armor') : 0;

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
                      <MaterialSwatch color={m.color} />
                      <div>
                        <div className="mat-name">
                          {m.name}{' '}
                          {m.source === 'custom' ? (
                            <span
                              className="chip chip-neutral-strong"
                              style={{ marginInlineStart: 4 }}
                            >
                              {activePresetName}
                            </span>
                          ) : null}
                          {m.source === 'alloy' ? (
                            <span className="chip chip-info" style={{ marginInlineStart: 4 }}>
                              Alloy
                            </span>
                          ) : null}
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
                        {formatInt(getMaterialMainStat(m, 'durability'))}
                      </td>
                      <td className="num num-col">
                        {formatFixed(getMaterialMainStat(m, 'attack_damage'), 1)}
                      </td>
                      <td className="num num-col">
                        {formatFixed(getMaterialMainStat(m, 'harvest_speed'), 1)}
                      </td>
                      <td className="num num-col">
                        {armorVal > 0 ? formatFixed(armorVal, 1) : '—'}
                      </td>
                      <td className="num num-col">
                        {formatFixed(getMaterialMainStat(m, 'charging_value'), 1)}
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <div className="row-wrap" style={{ gap: 4 }}>
                          {pd?.harvestTier ? (
                            <span className="chip chip-info num">
                              Tier {pd.harvestTier.levelHint}
                            </span>
                          ) : null}
                          {Object.entries(pd?.stats ?? {})
                            .filter(([k]) => !k.startsWith('armor/') && k !== 'rarity')
                            .slice(0, 5)
                            .map(([k, mods]) => (
                              <span key={k} className="chip num">
                                {getStatDisplayLabel(k)}: {mods.map(formatStatModifier).join(', ')}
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
  );
});
