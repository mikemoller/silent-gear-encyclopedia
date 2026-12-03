import type { CustomAlloyRecipe, GearBuild, MaterialDef, PartTypeId, TraitDef } from './gear';
import type {
  AppTheme,
  ShareDialogState,
  ToastState,
  ToolsSubTabId,
  WorkspaceTab,
} from './navigation';
import type { ModpackPreset, ModpackPresetId } from './presets';

export interface AppStateSlice {
  activeTab: WorkspaceTab;
  learnSection: string | undefined;
  selectedMaterialId: string | null;
  materialsPartTab: PartTypeId;
  selectedTraitId: string | null;
  toolsSubTab: ToolsSubTabId;
  presetId: ModpackPresetId;
  activePreset: ModpackPreset;
  theme: AppTheme;
  build: GearBuild;
  compareBuild: GearBuild | null;
  savedBuilds: GearBuild[];
  savedAlloys: CustomAlloyRecipe[];
  customMaterials: MaterialDef[];
  materials: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
  allTraits: TraitDef[];
  traitMap: Map<string, TraitDef>;
  extraTraitMap: Map<string, TraitDef>;
  paletteOpen: boolean;
  alloyModalOpen: boolean;
  shareDialog: ShareDialogState | null;
  toast: ToastState | null;
}

export interface AppActionsSlice {
  navigateTab: (tab: WorkspaceTab) => void;
  setLearnSection: (section: string | undefined) => void;
  navigateLearn: (section: string) => void;
  setSelectedMaterialId: (id: string | null) => void;
  setMaterialsPartTab: (partTab: PartTypeId) => void;
  setSelectedTraitId: (id: string | null) => void;
  setToolsSubTab: (subTab: ToolsSubTabId) => void;
  selectPreset: (presetId: ModpackPresetId) => void;
  toggleTheme: () => void;
  setBuild: (next: GearBuild) => void;
  setCompareBuild: (next: GearBuild | null) => void;
  saveBuild: (build: GearBuild) => void;
  deleteSavedBuild: (id: string) => void;
  saveAlloy: (recipe: CustomAlloyRecipe) => void;
  deleteAlloy: (id: string) => void;
  importCustomMaterial: (mat: MaterialDef) => void;
  deleteCustomMaterial: (id: string) => void;
  useMaterialInForge: (materialId: string, partType: PartTypeId) => void;
  inspectMaterial: (materialId: string) => void;
  inspectTrait: (traitId: string) => void;
  jumpToForge: (gearTypeId?: string) => void;
  jumpToTools: (subTab?: ToolsSubTabId) => void;
  copyShareLink: (targetBuild?: GearBuild) => Promise<boolean>;
  setPaletteOpen: (open: boolean) => void;
  setAlloyModalOpen: (open: boolean) => void;
  closeShareDialog: () => void;
  showToast: (toast: ToastState | null) => void;
}

export interface AppContextValue {
  state: AppStateSlice;
  actions: AppActionsSlice;
}
