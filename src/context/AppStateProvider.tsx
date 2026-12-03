import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PRESET_BY_ID } from '../data/presetById';
import { buildCompoundAlloy } from '../engine/alloys/buildCompoundAlloy';
import { getReferencedAlloys } from '../engine/alloys/getReferencedAlloys';
import { mergeAlloys } from '../engine/alloys/mergeAlloys';
import { createDefaultBuild } from '../engine/builds/createDefaultBuild';
import { resolveInitialAppState } from '../engine/builds/resolveInitialAppState';
import { BUILTIN_MATERIALS } from '../engine/catalog/builtinMaterials';
import { GEAR_TYPE_BY_ID } from '../engine/catalog/gearTypeById';
import { PART_TYPE_LABELS } from '../engine/catalog/partTypeLabels';
import { TRAITS } from '../engine/catalog/traits';
import { createBuildShareUrl } from '../engine/url/createBuildShareUrl';
import { decodeAlloysFromUrl } from '../engine/url/decodeAlloysFromUrl';
import { decodeBuildFromUrl } from '../engine/url/decodeBuildFromUrl';
import { readUrlState } from '../engine/url/readUrlState';
import { writeUrlState } from '../engine/url/writeUrlState';
import { useGlobalShortcut } from '../hooks/useGlobalShortcut';
import type { AppActionsSlice, AppContextValue, AppStateSlice } from '../types/appState';
import type { CustomAlloyRecipe, GearBuild, MaterialDef, PartTypeId, TraitDef } from '../types/gear';
import type {
  AppTheme,
  ShareDialogState,
  ToastState,
  ToolsSubTabId,
  WorkspaceTab,
} from '../types/navigation';
import type { ModpackPresetId } from '../types/presets';
import { appStorage } from '../utils/appStorage';
import { copyTextToClipboard } from '../utils/copyTextToClipboard';
import { STORAGE_KEYS } from '../utils/storageKeys';
import { AppStateContext } from './appStateContext';

interface AppStateProviderProps {
  children: ReactNode;
}

