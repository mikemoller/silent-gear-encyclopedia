import { useEffect, useMemo, useRef, useState } from 'react';
import { Anvil, FlaskConical, Plus, Trash2, X } from 'lucide-react';
import { buildCompoundAlloy } from '../engine/calculator';
import { PART_TYPE_LABELS } from '../engine/data';
import { formatFixed, formatInt, formatPercent, formatSigned } from '../engine/format';
import type { AlloyMakerType, CustomAlloyRecipe, MaterialDef, PartTypeId } from '../engine/types';

interface AlloyWorkbenchModalProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  savedAlloys: CustomAlloyRecipe[];
  onSaveAlloy: (recipe: CustomAlloyRecipe) => void;
  onDeleteAlloy: (id: string) => void;
  onUseAlloyInForge: (alloyId: string, partType: PartTypeId) => void;
}

const MAKERS: {
  id: AlloyMakerType;
  label: string;
  filterCat: string | null;
  note: string;
}[] = [
  {
    id: 'metal_alloyer',
    label: 'Metal Alloyer',
    filterCat: 'metal',
    note: 'Combines 2–4 metals with full Synergy bonus and zero penalty.',
  },
  {
    id: 'recrystallizer',
    label: 'Recrystallizer',
    filterCat: 'gem',
    note: 'Fuses 2–4 gemstones (Diamond, Emerald, Quartz, Amethyst, Dimerald).',
  },
  {
    id: 'refabricator',
    label: 'Refabricator',
    filterCat: 'organic',
    note: 'Weaves 2–4 organic or fabric materials for grips, linings, and cords.',
  },
  {
    id: 'super_alloyer',
    label: 'Super Alloyer',
    filterCat: null,
    note: 'Cross-category endgame alloyer. Unmatched categories incur −20% Synergy.',
  },
  {
    id: 'crude_mixer',
    label: 'Crude Mixer',
    filterCat: null,
    note: 'Early-game fuel-free alloyer. Applies a −20% Crude penalty to stats.',
  },
];

function suggestAlloyName(subIds: string[], materialMap: Map<string, MaterialDef>): string {
  const names = subIds
    .map((id) => materialMap.get(id)?.name.split(' ')[0])
    .filter((n): n is string => Boolean(n));
  const unique = Array.from(new Set(names)).slice(0, 2);
  if (unique.length === 0) return 'Custom Alloy';
  return `${unique.join('-')} Alloy`;
}

