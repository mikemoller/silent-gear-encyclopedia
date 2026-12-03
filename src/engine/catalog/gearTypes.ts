import rawGearTypes from '../../data/generated/gearTypes.json';
import type { GearTypeDef } from '../../types/gear';

export const GEAR_TYPES = rawGearTypes as unknown as GearTypeDef[];
