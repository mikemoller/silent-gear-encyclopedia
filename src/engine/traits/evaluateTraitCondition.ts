import type { TraitCondition } from '../../types/gear';
import { gearTypeMatches } from '../catalog/gearTypeMatches';

/**
 * Evaluate a TraitCondition against a build / part context.
 */
export function evaluateTraitCondition(
  cond: TraitCondition,
  ctx: {
    gearTypeId: string;
    materialCount: number;
    totalMaterialsInPart: number;
  }
): { matched: boolean; reason: string } {
  const shortType = cond.type.replace('silentgear:', '');
  switch (shortType) {
    case 'gear_type': {
      const target = (cond.gear_type ?? '').replace('silentgear:', '');
      const ok = gearTypeMatches(ctx.gearTypeId, target);
      return {
        matched: ok,
        reason: `Requires gear type: ${target.replace(/_/g, ' ')}`,
      };
    }
    case 'material_count': {
      const req = cond.count ?? 1;
      const ok = ctx.materialCount >= req;
      return {
        matched: ok,
        reason: `Requires ≥ ${req} of this material in part (has ${ctx.materialCount})`,
      };
    }
    case 'material_ratio': {
      const req = cond.ratio ?? 0.5;
      const actual =
        ctx.totalMaterialsInPart > 0
          ? ctx.materialCount / ctx.totalMaterialsInPart
          : 0;
      const ok = actual >= req - 1e-6;
      return {
        matched: ok,
        reason: `Requires ≥ ${Math.round(req * 100)}% material share (has ${Math.round(actual * 100)}%)`,
      };
    }
    case 'and': {
      const children = (cond.values ?? []).map((c) => evaluateTraitCondition(c, ctx));
      const ok = children.every((c) => c.matched);
      const failed = children.filter((c) => !c.matched).map((c) => c.reason);
      return { matched: ok, reason: failed.join(' AND ') };
    }
    case 'or': {
      const children = (cond.values ?? []).map((c) => evaluateTraitCondition(c, ctx));
      const ok = children.some((c) => c.matched);
      const reasons = children.map((c) => c.reason);
      return { matched: ok, reason: reasons.join(' OR ') };
    }
    case 'not': {
      if (!cond.value) return { matched: true, reason: '' };
      const inner = evaluateTraitCondition(cond.value, ctx);
      return { matched: !inner.matched, reason: `Not (${inner.reason})` };
    }
    default:
      return { matched: true, reason: '' };
  }
}
