import type { ResolvedTrait, TraitCondition, TraitDef, TraitRef } from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { TRAIT_BY_ID } from '../catalog/traitById';
import { evaluateTraitCondition } from './evaluateTraitCondition';

interface TraitAggregationEntry {
  ref: TraitRef;
  sourceLabel: string;
  materialCount: number;
  totalMaterialsInPart: number;
}

/**
 * Exact TraitListProperty.computeTraits level aggregation formula.
 */
export function aggregateTraitEntries(
  entries: TraitAggregationEntry[],
  gearTypeId: string,
  extraTraitMap?: Map<string, TraitDef>
): ResolvedTrait[] {
  if (entries.length === 0) return [];

  const lookupTrait = (id: string) => extraTraitMap?.get(id) ?? TRAIT_BY_ID.get(id);

  const levelSum = new Map<string, number>();
  const countMap = new Map<string, number>();
  const sourcesMap = new Map<string, Set<string>>();
  const condChecksMap = new Map<
    string,
    {
      cond: TraitCondition;
      ctx: { gearTypeId: string; materialCount: number; totalMaterialsInPart: number };
    }[]
  >();

  for (const e of entries) {
    const tid = e.ref.trait;
    levelSum.set(tid, (levelSum.get(tid) ?? 0) + e.ref.level);
    countMap.set(tid, (countMap.get(tid) ?? 0) + 1);
    let sources = sourcesMap.get(tid);
    if (!sources) {
      sources = new Set<string>();
      sourcesMap.set(tid, sources);
    }
    sources.add(e.sourceLabel);

    const def = lookupTrait(tid);
    const allConds = [...(e.ref.conditions ?? []), ...(def?.conditions ?? [])];
    let checks = condChecksMap.get(tid);
    if (!checks) {
      checks = [];
      condChecksMap.set(tid, checks);
    }
    for (const cond of allConds) {
      checks.push({
        cond,
        ctx: {
          gearTypeId,
          materialCount: e.materialCount,
          totalMaterialsInPart: e.totalMaterialsInPart,
        },
      });
    }
  }

  const totalEntries = entries.length;
  const resolved: ResolvedTrait[] = [];

  for (const [tid, sum] of levelSum.entries()) {
    const def = lookupTrait(tid);
    const maxLevel = def?.maxLevel ?? 5;
    const matsWithTrait = countMap.get(tid) ?? 1;
    const divisor = Math.max(1, Math.min(totalEntries / 2, matsWithTrait));
    const level = clamp(Math.round(sum / divisor), 1, maxLevel);

    const checks = condChecksMap.get(tid) ?? [];
    const inactiveReasonsSet = new Set<string>();
    for (const c of checks) {
      const res = evaluateTraitCondition(c.cond, c.ctx);
      if (!res.matched && res.reason) {
        inactiveReasonsSet.add(res.reason);
      }
    }
    const inactiveReasons = Array.from(inactiveReasonsSet);

    resolved.push({
      traitId: tid,
      name: def?.name ?? tid.replace(/_/g, ' '),
      description: def?.description ?? '',
      level,
      maxLevel,
      active: inactiveReasons.length === 0,
      inactiveReasons,
      sources: Array.from(sourcesMap.get(tid) ?? []),
      effects: def?.effects ?? [],
    });
  }

  return resolved.sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}
