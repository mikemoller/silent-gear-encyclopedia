import type { MaterialGrade } from '../../types/gear';

export const GRADER_CATALYSTS: readonly {
  tier: number;
  name: string;
  items: string;
  median: MaterialGrade;
}[] = [
  { tier: 0, name: 'No Catalyst', items: 'None (requires catalyst in survival)', median: 'D' },
  { tier: 1, name: 'Tier 1: Glowing Dust', items: 'Glowing Dust', median: 'C' },
  { tier: 2, name: 'Tier 2: Blazing Dust', items: 'Blazing Dust', median: 'B' },
  { tier: 3, name: 'Tier 3: Glittery Dust', items: 'Glittery Dust', median: 'A' },
  { tier: 4, name: 'Tier 4 (Datapack)', items: '#silentgear:grader_catalysts/tier4', median: 'S' },
  { tier: 5, name: 'Tier 5 (Datapack)', items: '#silentgear:grader_catalysts/tier5', median: 'SS' },
];
