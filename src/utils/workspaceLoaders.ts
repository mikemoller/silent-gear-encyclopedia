import type { WorkspaceTab } from '../types/navigation';

const loadLearnWorkspace = () => import('../components/learn/LearnWorkspace');
const loadMaterialsCodex = () => import('../components/materials/MaterialsCodex');
const loadTraitsAndTools = () => import('../components/tools/TraitsAndTools');
const loadCommandPalette = () => import('../components/palette/CommandPalette');
const loadAlloyWorkbenchModal = () => import('../components/alloy/AlloyWorkbenchModal');

function preloadWorkspace(tab: WorkspaceTab): void {
  if (tab === 'learn') void loadLearnWorkspace();
  else if (tab === 'materials') void loadMaterialsCodex();
  else if (tab === 'traits') void loadTraitsAndTools();
}

export const workspaceLoaders = {
  loadLearnWorkspace,
  loadMaterialsCodex,
  loadTraitsAndTools,
  loadCommandPalette,
  loadAlloyWorkbenchModal,
  preloadWorkspace,
};
