export interface StationEntry {
  id: string;
  name: string;
  category: 'alloying' | 'enhancing' | 'utility';
  purpose: string;
  inputs: string;
  keyMechanic: string;
}

export interface ReferenceItemEntry {
  name: string;
  category: 'Station' | 'Blueprint' | 'Upgrade' | 'Repair Kit' | 'Catalyst' | 'Material';
  summary: string;
  details: string;
}

export const STATIONS: StationEntry[] = [
  {
    id: 'stone_anvil',
    name: 'Stone Anvil',
    category: 'utility',
    purpose: 'Early-game hammering block for crafting Template Boards and basic crushing.',
    inputs: 'Wood logs / planks + Crude Hammer or Knife',
    keyMechanic: 'Lets you begin Silent Gear progression before obtaining Blueprint Paper.',
  },
  {
    id: 'crude_mixer',
    name: 'Crude Mixer',
    category: 'alloying',
    purpose: 'Early-game alloying bench that combines 2–4 materials without fuel.',
    inputs: '2–4 compatible materials (metals, gems, or fabrics)',
    keyMechanic: 'Applies the Crude modifier (−20% to synergy-affected stats) as a tradeoff for early access.',
  },
  {
    id: 'alloy_forge',
    name: 'Metal Alloyer / Alloy Forge',
    category: 'alloying',
    purpose: 'Combines 2–4 metals into a Compound Metal Alloy with full Synergy bonuses.',
    inputs: '2–4 metal ingots + furnace fuel',
    keyMechanic: 'No Crude penalty. Strips existing Grades and Starcharge from inputs, so always alloy before grading.',
  },
  {
    id: 'recrystallizer',
    name: 'Recrystallizer',
    category: 'alloying',
    purpose: 'Fuses 2–4 gemstones (Diamond, Emerald, Quartz, Amethyst, Bort, Dimerald) into a Hybrid Gem.',
    inputs: '2–4 gem materials + fuel',
    keyMechanic: 'Applies exact Synergy math across gem categories and rarities.',
  },
  {
    id: 'refabricator',
    name: 'Refabricator',
    category: 'alloying',
    purpose: 'Weaves 2–4 fabric or organic materials into a Mixed Fabric for grips, linings, and cords.',
    inputs: '2–4 fabric/organic materials (Wool, Fine Silk, Fluffy Fabric, Leather)',
    keyMechanic: 'Useful for stacking armor lining or grip traits from multiple soft materials.',
  },
  {
    id: 'super_alloyer',
    name: 'Super Alloyer',
    category: 'alloying',
    purpose: 'Endgame alloyer capable of fusing cross-category materials into Super Alloys.',
    inputs: '2–4 mixed materials (metals, gems, organics)',
    keyMechanic: 'Allows cross-category blends; materials sharing no category take a −20% Synergy penalty.',
  },
  {
    id: 'material_grader',
    name: 'Material Grader',
    category: 'enhancing',
    purpose: 'Rolls a permanent quality Grade (E through MAX, up to +30% stats) onto raw materials.',
    inputs: 'Material + Grader Catalyst (Glowing, Blazing, or Glittery Dust)',
    keyMechanic: 'Never downgrades an existing grade. Keep re-rolling with Glittery Dust until you hit S, SS, SSS, or MAX.',
  },
  {
    id: 'starlight_charger',
    name: 'Starlight Charger',
    category: 'enhancing',
    purpose: 'Infuses materials with Starcharged I, II, or III using moonlight and a 7×7 pillar multiblock.',
    inputs: 'Material + Starlight Catalyst (Blaze Gold / Azure Silver / Starmetal Dust)',
    keyMechanic: 'Requires clear view of the night sky and 4 corner pillars 3 blocks out capped with Crimson Steel, Azure Electrum, or Tyrian Steel blocks.',
  },
  {
    id: 'salvager',
    name: 'Salvager',
    category: 'utility',
    purpose: 'Disassembles Silent Gear (and vanilla tools/armor) back into their component materials.',
    inputs: 'Any Silent Gear item, part, or vanilla tool/armor',
    keyMechanic: 'Higher remaining durability yields higher material recovery. Repair gear before salvaging for maximum returns.',
  },
  {
    id: 'metal_press',
    name: 'Metal Press',
    category: 'utility',
    purpose: 'Presses metal ingots into sheets and plates for specialized recipes.',
    inputs: 'Metal ingots + fuel',
    keyMechanic: 'Used for crafting advanced Silent Gear components and mod-compat plates.',
  },
];

