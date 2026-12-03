import type { HarvestTier } from '../../types/gear';
import { HARVEST_TIER_ORDER } from '../catalog/harvestTierOrder';

export function harvestTierRank(tier: HarvestTier | null | undefined): number {
  if (!tier) return -1;
  const byName = HARVEST_TIER_ORDER[tier.name.toLowerCase()];
  if (byName !== undefined) return byName;
  const parsed = Number.parseInt(tier.levelHint, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}
