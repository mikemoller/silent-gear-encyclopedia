import type {
  ComputedGearResult,
  MaterialDef,
  MaterialGrade,
  RepairKitTier,
  StarlightTier,
} from '../../types/gear';
import { getMaterialChargingValue } from '../materials/getMaterialChargingValue';
import { getMaterialRawStatMods } from '../materials/getMaterialRawStatMods';
import { applyMaterialModifiers } from '../properties/applyMaterialModifiers';
import { computeNumberProperty } from '../properties/computeNumberProperty';

/**
 * Exact Repair Kit calculation from RepairKitItem.java + MaterialInstance.getRepairValue
 */
export function computeRepairPerMaterial(
  repairMaterial: MaterialDef,
  gearResult: ComputedGearResult,
  kit: RepairKitTier,
  context: 'quick' | 'anvil',
  grade: MaterialGrade = 'NONE',
  starcharged: StarlightTier = 0
): {
  durabilityRestoredPerUnit: number;
  unitsForFullRepair: number;
  fullRepairsPerFullKit: number;
} {
  const durStat = gearResult.gearType.durabilityStat;
  const rawDur = getMaterialRawStatMods(repairMaterial, 'main', durStat, gearResult.gearType.id);
  const chargingVal = getMaterialChargingValue(repairMaterial);
  const modDur = applyMaterialModifiers(durStat, rawDur, grade, starcharged, chargingVal, false);
  const matDur = computeNumberProperty(durStat, modDur, true);

  const rawRepVal = getMaterialRawStatMods(repairMaterial, 'main', 'repair_value');
  const repairValueProp =
    rawRepVal.length > 0 ? computeNumberProperty('repair_value', rawRepVal, true) : 1;
  const repairValueMulti = 1 + repairValueProp;
  const itemRepairModifier =
    durStat === 'armor_durability' ? gearResult.gearType.armorDurabilityMultiplier : 1;
  const typeBonus = context === 'anvil' ? 1.1 : 1.0;

  const baseRepairValue = Math.round(matDur * repairValueMulti * itemRepairModifier * typeBonus) + 1;
  const kitEff = kit.efficiency + (context === 'anvil' ? 0.1 : 0);
  const gearEff = Math.max(0.01, gearResult.displayRepairEfficiency);

  const durabilityRestoredPerUnit = Math.max(1, Math.round(baseRepairValue * gearEff * kitEff));
  const unitsForFullRepair =
    gearResult.displayDurability > 0
      ? gearResult.displayDurability / durabilityRestoredPerUnit
      : 0;
  const fullRepairsPerFullKit =
    unitsForFullRepair > 0 ? kit.capacity / unitsForFullRepair : 0;

  return {
    durabilityRestoredPerUnit,
    unitsForFullRepair,
    fullRepairsPerFullKit,
  };
}
