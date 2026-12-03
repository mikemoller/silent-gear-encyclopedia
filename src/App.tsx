import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Link2, X } from 'lucide-react';
import { AlloyWorkbenchModal } from './components/AlloyWorkbenchModal';
import { CommandPalette } from './components/CommandPalette';
import { ForgeSimulator } from './components/ForgeSimulator';
import { LearnWorkspace } from './components/LearnWorkspace';
import { MaterialsCodex } from './components/MaterialsCodex';
import { TopBar } from './components/TopBar';
import { TraitsAndTools, type ToolsSubTab } from './components/TraitsAndTools';
import { PRESET_BY_ID, type ModpackPresetId } from './data/presets';
import { buildCompoundAlloy, createDefaultBuild } from './engine/calculator';
import { BUILTIN_MATERIALS, GEAR_TYPE_BY_ID, PART_TYPE_LABELS, TRAITS } from './engine/data';
import type {
  CustomAlloyRecipe,
  GearBuild,
  MaterialDef,
  PartTypeId,
  TraitDef,
} from './engine/types';
import {
  createBuildShareUrl,
  decodeAlloysFromUrl,
  decodeBuildFromUrl,
  encodeBuildForUrl,
  isValidGearBuild,
  isValidPartTab,
  isValidPresetId,
  readUrlState,
  writeUrlState,
  type WorkspaceTab,
} from './engine/urlState';

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ShareDialogState {
  url: string;
  label: string;
}

interface SharedImportUndoSnapshot {
  build: GearBuild;
  compareBuild: GearBuild | null;
  presetId: ModpackPresetId;
  savedAlloys: CustomAlloyRecipe[];
}

interface InitialImportNotice {
  message: string;
  undoSnapshot?: SharedImportUndoSnapshot;
}

