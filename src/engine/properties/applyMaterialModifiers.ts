import type { MaterialGrade, NumberPropertyValue, StarlightTier } from '../../types/gear';
import { GRADE_BONUS_PERCENT } from '../catalog/gradeBonusPercent';
import { AFFECTED_BY_GRADES } from './affectedByGrades';
import { AFFECTED_BY_SYNERGY } from './affectedBySynergy';
import { normalizeStatKey } from './normalizeStatKey';

/**
 * Apply Grade -> Starcharged -> Crude modifiers in exact MaterialModifiers.java registration order.
 */
export function applyMaterialModifiers(
  statKey: string,
  rawMods: NumberPropertyValue[],
  grade: MaterialGrade,
  starcharged: StarlightTier,
  chargingValue: number,
  isCrude = false
): NumberPropertyValue[] {
  if (rawMods.length === 0) return [];
  let mods = rawMods.map((m) => ({ ...m }));

  // 1. GradeMaterialModifier
  if (grade !== 'NONE' && AFFECTED_BY_GRADES.has(statKey)) {
    const bonus = GRADE_BONUS_PERCENT[grade] / 100;
    mods = mods.map((m) => ({
      ...m,
      value: m.value + Math.abs(m.value) * bonus,
    }));
  }

  // 2. StarchargedMaterialModifier
  if (starcharged > 0 && statKey !== 'charging_value') {
    const chargeValue = starcharged * chargingValue;
    const baseKey = normalizeStatKey(statKey);
    mods = mods.map((m) => {
      if (
        m.operation !== 'AVERAGE' &&
        m.operation !== 'MAX' &&
        m.operation !== 'ADD'
      ) {
        return m;
      }
      let nextVal = m.value;
      switch (baseKey) {
        case 'durability':
          nextVal = m.value * Math.pow(1.25, chargeValue);
          break;
        case 'armor_durability':
        case 'enchantment_value':
          nextVal = m.value * Math.pow(1.1, chargeValue);
          break;
        case 'harvest_speed':
          nextVal = m.value + 1.5 * starcharged * chargeValue;
          break;
        case 'attack_damage':
        case 'magic_damage':
          nextVal = m.value + chargeValue;
          break;
        case 'ranged_damage':
          nextVal = m.value + chargeValue / 2.0;
          break;
        case 'armor':
        case 'armor_toughness':
        case 'magic_armor':
          nextVal = m.value + chargeValue * 2.0;
          break;
        default:
          break;
      }
      return { ...m, value: nextVal };
    });
  }

  // 3. CrudeMaterialModifier (-20% on affectedBySynergy)
  if (isCrude && AFFECTED_BY_SYNERGY.has(statKey)) {
    const penalty = -0.2;
    mods = mods.map((m) => ({
      ...m,
      value: m.value + Math.abs(m.value) * penalty,
    }));
  }

  return mods;
}
