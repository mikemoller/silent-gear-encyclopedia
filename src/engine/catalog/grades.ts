import type { MaterialGrade } from '../../types/gear';

export const GRADES: readonly MaterialGrade[] = [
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
] as const;
