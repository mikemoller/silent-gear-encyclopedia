import { RotateCcw } from 'lucide-react';
import { getStarterTemplates } from '../../engine/catalog/getStarterTemplates';
import type { GearBuild, MaterialGrade, StarlightTier } from '../../types/gear';
import type { ModpackPresetId } from '../../types/presets';

interface ForgeUtilityBarProps {
  presetId: ModpackPresetId;
  onLoadTemplate: (build: GearBuild) => void;
  onApplyEnhancementToAll: (grade: MaterialGrade, starcharged: StarlightTier) => void;
  onReset: () => void;
}

export function ForgeUtilityBar({
  presetId,
  onLoadTemplate,
  onApplyEnhancementToAll,
  onReset,
}: ForgeUtilityBarProps) {
  const starterTemplates = getStarterTemplates(presetId);

  return (
    <div className="forge-utility-bar">
      <div className="row-wrap">
        <label htmlFor="starter-template-select" className="meta-text">
          Example build
        </label>
        <select
          id="starter-template-select"
          className="field-select"
          style={{ width: 'auto', minHeight: 32, maxWidth: 250 }}
          value=""
          onChange={(e) => {
            const found = starterTemplates.find((t) => t.id === e.target.value);
            if (found) onLoadTemplate(structuredClone(found.build));
          }}
        >
          <option value="">Load example…</option>
          {starterTemplates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.label}
            </option>
          ))}
        </select>
      </div>

      <div className="row-wrap">
        <span className="meta-text">Set all slots</span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onApplyEnhancementToAll('NONE', 0)}
        >
          Base
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onApplyEnhancementToAll('S', 1)}
        >
          Grade S · SC I
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onApplyEnhancementToAll('MAX', 3)}
        >
          MAX · SC III
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onReset}
          title="Reset parts to default"
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>
    </div>
  );
}
