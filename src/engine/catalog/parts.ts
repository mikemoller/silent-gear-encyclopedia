import rawParts from '../../data/generated/parts.json';
import type { PartDef } from '../../types/gear';

export const PARTS = rawParts as unknown as PartDef[];
