import type { AlloyMakerType, CustomAlloyRecipe } from '../../types/gear';
import { ALLOY_MAKERS } from '../catalog/alloyMakers';
import { decodeBase64Url } from './decodeBase64Url';

const VALID_ALLOY_MAKERS = new Set<AlloyMakerType>(ALLOY_MAKERS.map((m) => m.id));

export function decodeAlloysFromUrl(encoded: string): CustomAlloyRecipe[] {
  try {
    const json = decodeBase64Url(encoded);
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    const result: CustomAlloyRecipe[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as { i?: unknown; n?: unknown; m?: unknown; s?: unknown };
      if (
        typeof rec.i === 'string' &&
        rec.i.length > 0 &&
        typeof rec.n === 'string' &&
        rec.n.length > 0 &&
        typeof rec.m === 'string' &&
        VALID_ALLOY_MAKERS.has(rec.m as AlloyMakerType) &&
        Array.isArray(rec.s) &&
        rec.s.length >= 2 &&
        rec.s.every((sub) => typeof sub === 'string' && sub.length > 0)
      ) {
        result.push({
          id: rec.i,
          name: rec.n,
          maker: rec.m as AlloyMakerType,
          subMaterialIds: rec.s as string[],
        });
      }
    }
    return result;
  } catch {
    return [];
  }
}
