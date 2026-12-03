import { memo } from 'react';
import { Sparkles } from 'lucide-react';
import type { ResolvedTrait } from '../../types/gear';
import { toRoman } from '../../utils/toRoman';

interface ForgeTraitsPanelProps {
  activeTraits: ResolvedTrait[];
  inactiveTraits: ResolvedTrait[];
  onInspectTrait: (traitId: string) => void;
}

export const ForgeTraitsPanel = memo(function ForgeTraitsPanel({
  activeTraits,
  inactiveTraits,
  onInspectTrait,
}: ForgeTraitsPanelProps) {
  const totalCount = activeTraits.length + inactiveTraits.length;

  return (
    <div className="panel panel-tight">
      <div className="panel-header" style={{ marginBottom: 'var(--space-3)' }}>
        <h3 className="panel-title row-wrap">
          <Sparkles size={15} aria-hidden="true" />
          <span>
            Traits ({activeTraits.length} active
            {inactiveTraits.length > 0 ? `, ${inactiveTraits.length} inactive` : ''})
          </span>
        </h3>
      </div>

      {totalCount === 0 ? (
        <p className="secondary-text">
          No traits granted by this material mix. Add a Tip, Grip, or alloyed Main material to
          layer traits.
        </p>
      ) : (
        <div className="trait-stack">
          {activeTraits.map((t) => (
            <div key={t.traitId} className="trait-item">
              <div className="trait-item-top">
                <button
                  type="button"
                  className="trait-name-btn"
                  onClick={() => onInspectTrait(t.traitId)}
                >
                  {t.name} {toRoman(t.level)}
                </button>
                <span className="chip num">Max {toRoman(t.maxLevel)}</span>
              </div>
              <p className="trait-desc">{t.description}</p>
              <span className="meta-text">From: {t.sources.join(', ')}</span>
            </div>
          ))}

          {inactiveTraits.map((t) => (
            <div key={t.traitId} className="trait-item trait-item-inactive">
              <div className="trait-item-top">
                <button
                  type="button"
                  className="trait-name-btn"
                  onClick={() => onInspectTrait(t.traitId)}
                >
                  {t.name} {toRoman(t.level)}
                </button>
                <span className="chip chip-warning">Condition unmet</span>
              </div>
              <p className="trait-reason">{t.inactiveReasons.join(' · ')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