export function AppStateProvider({ children }: AppStateProviderProps) {
  const [initialState] = useState(() => resolveInitialAppState());

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialState.tab);
  const [learnSection, setLearnSection] = useState<string | undefined>(initialState.section);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    initialState.materialId
  );
  const [materialsPartTab, setMaterialsPartTab] = useState<PartTypeId>(
    initialState.materialsPartTab
  );
  const [selectedTraitId, setSelectedTraitId] = useState<string | null>(initialState.traitId);
  const [toolsSubTab, setToolsSubTabState] = useState<ToolsSubTabId>(initialState.subTab);
  const [presetId, setPresetId] = useState<ModpackPresetId>(initialState.presetId);

  const [theme, setTheme] = useState<AppTheme>(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    return attr === 'light' ? 'light' : 'dark';
  });

  const [build, setBuild] = useState<GearBuild>(initialState.build);
  const [compareBuild, setCompareBuild] = useState<GearBuild | null>(initialState.compareBuild);

  const [savedBuilds, setSavedBuilds] = useState<GearBuild[]>(() =>
    appStorage.loadJson<GearBuild[]>(STORAGE_KEYS.savedBuilds, [])
  );
  const [savedAlloys, setSavedAlloys] = useState<CustomAlloyRecipe[]>(initialState.savedAlloys);
  const [customMaterials, setCustomMaterials] = useState<MaterialDef[]>(() =>
    appStorage.loadJson<MaterialDef[]>(STORAGE_KEYS.customMaterials, [])
  );

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alloyModalOpen, setAlloyModalOpen] = useState(false);
  const [shareDialog, setShareDialog] = useState<ShareDialogState | null>(null);

  // Lazy toast initialization avoids firing a mount effect for shared-link notices
  const [toast, setToast] = useState<ToastState | null>(() => {
    const notice = initialState.importNotice;
    if (!notice) return null;
    if (!notice.undoSnapshot) return { message: notice.message };
    const snap = notice.undoSnapshot;
    return {
      message: notice.message,
      undoLabel: 'Undo',
      onUndo: () => {
        setBuild(snap.build);
        setCompareBuild(snap.compareBuild);
        setPresetId(snap.presetId);
        setSavedAlloys(snap.savedAlloys);
        setToast(null);
      },
    };
  });

  const shouldPushHistoryRef = useRef(false);
  const skipNextUrlWriteRef = useRef(false);

  // Refs for stable callbacks that read transient values only when invoked (rerender-defer-reads)
  const buildRef = useRef(build);
  buildRef.current = build;
  const compareBuildRef = useRef(compareBuild);
  compareBuildRef.current = compareBuild;
  const presetIdRef = useRef(presetId);
  presetIdRef.current = presetId;
  const savedAlloysRef = useRef(savedAlloys);
  savedAlloysRef.current = savedAlloys;

  const activePreset = PRESET_BY_ID.get(presetId) ?? PRESET_BY_ID.get('vanilla')!;

  // Split trait catalog memo from material catalog memo (rerender-split-combined-hooks)
  const { allTraits, traitMap, extraTraitMap } = useMemo(() => {
    const extraTMap = new Map<string, TraitDef>(activePreset.extraTraits.map((t) => [t.id, t]));
    const mergedTraits = [...TRAITS, ...activePreset.extraTraits];
    const tMap = new Map<string, TraitDef>(mergedTraits.map((t) => [t.id, t]));
    return {
      allTraits: mergedTraits,
      traitMap: tMap,
      extraTraitMap: extraTMap,
    };
  }, [activePreset]);

  const { materials, materialMap } = useMemo(() => {
    const baseMats = BUILTIN_MATERIALS.filter(
      (m) => m.source === 'core' || activePreset.includeModCompat
    );
    const mergedBase = [...baseMats, ...activePreset.extraMaterials, ...customMaterials];
    const baseMap = new Map<string, MaterialDef>(mergedBase.map((m) => [m.id, m]));

    const builtAlloys: MaterialDef[] = [];
    for (const recipe of savedAlloys) {
      const mat = buildCompoundAlloy(recipe, baseMap);
      if (mat) {
        builtAlloys.push(mat);
        baseMap.set(mat.id, mat);
      }
    }

    return {
      materials: [...builtAlloys, ...mergedBase],
      materialMap: baseMap,
    };
  }, [activePreset, customMaterials, savedAlloys]);

  const materialMapRef = useRef(materialMap);
  materialMapRef.current = materialMap;

  // Global Ctrl+K / Cmd+K shortcut
  useGlobalShortcut('k', () => setPaletteOpen((v) => !v));

  // Persistence effects
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    appStorage.saveString(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    appStorage.saveString(STORAGE_KEYS.preset, presetId);
  }, [presetId]);

  useEffect(() => {
    appStorage.saveJson(STORAGE_KEYS.currentBuild, build);
  }, [build]);

  useEffect(() => {
    if (compareBuild) {
      appStorage.saveJson(STORAGE_KEYS.compareBuild, compareBuild);
    } else {
      appStorage.remove(STORAGE_KEYS.compareBuild);
    }
  }, [compareBuild]);

  useEffect(() => {
    appStorage.saveString(STORAGE_KEYS.materialsPartTab, materialsPartTab);
  }, [materialsPartTab]);

  useEffect(() => {
    appStorage.saveJson(STORAGE_KEYS.savedBuilds, savedBuilds);
  }, [savedBuilds]);

  useEffect(() => {
    appStorage.saveJson(STORAGE_KEYS.savedAlloys, savedAlloys);
  }, [savedAlloys]);

  useEffect(() => {
    appStorage.saveJson(STORAGE_KEYS.customMaterials, customMaterials);
  }, [customMaterials]);

  // Browser Back / Forward navigation (popstate)
  useEffect(() => {
    const onPopState = () => {
      const urlState = readUrlState();
      skipNextUrlWriteRef.current = true;
      setActiveTab(urlState.tab);
      setLearnSection(urlState.section);
      setSelectedMaterialId(urlState.materialId ?? null);
      setSelectedTraitId(urlState.traitId ?? null);
      setToolsSubTabState(urlState.subTab ?? 'traits');

      if (urlState.preset) setPresetId(urlState.preset);
      if (urlState.partTab) setMaterialsPartTab(urlState.partTab);
      if (urlState.alloysEncoded) {
        const incomingAlloys = decodeAlloysFromUrl(urlState.alloysEncoded);
        if (incomingAlloys.length > 0) {
          setSavedAlloys((prev) => mergeAlloys(prev, incomingAlloys));
        }
      }
      if (urlState.buildEncoded) {
        const decoded = decodeBuildFromUrl(urlState.buildEncoded);
        if (decoded && GEAR_TYPE_BY_ID.has(decoded.gearTypeId)) setBuild(decoded);
      }
      if (urlState.compareEncoded) {
        const decodedCompare = decodeBuildFromUrl(urlState.compareEncoded);
        if (decodedCompare && GEAR_TYPE_BY_ID.has(decodedCompare.gearTypeId)) {
          setCompareBuild(decodedCompare);
        }
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync clean navigation URL state only (build, compare, pack, and slot stay in localStorage)
  useEffect(() => {
    if (skipNextUrlWriteRef.current) {
      skipNextUrlWriteRef.current = false;
      shouldPushHistoryRef.current = false;
      return;
    }
    const push = shouldPushHistoryRef.current;
    shouldPushHistoryRef.current = false;
    writeUrlState(
      {
        tab: activeTab,
        section: activeTab === 'learn' ? learnSection : undefined,
        materialId:
          activeTab === 'materials' && selectedMaterialId ? selectedMaterialId : undefined,
        traitId:
          activeTab === 'traits' && toolsSubTab === 'traits' && selectedTraitId
            ? selectedTraitId
            : undefined,
        subTab: activeTab === 'traits' ? toolsSubTab : undefined,
      },
      push
    );
  }, [activeTab, learnSection, selectedMaterialId, selectedTraitId, toolsSubTab]);

  // Stable action callbacks
  const navigateTab = useCallback((nextTab: WorkspaceTab) => {
    shouldPushHistoryRef.current = true;
    setActiveTab(nextTab);
  }, []);

  const navigateLearn = useCallback((section: string) => {
    shouldPushHistoryRef.current = true;
    setLearnSection(section);
    setActiveTab('learn');
  }, []);

  const setToolsSubTab = useCallback((nextSub: ToolsSubTabId) => {
    shouldPushHistoryRef.current = true;
    setToolsSubTabState(nextSub);
  }, []);

  const selectPreset = useCallback((next: ModpackPresetId) => {
    setPresetId(next);
    const meta = PRESET_BY_ID.get(next);
    if (meta) setToast({ message: `Switched pack to ${meta.name}` });
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, []);

  const saveBuild = useCallback((b: GearBuild) => {
    const entry: GearBuild = {
      ...structuredClone(b),
      id: `saved-${Date.now().toString(36)}`,
    };
    setSavedBuilds((prev) => [entry, ...prev.slice(0, 19)]);
    setToast({ message: `Saved “${entry.name}”` });
  }, []);

  const deleteSavedBuild = useCallback((id: string) => {
    setSavedBuilds((prev) => {
      const target = prev.find((b) => b.id === id);
      if (!target) return prev;
      setToast({
        message: `Removed “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setSavedBuilds((curr) => [target, ...curr]);
          setToast(null);
        },
      });
      return prev.filter((b) => b.id !== id);
    });
  }, []);

  const saveAlloy = useCallback((recipe: CustomAlloyRecipe) => {
    setSavedAlloys((prev) => [recipe, ...prev]);
    setToast({ message: `Saved alloy “${recipe.name}”` });
  }, []);

  const deleteAlloy = useCallback((id: string) => {
    setSavedAlloys((prev) => {
      const target = prev.find((a) => a.id === id);
      if (!target) return prev;
      setToast({
        message: `Removed alloy “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setSavedAlloys((curr) => [target, ...curr]);
          setToast(null);
        },
      });
      return prev.filter((a) => a.id !== id);
    });
  }, []);

  const importCustomMaterial = useCallback((mat: MaterialDef) => {
    setCustomMaterials((prev) => [mat, ...prev.filter((m) => m.id !== mat.id)]);
    setToast({ message: `Imported “${mat.name}”` });
  }, []);

  const deleteCustomMaterial = useCallback((id: string) => {
    setCustomMaterials((prev) => {
      const target = prev.find((m) => m.id === id);
      if (!target) return prev;
      setToast({
        message: `Removed custom material “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setCustomMaterials((curr) => [target, ...curr]);
          setToast(null);
        },
      });
      return prev.filter((m) => m.id !== id);
    });
  }, []);

  const useMaterialInForge = useCallback((materialId: string, partType: PartTypeId) => {
    const mat = materialMapRef.current.get(materialId);
    if (!mat) return;
    setBuild((prev) => ({
      ...prev,
      parts: {
        ...prev.parts,
        [partType]: [{ materialId, grade: 'NONE', starcharged: 0 }],
      },
    }));
    shouldPushHistoryRef.current = true;
    setActiveTab('forge');
    const slotName = PART_TYPE_LABELS[partType]?.short ?? partType;
    setToast({ message: `Slotted ${mat.name} into ${slotName}` });
  }, []);

  const inspectMaterial = useCallback((materialId: string) => {
    shouldPushHistoryRef.current = true;
    setSelectedMaterialId(materialId);
    setActiveTab('materials');
  }, []);

  const inspectTrait = useCallback((traitId: string) => {
    shouldPushHistoryRef.current = true;
    setSelectedTraitId(traitId);
    setToolsSubTabState('traits');
    setActiveTab('traits');
  }, []);

  const jumpToForge = useCallback((gearTypeId?: string) => {
    shouldPushHistoryRef.current = true;
    if (gearTypeId) setBuild(createDefaultBuild(gearTypeId));
    setActiveTab('forge');
  }, []);

  const jumpToTools = useCallback((subTab?: ToolsSubTabId) => {
    shouldPushHistoryRef.current = true;
    if (subTab) setToolsSubTabState(subTab);
    setActiveTab('traits');
  }, []);

  const copyShareLink = useCallback(async (targetBuild?: GearBuild): Promise<boolean> => {
    const shareBuild = targetBuild ?? buildRef.current;
    const shareCompare = targetBuild ? null : compareBuildRef.current;
    const referencedAlloys = getReferencedAlloys(
      savedAlloysRef.current,
      shareBuild,
      shareCompare
    );

    const url = createBuildShareUrl({
      build: shareBuild,
      preset: presetIdRef.current,
      compareBuild: shareCompare,
      alloys: referencedAlloys,
    });

    const copied = await copyTextToClipboard(url);
    if (copied) {
      if (targetBuild) {
        setToast({ message: `Shareable link for “${targetBuild.name}” copied` });
      } else if (shareCompare) {
        setToast({ message: 'Shareable link (with comparison) copied' });
      } else {
        setToast({ message: 'Shareable build link copied' });
      }
      return true;
    }

    setShareDialog({ url, label: shareBuild.name });
    return false;
  }, []);

  const closeShareDialog = useCallback(() => setShareDialog(null), []);

  const actions = useMemo<AppActionsSlice>(
    () => ({
      navigateTab,
      setLearnSection,
      navigateLearn,
      setSelectedMaterialId,
      setMaterialsPartTab,
      setSelectedTraitId,
      setToolsSubTab,
      selectPreset,
      toggleTheme,
      setBuild,
      setCompareBuild,
      saveBuild,
      deleteSavedBuild,
      saveAlloy,
      deleteAlloy,
      importCustomMaterial,
      deleteCustomMaterial,
      useMaterialInForge,
      inspectMaterial,
      inspectTrait,
      jumpToForge,
      jumpToTools,
      copyShareLink,
      setPaletteOpen,
      setAlloyModalOpen,
      closeShareDialog,
      showToast: setToast,
    }),
    [
      navigateTab,
      navigateLearn,
      setToolsSubTab,
      selectPreset,
      toggleTheme,
      saveBuild,
      deleteSavedBuild,
      saveAlloy,
      deleteAlloy,
      importCustomMaterial,
      deleteCustomMaterial,
      useMaterialInForge,
      inspectMaterial,
      inspectTrait,
      jumpToForge,
      jumpToTools,
      copyShareLink,
      closeShareDialog,
    ]
  );

  const state = useMemo<AppStateSlice>(
    () => ({
      activeTab,
      learnSection,
      selectedMaterialId,
      materialsPartTab,
      selectedTraitId,
      toolsSubTab,
      presetId,
      activePreset,
      theme,
      build,
      compareBuild,
      savedBuilds,
      savedAlloys,
      customMaterials,
      materials,
      materialMap,
      allTraits,
      traitMap,
      extraTraitMap,
      paletteOpen,
      alloyModalOpen,
      shareDialog,
      toast,
    }),
    [
      activeTab,
      learnSection,
      selectedMaterialId,
      materialsPartTab,
      selectedTraitId,
      toolsSubTab,
      presetId,
      activePreset,
      theme,
      build,
      compareBuild,
      savedBuilds,
      savedAlloys,
      customMaterials,
      materials,
      materialMap,
      allTraits,
      traitMap,
      extraTraitMap,
      paletteOpen,
      alloyModalOpen,
      shareDialog,
      toast,
    ]
  );

  const contextValue = useMemo<AppContextValue>(() => ({ state, actions }), [state, actions]);

  return <AppStateContext value={contextValue}>{children}</AppStateContext>;
}
