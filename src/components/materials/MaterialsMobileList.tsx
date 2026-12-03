import { memo } from 'react';
import { getMaterialMainStat } from '../../engine/materials/getMaterialMainStat';
import type { MaterialDef, PartTypeId, TraitDef } from '../../types/gear';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { EmptyState } from '../ui/EmptyState';
import { MaterialSwatch } from '../ui/MaterialSwatch';

interface MaterialsMobileListProps {
  materials: MaterialDef[];
  partTab: PartTypeId;
  selectedMaterialId: string | null;
  traitMap: Map<string, TraitDef>;
  query: string;
  onSelectMaterial: (id: string) => void;
  onClearFilters: () => void;
}

export const MaterialsMobileList = memo(function MaterialsMobileList({
  materials,
  partTab,
  selectedMaterialId,
  traitMap,
  query,
  onSelectMaterial,
  onClearFilters,
}: MaterialsMobileListProps) {
  return (
    <div className="mobile-material-list" aria-label="Materials list">
      {materials.length === 0 ? (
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
      ) : (
        materials.map((m) => {
          const pd = m.parts[partTab];
          const isSel = selectedMaterialId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className="mobile-list-row"
              data-selected={isSel}
              onClick={() => onSelectMaterial(m.id)}
            >
              <span className="row-wrap" style={{ minWidth: 0, alignItems: 'center' }}>
                <MaterialSwatch color={m.color} />
                <span className="stack-xs" style={{ minWidth: 0 }}>
                  <span className="mat-name">{m.name}</span>
                  <span className="mat-sub">
                    {partTab === 'main'
                      ? `Tier ${pd?.harvestTier?.levelHint ?? '—'} · Dmg ${formatFixed(getMaterialMainStat(m, 'attack_damage'), 1)} · Spd ${formatFixed(getMaterialMainStat(m, 'harvest_speed'), 1)}`
                      : (pd?.traits ?? [])
                          .map((t) => `${traitMap.get(t.trait)?.name ?? t.trait} ${t.level}`)
                          .join(', ') || m.categories.slice(0, 2).join(', ')}
                  </span>
                </span>
              </span>
              <span className="num" style={{ fontWeight: 600, flexShrink: 0 }}>
                {partTab === 'main' ? formatInt(getMaterialMainStat(m, 'durability')) : 'Inspect'}
              </span>
            </button>
          );
        })
      )}
    </div>
  );
});
