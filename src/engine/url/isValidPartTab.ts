import type { PartTypeId } from '../../types/gear';
import { PART_TABS } from '../catalog/partTabs';

const VALID_PART_TAB_SET = new Set<PartTypeId>(PART_TABS);

export function isValidPartTab(value: unknown): value is PartTypeId {
  return typeof value === 'string' && VALID_PART_TAB_SET.has(value as PartTypeId);
}
