import { useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { calculateSynergy } from '../../engine/synergy/calculateSynergy';
import type { MaterialDef } from '../../types/gear';
import { formatPercent } from '../../utils/formatPercent';
import { formatSigned } from '../../utils/formatSigned';
import { IngredientListEditor } from '../ui/IngredientListEditor';
import { SynergyBadge } from '../ui/SynergyBadge';

interface SynergySandboxProps {
  nonVariantMainMats: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
}

export function SynergySandbox({
  nonVariantMainMats,
  materialMap,
}: SynergySandboxProps) {
  const [synMatIds, setSynMatIds] = useState<string[]>([
    'crimson_steel',
    'azure_electrum',
    'tyrian_steel',
  ]);

  const synMaterials = useMemo(
    () => synMatIds.map((id) => materialMap.get(id)).filter((m): m is MaterialDef => Boolean(m)),
    [synMatIds, materialMap]
  );
  const synBreakdown = useMemo(() => calculateSynergy(synMaterials, 'main', []), [synMaterials]);

  return (
    <div className="panel stack-md">
      <div className="row-between">
        <h2 className="row-wrap" style={{ fontSize: 'var(--text-lg)' }}>
          <FlaskConical size={17} aria-hidden="true" />
          <span>Synergy Sandbox</span>
        </h2>
        <SynergyBadge synergy={synBreakdown.synergy} />
      </div>
      <p className="secondary-text">
        Test 2–4 alloy ingredients to optimize category overlap and minimize rarity spread before
        crafting in an Alloy Forge or Super Alloyer.
      </p>

      <div className="stack-sm">
        <IngredientListEditor
          selectedIds={synMatIds}
          eligibleMaterials={nonVariantMainMats}
          materialMap={materialMap}
          ariaLabelPrefix="Synergy material"
          onChange={setSynMatIds}
        />
        {synMatIds.length < 4 ? (
          <button
            type="button"
            className="btn btn-sm"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => setSynMatIds((prev) => [...prev, 'blaze_gold'])}
          >
            + Add ingredient ({synMatIds.length} / 4)
          </button>
        ) : null}
      </div>

      <div className="stat-rows well">
        <div className="stat-row">
          <span className="stat-label">Base ({synBreakdown.uniqueCount} unique)</span>
          <span className="stat-value num">{formatPercent(synBreakdown.baseSynergy, 1)}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Shared category bonus</span>
          <span className="stat-value num stat-delta-pos">
            {formatSigned(synBreakdown.sharedCategoryBonus * 100, 1, '%')}
          </span>
        </div>
        {synBreakdown.noSharedCategoryPenalty < 0 ? (
          <div className="stat-row">
            <span className="stat-label">No shared category penalty</span>
            <span className="stat-value num stat-delta-neg">
              {formatSigned(synBreakdown.noSharedCategoryPenalty * 100, 1, '%')}
            </span>
          </div>
        ) : null}
        <div className="stat-row">
          <span className="stat-label">Rarity spread penalty</span>
          <span className="stat-value num">
            {formatSigned(synBreakdown.rarityPenalty * 100, 1, '%')}
          </span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Final Synergy</span>
          <span className="stat-value num" style={{ fontWeight: 600 }}>
            {formatPercent(synBreakdown.synergy, 1)}
          </span>
        </div>
      </div>
    </div>
  );
}
