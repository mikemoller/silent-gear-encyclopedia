import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import type { PartDef, PartTypeId } from '../../types/gear';
import { formatInt } from '../../utils/formatInt';

interface ForgeOptionalUpgradesProps {
  gearTypeName: string;
  unaddedOptionalSlots: PartTypeId[];
  validUpgrades: PartDef[];
  activeMiscUpgrades: string[];
  hasDamageScalingTrait: boolean;
  damageRatio: number;
  onAddOptionalSlot: (pt: PartTypeId) => void;
  onToggleMiscUpgrade: (upgId: string) => void;
  onChangeDamageRatio: (ratio: number) => void;
}

export function ForgeOptionalUpgrades({
  gearTypeName,
  unaddedOptionalSlots,
  validUpgrades,
  activeMiscUpgrades,
  hasDamageScalingTrait,
  damageRatio,
  onAddOptionalSlot,
  onToggleMiscUpgrade,
  onChangeDamageRatio,
}: ForgeOptionalUpgradesProps) {
  const activeUpgradeSet = useMemo(() => new Set(activeMiscUpgrades), [activeMiscUpgrades]);

  return (
    <>
      {unaddedOptionalSlots.length > 0 ? (
        <div className="slot-section stack-sm">
          <div className="meta-text" style={{ fontWeight: 600 }}>
            Add optional upgrade parts
          </div>
          <div className="optional-bar">
            {unaddedOptionalSlots.map((pt) => (
              <button
                key={pt}
                type="button"
                className="btn btn-sm"
                onClick={() => onAddOptionalSlot(pt)}
              >
                <Plus size={14} aria-hidden="true" />
                {PART_TYPE_LABELS[pt]?.short ?? pt}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {validUpgrades.length > 0 ? (
        <div className="slot-section stack-sm">
          <div className="meta-text" style={{ fontWeight: 600 }}>
            Misc upgrades ({gearTypeName})
          </div>
          <div className="row-wrap" style={{ gap: 'var(--space-4)' }}>
            {validUpgrades.map((u) => (
              <label key={u.id} className="check-row">
                <input
                  type="checkbox"
                  checked={activeUpgradeSet.has(u.id)}
                  onChange={() => onToggleMiscUpgrade(u.id)}
                />
                <span>{u.name}</span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      {hasDamageScalingTrait ? (
        <div className="slot-section stack-sm">
          <div className="row-between">
            <label
              htmlFor="damage-ratio-slider"
              className="field-label"
              style={{ marginBottom: 0 }}
            >
              Simulated tool wear (scales Accelerate, Brittle, Mighty)
            </label>
            <span className="num" style={{ fontWeight: 600 }}>
              {formatInt(damageRatio * 100)}% damaged
            </span>
          </div>
          <input
            id="damage-ratio-slider"
            type="range"
            min={0}
            max={100}
            value={Math.round(damageRatio * 100)}
            onChange={(e) => onChangeDamageRatio(Number(e.target.value) / 100)}
            style={{ width: '100%', accentColor: 'var(--color-accent)' }}
          />
        </div>
      ) : null}
    </>
  );
}
