import rawMaterials from '../../data/generated/materials.json';
import type { MaterialDef } from '../../types/gear';

export const BUILTIN_MATERIALS = rawMaterials as unknown as MaterialDef[];
