import type { GearBuild, MaterialGrade, PartTypeId, StarlightTier } from '../../types/gear';
import { GRADES } from '../catalog/grades';
import { decodeBase64Url } from './decodeBase64Url';
import { isValidPartTab } from './isValidPartTab';

const VALID_GRADES = new Set<MaterialGrade>(GRADES);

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
      if (!isValidPartTab(pt) || !Array.isArray(items)) continue;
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
