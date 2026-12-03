const STAT_LABELS: Record<string, string> = {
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

const WORD_START_RE = /\b\w/g;

export function getStatDisplayLabel(statKey: string): string {
  return (
    STAT_LABELS[statKey] ??
    statKey.replace(/_/g, ' ').replace(WORD_START_RE, (c) => c.toUpperCase())
  );
}
