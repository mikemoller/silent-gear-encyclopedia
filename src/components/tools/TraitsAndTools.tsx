import { useMemo } from 'react';
import { Dices, Sparkles, Wrench, Zap } from 'lucide-react';
import { useAppState } from '../../hooks/useAppState';
import type { ToolsSubTabId } from '../../types/navigation';
import { handleRovingTabKeyDown } from '../../utils/handleRovingTabKeyDown';
import { WorkspaceHeader } from '../ui/WorkspaceHeader';
import { GraderOddsCalculator } from './GraderOddsCalculator';
import { RepairAndSynergyView } from './RepairAndSynergyView';
import { StarlightSimulator } from './StarlightSimulator';
import { TraitsIndexView } from './TraitsIndexView';

const SUB_TABS: readonly { id: ToolsSubTabId; label: string; icon: typeof Sparkles }[] = [
  { id: 'traits', label: 'Traits', icon: Sparkles },
  { id: 'grader', label: 'Grader odds', icon: Dices },
  { id: 'starlight', label: 'Starlight', icon: Zap },
  { id: 'repair', label: 'Repair & synergy', icon: Wrench },
];

const SUB_TAB_IDS: readonly ToolsSubTabId[] = SUB_TABS.map((t) => t.id);

export function TraitsAndTools() {
  const {
    state: { toolsSubTab: subTab, allTraits, traitMap, materials, materialMap, selectedTraitId },
    actions: { setToolsSubTab, setSelectedTraitId, inspectMaterial },
  } = useAppState();

  const nonVariantMainMats = useMemo(
    () =>
      materials
        .filter((m) => !m.isVariant && m.source !== 'alloy' && Boolean(m.parts.main))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    [materials]
  );

  return (
    <section aria-labelledby="tools-heading">
      <WorkspaceHeader
        headingId="tools-heading"
        title="Traits & Tools"
        subtitle="Reverse trait lookup, Gaussian Material Grader odds, Starlight scaling, and Repair/Synergy calculators."
      >
        <div className="segmented" role="tablist" aria-label="Trait and calculator views">
          {SUB_TABS.map(({ id, label, icon: Icon }, idx) => (
            <button
              key={id}
              id={`tools-tab-${id}`}
              type="button"
              role="tab"
              className="segmented-item"
              aria-selected={subTab === id}
              aria-controls="tools-tabpanel"
              tabIndex={subTab === id ? 0 : -1}
              onClick={() => setToolsSubTab(id)}
              onKeyDown={(e) => handleRovingTabKeyDown(e, SUB_TAB_IDS, idx, setToolsSubTab)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{id === 'traits' ? `${label} (${allTraits.length})` : label}</span>
            </button>
          ))}
        </div>
      </WorkspaceHeader>

      <div id="tools-tabpanel" role="tabpanel" aria-labelledby={`tools-tab-${subTab}`}>
        {subTab === 'traits' ? (
          <TraitsIndexView
            traits={allTraits}
            traitMap={traitMap}
            materials={materials}
            selectedTraitId={selectedTraitId}
            onSelectTrait={setSelectedTraitId}
            onInspectMaterial={inspectMaterial}
          />
        ) : null}

        {subTab === 'grader' ? <GraderOddsCalculator /> : null}

        {subTab === 'starlight' ? (
          <StarlightSimulator nonVariantMainMats={nonVariantMainMats} materialMap={materialMap} />
        ) : null}

        {subTab === 'repair' ? (
          <RepairAndSynergyView nonVariantMainMats={nonVariantMainMats} materialMap={materialMap} />
        ) : null}
      </div>
    </section>
  );
}