export const PROGRESSION_TIERS = [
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

export const REFERENCE_CATALOG: ReferenceItemEntry[] = [
  ...STATIONS.map((s) => ({
    name: s.name,
    category: 'Station' as const,
    summary: s.purpose,
    details: `Inputs: ${s.inputs}. ${s.keyMechanic}`,
  })),
  {
    name: 'Glowing Dust (Tier 1 Grader Catalyst)',
    category: 'Catalyst',
    summary: 'Shifts Material Grader bell curve median to Grade C.',
    details: 'Crafted from Glowstone Dust and early reagents. Best for bulk grading early metals.',
  },
  {
    name: 'Blazing Dust (Tier 2 Grader Catalyst)',
    category: 'Catalyst',
    summary: 'Shifts Material Grader bell curve median to Grade B.',
    details: 'Uses Blaze Powder and Glowing Dust. Mid-game option for hitting A–S grades.',
  },
  {
    name: 'Glittery Dust (Tier 3 Grader Catalyst)',
    category: 'Catalyst',
    summary: 'Shifts Material Grader bell curve median to Grade A (highest vanilla Silent Gear catalyst).',
    details: 'Crafted with Netherite, Diamond, and Popped Chorus reagents. Gives ~0.98% MAX and ~4.78% SSS+ per roll; re-rolling never lowers a grade.',
  },
  {
    name: 'Blaze Gold Dust (Tier 1 Starlight Catalyst)',
    category: 'Catalyst',
    summary: 'Applies Starcharged I inside a Tier 1+ Starlight Charger (Crimson Steel pillar caps).',
    details: 'Drains 200 starlight/tick during night charging.',
  },
  {
    name: 'Azure Silver Dust (Tier 2 Starlight Catalyst)',
    category: 'Catalyst',
    summary: 'Applies Starcharged II inside a Tier 2+ Starlight Charger (Azure Electrum pillar caps).',
    details: 'Drains 350 starlight/tick during night charging.',
  },
  {
    name: 'Starmetal Dust (Tier 3 Starlight Catalyst)',
    category: 'Catalyst',
    summary: 'Applies Starcharged III inside a Tier 3 Starlight Charger (Tyrian Steel pillar caps).',
    details: 'Drains 600 starlight/tick. Multiplies durability by 1.25^(3 × charging_value) and adds +3 × charging_value attack damage.',
  },
  {
    name: 'Spoon Upgrade',
    category: 'Upgrade',
    summary: 'Allows a Pickaxe to dig dirt, gravel, and sand like a Shovel (+20% base durability).',
    details: 'Valid on Pickaxes only. Grants the Spoon trait without reducing pickaxe speed.',
  },
  {
    name: 'Wide Plate Upgrade',
    category: 'Upgrade',
    summary: 'Expands the mining/digging area of Hammers and Excavators.',
    details: 'Valid on 3×3 AoE tools (Hammer, Excavator). Adds durability and wider excavation reach.',
  },
  {
    name: 'Road Maker Upgrade',
    category: 'Upgrade',
    summary: 'Turns a Shovel or Excavator into a 3-wide grass path maker on right-click.',
    details: 'Useful for terraforming and laying wide paths quickly.',
  },
  {
    name: 'Magnetic Upgrade',
    category: 'Upgrade',
    summary: 'Adds the Magnetic trait to gear, pulling nearby dropped items toward you.',
    details: 'Applies across tools and armor without spending a material slot on a magnetic ingot.',
  },
  {
    name: 'Red Card Upgrade',
    category: 'Upgrade',
    summary: 'Prevents the tool from breaking blocks at 1 durability or disables selected traits.',
    details: 'Utility control module crafted with Upgrade Base + Redstone.',
  },
  {
    name: 'Coating Smithing Template',
    category: 'Upgrade',
    summary: 'Required in a Smithing Table to apply Coating parts (such as Netherite or Ignitium) onto Silent Gear.',
    details: 'Place Template + Gear Item + Coating Material in a vanilla Smithing Table.',
  },
  {
    name: 'Gear Mod Kit',
    category: 'Upgrade',
    summary: 'Removes upgrade parts (Tip, Coating, Grip, Binding, Lining, Setting) from existing gear.',
    details: 'Combine Gear Mod Kit + Gear in a crafting grid to extract upgrades without destroying the tool.',
  },
  {
    name: 'Blueprint Paper & Blueprint Book',
    category: 'Blueprint',
    summary: 'Permanent reusable crafting patterns; Blueprint Book stores every blueprint in one inventory slot.',
    details: 'Sneak-scroll with the Blueprint Book to select any stored blueprint, then craft parts directly using the book.',
  },
  {
    name: 'Blueprint Package',
    category: 'Blueprint',
    summary: 'Starter bundle that unpacks into basic early-game blueprints (Pickaxe, Shovel, Axe, Sword, Rod).',
    details: 'Right-click to open. Saves early Blueprint Paper when starting a new world.',
  },
  {
    name: 'Jeweler Tools',
    category: 'Blueprint',
    summary: 'Crafting tool used to cut Ring, Bracelet, Necklace, and Setting blueprints for Curios jewelry.',
    details: 'Required to craft Curios gear types that provide passive traits.',
  },
  {
    name: 'Very Crude Repair Kit (Cap 8, 30% eff.)',
    category: 'Repair Kit',
    summary: 'Starter pocket repair kit holding up to 8 material units at 30% efficiency.',
    details: 'Combine with materials in a crafting grid to fill, then combine filled kit + damaged gear to repair.',
  },
  {
    name: 'Crude Repair Kit (Cap 16, 35% eff.)',
    category: 'Repair Kit',
    summary: 'Early-iron repair kit holding 16 material units at 35% efficiency.',
    details: 'Anvil repairs add +10% efficiency bonus (45% effective in an Anvil).',
  },
  {
    name: 'Sturdy Repair Kit (Cap 32, 40% eff.)',
    category: 'Repair Kit',
    summary: 'Mid-game kit holding 32 units at 40% quick / 50% anvil efficiency.',
    details: 'Handles Nether-tier materials once you upgrade past Iron and Diamond.',
  },
  {
    name: 'Crimson Repair Kit (Cap 48, 45% eff.)',
    category: 'Repair Kit',
    summary: 'Nether-tier kit holding 48 units at 45% quick / 55% anvil efficiency.',
    details: 'Fits Crimson Steel and Diamond-tier loadouts.',
  },
  {
    name: 'Azure Repair Kit (Cap 64, 50% eff.)',
    category: 'Repair Kit',
    summary: 'Endgame repair kit holding a full stack (64 units) at 50% quick / 60% anvil efficiency.',
    details: 'Highest native Silent Gear repair efficiency and capacity.',
  },
  {
    name: 'Crimson Iron & Crimson Steel',
    category: 'Material',
    summary: 'Nether ore (Crimson Iron) alloyed with Blaze Gold & Magma Cream into Crimson Steel.',
    details: 'Crimson Steel provides Harvest Tier 4, 2,400 base durability, Malleable V, Hard III, and Flame Ward.',
  },
  {
    name: 'Blaze Gold',
    category: 'Material',
    summary: 'Nether alloy of Gold + Blaze Powder with high enchantability and charging value (1.2).',
    details: 'Blaze Gold Dust also serves as the Tier 1 Starlight Charger catalyst.',
  },
  {
    name: 'Azure Silver & Azure Electrum',
    category: 'Material',
    summary: 'End island ore (Azure Silver) alloyed with Gold & Ender Pearls into Azure Electrum.',
    details: 'Azure Electrum has 29.0 harvest speed, 37 enchantability, and 1.5 charging value.',
  },
  {
    name: 'Tyrian Steel',
    category: 'Material',
    summary: 'Top-tier native Silent Gear super-alloy crafted from Crimson Steel, Azure Electrum, Crushed Shulker Shell, and Netherite Scrap.',
    details: 'Harvest Tier 4, 3,652 base durability, 8.0 base damage, 25 total armor, Void Ward & Bastion traits.',
  },
];