const STORAGE_KEYS = {
  theme: 'sg-theme',
  preset: 'sg-preset',
  currentBuild: 'sg-current-build',
  compareBuild: 'sg-compare-build',
  materialsPartTab: 'sg-materials-part-tab',
  savedBuilds: 'sg-saved-builds',
  savedAlloys: 'sg-saved-alloys',
  customMaterials: 'sg-custom-materials',
} as const;

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadStringStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveStringStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function mergeAlloys(
  existing: CustomAlloyRecipe[],
  incoming: CustomAlloyRecipe[]
): CustomAlloyRecipe[] {
  if (incoming.length === 0) return existing;
  const existingIds = new Set(existing.map((a) => a.id));
  const additions = incoming.filter((a) => !existingIds.has(a.id));
  return additions.length > 0 ? [...additions, ...existing] : existing;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function resolveInitialAppState() {
  const url = readUrlState();

  const rawSavedPreset = loadStringStorage(STORAGE_KEYS.preset);
  const savedPreset: ModpackPresetId | null =
    isValidPresetId(rawSavedPreset) && PRESET_BY_ID.has(rawSavedPreset) ? rawSavedPreset : null;

  const rawSavedBuild = loadJsonStorage<unknown>(STORAGE_KEYS.currentBuild, null);
  const savedBuild: GearBuild | null =
    isValidGearBuild(rawSavedBuild) && GEAR_TYPE_BY_ID.has(rawSavedBuild.gearTypeId)
      ? rawSavedBuild
      : null;

  const rawSavedCompare = loadJsonStorage<unknown>(STORAGE_KEYS.compareBuild, null);
  const savedCompare: GearBuild | null =
    isValidGearBuild(rawSavedCompare) && GEAR_TYPE_BY_ID.has(rawSavedCompare.gearTypeId)
      ? rawSavedCompare
      : null;

  const rawSavedPartTab = loadStringStorage(STORAGE_KEYS.materialsPartTab);
  const savedPartTab: PartTypeId = isValidPartTab(rawSavedPartTab) ? rawSavedPartTab : 'main';

  const existingSavedAlloys = loadJsonStorage<CustomAlloyRecipe[]>(STORAGE_KEYS.savedAlloys, []);

  const decodedBuild = url.buildEncoded ? decodeBuildFromUrl(url.buildEncoded) : null;
  const validSharedBuild =
    decodedBuild && GEAR_TYPE_BY_ID.has(decodedBuild.gearTypeId) ? decodedBuild : null;

  const decodedCompare = url.compareEncoded ? decodeBuildFromUrl(url.compareEncoded) : null;
  const validSharedCompare =
    decodedCompare && GEAR_TYPE_BY_ID.has(decodedCompare.gearTypeId) ? decodedCompare : null;

  const decodedSharedAlloys = url.alloysEncoded ? decodeAlloysFromUrl(url.alloysEncoded) : [];

  const presetId: ModpackPresetId = url.preset ?? savedPreset ?? 'vanilla';
  const build: GearBuild =
    validSharedBuild ?? savedBuild ?? createDefaultBuild('pickaxe', 'Diamond Pickaxe');
  const compareBuild: GearBuild | null =
    validSharedCompare ?? (validSharedBuild ? null : savedCompare);
  const materialsPartTab: PartTypeId = url.partTab ?? savedPartTab;
  const savedAlloys = mergeAlloys(existingSavedAlloys, decodedSharedAlloys);

  let importNotice: InitialImportNotice | null = null;
  if (validSharedBuild) {
    const buildChanged =
      !savedBuild || encodeBuildForUrl(savedBuild) !== encodeBuildForUrl(validSharedBuild);
    const compareChanged =
      (savedCompare ? encodeBuildForUrl(savedCompare) : '') !==
      (compareBuild ? encodeBuildForUrl(compareBuild) : '');
    const presetChanged = savedPreset !== null && savedPreset !== presetId;
    const hasPriorLocal = Boolean(savedBuild || savedCompare || savedPreset);
    const canUndo = hasPriorLocal && (buildChanged || compareChanged || presetChanged);

    importNotice = {
      message: compareBuild
        ? `Loaded shared build “${validSharedBuild.name}” (with comparison)`
        : `Loaded shared build “${validSharedBuild.name}”`,
      undoSnapshot: canUndo
        ? {
            build: savedBuild ?? createDefaultBuild('pickaxe', 'Diamond Pickaxe'),
            compareBuild: savedCompare,
            presetId: savedPreset ?? 'vanilla',
            savedAlloys: existingSavedAlloys,
          }
        : undefined,
    };
  } else if (url.buildEncoded) {
    importNotice = {
      message: 'Could not load shared build link',
    };
  } else if (url.preset && savedPreset && url.preset !== savedPreset) {
    const presetName = PRESET_BY_ID.get(url.preset)?.name ?? url.preset;
    importNotice = {
      message: `Switched pack to ${presetName}`,
      undoSnapshot: {
        build,
        compareBuild,
        presetId: savedPreset,
        savedAlloys: existingSavedAlloys,
      },
    };
  }

  return {
    tab: url.tab,
    section: url.section,
    materialId: url.materialId ?? null,
    traitId: url.traitId ?? null,
    subTab: url.subTab ?? 'traits',
    presetId,
    build,
    compareBuild,
    materialsPartTab,
    savedAlloys,
    importNotice,
  };
}

export function App() {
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
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>(initialState.subTab);

  const [presetId, setPresetId] = useState<ModpackPresetId>(initialState.presetId);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    return attr === 'light' ? 'light' : 'dark';
  });

  const [build, setBuild] = useState<GearBuild>(initialState.build);
  const [compareBuild, setCompareBuild] = useState<GearBuild | null>(initialState.compareBuild);

  const [savedBuilds, setSavedBuilds] = useState<GearBuild[]>(() =>
    loadJsonStorage<GearBuild[]>(STORAGE_KEYS.savedBuilds, [])
  );
  const [savedAlloys, setSavedAlloys] = useState<CustomAlloyRecipe[]>(initialState.savedAlloys);
  const [customMaterials, setCustomMaterials] = useState<MaterialDef[]>(() =>
    loadJsonStorage<MaterialDef[]>(STORAGE_KEYS.customMaterials, [])
  );

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alloyModalOpen, setAlloyModalOpen] = useState(false);
  const [shareDialog, setShareDialog] = useState<ShareDialogState | null>(null);
  const [shareDialogCopied, setShareDialogCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [toastPaused, setToastPaused] = useState(false);

  const toastPopoverRef = useRef<HTMLDivElement>(null);
  const shareDialogRef = useRef<HTMLDialogElement>(null);
  const shareInputRef = useRef<HTMLInputElement>(null);
  const shouldPushHistoryRef = useRef(false);
  const skipNextUrlWriteRef = useRef(false);

  const activePreset = PRESET_BY_ID.get(presetId) ?? PRESET_BY_ID.get('vanilla')!;

  const navigateTab = useCallback((nextTab: WorkspaceTab) => {
    shouldPushHistoryRef.current = true;
    setActiveTab(nextTab);
  }, []);

  // Notify user if an incoming shareable link was loaded on mount
  useEffect(() => {
    const notice = initialState.importNotice;
    if (!notice) return;
    if (notice.undoSnapshot) {
      const snap = notice.undoSnapshot;
      setToast({
        message: notice.message,
        undoLabel: 'Undo',
        onUndo: () => {
          setBuild(snap.build);
          setCompareBuild(snap.compareBuild);
          setPresetId(snap.presetId);
          setSavedAlloys(snap.savedAlloys);
          setToast(null);
        },
      });
    } else {
      setToast({ message: notice.message });
    }
  }, [initialState.importNotice]);

  // Fallback Share Link modal open/close management
  useEffect(() => {
    const dlg = shareDialogRef.current;
    if (!dlg) return;
    if (shareDialog) {
      setShareDialogCopied(false);
      if (!dlg.open) dlg.showModal();
      window.requestAnimationFrame(() => {
        shareInputRef.current?.focus();
        shareInputRef.current?.select();
      });
    } else if (dlg.open) {
      dlg.close();
    }
  }, [shareDialog]);

  // Persist theme (suppress transitions for 1 frame so switch doesn't smear)
  const handleToggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveStringStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    saveStringStorage(STORAGE_KEYS.preset, presetId);
  }, [presetId]);

  useEffect(() => {
    saveJsonStorage(STORAGE_KEYS.currentBuild, build);
  }, [build]);

  useEffect(() => {
    if (compareBuild) {
      saveJsonStorage(STORAGE_KEYS.compareBuild, compareBuild);
    } else {
      removeStorage(STORAGE_KEYS.compareBuild);
    }
  }, [compareBuild]);

  useEffect(() => {
    saveStringStorage(STORAGE_KEYS.materialsPartTab, materialsPartTab);
  }, [materialsPartTab]);

  useEffect(() => {
    saveJsonStorage(STORAGE_KEYS.savedBuilds, savedBuilds);
  }, [savedBuilds]);

  useEffect(() => {
    saveJsonStorage(STORAGE_KEYS.savedAlloys, savedAlloys);
  }, [savedAlloys]);

  useEffect(() => {
    saveJsonStorage(STORAGE_KEYS.customMaterials, customMaterials);
  }, [customMaterials]);

  // Show toast in top layer via Popover API so it stays above <dialog>::backdrop
  useEffect(() => {
    const el = toastPopoverRef.current;
    if (!el) return;
    if (toast) {
      try {
        if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) {
          el.showPopover();
        }
      } catch {
        // Fallback: regular fixed overlay
      }
    } else {
      try {
        if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Ignore if already closed
      }
    }
  }, [toast]);

  // Auto-dismiss toast (pauses on hover or keyboard focus)
  useEffect(() => {
    if (!toast || toastPaused) return;
    const ms = toast.onUndo ? 6000 : 2800;
    const id = window.setTimeout(() => setToast(null), ms);
    return () => window.clearTimeout(id);
  }, [toast, toastPaused]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Browser Back / Forward navigation (popstate)
  useEffect(() => {
    const onPopState = () => {
      const urlState = readUrlState();
      skipNextUrlWriteRef.current = true;
      setActiveTab(urlState.tab);
      setLearnSection(urlState.section);
      setSelectedMaterialId(urlState.materialId ?? null);
      setSelectedTraitId(urlState.traitId ?? null);
      setToolsSubTab(urlState.subTab ?? 'traits');

      // Only apply build/pack/slot overrides if a history entry explicitly contains them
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

  // Build active catalog: Built-in (core + optional mod_compat) + Preset extras + User Custom + Saved Alloys
  const { materials, materialMap, allTraits, traitMap, extraTraitMap } = useMemo(() => {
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

    const fullList = [...builtAlloys, ...mergedBase];
    const extraTMap = new Map<string, TraitDef>(activePreset.extraTraits.map((t) => [t.id, t]));
    const mergedTraits = [...TRAITS, ...activePreset.extraTraits];
    const tMap = new Map<string, TraitDef>(mergedTraits.map((t) => [t.id, t]));

    return {
      materials: fullList,
      materialMap: baseMap,
      allTraits: mergedTraits,
      traitMap: tMap,
      extraTraitMap: extraTMap,
    };
  }, [activePreset, customMaterials, savedAlloys]);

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

  const handleSaveBuild = useCallback((b: GearBuild) => {
    const entry: GearBuild = {
      ...structuredClone(b),
      id: `saved-${Date.now().toString(36)}`,
    };
    setSavedBuilds((prev) => [entry, ...prev.slice(0, 19)]);
    setToast({ message: `Saved “${entry.name}”` });
  }, []);

  const handleDeleteSavedBuild = useCallback(
    (id: string) => {
      const target = savedBuilds.find((b) => b.id === id);
      if (!target) return;
      setSavedBuilds((prev) => prev.filter((b) => b.id !== id));
      setToast({
        message: `Removed “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setSavedBuilds((prev) => [target, ...prev]);
          setToast(null);
        },
      });
    },
    [savedBuilds]
  );

  const handleSaveAlloy = useCallback((recipe: CustomAlloyRecipe) => {
    setSavedAlloys((prev) => [recipe, ...prev]);
    setToast({ message: `Saved alloy “${recipe.name}”` });
  }, []);

  const handleDeleteAlloy = useCallback(
    (id: string) => {
      const target = savedAlloys.find((a) => a.id === id);
      if (!target) return;
      setSavedAlloys((prev) => prev.filter((a) => a.id !== id));
      setToast({
        message: `Removed alloy “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setSavedAlloys((prev) => [target, ...prev]);
          setToast(null);
        },
      });
    },
    [savedAlloys]
  );

  const handleImportCustomMaterial = useCallback((mat: MaterialDef) => {
    setCustomMaterials((prev) => [mat, ...prev.filter((m) => m.id !== mat.id)]);
    setToast({ message: `Imported “${mat.name}”` });
  }, []);

  const handleDeleteCustomMaterial = useCallback(
    (id: string) => {
      const target = customMaterials.find((m) => m.id === id);
      if (!target) return;
      setCustomMaterials((prev) => prev.filter((m) => m.id !== id));
      setToast({
        message: `Removed custom material “${target.name}”`,
        undoLabel: 'Undo',
        onUndo: () => {
          setCustomMaterials((prev) => [target, ...prev]);
          setToast(null);
        },
      });
    },
    [customMaterials]
  );

  const handleUseMaterialInForge = useCallback(
    (materialId: string, partType: PartTypeId) => {
      const mat = materialMap.get(materialId);
      if (!mat) return;
      const nextParts = { ...build.parts };
      nextParts[partType] = [{ materialId, grade: 'NONE', starcharged: 0 }];
      setBuild({ ...build, parts: nextParts });
      shouldPushHistoryRef.current = true;
      setActiveTab('forge');
      const slotName = PART_TYPE_LABELS[partType]?.short ?? partType;
      setToast({ message: `Slotted ${mat.name} into ${slotName}` });
    },
    [build, materialMap]
  );

  const getReferencedAlloys = useCallback(
    (...builds: (GearBuild | null | undefined)[]): CustomAlloyRecipe[] => {
      const neededIds = new Set<string>();
      for (const b of builds) {
        if (!b) continue;
        for (const entries of Object.values(b.parts)) {
          if (!entries) continue;
          for (const entry of entries) {
            neededIds.add(entry.materialId);
          }
        }
      }
      const alloyById = new Map(savedAlloys.map((a) => [a.id, a]));
      const result: CustomAlloyRecipe[] = [];
      const seen = new Set<string>();
      const visit = (id: string) => {
        if (seen.has(id)) return;
        const recipe = alloyById.get(id);
        if (!recipe) return;
        seen.add(id);
        for (const subId of recipe.subMaterialIds) {
          visit(subId);
        }
        result.push(recipe);
      };
      for (const id of neededIds) visit(id);
      return result;
    },
    [savedAlloys]
  );

  const handleCopyShareLink = useCallback(
    async (targetBuild?: GearBuild): Promise<boolean> => {
      const shareBuild = targetBuild ?? build;
      const shareCompare = targetBuild ? null : compareBuild;
      const referencedAlloys = getReferencedAlloys(shareBuild, shareCompare);

      const url = createBuildShareUrl({
        build: shareBuild,
        preset: presetId,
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
    },
    [build, compareBuild, presetId, getReferencedAlloys]
  );

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <TopBar
        activeTab={activeTab}
        onTabChange={navigateTab}
        presetId={presetId}
        onPresetChange={(next) => {
          setPresetId(next);
          const p = PRESET_BY_ID.get(next);
          if (p) setToast({ message: `Switched pack to ${p.name}` });
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSearch={() => setPaletteOpen(true)}
      />

      <main id="main-content" className="main-content">
        {activeTab === 'forge' && (
          <ForgeSimulator
            build={build}
            onChangeBuild={setBuild}
            compareBuild={compareBuild}
            onSetCompareBuild={setCompareBuild}
            savedBuilds={savedBuilds}
            onSaveBuild={handleSaveBuild}
            onDeleteSavedBuild={handleDeleteSavedBuild}
            materials={materials}
            materialMap={materialMap}
            extraTraitMap={extraTraitMap}
            presetId={presetId}
            onOpenAlloyWorkbench={() => setAlloyModalOpen(true)}
            onInspectTrait={(tid) => {
              shouldPushHistoryRef.current = true;
              setSelectedTraitId(tid);
              setToolsSubTab('traits');
              setActiveTab('traits');
            }}
            onInspectMaterial={(mid) => {
              shouldPushHistoryRef.current = true;
              setSelectedMaterialId(mid);
              setActiveTab('materials');
            }}
            onCopyShareLink={handleCopyShareLink}
          />
        )}

        {activeTab === 'learn' && (
          <LearnWorkspace
            initialSection={learnSection}
            onSectionChange={setLearnSection}
            activePreset={activePreset}
            onJumpToForge={(gearId) => {
              if (gearId) setBuild(createDefaultBuild(gearId));
              navigateTab('forge');
            }}
            onJumpToTools={(sub) => {
              shouldPushHistoryRef.current = true;
              if (sub) setToolsSubTab(sub);
              setActiveTab('traits');
            }}
          />
        )}

        {activeTab === 'materials' && (
          <MaterialsCodex
            materials={materials}
            materialMap={materialMap}
            traitMap={traitMap}
            activePresetName={activePreset.shortName}
            partTab={materialsPartTab}
            onPartTabChange={setMaterialsPartTab}
            selectedMaterialId={selectedMaterialId}
            onSelectMaterial={setSelectedMaterialId}
            onUseInForge={handleUseMaterialInForge}
            onInspectTrait={(tid) => {
              shouldPushHistoryRef.current = true;
              setSelectedTraitId(tid);
              setToolsSubTab('traits');
              setActiveTab('traits');
            }}
            customMaterials={customMaterials}
            onImportCustomMaterial={handleImportCustomMaterial}
            onDeleteCustomMaterial={handleDeleteCustomMaterial}
          />
        )}

        {activeTab === 'traits' && (
          <TraitsAndTools
            subTab={toolsSubTab}
            onSubTabChange={(nextSub) => {
              shouldPushHistoryRef.current = true;
              setToolsSubTab(nextSub);
            }}
            traits={allTraits}
            materials={materials}
            materialMap={materialMap}
            selectedTraitId={selectedTraitId}
            onSelectTrait={setSelectedTraitId}
            onInspectMaterial={(mid) => {
              shouldPushHistoryRef.current = true;
              setSelectedMaterialId(mid);
              setActiveTab('materials');
            }}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            Silent Gear Encyclopedia &amp; Forge Simulator · Unofficial community tool for
            Minecraft 1.21.1 (Silent Gear 4.x).
          </span>
          <span>
            Data &amp; stat formulas derived from{' '}
            <a
              href="https://github.com/SilentChaos512/Silent-Gear"
              target="_blank"
              rel="noreferrer"
            >
              SilentChaos512/Silent-Gear
            </a>{' '}
            (MIT License, © SilentChaos512).
            {activePreset.attribution ? ` ${activePreset.attribution}` : ''}
          </span>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        materials={materials}
        traits={allTraits}
        onSelectMaterial={(id) => {
          shouldPushHistoryRef.current = true;
          setSelectedMaterialId(id);
          setActiveTab('materials');
        }}
        onSelectTrait={(id) => {
          shouldPushHistoryRef.current = true;
          setSelectedTraitId(id);
          setToolsSubTab('traits');
          setActiveTab('traits');
        }}
        onSelectGearType={(gearTypeId) => {
          shouldPushHistoryRef.current = true;
          setBuild(createDefaultBuild(gearTypeId));
          setActiveTab('forge');
        }}
        onNavigateLearn={(sec) => {
          shouldPushHistoryRef.current = true;
          setLearnSection(sec);
          setActiveTab('learn');
        }}
        onSelectPreset={(p) => {
          setPresetId(p);
          const meta = PRESET_BY_ID.get(p);
          if (meta) setToast({ message: `Switched pack to ${meta.name}` });
        }}
        onOpenAlloyWorkbench={() => setAlloyModalOpen(true)}
      />

      <AlloyWorkbenchModal
        open={alloyModalOpen}
        onClose={() => setAlloyModalOpen(false)}
        materials={materials}
        materialMap={materialMap}
        savedAlloys={savedAlloys}
        onSaveAlloy={handleSaveAlloy}
        onDeleteAlloy={handleDeleteAlloy}
        onUseAlloyInForge={(alloyId, slot) => {
          setAlloyModalOpen(false);
          handleUseMaterialInForge(alloyId, slot);
        }}
      />

      {/* Fallback Share Link dialog when automatic clipboard copy is unavailable */}
      <dialog
        ref={shareDialogRef}
        className="app-dialog"
        style={{ maxWidth: 560 }}
        aria-labelledby="share-link-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setShareDialog(null);
        }}
        onClick={(e) => {
          if (e.target === shareDialogRef.current) setShareDialog(null);
        }}
      >
        {shareDialog && (
          <div className="dialog-inner">
            <div className="dialog-head">
              <div className="row-wrap">
                <Link2 size={18} aria-hidden="true" />
                <h2 id="share-link-dialog-title" style={{ fontSize: 'var(--text-lg)' }}>
                  Shareable build link
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                onClick={() => setShareDialog(null)}
                aria-label="Close share link dialog"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="dialog-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <p className="secondary-text">
                Copy this link to share <strong>{shareDialog.label}</strong> with its active pack
                settings:
              </p>
              <input
                ref={shareInputRef}
                type="text"
                readOnly
                className="field-input mono"
                aria-label="Shareable build URL"
                value={shareDialog.url}
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
            <div className="dialog-foot">
              <button
                type="button"
                className="btn"
                onClick={() => setShareDialog(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const ok = await copyTextToClipboard(shareDialog.url);
                  if (ok) {
                    setShareDialogCopied(true);
                    setToast({ message: 'Shareable build link copied' });
                    window.setTimeout(() => setShareDialog(null), 700);
                  } else {
                    shareInputRef.current?.focus();
                    shareInputRef.current?.select();
                  }
                }}
              >
                {shareDialogCopied ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Link2 size={15} aria-hidden="true" />
                )}
                {shareDialogCopied ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Top-layer status toast (renders above <dialog>::backdrop via Popover API) */}
      <div
        ref={toastPopoverRef}
        popover="manual"
        className="toast-popover"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        onMouseEnter={() => setToastPaused(true)}
        onMouseLeave={() => setToastPaused(false)}
        onFocus={() => setToastPaused(true)}
        onBlur={() => setToastPaused(false)}
      >
        {toast && (
          <div className="toast-bar">
            <span>{toast.message}</span>
            {toast.onUndo && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  setToastPaused(false);
                  toast.onUndo?.();
                }}
              >
                {toast.undoLabel ?? 'Undo'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
