import type { GearBuild, MaterialGrade, StarlightTier } from '../../types/gear';
import { GEAR_TYPE_BY_ID } from '../catalog/gearTypeById';

/**
 * Create a sensible default starter build for any gear type.
 */
export function createDefaultBuild(gearTypeId: string, name = 'Planned Build'): GearBuild {
  const gt = GEAR_TYPE_BY_ID.get(gearTypeId) ?? GEAR_TYPE_BY_ID.get('pickaxe')!;
  const parts: GearBuild['parts'] = {};

  const mainMat =
    gt.category === 'curio'
      ? 'gold'
      : gt.id === 'elytra'
        ? 'phantom_membrane'
        : 'diamond';

  parts.main = Array.from({ length: Math.min(gt.mainMaterialCount, 3) }, () => ({
    materialId: mainMat,
    grade: 'NONE' as MaterialGrade,
    starcharged: 0 as StarlightTier,
  }));

  if (gt.requiredParts.includes('rod')) {
    parts.rod = [{ materialId: 'wood', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('cord')) {
    parts.cord = [{ materialId: 'string', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('fletching')) {
    parts.fletching = [{ materialId: 'feather', grade: 'NONE', starcharged: 0 }];
  }
  if (gt.requiredParts.includes('binding')) {
    parts.binding = [{ materialId: 'flax', grade: 'NONE', starcharged: 0 }];
  }

  return {
    id: `build-${Date.now().toString(36)}`,
    name,
    gearTypeId: gt.id,
    parts,
    miscUpgrades: [],
    damageRatio: 0,
  };
}
