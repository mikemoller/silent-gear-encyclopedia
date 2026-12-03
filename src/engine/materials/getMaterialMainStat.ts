import type { MaterialDef } from '../../types/gear';
import { computeNumberProperty } from '../properties/computeNumberProperty';

const mainStatCache = new WeakMap<MaterialDef, Map<string, number>>();

export function getMaterialMainStat(material: MaterialDef, key: string): number {
  let cache = mainStatCache.get(material);
  if (!cache) {
    cache = new Map<string, number>();
    mainStatCache.set(material, cache);
  }
  const hit = cache.get(key);
  if (hit !== undefined) return hit;

  const mods = material.parts.main?.stats[key];
  const value = mods && mods.length > 0 ? computeNumberProperty(key, mods, false) : 0;
  cache.set(key, value);
  return value;
}
