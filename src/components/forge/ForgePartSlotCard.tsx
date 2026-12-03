import { memo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GRADE_BONUS_PERCENT } from '../../engine/catalog/gradeBonusPercent';
import { GRADES } from '../../engine/catalog/grades';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import type {
  GearTypeDef,
  MaterialDef,
  MaterialGrade,
  MaterialSlotEntry,
  PartTypeId,
  StarlightTier,
} from '../../types/gear';
import { getMainPartLabel } from '../../utils/getMainPartLabel';
import { toRoman } from '../../utils/toRoman';
import { MaterialSwatch } from '../ui/MaterialSwatch';

const STARLIGHT_TIER_OPTIONS: readonly StarlightTier[] = [0, 1, 2, 3];

interface ForgePartSlotCardProps {
  partType: PartTypeId;
  gearType: GearTypeDef;
  isRequired: boolean;
  entries: MaterialSlotEntry[];
  pool: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  onAddMaterial: (pt: PartTypeId) => void;
  onUpdateEntries: (pt: PartTypeId, nextEntries: MaterialSlotEntry[]) => void;
  onInspectMaterial: (materialId: string) => void;
}

export const ForgePartSlotCard = memo(function ForgePartSlotCard({
  partType,
  gearType,
  isRequired,
  entries,
  pool,
  materialMap,
  onAddMaterial,
  onUpdateEntries,
  onInspectMaterial,
}: ForgePartSlotCardProps) {
  const meta = PART_TYPE_LABELS[partType];
  const maxSlots = partType === 'main' ? Math.max(4, gearType.mainMaterialCount) : 4;
  const slotHeading =
    partType === 'main'
      ? getMainPartLabel(gearType.id, gearType.category, gearType.name)
      : (meta?.label ?? partType);

  return (
    <div className="slot-section">
      <div className="slot-header">
        <div>
          <div className="slot-title-row">
            <h2 className="slot-title">{slotHeading}</h2>
            <span className={`chip ${isRequired ? 'chip-neutral-strong' : ''}`}>
              {isRequired ? 'Required' : 'Optional'}
            </span>
            {partType === 'main' ? (
              <span className="chip num">Blueprint uses {gearType.mainMaterialCount}</span>
            ) : null}
          </div>
          <p className="slot-desc">{meta?.description}</p>
        </div>

        <div className="row-wrap">
          {entries.length < maxSlots ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onAddMaterial(partType)}
            >
              <Plus size={14} aria-hidden="true" /> Mix material
            </button>
          ) : null}
          {!isRequired ? (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onUpdateEntries(partType, [])}
            >
              Remove slot
            </button>
          ) : null}
        </div>
      </div>

      <div className="slot-entries">
        {entries.map((entry, idx) => {
          const mat = materialMap.get(entry.materialId);
          return (
            <div key={idx} className="material-entry-row">
              <div className="mat-select-wrap">
                <button
                  type="button"
                  className="swatch-btn"
                  title={mat ? `Inspect ${mat.name} in Materials` : undefined}
                  aria-label={mat ? `Inspect ${mat.name}` : 'Inspect material'}
                  onClick={() => mat && onInspectMaterial(mat.id)}
                >
                  <MaterialSwatch color={mat?.color} />
                </button>
                <select
                  className="field-select"
                  aria-label={`${meta?.short ?? partType} material ${idx + 1}`}
                  value={entry.materialId}
                  onChange={(e) => {
                    const next = [...entries];
                    next[idx] = { ...entry, materialId: e.target.value };
                    onUpdateEntries(partType, next);
                  }}
                >
                  {pool.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.source === 'alloy'
                        ? `[Alloy] ${m.name}`
                        : m.source === 'custom'
                          ? `[Pack] ${m.name}`
                          : m.name}
                    </option>
                  ))}
                </select>
              </div>

              <select
                className="field-select num"
                aria-label={`${meta?.short ?? partType} material ${idx + 1} grade`}
                value={entry.grade}
                onChange={(e) => {
                  const next = [...entries];
                  next[idx] = {
                    ...entry,
                    grade: e.target.value as MaterialGrade,
                  };
                  onUpdateEntries(partType, next);
                }}
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g === 'NONE' ? 'No grade' : `${g} (+${GRADE_BONUS_PERCENT[g]}%)`}
                  </option>
                ))}
              </select>

              <div className="material-entry-controls">
                <div
                  className="starlight-group"
                  role="group"
                  aria-label={`${meta?.short ?? partType} material ${idx + 1} starlight tier`}
                >
                  {STARLIGHT_TIER_OPTIONS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      className="starlight-btn"
                      data-tier={tier}
                      aria-pressed={entry.starcharged === tier}
                      onClick={() => {
                        const next = [...entries];
                        next[idx] = { ...entry, starcharged: tier };
                        onUpdateEntries(partType, next);
                      }}
                      title={tier === 0 ? 'Uncharged' : `Starcharged ${toRoman(tier)}`}
                    >
                      {tier === 0 ? '0' : toRoman(tier)}
                    </button>
                  ))}
                </div>

                {entries.length > 1 || !isRequired ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    aria-label={`Remove ${meta?.short ?? partType} material ${idx + 1}`}
                    onClick={() =>
                      onUpdateEntries(
                        partType,
                        entries.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <span style={{ width: 32, flexShrink: 0 }} aria-hidden="true" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
