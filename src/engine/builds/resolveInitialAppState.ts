import { PRESET_BY_ID } from '../../data/presetById';
import type { CustomAlloyRecipe, GearBuild, PartTypeId } from '../../types/gear';
import type { ToolsSubTabId, WorkspaceTab } from '../../types/navigation';
import type { ModpackPresetId } from '../../types/presets';
import { appStorage } from '../../utils/appStorage';
import { STORAGE_KEYS } from '../../utils/storageKeys';
import { mergeAlloys } from '../alloys/mergeAlloys';
import { GEAR_TYPE_BY_ID } from '../catalog/gearTypeById';
import { decodeAlloysFromUrl } from '../url/decodeAlloysFromUrl';
import { decodeBuildFromUrl } from '../url/decodeBuildFromUrl';
import { encodeBuildForUrl } from '../url/encodeBuildForUrl';
import { isValidPartTab } from '../url/isValidPartTab';
import { isValidPresetId } from '../url/isValidPresetId';
import { readUrlState } from '../url/readUrlState';
import { createDefaultBuild } from './createDefaultBuild';
import { isValidGearBuild } from './isValidGearBuild';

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

interface ResolvedInitialAppState {
  tab: WorkspaceTab;
  section: string | undefined;
  materialId: string | null;
  traitId: string | null;
  subTab: ToolsSubTabId;
  presetId: ModpackPresetId;
  build: GearBuild;
  compareBuild: GearBuild | null;
  materialsPartTab: PartTypeId;
  savedAlloys: CustomAlloyRecipe[];
  importNotice: InitialImportNotice | null;
}

export function resolveInitialAppState(): ResolvedInitialAppState {
  const url = readUrlState();

  const rawSavedPreset = appStorage.loadString(STORAGE_KEYS.preset);
  const savedPreset: ModpackPresetId | null = isValidPresetId(rawSavedPreset)
    ? rawSavedPreset
    : null;

  const rawSavedBuild = appStorage.loadJson<unknown>(STORAGE_KEYS.currentBuild, null);
  const savedBuild: GearBuild | null =
    isValidGearBuild(rawSavedBuild) && GEAR_TYPE_BY_ID.has(rawSavedBuild.gearTypeId)
      ? rawSavedBuild
      : null;

  const rawSavedCompare = appStorage.loadJson<unknown>(STORAGE_KEYS.compareBuild, null);
  const savedCompare: GearBuild | null =
    isValidGearBuild(rawSavedCompare) && GEAR_TYPE_BY_ID.has(rawSavedCompare.gearTypeId)
      ? rawSavedCompare
      : null;

  const rawSavedPartTab = appStorage.loadString(STORAGE_KEYS.materialsPartTab);
  const savedPartTab: PartTypeId = isValidPartTab(rawSavedPartTab) ? rawSavedPartTab : 'main';

  const existingSavedAlloys = appStorage.loadJson<CustomAlloyRecipe[]>(
    STORAGE_KEYS.savedAlloys,
    []
  );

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
