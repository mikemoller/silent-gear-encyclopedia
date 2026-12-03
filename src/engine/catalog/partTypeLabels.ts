import type { PartTypeId } from '../../types/gear';

export const PART_TYPE_LABELS: Record<
  PartTypeId,
  { label: string; short: string; description: string }
> = {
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
