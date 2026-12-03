import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import type { MaterialDef, PartTypeId } from '../../types/gear';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { formatPercent } from '../../utils/formatPercent';
import { formatSigned } from '../../utils/formatSigned';
import { MaterialSwatch } from '../ui/MaterialSwatch';
import { SynergyBadge } from '../ui/SynergyBadge';

interface AlloyPreviewCardProps {
  previewAlloy: MaterialDef;
}

export function AlloyPreviewCard({ previewAlloy }: AlloyPreviewCardProps) {
  const syn = previewAlloy.alloyMeta?.synergyBreakdown;
  if (!syn) return null;

  const mainStats = previewAlloy.parts.main?.stats;
  const formattedSlots =
    Object.keys(previewAlloy.parts)
      .map((pt) => PART_TYPE_LABELS[pt as PartTypeId]?.short ?? pt)
      .join(', ') || 'None';

  return (
    <div className="well stack-sm">
      <div className="row-between">
        <span className="row-wrap" style={{ fontWeight: 600 }}>
          <MaterialSwatch color={previewAlloy.color} size="lg" />
          <span>{previewAlloy.name}</span>
        </span>
        <SynergyBadge synergy={syn.synergy} />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 'var(--space-2)',
        }}
      >
        <div>
          <div className="meta-text">Base ({syn.uniqueCount} unique)</div>
          <div className="num" style={{ fontWeight: 600 }}>
            {formatPercent(syn.baseSynergy, 0)}
          </div>
        </div>
        <div>
          <div className="meta-text">Category bonus</div>
          <div className="num" style={{ fontWeight: 600 }}>
            {syn.noSharedCategoryPenalty < 0
              ? `${formatSigned(syn.noSharedCategoryPenalty * 100, 0, '%')} (none shared)`
              : formatSigned(syn.sharedCategoryBonus * 100, 1, '%')}
          </div>
        </div>
        <div>
          <div className="meta-text">Rarity spread</div>
          <div className="num" style={{ fontWeight: 600 }}>
            {formatSigned(syn.rarityPenalty * 100, 1, '%')}
          </div>
        </div>
        {syn.traitAdjustment !== 0 ? (
          <div>
            <div className="meta-text">Trait synergy</div>
            <div className="num" style={{ fontWeight: 600 }}>
              {formatSigned(syn.traitAdjustment * 100, 1, '%')}
            </div>
          </div>
        ) : null}
      </div>

      {mainStats ? (
        <div
          className="row-wrap secondary-text"
          style={{
            paddingTop: 'var(--space-2)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          {mainStats.durability?.[0] ? (
            <span>
              Durability <strong className="num">{formatInt(mainStats.durability[0].value)}</strong>
            </span>
          ) : null}
          {mainStats.attack_damage?.[0] ? (
            <span>
              Damage{' '}
              <strong className="num">{formatFixed(mainStats.attack_damage[0].value, 2)}</strong>
            </span>
          ) : null}
          {mainStats.harvest_speed?.[0] ? (
            <span>
              Speed{' '}
              <strong className="num">{formatFixed(mainStats.harvest_speed[0].value, 1)}</strong>
            </span>
          ) : null}
          {mainStats.armor?.[0] ? (
            <span>
              Armor <strong className="num">{formatFixed(mainStats.armor[0].value, 1)}</strong>
            </span>
          ) : null}
          <span>
            Slots: <strong>{formattedSlots}</strong>
          </span>
        </div>
      ) : null}
    </div>
  );
}
