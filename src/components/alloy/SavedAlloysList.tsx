import { Anvil, Trash2 } from 'lucide-react';
import type { CustomAlloyRecipe, MaterialDef, PartTypeId } from '../../types/gear';
import { MaterialSwatch } from '../ui/MaterialSwatch';

interface SavedAlloysListProps {
  savedAlloys: CustomAlloyRecipe[];
  materialMap: Map<string, MaterialDef>;
  onUseAlloyInForge: (alloyId: string, partType: PartTypeId) => void;
  onDeleteAlloy: (id: string) => void;
}

export function SavedAlloysList({
  savedAlloys,
  materialMap,
  onUseAlloyInForge,
  onDeleteAlloy,
}: SavedAlloysListProps) {
  if (savedAlloys.length === 0) return null;

  return (
    <div
      className="stack-sm"
      style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-3)' }}
    >
      <div className="meta-text" style={{ fontWeight: 600 }}>
        Saved alloys ({savedAlloys.length})
      </div>
      <div className="stat-rows">
        {savedAlloys.map((a) => {
          const built = materialMap.get(a.id);
          const firstSlot = (built ? Object.keys(built.parts)[0] : 'main') as PartTypeId;
          return (
            <div key={a.id} className="stat-row">
              <span className="row-wrap" style={{ minWidth: 0 }}>
                <MaterialSwatch color={built?.color} />
                <span style={{ fontWeight: 500 }}>{a.name}</span>
                <span className="meta-text">
                  {a.subMaterialIds.map((id) => materialMap.get(id)?.name ?? id).join(' + ')}
                </span>
              </span>
              <span className="row-wrap" style={{ flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onUseAlloyInForge(a.id, firstSlot)}
                >
                  <Anvil size={13} aria-hidden="true" />
                  Use in Forge
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon btn-sm"
                  aria-label={`Remove alloy ${a.name}`}
                  onClick={() => onDeleteAlloy(a.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
