import type { ModpackPresetId } from '../data/presets';
import type {
  AlloyMakerType,
  CustomAlloyRecipe,
  GearBuild,
  MaterialGrade,
  PartTypeId,
  StarlightTier,
} from './types';

export type WorkspaceTab = 'forge' | 'learn' | 'materials' | 'traits';
export type ToolsSubTabId = 'traits' | 'grader' | 'starlight' | 'repair';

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
const VALID_GRADES = new Set<MaterialGrade>([
  'NONE',
  'E',
  'D',
  'C',
  'B',
  'A',
  'S',
  'SS',
  'SSS',
  'MAX',
]);
const VALID_ALLOY_MAKERS = new Set<AlloyMakerType>([
  'metal_alloyer',
  'recrystallizer',
  'refabricator',
  'super_alloyer',
  'crude_mixer',
]);

export function isValidPartTab(value: unknown): value is PartTypeId {
  return typeof value === 'string' && VALID_PART_TABS.has(value as PartTypeId);
}

export function isValidPresetId(value: unknown): value is ModpackPresetId {
  return typeof value === 'string' && VALID_PRESETS.has(value as ModpackPresetId);
}

function parseGrade(raw: unknown): MaterialGrade {
  return typeof raw === 'string' && VALID_GRADES.has(raw as MaterialGrade)
    ? (raw as MaterialGrade)
    : 'NONE';
}

function parseStarlightTier(raw: unknown): StarlightTier {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3) return n;
  return 0;
}

export function isValidGearBuild(value: unknown): value is GearBuild {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GearBuild>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.name !== 'string' ||
    typeof candidate.gearTypeId !== 'string' ||
    candidate.gearTypeId.length === 0 ||
    !candidate.parts ||
    typeof candidate.parts !== 'object' ||
    !Array.isArray(candidate.miscUpgrades)
  ) {
    return false;
  }

  for (const [pt, entries] of Object.entries(candidate.parts)) {
    if (!VALID_PART_TABS.has(pt as PartTypeId)) return false;
    if (!Array.isArray(entries)) return false;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') return false;
      const e = entry as { materialId?: unknown; grade?: unknown; starcharged?: unknown };
      if (typeof e.materialId !== 'string' || e.materialId.length === 0) return false;
      if (typeof e.grade !== 'string' || !VALID_GRADES.has(e.grade as MaterialGrade)) return false;
      if (e.starcharged !== 0 && e.starcharged !== 1 && e.starcharged !== 2 && e.starcharged !== 3) {
        return false;
      }
    }
  }

  if (!candidate.miscUpgrades.every((u) => typeof u === 'string')) return false;
  if (candidate.damageRatio !== undefined && typeof candidate.damageRatio !== 'number') {
    return false;
  }

  return true;
}

function encodeBase64Url(json: string): string {
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function decodeBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLength);
  return decodeURIComponent(escape(atob(padded)));
}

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
    return encodeBase64Url(JSON.stringify(compact));
  } catch {
    return '';
  }
}

export function decodeBuildFromUrl(encoded: string): GearBuild | null {
  try {
    const json = decodeBase64Url(encoded);
    const parsed = JSON.parse(json) as {
      g?: unknown;
      n?: unknown;
      p?: Record<string, unknown>;
      u?: unknown;
      d?: unknown;
    };
    if (
      typeof parsed.g !== 'string' ||
      parsed.g.length === 0 ||
      !parsed.p ||
      typeof parsed.p !== 'object'
    ) {
      return null;
    }

    const parts: GearBuild['parts'] = {};
    for (const [pt, items] of Object.entries(parsed.p)) {
      if (!VALID_PART_TABS.has(pt as PartTypeId) || !Array.isArray(items)) continue;
      const decodedEntries = items
        .filter((token): token is string => typeof token === 'string' && token.length > 0)
        .map((token) => {
          const [materialId, grade = 'NONE', sc = '0'] = token.split('|');
          return {
            materialId,
            grade: parseGrade(grade),
            starcharged: parseStarlightTier(sc),
          };
        })
        .filter((entry) => entry.materialId.length > 0);
      if (decodedEntries.length > 0) {
        parts[pt as PartTypeId] = decodedEntries;
      }
    }

    const miscUpgrades = Array.isArray(parsed.u)
      ? parsed.u.filter((u): u is string => typeof u === 'string')
      : [];
    const damageRatio =
      typeof parsed.d === 'number' && Number.isFinite(parsed.d)
        ? Math.min(1, Math.max(0, parsed.d))
        : 0;

    return {
      id: `shared-${Date.now().toString(36)}`,
      name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n : 'Shared Build',
      gearTypeId: parsed.g,
      parts,
      miscUpgrades,
      damageRatio,
    };
  } catch {
    return null;
  }
}

