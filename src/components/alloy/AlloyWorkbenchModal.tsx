import { useMemo, useRef, useState } from 'react';
import { FlaskConical, Plus } from 'lucide-react';
import { buildCompoundAlloy } from '../../engine/alloys/buildCompoundAlloy';
import { ALLOY_MAKERS } from '../../engine/catalog/alloyMakers';
import { filterMaterialsForAlloyMaker } from '../../engine/materials/filterMaterialsForAlloyMaker';
import { useAppState } from '../../hooks/useAppState';
import type { AlloyMakerType, MaterialDef, PartTypeId } from '../../types/gear';
import { IngredientListEditor } from '../ui/IngredientListEditor';
import { ModalDialog } from '../ui/ModalDialog';
import { AlloyPreviewCard } from './AlloyPreviewCard';
import { SavedAlloysList } from './SavedAlloysList';

function suggestAlloyName(subIds: string[], materialMap: Map<string, MaterialDef>): string {
  const names = subIds
    .map((id) => materialMap.get(id)?.name.split(' ')[0])
    .filter((n): n is string => Boolean(n));
  const unique = Array.from(new Set(names)).slice(0, 2);
  if (unique.length === 0) return 'Custom Alloy';
  return `${unique.join('-')} Alloy`;
}

export function AlloyWorkbenchModal() {
  const {
    state: { alloyModalOpen, materials, materialMap, savedAlloys },
    actions: { setAlloyModalOpen, saveAlloy, deleteAlloy, useMaterialInForge },
  } = useAppState();

  const nameInputRef = useRef<HTMLInputElement>(null);

  const [maker, setMaker] = useState<AlloyMakerType>('metal_alloyer');
  const [subIds, setSubIds] = useState<string[]>(['crimson_steel', 'azure_electrum']);
  const [name, setName] = useState('Crimson-Azure Alloy');
  const [nameEditedManually, setNameEditedManually] = useState(false);
  const [error, setError] = useState('');

  const activeMaker = ALLOY_MAKERS.find((m) => m.id === maker)!;

  const eligibleMaterials = useMemo(
    () => filterMaterialsForAlloyMaker(materials, activeMaker.filterCat),
    [materials, activeMaker.filterCat]
  );

  const previewAlloy = useMemo(
    () =>
      buildCompoundAlloy(
        {
          id: 'alloy/preview',
          name: name.trim() || 'Custom Alloy',
          maker,
          subMaterialIds: subIds,
        },
        materialMap
      ),
    [maker, name, subIds, materialMap]
  );

  const updateIngredients = (nextIds: string[]) => {
    setSubIds(nextIds);
    if (!nameEditedManually) {
      setName(suggestAlloyName(nextIds, materialMap));
    }
  };

  const handleMakerChange = (nextMaker: AlloyMakerType) => {
    setMaker(nextMaker);
    const def = ALLOY_MAKERS.find((m) => m.id === nextMaker)!;
    const pool = filterMaterialsForAlloyMaker(materials, def.filterCat);
    if (pool.length >= 2) {
      updateIngredients([pool[0].id, pool[1].id]);
    }
  };

  const handleClose = () => setAlloyModalOpen(false);

  const handleSave = () => {
    if (!name.trim()) {
      setError('Enter a name for this alloy before saving.');
      nameInputRef.current?.focus();
      return;
    }
    if (!previewAlloy || Object.keys(previewAlloy.parts).length === 0) {
      setError(
        'Selected materials share no compatible part slots. Choose materials with overlapping slots.'
      );
      return;
    }
    saveAlloy({
      id: `alloy/${Date.now().toString(36)}`,
      name: name.trim(),
      maker,
      subMaterialIds: [...subIds],
    });
    setError('');
  };

  const handleUseAlloyInForge = (alloyId: string, slot: PartTypeId) => {
    setAlloyModalOpen(false);
    useMaterialInForge(alloyId, slot);
  };

  return (
    <ModalDialog.Root
      open={alloyModalOpen}
      onClose={handleClose}
      onOpen={() => setError('')}
      ariaLabelledBy="alloy-modal-title"
    >
      <ModalDialog.Header closeLabel="Close Alloy Workbench">
        <div className="row-wrap">
          <FlaskConical size={18} aria-hidden="true" />
          <h2 id="alloy-modal-title" style={{ fontSize: 'var(--text-lg)' }}>
            Alloy Workbench
          </h2>
        </div>
      </ModalDialog.Header>

      <ModalDialog.Body>
        <div className="gear-pill-row" role="group" aria-label="Alloy station type">
          {ALLOY_MAKERS.map((m) => (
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
            {subIds.length < 4 && eligibleMaterials.length > 0 ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => updateIngredients([...subIds, eligibleMaterials[0].id])}
              >
                <Plus size={14} aria-hidden="true" /> Add material
              </button>
            ) : null}
          </div>

          <IngredientListEditor
            selectedIds={subIds}
            eligibleMaterials={eligibleMaterials}
            materialMap={materialMap}
            ariaLabelPrefix="Alloy ingredient"
            onChange={updateIngredients}
          />
        </div>

        {previewAlloy ? <AlloyPreviewCard previewAlloy={previewAlloy} /> : null}

        {error ? (
          <div id="alloy-modal-error" role="alert" className="inline-error">
            {error}
          </div>
        ) : null}

        <SavedAlloysList
          savedAlloys={savedAlloys}
          materialMap={materialMap}
          onUseAlloyInForge={handleUseAlloyInForge}
          onDeleteAlloy={deleteAlloy}
        />
      </ModalDialog.Body>

      <ModalDialog.Footer>
        <button type="button" className="btn" onClick={handleClose}>
          Done
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          Save alloy to catalog
        </button>
      </ModalDialog.Footer>
    </ModalDialog.Root>
  );
}
