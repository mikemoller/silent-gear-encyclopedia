import type { MaterialDef, TraitDef } from './gear';

export type ModpackPresetId = 'vanilla' | 'progtech' | 'atm10' | 'kitchen_sink';

export interface ModpackPreset {
  id: ModpackPresetId;
  name: string;
  shortName: string;
  mcVersion: string;
  description: string;
  includeModCompat: boolean;
  extraMaterials: MaterialDef[];
  extraTraits: TraitDef[];
  attribution?: string;
}