export function encodeAlloysForUrl(alloys: CustomAlloyRecipe[]): string {
  if (alloys.length === 0) return '';
  try {
    const compact = alloys.map((a) => ({
      i: a.id,
      n: a.name,
      m: a.maker,
      s: a.subMaterialIds,
    }));
    return encodeBase64Url(JSON.stringify(compact));
  } catch {
    return '';
  }
}

export function decodeAlloysFromUrl(encoded: string): CustomAlloyRecipe[] {
  try {
    const json = decodeBase64Url(encoded);
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    const result: CustomAlloyRecipe[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as { i?: unknown; n?: unknown; m?: unknown; s?: unknown };
      if (
        typeof rec.i === 'string' &&
        rec.i.length > 0 &&
        typeof rec.n === 'string' &&
        rec.n.length > 0 &&
        typeof rec.m === 'string' &&
        VALID_ALLOY_MAKERS.has(rec.m as AlloyMakerType) &&
        Array.isArray(rec.s) &&
        rec.s.length >= 2 &&
        rec.s.every((sub) => typeof sub === 'string' && sub.length > 0)
      ) {
        result.push({
          id: rec.i,
          name: rec.n,
          maker: rec.m as AlloyMakerType,
          subMaterialIds: rec.s as string[],
        });
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function createBuildShareUrl({
  build,
  preset,
  compareBuild,
  alloys,
  baseUrl,
}: ShareBuildLinkOptions): string {
  const params = new URLSearchParams();
  if (preset) params.set('pack', preset);
  const encodedBuild = encodeBuildForUrl(build);
  if (encodedBuild) params.set('build', encodedBuild);
  if (compareBuild) {
    const encodedCompare = encodeBuildForUrl(compareBuild);
    if (encodedCompare) params.set('compare', encodedCompare);
  }
  if (alloys && alloys.length > 0) {
    const encodedAlloys = encodeAlloysForUrl(alloys);
    if (encodedAlloys) params.set('alloys', encodedAlloys);
  }

  const qs = params.toString();
  const originAndPath = baseUrl ?? `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}${qs ? `?${qs}` : ''}`;
}

export function readUrlState(search = window.location.search): AppUrlState {
  const params = new URLSearchParams(search);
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
    alloysEncoded: params.get('alloys') ?? undefined,
  };
}

/** Build a clean navigation URL (never includes build, compare, pack, slot, or alloys). */
export function buildUrlString(
  state: AppNavUrlState,
  pathname = window.location.pathname
): string {
  const params = new URLSearchParams();
  if (state.tab !== 'forge') params.set('tab', state.tab);
  if (state.section) params.set('section', state.section);
  if (state.materialId) params.set('material', state.materialId);
  if (state.traitId) params.set('trait', state.traitId);
  if (state.subTab && state.subTab !== 'traits') params.set('tool', state.subTab);

  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ''}`;
}

export function writeUrlState(state: AppNavUrlState, push = false): void {
  const nextUrl = buildUrlString(state);
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  if (push) {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}
