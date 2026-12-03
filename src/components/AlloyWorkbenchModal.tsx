import { useEffect, useMemo, useRef, useState } from 'react';
import { FlaskConical, Plus, Trash2, X } from 'lucide-react';
import { buildCompoundAlloy } from '../engine/calculator';
import type { AlloyMakerType, CustomAlloyRecipe, MaterialDef } from '../engine/types';

interface AlloyWorkbenchModalProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  savedAlloys: CustomAlloyRecipe[];
  onSaveAlloy: (recipe: CustomAlloyRecipe) => void;
  onDeleteAlloy: (id: string) => void;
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
    note: 'Weaves 2–4 organic/fabric materials for grips, linings, and cords.',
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
    note: 'Early-game fuel-free alloyer. Applies −20% Crude penalty to synergy stats.',
  },
];

export function AlloyWorkbenchModal({
  open,
  onClose,
  materials,
  materialMap,
  savedAlloys,
  onSaveAlloy,
  onDeleteAlloy,
}: AlloyWorkbenchModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [maker, setMaker] = useState<AlloyMakerType>('metal_alloyer');
  const [name, setName] = useState('Crimson-Azure Alloy');
  const [subIds, setSubIds] = useState<string[]>(['crimson_steel', 'azure_electrum']);
  const [error, setError] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
      setError('');
    } else if (dlg.open) {
      dlg.close();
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
      setSubIds([pool[0].id, pool[1].id]);
    }
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Give your alloy a name before saving.');
      return;
    }
    if (!previewAlloy || Object.keys(previewAlloy.parts).length === 0) {
      setError('Selected materials share no compatible part slots.');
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FlaskConical size={18} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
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
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
            {activeMaker.note} Note: compounding strips existing Grades and Starlight Charge from
            input materials—always Grade and Starcharge the finished alloy in the Forge Simulator.
          </p>

          <div>
            <label
              htmlFor="alloy-name-input"
              style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginBottom: 4 }}
            >
              Alloy name
            </label>
            <input
              id="alloy-name-input"
              type="text"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tyrian-Ignitium Super Alloy"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Sub-materials ({subIds.length} / 4)
              </span>
              {subIds.length < 4 && eligibleMaterials.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setSubIds([...subIds, eligibleMaterials[0].id])}
                >
                  <Plus size={14} aria-hidden="true" /> Add material
                </button>
              )}
            </div>

            {subIds.map((sid, idx) => {
              const mat = materialMap.get(sid);
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className="swatch"
                    style={{ backgroundColor: mat?.color ?? '#94A3B8' }}
                  />
                  <select
                    className="field-select"
                    aria-label={`Alloy ingredient ${idx + 1}`}
                    value={sid}
                    onChange={(e) => {
                      const next = [...subIds];
                      next[idx] = e.target.value;
                      setSubIds(next);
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
                      onClick={() => setSubIds(subIds.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {syn && previewAlloy && (
            <div className="well" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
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
                  Synergy {Math.round(syn.synergy * 100)}%
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 8,
                  fontSize: 'var(--text-xs)',
                }}
              >
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Base ({syn.uniqueCount} unique)</span>
                  <div className="num">{Math.round(syn.baseSynergy * 100)}%</div>
                </div>
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Category bonus</span>
                  <div className="num">
                    {syn.noSharedCategoryPenalty < 0
                      ? `${Math.round(syn.noSharedCategoryPenalty * 100)}% (none shared)`
                      : `+${(syn.sharedCategoryBonus * 100).toFixed(1)}%`}
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--ink-muted)' }}>Rarity spread</span>
                  <div className="num">{(syn.rarityPenalty * 100).toFixed(1)}%</div>
                </div>
                {syn.traitAdjustment !== 0 && (
                  <div>
                    <span style={{ color: 'var(--ink-muted)' }}>Trait synergy</span>
                    <div className="num">
                      {syn.traitAdjustment > 0 ? '+' : ''}
                      {(syn.traitAdjustment * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>

              {mainStats && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 12,
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: 'var(--text-xs)',
                  }}
                >
                  {mainStats.durability?.[0] && (
                    <span>
                      Dur <strong className="num">{Math.round(mainStats.durability[0].value)}</strong>
                    </span>
                  )}
                  {mainStats.attack_damage?.[0] && (
                    <span>
                      Dmg <strong className="num">{mainStats.attack_damage[0].value.toFixed(2)}</strong>
                    </span>
                  )}
                  {mainStats.harvest_speed?.[0] && (
                    <span>
                      Speed <strong className="num">{mainStats.harvest_speed[0].value.toFixed(2)}</strong>
                    </span>
                  )}
                  {mainStats.armor?.[0] && (
                    <span>
                      Armor <strong className="num">{mainStats.armor[0].value.toFixed(1)}</strong>
                    </span>
                  )}
                  <span>
                    Slots:{' '}
                    <strong>{Object.keys(previewAlloy.parts).join(', ') || 'None'}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {error && <div className="inline-error">{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Done
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              Save Alloy to Catalog
            </button>
          </div>

          {savedAlloys.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink-muted)',
                  marginBottom: 8,
                }}
              >
                Saved Alloys ({savedAlloys.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {savedAlloys.map((a) => {
                  const built = materialMap.get(a.id);
                  return (
                    <div
                      key={a.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-recessed)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)' }}>
                        <span
                          className="swatch"
                          style={{ backgroundColor: built?.color ?? '#94A3B8' }}
                        />
                        <strong>{a.name}</strong>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                          {a.subMaterialIds
                            .map((id) => materialMap.get(id)?.name ?? id)
                            .join(' + ')}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label={`Delete alloy ${a.name}`}
                        onClick={() => onDeleteAlloy(a.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
