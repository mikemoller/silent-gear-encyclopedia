import type { AlloyMakerDef } from '../../types/gear';

export const ALLOY_MAKERS: readonly AlloyMakerDef[] = [
  {
    id: 'metal_alloyer',
    label: 'Metal Alloyer',
    filterCat: 'metal',
    note: 'Combines 2–4 metals with full Synergy bonus and zero penalty.',
  },
  {
    id: 'recrystallizer',
    label: 'Recrystallizer',
    filterCat: 'gem',
    note: 'Fuses 2–4 gemstones (Diamond, Emerald, Quartz, Amethyst, Dimerald).',
  },
  {
    id: 'refabricator',
    label: 'Refabricator',
    filterCat: 'organic',
    note: 'Weaves 2–4 organic or fabric materials for grips, linings, and cords.',
  },
  {
    id: 'super_alloyer',
    label: 'Super Alloyer',
    filterCat: null,
    note: 'Cross-category endgame alloyer. Unmatched categories incur −20% Synergy.',
  },
  {
    id: 'crude_mixer',
    label: 'Crude Mixer',
    filterCat: null,
    note: 'Early-game fuel-free alloyer. Applies a −20% Crude penalty to stats.',
  },
];
