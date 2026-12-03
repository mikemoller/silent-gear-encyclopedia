import type { PartDef } from '../../types/gear';
import { PARTS } from './parts';

export const PART_BY_ID = new Map<string, PartDef>(PARTS.map((p) => [p.id, p]));
