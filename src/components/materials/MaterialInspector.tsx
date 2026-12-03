import { memo, useMemo } from 'react';
import { Anvil, Trash2 } from 'lucide-react';
import { getStatDisplayLabel } from '../../engine/catalog/getStatDisplayLabel';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import type { MaterialDef, PartTypeId, TraitDef } from '../../types/gear';
import { formatStatModifier } from '../../utils/formatStatModifier';
import { MaterialSwatch } from '../ui/MaterialSwatch';

interface MaterialInspectorProps {
  material: MaterialDef;
  activePartTab: PartTypeId;
  traitMap: Map<string, TraitDef>;
  isCustomMaterial: boolean;
  onUseInForge: (materialId: string, partType: PartTypeId) => void;
  onInspectTrait: (traitId: string) => void;
  onDeleteCustomMaterial: (id: string) => void;
}

export const MaterialInspector = memo(function MaterialInspector({
  material,
  activePartTab,
  traitMap,
  isCustomMaterial,
  onUseInForge,
  onInspectTrait,
  onDeleteCustomMaterial,
}: MaterialInspectorProps) {
  const orderedParts = useMemo(() => {
    return Object.entries(material.parts).sort(([a], [b]) => {
      if (a === activePartTab) return -1;
      if (b === activePartTab) return 1;
      return 0;
    });
  }, [material, activePartTab]);

  return (
    <div className="stack-md">
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="row-wrap" style={{ alignItems: 'center' }}>
          <MaterialSwatch color={material.color} size="lg" />
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)' }}>{material.name}</h2>
            <div className="mono meta-text">{material.ingredient || material.id}</div>
          </div>
        </div>
        {isCustomMaterial ? (
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            aria-label={`Remove custom material ${material.name}`}
            onClick={() => onDeleteCustomMaterial(material.id)}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="row-wrap">
        {material.categories.map((c) => (
          <span key={c} className="chip">
            {c}
          </span>
        ))}
        <span className="chip">{material.canSalvage ? 'Salvageable' : 'Non-salvageable'}</span>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={() =>
          onUseInForge(
            material.id,
            material.parts[activePartTab]
              ? activePartTab
              : (Object.keys(material.parts)[0] as PartTypeId)
          )
        }
      >
        <Anvil size={15} aria-hidden="true" />
        Build with {material.name} in Forge
      </button>

      {orderedParts.map(([pt, pd]) => (
        <div
          key={pt}
          className="stack-sm"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 'var(--space-3)',
          }}
        >
          <div className="row-between">
            <h3 style={{ fontSize: 'var(--text-sm)' }}>
              {PART_TYPE_LABELS[pt as PartTypeId]?.label ?? pt}
              {pt === activePartTab && activePartTab !== 'main' ? (
                <span className="chip chip-neutral-strong" style={{ marginInlineStart: 8 }}>
                  Active slot
                </span>
              ) : null}
            </h3>
            {pd.harvestTier ? (
              <span className="chip chip-info num">Tier {pd.harvestTier.levelHint}</span>
            ) : null}
          </div>

          <div className="stat-rows">
            {Object.entries(pd.stats)
              .filter(([k]) => !k.startsWith('armor/'))
              .map(([k, mods]) => (
                <div key={k} className="stat-row" style={{ paddingBlock: 6 }}>
                  <span className="stat-label">{getStatDisplayLabel(k)}</span>
                  <span className="stat-value num">{mods.map(formatStatModifier).join(', ')}</span>
                </div>
              ))}
          </div>

          {pd.traits.length > 0 ? (
            <div className="row-wrap">
              {pd.traits.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onInspectTrait(t.trait)}
                >
                  {traitMap.get(t.trait)?.name ?? t.trait} Lv.{t.level}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
});
