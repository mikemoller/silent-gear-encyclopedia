import type { ModpackPresetId } from '../data/presets';
import type { GearBuild, MaterialGrade, PartTypeId, StarlightTier } from './types';

export type WorkspaceTab = 'forge' | 'learn' | 'materials' | 'traits';
export type ToolsSubTabId = 'traits' | 'grader' | 'starlight' | 'repair';

export interface AppUrlState {
  tab: WorkspaceTab;
  preset?: ModpackPresetId;
  section?: string;
  materialId?: string;
  partTab?: PartTypeId;
  traitId?: string;
  subTab?: ToolsSubTabId;
  buildEncoded?: string;
  compareEncoded?: string;
}

const VALID_TABS = new Set<WorkspaceTab>(['forge', 'learn', 'materials', 'traits']);
const VALID_PRESETS = new Set<ModpackPresetId>(['vanilla', 'progtech', 'atm10', 'kitchen_sink']);
const VALID_SUBTABS = new Set<ToolsSubTabId>(['traits', 'grader', 'starlight', 'repair']);
const VALID_PART_TABS = new Set<PartTypeId>([
  'main',
  'rod',
  'tip',
  'coating',
  'grip',
  'binding',
  'lining',
  'cord',
  'fletching',
  'setting',
]);

export function encodeBuildForUrl(build: GearBuild): string {
  try {
    const compact = {
      g: build.gearTypeId,
      n: build.name,
      p: Object.fromEntries(
        Object.entries(build.parts)
          .filter(([, arr]) => arr && arr.length > 0)
          .map(([pt, arr]) => [
            pt,
            arr!.map((e) =>
              e.grade === 'NONE' && e.starcharged === 0
                ? e.materialId
                : `${e.materialId}|${e.grade}|${e.starcharged}`
            ),
          ])
      ),
      u: build.miscUpgrades.length > 0 ? build.miscUpgrades : undefined,
      d: build.damageRatio && build.damageRatio > 0 ? build.damageRatio : undefined,
    };
    const json = JSON.stringify(compact);
    return btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeBuildFromUrl(encoded: string): GearBuild | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(padded)));
    const parsed = JSON.parse(json) as {
      g?: string;
      n?: string;
      p?: Record<string, string[]>;
      u?: string[];
      d?: number;
    };
    if (!parsed.g || !parsed.p) return null;

    const parts: GearBuild['parts'] = {};
    for (const [pt, items] of Object.entries(parsed.p)) {
      parts[pt as PartTypeId] = items.map((token) => {
        const [materialId, grade = 'NONE', sc = '0'] = token.split('|');
        return {
          materialId,
          grade: grade as MaterialGrade,
          starcharged: Number(sc) as StarlightTier,
        };
      });
    }

    return {
      id: `shared-${Date.now().toString(36)}`,
      name: parsed.n ?? 'Shared Build',
      gearTypeId: parsed.g,
      parts,
      miscUpgrades: parsed.u ?? [],
      damageRatio: parsed.d ?? 0,
    };
  } catch {
    return null;
  }
}

export function readUrlState(): AppUrlState {
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as WorkspaceTab | null;
  const tab: WorkspaceTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'forge';
  const rawPreset = params.get('pack') as ModpackPresetId | null;
  const preset = rawPreset && VALID_PRESETS.has(rawPreset) ? rawPreset : undefined;
  const rawSub = params.get('tool') as ToolsSubTabId | null;
  const subTab = rawSub && VALID_SUBTABS.has(rawSub) ? rawSub : undefined;
  const rawPart = params.get('slot') as PartTypeId | null;
  const partTab = rawPart && VALID_PART_TABS.has(rawPart) ? rawPart : undefined;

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
  };
}

export function buildUrlString(state: AppUrlState): string {
  const params = new URLSearchParams();
  if (state.tab !== 'forge') params.set('tab', state.tab);
  if (state.preset && state.preset !== 'vanilla') params.set('pack', state.preset);
  if (state.section) params.set('section', state.section);
  if (state.materialId) params.set('material', state.materialId);
  if (state.partTab && state.partTab !== 'main') params.set('slot', state.partTab);
  if (state.traitId) params.set('trait', state.traitId);
  if (state.subTab && state.subTab !== 'traits') params.set('tool', state.subTab);
  if (state.buildEncoded) params.set('build', state.buildEncoded);
  if (state.compareEncoded) params.set('compare', state.compareEncoded);

  const qs = params.toString();
  return `${window.location.pathname}${qs ? `?${qs}` : ''}`;
}

export function writeUrlState(state: AppUrlState, push = false): void {
  const nextUrl = buildUrlString(state);
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  if (push) {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}
