import { Trash2 } from 'lucide-react';
import type { MaterialDef } from '../../types/gear';
import { MaterialSwatch } from './MaterialSwatch';

interface IngredientListEditorProps {
  selectedIds: string[];
  eligibleMaterials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  ariaLabelPrefix: string;
  onChange: (nextIds: string[]) => void;
}

export function IngredientListEditor({
  selectedIds,
  eligibleMaterials,
  materialMap,
  ariaLabelPrefix,
  onChange,
}: IngredientListEditorProps) {
  return (
    <>
      {selectedIds.map((sid, idx) => {
        const mat = materialMap.get(sid);
        return (
          <div key={idx} className="mat-select-wrap">
            <MaterialSwatch color={mat?.color} />
            <select
              className="field-select"
              aria-label={`${ariaLabelPrefix} ${idx + 1}`}
              value={sid}
              onChange={(e) => {
                const next = [...selectedIds];
                next[idx] = e.target.value;
                onChange(next);
              }}
            >
              {eligibleMaterials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.categories.slice(0, 2).join(', ')})
                </option>
              ))}
            </select>
            {selectedIds.length > 2 ? (
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                aria-label={`Remove ${ariaLabelPrefix.toLowerCase()} ${idx + 1}`}
                onClick={() => onChange(selectedIds.filter((_, i) => i !== idx))}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
