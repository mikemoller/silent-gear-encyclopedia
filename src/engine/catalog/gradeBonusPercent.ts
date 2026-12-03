import type { MaterialGrade } from '../../types/gear';

export const GRADE_BONUS_PERCENT: Record<MaterialGrade, number> = {
  NONE: 0,
  E: 1,
  D: 2,
  C: 3,
  B: 4,
  A: 5,
  S: 10,
  SS: 15,
  SSS: 25,
  MAX: 30,
};
