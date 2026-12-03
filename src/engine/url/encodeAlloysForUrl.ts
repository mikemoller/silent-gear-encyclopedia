import type { CustomAlloyRecipe } from '../../types/gear';
import { encodeBase64Url } from './encodeBase64Url';

export function encodeAlloysForUrl(alloys: CustomAlloyRecipe[]): string {
  if (alloys.length === 0) return '';
  try {
    const compact = alloys.map((a) => ({
      i: a.id,
      n: a.name,
      m: a.maker,
      s: a.subMaterialIds,
    }));
    return encodeBase64Url(JSON.stringify(compact));
  } catch {
    return '';
  }
}
