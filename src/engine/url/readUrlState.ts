import type { AppUrlState, ToolsSubTabId, WorkspaceTab } from '../../types/navigation';
import { isValidPartTab } from './isValidPartTab';
import { isValidPresetId } from './isValidPresetId';

const VALID_TABS = new Set<WorkspaceTab>(['forge', 'learn', 'materials', 'traits']);
const VALID_SUBTABS = new Set<ToolsSubTabId>(['traits', 'grader', 'starlight', 'repair']);

export function readUrlState(search = window.location.search): AppUrlState {
  const params = new URLSearchParams(search);
  const rawTab = params.get('tab') as WorkspaceTab | null;
  const tab: WorkspaceTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'forge';
  const rawPreset = params.get('pack');
  const preset = isValidPresetId(rawPreset) ? rawPreset : undefined;
  const rawSub = params.get('tool') as ToolsSubTabId | null;
  const subTab = rawSub && VALID_SUBTABS.has(rawSub) ? rawSub : undefined;
  const rawPart = params.get('slot');
  const partTab = isValidPartTab(rawPart) ? rawPart : undefined;

  return {
    tab,
    preset,
    section: params.get('section') ?? undefined,
    materialId: params.get('material') ?? undefined,
    partTab,
    traitId: params.get('trait') ?? undefined,
    subTab,
    buildEncoded: params.get('build') ?? undefined,
    compareEncoded: params.get('compare') ?? undefined,
    alloysEncoded: params.get('alloys') ?? undefined,
  };
}
