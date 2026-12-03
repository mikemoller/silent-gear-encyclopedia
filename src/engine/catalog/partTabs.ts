import type { PartTypeId } from '../../types/gear';

export const PART_TABS: readonly PartTypeId[] = [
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
] as const;
