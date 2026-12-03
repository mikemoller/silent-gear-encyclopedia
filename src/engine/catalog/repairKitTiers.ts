import type { RepairKitTier } from '../../types/gear';

export const REPAIR_KIT_TIERS: readonly RepairKitTier[] = [
  {
    id: 'very_crude',
    name: 'Very Crude Repair Kit',
    capacity: 8,
    efficiency: 0.3,
    recipeSummary: 'Sticks + Cobblestone + Flint',
  },
  {
    id: 'crude',
    name: 'Crude Repair Kit',
    capacity: 16,
    efficiency: 0.35,
    recipeSummary: 'Iron Ingots + Planks + Template Board',
  },
  {
    id: 'sturdy',
    name: 'Sturdy Repair Kit',
    capacity: 32,
    efficiency: 0.4,
    recipeSummary: 'Iron Ingots + Crimson Iron + Diamonds',
  },
  {
    id: 'crimson',
    name: 'Crimson Repair Kit',
    capacity: 48,
    efficiency: 0.45,
    recipeSummary: 'Crimson Steel + Blaze Gold + Obsidian',
  },
  {
    id: 'azure',
    name: 'Azure Repair Kit',
    capacity: 64,
    efficiency: 0.5,
    recipeSummary: 'Azure Electrum + Azure Silver + End Stone',
  },
];
