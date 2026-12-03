import rawMaterials from '../data/generated/materials.json';
import rawTraits from '../data/generated/traits.json';
import rawParts from '../data/generated/parts.json';
import rawGearTypes from '../data/generated/gearTypes.json';
import type {
  GearTypeDef,
  MaterialDef,
  PartDef,
  RepairKitTier,
  TraitDef,
  MaterialGrade,
} from './types';

export const BUILTIN_MATERIALS = rawMaterials as unknown as MaterialDef[];
export const TRAITS = rawTraits as unknown as TraitDef[];
export const PARTS = rawParts as unknown as PartDef[];
export const GEAR_TYPES = rawGearTypes as unknown as GearTypeDef[];

export const TRAIT_BY_ID = new Map<string, TraitDef>(TRAITS.map((t) => [t.id, t]));
export const PART_BY_ID = new Map<string, PartDef>(PARTS.map((p) => [p.id, p]));
export const GEAR_TYPE_BY_ID = new Map<string, GearTypeDef>(GEAR_TYPES.map((g) => [g.id, g]));
export const MISC_UPGRADE_PARTS = PARTS.filter((p) => p.partType === 'misc_upgrade');

export const GRADES: readonly MaterialGrade[] = [
  'NONE',
  'E',
  'D',
  'C',
  'B',
  'A',
  'S',
  'SS',
  'SSS',
  'MAX',
] as const;

export const GRADE_BONUS_PERCENT: Record<MaterialGrade, number> = {
  NONE: 0,
  E: 1,
  D: 2,
  C: 3,
  B: 4,
  A: 5,
  S: 10,
  SS: 15,
  SSS: 25,
  MAX: 30,
};

export const GRADER_CATALYSTS = [
  { tier: 0, name: 'No Catalyst', items: 'None (requires catalyst in survival)', median: 'D' as MaterialGrade },
  { tier: 1, name: 'Tier 1 — Glowing Dust', items: 'Glowing Dust', median: 'C' as MaterialGrade },
  { tier: 2, name: 'Tier 2 — Blazing Dust', items: 'Blazing Dust', median: 'B' as MaterialGrade },
  { tier: 3, name: 'Tier 3 — Glittery Dust', items: 'Glittery Dust', median: 'A' as MaterialGrade },
  { tier: 4, name: 'Tier 4 (Datapack / Modded)', items: '#silentgear:grader_catalysts/tier4', median: 'S' as MaterialGrade },
  { tier: 5, name: 'Tier 5 (Datapack / Modded)', items: '#silentgear:grader_catalysts/tier5', median: 'SS' as MaterialGrade },
];

export const STARLIGHT_TIERS = [
  {
    tier: 0 as const,
    name: 'Uncharged',
    catalyst: 'None',
    pillarCap: 'None',
    drainPerTick: 0,
  },
  {
    tier: 1 as const,
    name: 'Starcharged I',
    catalyst: 'Blaze Gold Dust (#c:dusts/blaze_gold)',
    pillarCap: 'Crimson Steel Block (×4 corners)',
    drainPerTick: 200,
  },
  {
    tier: 2 as const,
    name: 'Starcharged II',
    catalyst: 'Azure Silver Dust (#c:dusts/azure_silver)',
    pillarCap: 'Azure Electrum Block (×4 corners)',
    drainPerTick: 350,
  },
  {
    tier: 3 as const,
    name: 'Starcharged III',
    catalyst: 'Starmetal Dust (#c:dusts/starmetal)',
    pillarCap: 'Tyrian Steel Block (×4 corners)',
    drainPerTick: 600,
  },
];

