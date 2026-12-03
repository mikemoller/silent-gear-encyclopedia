import type { TraitDef } from '../types/gear';

export const ATM10_TRAITS: TraitDef[] = [
  {
    id: 'advanced_aquatic',
    name: 'Advanced Aquatic',
    description: 'Grants continuous Water Breathing on armor without requiring a full armor set.',
    maxLevel: 5,
    conditions: [],
    effects: [{ type: 'silentgear:wielder_effect', effect: 'minecraft:water_breathing' }],
    extraInfo: ['ATM10 custom trait: activates on a single equipped piece.'],
  },
  {
    id: 'advanced_flame_ward',
    name: 'Advanced Flame Ward',
    description: 'Makes the item fireproof and grants Fire Resistance without requiring a full armor set.',
    maxLevel: 1,
    conditions: [],
    effects: [
      { type: 'silentgear:fireproof' },
      { type: 'silentgear:wielder_effect', effect: 'minecraft:fire_resistance' },
    ],
    extraInfo: ['ATM10 custom trait: item cannot burn in fire or lava.'],
  },
  {
    id: 'cure_levitation',
    name: 'Cure Levitation',
    description: 'Clears the Levitation status effect while equipped.',
    maxLevel: 1,
    conditions: [],
    effects: [{ type: 'silentgear:cancel_effects', cleared_effects: ['minecraft:levitation'] }],
    extraInfo: ['ATM10 custom trait.'],
  },
  {
    id: 'cure_nausea',
    name: 'Cure Nausea',
    description: 'Clears the Nausea status effect while equipped.',
    maxLevel: 1,
    conditions: [],
    effects: [{ type: 'silentgear:cancel_effects', cleared_effects: ['minecraft:nausea'] }],
    extraInfo: ['ATM10 custom trait.'],
  },
];
