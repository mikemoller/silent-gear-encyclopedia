import type { ProgressionTierEntry } from '../types/encyclopedia';

export const PROGRESSION_TIERS: readonly ProgressionTierEntry[] = [
  {
    stage: 'Early Overworld',
    materials: 'Flint, Stone, Copper, Iron, Wood, Flax, Leather',
    unlocks: 'Template Boards → Blueprint Paper, Very Crude / Crude Repair Kit, Starter Pickaxe & Sword',
    tip: 'Craft Blueprint Paper (Paper + Blue Dye) right away. Templates are consumed on use; Blueprints last forever and store inside a Blueprint Book.',
  },
  {
    stage: 'Mid Overworld',
    materials: 'Diamond, Emerald, Obsidian, Gold, Quartz, Amethyst, Fine Silk, Fluffy Fabric',
    unlocks: 'Metal Alloyer, Material Grader (Glowing Dust T1), Sturdy Repair Kit, Tip Upgrades, Grips & Linings',
    tip: 'Add a Diamond or Quartz Tip Upgrade to an Iron or Bronze tool to raise Harvest Tier without replacing the head, and add a Wool or Fine Silk Grip onto handles for extra traits.',
  },
  {
    stage: 'Nether Progression',
    materials: 'Crimson Iron, Blaze Gold, Crimson Steel, Netherite (Coating), Blaze Rod',
    unlocks: 'Blazing Dust (T2 Catalyst), Crimson Repair Kit, Netherite Smithing Coating, Starlight Charger Tier 1',
    tip: 'Crimson Steel (Crimson Iron + Blaze Gold + Magma Cream/Blaze Powder) raises durability and mining speed while granting Flame Ward. Coat endgame gear with Netherite in a Smithing Table for fireproof durability.',
  },
  {
    stage: 'End & Starlight Endgame',
    materials: 'Azure Silver, Azure Electrum, Tyrian Steel, Starmetal Dust',
    unlocks: 'Glittery Dust (T3 Catalyst), Azure Repair Kit, Starlight Charger Tiers 2 & 3, MAX-Graded Starcharged III Alloys',
    tip: 'Follow the crafting order: alloy first, grade to SSS/MAX in the Material Grader, apply Starcharged III in the Starlight Charger, assemble parts, then apply Tip, Grip/Lining, and Coating.',
  },
];
