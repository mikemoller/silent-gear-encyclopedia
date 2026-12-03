import type { GearBuild } from '../../types/gear';
import { encodeBase64Url } from './encodeBase64Url';

export function encodeBuildForUrl(build: GearBuild): string {
  try {
    const compact = {
      g: build.gearTypeId,
      n: build.name,
      p: Object.fromEntries(
        Object.entries(build.parts)
          .filter(([, arr]) => arr && arr.length > 0)
          .map(([pt, arr]) => [
            pt,
            arr!.map((e) =>
              e.grade === 'NONE' && e.starcharged === 0
                ? e.materialId
                : `${e.materialId}|${e.grade}|${e.starcharged}`
            ),
          ])
      ),
      u: build.miscUpgrades.length > 0 ? build.miscUpgrades : undefined,
      d: build.damageRatio && build.damageRatio > 0 ? build.damageRatio : undefined,
    };
    return encodeBase64Url(JSON.stringify(compact));
  } catch {
    return '';
  }
}
