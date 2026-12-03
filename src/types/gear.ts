export type StatOperation =
  | 'AVERAGE'
  | 'MAX'
  | 'ADD'
  | 'MULTIPLY_BASE'
  | 'MULTIPLY_TOTAL';

export type MaterialGrade =
  | 'NONE'
  | 'E'
  | 'D'
  | 'C'
  | 'B'
  | 'A'
  | 'S'
  | 'SS'
  | 'SSS'
  | 'MAX';

export type StarlightTier = 0 | 1 | 2 | 3;

export type PartTypeId =
  | 'main'
  | 'rod'
  | 'tip'
  | 'coating'
  | 'grip'
  | 'binding'
  | 'lining'
  | 'cord'
  | 'fletching'
  | 'setting'
  | 'misc_upgrade';

export type GearCategory = 'melee' | 'tool' | 'ranged' | 'armor' | 'curio';

export type AlloyMakerType =
  | 'metal_alloyer'
  | 'recrystallizer'
  | 'refabricator'
  | 'super_alloyer'
  | 'crude_mixer';

export interface NumberPropertyValue {
  value: number;
  operation: StatOperation;
}

export interface HarvestTier {
  name: string;
  levelHint: string;
  incorrectBlocksTag: string;
}

export interface TraitCondition {
  type: string;
  gear_type?: string;
  count?: number;
  ratio?: number;
  value?: TraitCondition;
  values?: TraitCondition[];
}

export interface TraitRef {
  trait: string;
  level: number;
  conditions: TraitCondition[];
}

export interface MaterialPartData {
  stats: Record<string, NumberPropertyValue[]>;
  traits: TraitRef[];
  harvestTier: HarvestTier | null;
  additive: boolean;
}

export interface MaterialDef {
  id: string;
  name: string;
  parent: string | null;
  isVariant: boolean;
  source: 'core' | 'mod_compat' | 'custom' | 'alloy';
  color: string;
  textureType: string;
  categories: string[];
  ingredient: string;
  canSalvage: boolean;
  additive: boolean;
  gearTypeBlacklist: string[];
  parts: Record<string, MaterialPartData>;
  alloyMeta?: {
    maker: AlloyMakerType;
    subMaterialIds: string[];
    synergy: number;
    synergyBreakdown: SynergyBreakdown;
    isCrude: boolean;
  };
}

export interface TraitEffect {
  type: string;
  [key: string]: unknown;
}

export interface TraitDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  conditions: TraitCondition[];
  effects: TraitEffect[];
  extraInfo: string[];
}

export interface PartDef {
  id: string;
  name: string;
  serializerType: string;
  gearType: string;
  partType: PartTypeId;
  gearTypeBlacklist: string[];
  upgradeGearTypes: {
    matchParents: boolean;
    types: string[];
  } | null;
  properties: {
    stats: Record<string, NumberPropertyValue[]>;
    traits: TraitRef[];
  };
}

export interface GearTypeDef {
  id: string;
  name: string;
  category: GearCategory;
  parent: string;
  durabilityStat: 'durability' | 'armor_durability';
  armorDurabilityMultiplier: number;
  requiredParts: PartTypeId[];
  optionalParts: PartTypeId[];
  mainMaterialCount: number;
  mainPartId: string;
  description: string;
}

export interface MaterialSlotEntry {
  materialId: string;
  grade: MaterialGrade;
  starcharged: StarlightTier;
}

export interface GearBuild {
  id: string;
  name: string;
  gearTypeId: string;
  parts: Partial<Record<PartTypeId, MaterialSlotEntry[]>>;
  miscUpgrades: string[];
  damageRatio?: number;
}

export interface CustomAlloyRecipe {
  id: string;
  name: string;
  maker: AlloyMakerType;
  subMaterialIds: string[];
}

export interface SynergyBreakdown {
  synergy: number;
  uniqueCount: number;
  totalCount: number;
  baseSynergy: number;
  sharedCategoryBonus: number;
  noSharedCategoryPenalty: number;
  rarityPenalty: number;
  traitAdjustment: number;
  sharedCategories: string[];
}

export interface ResolvedTrait {
  traitId: string;
  name: string;
  description: string;
  level: number;
  maxLevel: number;
  active: boolean;
  inactiveReasons: string[];
  sources: string[];
  effects: TraitEffect[];
}

export interface ComputedGearResult {
  gearType: GearTypeDef;
  valid: boolean;
  missingRequiredParts: PartTypeId[];
  stats: Record<string, number>;
  baseStats: Record<string, number>;
  traitBonuses: Record<string, number>;
  displayDurability: number;
  displayAttackDamage: number;
  displayAttackSpeed: number;
  displayDps: number;
  displayArmor: number;
  displayArmorToughness: number;
  displayKnockbackResistance: number;
  displayMagicArmor: number;
  displayHarvestSpeed: number;
  displayEnchantmentValue: number;
  displayRangedDamage: number;
  displayDrawSpeed: number;
  displayProjectileSpeed: number;
  displayProjectileAccuracy: number;
  displayBlockReach: number;
  displayAttackReach: number;
  displayRarity: number;
  displayRepairEfficiency: number;
  harvestTier: HarvestTier | null;
  traits: ResolvedTrait[];
  primaryColor: string;
  accentColor: string;
  partBreakdown: {
    partType: PartTypeId;
    label: string;
    materials: {
      material: MaterialDef;
      grade: MaterialGrade;
      starcharged: StarlightTier;
    }[];
  }[];
}

export interface RepairKitTier {
  id: string;
  name: string;
  capacity: number;
  efficiency: number;
  recipeSummary: string;
}

export interface GraderProbabilityRow {
  grade: MaterialGrade;
  bonusPercent: number;
  probability: number;
  cumulativeAtLeast: number;
  expectedRolls: number;
}

export interface AlloyMakerDef {
  id: AlloyMakerType;
  label: string;
  filterCat: string | null;
  note: string;
}