export const REPAIR_KIT_TIERS: RepairKitTier[] = [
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

export const PART_TYPE_LABELS: Record<string, { label: string; short: string; description: string }> = {
  main: {
    label: 'Main Head / Blade / Plates',
    short: 'Main',
    description: 'Primary structural material determining base stats, harvest tier, and core traits.',
  },
  rod: {
    label: 'Tool Rod',
    short: 'Rod',
    description: 'Handle or shaft adding multiplicative durability, harvest speed, or damage bonuses.',
  },
  tip: {
    label: 'Tip Upgrade',
    short: 'Tip',
    description: 'Removable tip that can raise harvest tier and add bonus durability, speed, or damage.',
  },
  coating: {
    label: 'Coating',
    short: 'Coating',
    description: 'Smithing-table surface layer (e.g. Netherite) adding durability, fire resistance, or armor.',
  },
  grip: {
    label: 'Grip',
    short: 'Grip',
    description: 'Handle wrap (wool, leather, cloth, slime) adding repair efficiency, speed, or utility traits.',
  },
  binding: {
    label: 'Binding',
    short: 'Binding',
    description: 'Cord or band securing tool heads and elytra wings for extra durability and traits.',
  },
  lining: {
    label: 'Armor Lining',
    short: 'Lining',
    description: 'Soft interior padding (wool, fine silk, fluffy fabric) adding armor traits and comfort.',
  },
  cord: {
    label: 'Bowstring / Cord',
    short: 'Cord',
    description: 'Required tension string for bows, crossbows, slingshots, and fishing rods.',
  },
  fletching: {
    label: 'Fletching',
    short: 'Fletching',
    description: 'Arrow stabilizer controlling projectile speed and accuracy.',
  },
  setting: {
    label: 'Jewelry Setting',
    short: 'Setting',
    description: 'Gemstone inlaid into a Ring, Bracelet, or Necklace to activate passive traits.',
  },
  misc_upgrade: {
    label: 'Misc Upgrades',
    short: 'Upgrades',
    description: 'Specialty modules such as Spoon, Road Maker, Wide Plate, Magnetic, and Red Card.',
  },
};

export const HARVEST_TIER_ORDER: Record<string, number> = {
  '0': 0,
  wood: 0,
  gold: 0,
  '1': 1,
  stone: 1,
  '2': 2,
  iron: 2,
  '3': 3,
  diamond: 3,
  '4': 4,
  netherite: 4,
  crimson_steel: 4,
  azure_silver: 4,
  azure_electrum: 4,
  ancient_metal: 4,
  cursium: 4,
  ignitium: 4,
  '5': 5,
  tyrian_steel: 5,
  allthemodium: 5,
  '6': 6,
  vibranium: 6,
  '7': 7,
  unobtainium: 7,
};

export const GEAR_PARENT_MAP: Record<string, string> = {
  all: 'none',
  tool: 'all',
  weapon: 'tool',
  armor: 'all',
  harvest_tool: 'tool',
  melee_weapon: 'weapon',
  ranged_weapon: 'weapon',
  hybrid_weapon: 'weapon',
  curio: 'all',
  projectile: 'all',
};

for (const gt of GEAR_TYPES) {
  GEAR_PARENT_MAP[gt.id] = gt.parent;
}

export function gearTypeMatches(itemType: string, targetType: string): boolean {
  if (targetType === 'all') return true;
  let cur: string | undefined = itemType;
  const seen = new Set<string>();
  while (cur && cur !== 'none' && !seen.has(cur)) {
    if (cur === targetType) return true;
    seen.add(cur);
    cur = GEAR_PARENT_MAP[cur];
  }
  return false;
}

export function getStatDisplayLabel(statKey: string): string {
  const labels: Record<string, string> = {
    durability: 'Durability',
    armor_durability: 'Armor Durability',
    repair_efficiency: 'Repair Efficiency',
    repair_value: 'Repair Value',
    enchantment_value: 'Enchantability',
    charging_value: 'Charging Value',
    rarity: 'Rarity',
    harvest_speed: 'Harvest Speed',
    block_reach: 'Block Reach',
    attack_damage: 'Attack Damage',
    attack_speed: 'Attack Speed',
    attack_reach: 'Attack Reach',
    magic_damage: 'Magic Damage',
    ranged_damage: 'Ranged Damage',
    draw_speed: 'Draw Speed',
    projectile_speed: 'Projectile Speed',
    projectile_accuracy: 'Projectile Accuracy',
    armor: 'Armor',
    'armor/helmet': 'Helmet Armor',
    'armor/chestplate': 'Chestplate Armor',
    'armor/leggings': 'Leggings Armor',
    'armor/boots': 'Boots Armor',
    armor_toughness: 'Armor Toughness',
    knockback_resistance: 'Knockback Resistance',
    magic_armor: 'Magic Armor',
  };
  return labels[statKey] ?? statKey.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
