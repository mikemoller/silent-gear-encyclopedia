import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlloyWorkbenchModal } from './components/AlloyWorkbenchModal';
import { CommandPalette } from './components/CommandPalette';
import { ForgeSimulator } from './components/ForgeSimulator';
import { LearnWorkspace } from './components/LearnWorkspace';
import { MaterialsCodex } from './components/MaterialsCodex';
import { TopBar } from './components/TopBar';
import { TraitsAndTools, type ToolsSubTab } from './components/TraitsAndTools';
import { PRESET_BY_ID, type ModpackPresetId } from './data/presets';
import { buildCompoundAlloy, createDefaultBuild } from './engine/calculator';
import { BUILTIN_MATERIALS, PART_TYPE_LABELS, TRAITS } from './engine/data';
import type {
  CustomAlloyRecipe,
  GearBuild,
  MaterialDef,
  PartTypeId,
  TraitDef,
} from './engine/types';
import {
  decodeBuildFromUrl,
  encodeBuildForUrl,
  readUrlState,
  writeUrlState,
  type WorkspaceTab,
} from './engine/urlState';

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const initialUrl = useMemo(() => readUrlState(), []);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialUrl.tab);
  const [learnSection, setLearnSection] = useState<string | undefined>(initialUrl.section);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    initialUrl.materialId ?? null
  );
  const [materialsPartTab, setMaterialsPartTab] = useState<PartTypeId>(
    initialUrl.partTab ?? 'main'
  );
  const [selectedTraitId, setSelectedTraitId] = useState<string | null>(
    initialUrl.traitId ?? null
  );
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>(initialUrl.subTab ?? 'traits');

  const [presetId, setPresetId] = useState<ModpackPresetId>(() => {
    if (initialUrl.preset) return initialUrl.preset;
    const saved = localStorage.getItem('sg-preset') as ModpackPresetId | null;
    return saved && PRESET_BY_ID.has(saved) ? saved : 'vanilla';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    return attr === 'light' ? 'light' : 'dark';
  });

  const [build, setBuild] = useState<GearBuild>(() => {
    if (initialUrl.buildEncoded) {
      const decoded = decodeBuildFromUrl(initialUrl.buildEncoded);
      if (decoded) return decoded;
    }
    return createDefaultBuild('pickaxe', 'Diamond Pickaxe');
  });

  const [compareBuild, setCompareBuild] = useState<GearBuild | null>(() => {
    if (initialUrl.compareEncoded) {
      return decodeBuildFromUrl(initialUrl.compareEncoded);
    }
    return null;
  });

  const [savedBuilds, setSavedBuilds] = useState<GearBuild[]>(() =>
    loadJsonStorage<GearBuild[]>('sg-saved-builds', [])
  );
  const [savedAlloys, setSavedAlloys] = useState<CustomAlloyRecipe[]>(() =>
    loadJsonStorage<CustomAlloyRecipe[]>('sg-saved-alloys', [])
  );
  const [customMaterials, setCustomMaterials] = useState<MaterialDef[]>(() =>
    loadJsonStorage<MaterialDef[]>('sg-custom-materials', [])
  );

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alloyModalOpen, setAlloyModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [toastPaused, setToastPaused] = useState(false);

  const toastPopoverRef = useRef<HTMLDivElement>(null);
  const shouldPushHistoryRef = useRef(false);
  const skipNextUrlWriteRef = useRef(false);

  const activePreset = PRESET_BY_ID.get(presetId) ?? PRESET_BY_ID.get('vanilla')!;

  const navigateTab = useCallback((nextTab: WorkspaceTab) => {
    shouldPushHistoryRef.current = true;
    setActiveTab(nextTab);
  }, []);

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
    localStorage.setItem('sg-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('sg-preset', presetId);
  }, [presetId]);

  useEffect(() => {
    localStorage.setItem('sg-saved-builds', JSON.stringify(savedBuilds));
  }, [savedBuilds]);

  useEffect(() => {
    localStorage.setItem('sg-saved-alloys', JSON.stringify(savedAlloys));
  }, [savedAlloys]);

  useEffect(() => {
    localStorage.setItem('sg-custom-materials', JSON.stringify(customMaterials));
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
      if (urlState.preset) setPresetId(urlState.preset);
      setLearnSection(urlState.section);
      setSelectedMaterialId(urlState.materialId ?? null);
      setMaterialsPartTab(urlState.partTab ?? 'main');
      setSelectedTraitId(urlState.traitId ?? null);
      setToolsSubTab(urlState.subTab ?? 'traits');
      if (urlState.buildEncoded) {
        const decoded = decodeBuildFromUrl(urlState.buildEncoded);
        if (decoded) setBuild(decoded);
      }
      if (urlState.compareEncoded) {
        setCompareBuild(decodeBuildFromUrl(urlState.compareEncoded));
      } else {
        setCompareBuild(null);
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

  // Sync URL state (push on tab/tool/section navigation, replace on live edits)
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
        preset: presetId,
        section: activeTab === 'learn' ? learnSection : undefined,
        materialId:
          activeTab === 'materials' && selectedMaterialId ? selectedMaterialId : undefined,
        partTab: activeTab === 'materials' ? materialsPartTab : undefined,
        traitId:
          activeTab === 'traits' && toolsSubTab === 'traits' && selectedTraitId
            ? selectedTraitId
            : undefined,
        subTab: activeTab === 'traits' ? toolsSubTab : undefined,
        buildEncoded: activeTab === 'forge' ? encodeBuildForUrl(build) : undefined,
        compareEncoded:
          activeTab === 'forge' && compareBuild ? encodeBuildForUrl(compareBuild) : undefined,
      },
      push
    );
  }, [
    activeTab,
    presetId,
    learnSection,
    selectedMaterialId,
    materialsPartTab,
    selectedTraitId,
    toolsSubTab,
    build,
    compareBuild,
  ]);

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

  const handleCopyShareLink = useCallback(async (): Promise<boolean> => {
    const url = window.location.href;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(url);
      setToast({ message: 'Build link copied to clipboard' });
      return true;
    } catch {
      setToast({ message: 'Copy the build URL directly from your browser address bar' });
      return false;
    }
  }, []);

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
