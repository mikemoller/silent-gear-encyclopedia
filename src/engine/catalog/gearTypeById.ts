import type { GearTypeDef } from '../../types/gear';
import { GEAR_TYPES } from './gearTypes';

export const GEAR_TYPE_BY_ID = new Map<string, GearTypeDef>(GEAR_TYPES.map((g) => [g.id, g]));