export function AlloyWorkbenchModal({
  open,
  onClose,
  materials,
  materialMap,
  savedAlloys,
  onSaveAlloy,
  onDeleteAlloy,
  onUseAlloyInForge,
}: AlloyWorkbenchModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const [maker, setMaker] = useState<AlloyMakerType>('metal_alloyer');
  const [subIds, setSubIds] = useState<string[]>(['crimson_steel', 'azure_electrum']);
  const [name, setName] = useState('Crimson-Azure Alloy');
  const [nameEditedManually, setNameEditedManually] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      if (!dlg.open) dlg.showModal();
      setError('');
    } else if (dlg.open) {
      dlg.close();
      openerRef.current?.focus();
    }
  }, [open]);

  const activeMaker = MAKERS.find((m) => m.id === maker)!;

  const eligibleMaterials = useMemo(() => {
    const base = materials.filter((m) => m.source !== 'alloy' && !m.isVariant);
    if (!activeMaker.filterCat) return base;
    if (activeMaker.filterCat === 'organic') {
      return base.filter(
        (m) => m.categories.includes('organic') || m.categories.includes('fabric')
      );
    }
    return base.filter((m) => m.categories.includes(activeMaker.filterCat!));
  }, [materials, activeMaker.filterCat]);

  const previewAlloy = useMemo(() => {
    return buildCompoundAlloy(
      {
        id: 'alloy/preview',
        name: name.trim() || 'Custom Alloy',
        maker,
        subMaterialIds: subIds,
      },
      materialMap
    );
  }, [maker, name, subIds, materialMap]);

  const updateIngredients = (nextIds: string[]) => {
    setSubIds(nextIds);
    if (!nameEditedManually) {
      setName(suggestAlloyName(nextIds, materialMap));
    }
  };

  const handleMakerChange = (nextMaker: AlloyMakerType) => {
    setMaker(nextMaker);
    const def = MAKERS.find((m) => m.id === nextMaker)!;
    const pool = materials.filter((m) => {
      if (m.source === 'alloy' || m.isVariant) return false;
      if (!def.filterCat) return true;
      if (def.filterCat === 'organic') {
        return m.categories.includes('organic') || m.categories.includes('fabric');
      }
      return m.categories.includes(def.filterCat);
    });
    if (pool.length >= 2) {
      updateIngredients([pool[0].id, pool[1].id]);
    }
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Enter a name for this alloy before saving.');
      nameInputRef.current?.focus();
      return;
    }
    if (!previewAlloy || Object.keys(previewAlloy.parts).length === 0) {
      setError('Selected materials share no compatible part slots. Choose materials with overlapping slots.');
      return;
    }
    onSaveAlloy({
      id: `alloy/${Date.now().toString(36)}`,
      name: name.trim(),
      maker,
      subMaterialIds: [...subIds],
    });
    setError('');
  };

  const mainStats = previewAlloy?.parts.main?.stats;
  const syn = previewAlloy?.alloyMeta?.synergyBreakdown;
  const formattedSlots = previewAlloy
    ? Object.keys(previewAlloy.parts)
        .map((pt) => PART_TYPE_LABELS[pt]?.short ?? pt)
        .join(', ')
    : 'None';

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="alloy-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <div className="row-wrap">
            <FlaskConical size={18} aria-hidden="true" />
            <h2 id="alloy-modal-title" style={{ fontSize: 'var(--text-lg)' }}>
              Alloy Workbench
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close Alloy Workbench"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          <div className="gear-pill-row" role="group" aria-label="Alloy station type">
            {MAKERS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="gear-pill"
                aria-pressed={maker === m.id}
                onClick={() => handleMakerChange(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="secondary-text">
            {activeMaker.note} Compounding strips Grades and Starlight Charge from inputs, so grade
            and starcharge the finished alloy afterwards.
          </p>

          <div>
            <label htmlFor="alloy-name-input" className="field-label">
              Alloy name
            </label>
            <input
              ref={nameInputRef}
              id="alloy-name-input"
              type="text"
              enterKeyHint="done"
              className="field-input"
              aria-invalid={Boolean(error && !name.trim())}
              aria-describedby={error ? 'alloy-modal-error' : undefined}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameEditedManually(true);
                if (error) setError('');
              }}
              placeholder="Tyrian-Ignitium Super Alloy"
            />
          </div>

          <div className="stack-sm">
            <div className="row-between">
              <span className="field-label" style={{ marginBottom: 0 }}>
                Sub-materials ({subIds.length} / 4)
              </span>
              {subIds.length < 4 && eligibleMaterials.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => updateIngredients([...subIds, eligibleMaterials[0].id])}
                >
                  <Plus size={14} aria-hidden="true" /> Add material
                </button>
              )}
            </div>

            {subIds.map((sid, idx) => {
              const mat = materialMap.get(sid);
              return (
                <div key={idx} className="mat-select-wrap">
                  <span
                    className="swatch"
                    style={{ backgroundColor: mat?.color ?? 'var(--swatch-fallback)' }}
                  />
                  <select
                    className="field-select"
                    aria-label={`Alloy ingredient ${idx + 1}`}
                    value={sid}
                    onChange={(e) => {
                      const next = [...subIds];
                      next[idx] = e.target.value;
                      updateIngredients(next);
                    }}
                  >
                    {eligibleMaterials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.categories.slice(0, 2).join(', ')})
                      </option>
                    ))}
                  </select>
                  {subIds.length > 2 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      aria-label={`Remove ingredient ${idx + 1}`}
                      onClick={() => updateIngredients(subIds.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {syn && previewAlloy && (
            <div className="well stack-sm">
              <div className="row-between">
                <span className="row-wrap" style={{ fontWeight: 600 }}>
                  <span className="swatch swatch-lg" style={{ backgroundColor: previewAlloy.color }} />
                  <span>{previewAlloy.name}</span>
                </span>
                <span
                  className={`chip num ${
                    syn.synergy > 1
                      ? 'chip-positive'
                      : syn.synergy < 1
                        ? 'chip-negative'
                        : ''
                  }`}
                >
                  Synergy {formatPercent(syn.synergy, 0)}
                </span>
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
                {syn.traitAdjustment !== 0 && (
                  <div>
                    <div className="meta-text">Trait synergy</div>
                    <div className="num" style={{ fontWeight: 600 }}>
                      {formatSigned(syn.traitAdjustment * 100, 1, '%')}
                    </div>
                  </div>
                )}
              </div>

              {mainStats && (
                <div
                  className="row-wrap secondary-text"
                  style={{
                    paddingTop: 'var(--space-2)',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  {mainStats.durability?.[0] && (
                    <span>
                      Durability{' '}
                      <strong className="num">{formatInt(mainStats.durability[0].value)}</strong>
                    </span>
                  )}
                  {mainStats.attack_damage?.[0] && (
                    <span>
                      Damage{' '}
                      <strong className="num">
                        {formatFixed(mainStats.attack_damage[0].value, 2)}
                      </strong>
                    </span>
                  )}
                  {mainStats.harvest_speed?.[0] && (
                    <span>
                      Speed{' '}
                      <strong className="num">
                        {formatFixed(mainStats.harvest_speed[0].value, 1)}
                      </strong>
                    </span>
                  )}
                  {mainStats.armor?.[0] && (
                    <span>
                      Armor{' '}
                      <strong className="num">{formatFixed(mainStats.armor[0].value, 1)}</strong>
                    </span>
                  )}
                  <span>
                    Slots: <strong>{formattedSlots || 'None'}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {error && (
            <div id="alloy-modal-error" role="alert" className="inline-error">
              {error}
            </div>
          )}

          {savedAlloys.length > 0 && (
            <div className="stack-sm" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-3)' }}>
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
                        <span
                          className="swatch"
                          style={{ backgroundColor: built?.color ?? 'var(--swatch-fallback)' }}
                        />
                        <span style={{ fontWeight: 500 }}>{a.name}</span>
                        <span className="meta-text">
                          {a.subMaterialIds
                            .map((id) => materialMap.get(id)?.name ?? id)
                            .join(' + ')}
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
          )}
        </div>

        <div className="dialog-foot">
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            Save alloy to catalog
          </button>
        </div>
      </div>
    </dialog>
  );
}
