import { PRESET_BY_ID } from '../../data/presetById';
import type { ModpackPresetId } from '../../types/presets';

export function isValidPresetId(value: unknown): value is ModpackPresetId {
  return typeof value === 'string' && PRESET_BY_ID.has(value as ModpackPresetId);
}
