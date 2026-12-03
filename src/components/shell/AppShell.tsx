import { lazy, Suspense } from 'react';
import { useAppState } from '../../hooks/useAppState';
import { workspaceLoaders } from '../../utils/workspaceLoaders';
import { ForgeSimulator } from '../forge/ForgeSimulator';
import { WorkspaceFallback } from '../ui/WorkspaceFallback';
import { AppFooter } from './AppFooter';
import { ShareLinkDialog } from './ShareLinkDialog';
import { ToastNotification } from './ToastNotification';
import { TopBar } from './TopBar';

const LearnWorkspace = lazy(() =>
  workspaceLoaders.loadLearnWorkspace().then((m) => ({ default: m.LearnWorkspace }))
);
const MaterialsCodex = lazy(() =>
  workspaceLoaders.loadMaterialsCodex().then((m) => ({ default: m.MaterialsCodex }))
);
const TraitsAndTools = lazy(() =>
  workspaceLoaders.loadTraitsAndTools().then((m) => ({ default: m.TraitsAndTools }))
);
const CommandPalette = lazy(() =>
  workspaceLoaders.loadCommandPalette().then((m) => ({ default: m.CommandPalette }))
);
const AlloyWorkbenchModal = lazy(() =>
  workspaceLoaders.loadAlloyWorkbenchModal().then((m) => ({ default: m.AlloyWorkbenchModal }))
);

export function AppShell() {
  const {
    state: { activeTab, paletteOpen, alloyModalOpen, shareDialog },
  } = useAppState();

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <TopBar />

      <main id="main-content" className="main-content">
        {activeTab === 'forge' ? <ForgeSimulator /> : null}

        {activeTab === 'learn' ? (
          <Suspense fallback={<WorkspaceFallback />}>
            <LearnWorkspace />
          </Suspense>
        ) : null}

        {activeTab === 'materials' ? (
          <Suspense fallback={<WorkspaceFallback />}>
            <MaterialsCodex />
          </Suspense>
        ) : null}

        {activeTab === 'traits' ? (
          <Suspense fallback={<WorkspaceFallback />}>
            <TraitsAndTools />
          </Suspense>
        ) : null}
      </main>

      <AppFooter />

      {paletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      ) : null}

      {alloyModalOpen ? (
        <Suspense fallback={null}>
          <AlloyWorkbenchModal />
        </Suspense>
      ) : null}

      {shareDialog ? <ShareLinkDialog /> : null}

      <ToastNotification />
    </div>
  );
}
