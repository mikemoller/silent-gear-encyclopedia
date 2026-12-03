import type { ModpackPreset, ModpackPresetId } from '../types/presets';
import { MODPACK_PRESETS } from './modpackPresets';

export const PRESET_BY_ID = new Map<ModpackPresetId, ModpackPreset>(
  MODPACK_PRESETS.map((p) => [p.id, p])
);
