import type { CustomAlloyRecipe, GearBuild, PartTypeId } from './gear';
import type { ModpackPresetId } from './presets';

export type WorkspaceTab = 'forge' | 'learn' | 'materials' | 'traits';

export type ToolsSubTabId = 'traits' | 'grader' | 'starlight' | 'repair';

export type AppTheme = 'dark' | 'light';

/** Navigation state synced to the browser URL during normal browsing. */
export interface AppNavUrlState {
  tab: WorkspaceTab;
  section?: string;
  materialId?: string;
  traitId?: string;
  subTab?: ToolsSubTabId;
}

/** Full URL state read on load/popstate, including optional incoming share params. */
export interface AppUrlState extends AppNavUrlState {
  preset?: ModpackPresetId;
  partTab?: PartTypeId;
  buildEncoded?: string;
  compareEncoded?: string;
  alloysEncoded?: string;
}

export interface ShareBuildLinkOptions {
  build: GearBuild;
  preset?: ModpackPresetId;
  compareBuild?: GearBuild | null;
  alloys?: CustomAlloyRecipe[];
  baseUrl?: string;
}

export interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export interface ShareDialogState {
  url: string;
  label: string;
}
