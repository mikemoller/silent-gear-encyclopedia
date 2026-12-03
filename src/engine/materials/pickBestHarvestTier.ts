import type { HarvestTier } from '../../types/gear';
import { harvestTierRank } from './harvestTierRank';

export function pickBestHarvestTier(
  tiers: (HarvestTier | null | undefined)[]
): HarvestTier | null {
  let best: HarvestTier | null = null;
  let bestRank = -2;
  for (const t of tiers) {
    if (!t) continue;
    const rank = harvestTierRank(t);
    if (!best || rank > bestRank) {
      best = t;
      bestRank = rank;
    }
  }
  return best;
}
