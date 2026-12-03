import type { StarlightTier } from '../../types/gear';

export const STARLIGHT_TIERS: readonly {
  tier: StarlightTier;
  name: string;
  catalyst: string;
  pillarCap: string;
  drainPerTick: number;
}[] = [
  {
    tier: 0,
    name: 'Uncharged',
    catalyst: 'None',
    pillarCap: 'None',
    drainPerTick: 0,
  },
  {
    tier: 1,
    name: 'Starcharged I',
    catalyst: 'Blaze Gold Dust (#c:dusts/blaze_gold)',
    pillarCap: 'Crimson Steel Block (×4 corners)',
    drainPerTick: 200,
  },
  {
    tier: 2,
    name: 'Starcharged II',
    catalyst: 'Azure Silver Dust (#c:dusts/azure_silver)',
    pillarCap: 'Azure Electrum Block (×4 corners)',
    drainPerTick: 350,
  },
  {
    tier: 3,
    name: 'Starcharged III',
    catalyst: 'Starmetal Dust (#c:dusts/starmetal)',
    pillarCap: 'Tyrian Steel Block (×4 corners)',
    drainPerTick: 600,
  },
];
