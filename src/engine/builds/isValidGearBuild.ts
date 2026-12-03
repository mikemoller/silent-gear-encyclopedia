import type { GearBuild, MaterialGrade, PartTypeId } from '../../types/gear';
import { GRADES } from '../catalog/grades';
import { PART_TABS } from '../catalog/partTabs';

const VALID_PART_TAB_SET = new Set<PartTypeId>(PART_TABS);
const VALID_GRADE_SET = new Set<MaterialGrade>(GRADES);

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
    if (!VALID_PART_TAB_SET.has(pt as PartTypeId)) return false;
    if (!Array.isArray(entries)) return false;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') return false;
      const e = entry as { materialId?: unknown; grade?: unknown; starcharged?: unknown };
      if (typeof e.materialId !== 'string' || e.materialId.length === 0) return false;
      if (typeof e.grade !== 'string' || !VALID_GRADE_SET.has(e.grade as MaterialGrade)) {
        return false;
      }
      if (
        e.starcharged !== 0 &&
        e.starcharged !== 1 &&
        e.starcharged !== 2 &&
        e.starcharged !== 3
      ) {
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
