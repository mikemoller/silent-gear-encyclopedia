import type { ComputedGearResult, GearCategory } from '../../types/gear';
import type { LeadStat } from '../../types/ui';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { formatPercent } from '../../utils/formatPercent';

export function computeLeadStats(
  category: GearCategory,
  gearTypeId: string,
  result: ComputedGearResult,
  compareResult: ComputedGearResult | null,
  activeTraitCount: number,
  activePartSlotCount: number
): LeadStat[] {
  if (category === 'tool') {
    return [
      {
        label: 'Harvest speed',
        value: formatFixed(result.displayHarvestSpeed, 1),
        current: result.displayHarvestSpeed,
        baseline: compareResult?.displayHarvestSpeed ?? null,
        digits: 1,
      },
      {
        label: 'Durability',
        value: formatInt(result.displayDurability),
        current: result.displayDurability,
        baseline: compareResult?.displayDurability ?? null,
        digits: 0,
      },
      {
        label: 'Attack damage',
        value: formatFixed(result.displayAttackDamage, 1),
        current: result.displayAttackDamage,
        baseline: compareResult?.displayAttackDamage ?? null,
        digits: 1,
      },
    ];
  }
  if (category === 'melee') {
    return [
      {
        label: 'Sustained DPS',
        value: formatFixed(result.displayDps, 1),
        current: result.displayDps,
        baseline: compareResult?.displayDps ?? null,
        digits: 1,
      },
      {
        label: 'Attack damage',
        value: formatFixed(result.displayAttackDamage, 1),
        current: result.displayAttackDamage,
        baseline: compareResult?.displayAttackDamage ?? null,
        digits: 1,
      },
      {
        label: 'Durability',
        value: formatInt(result.displayDurability),
        current: result.displayDurability,
        baseline: compareResult?.displayDurability ?? null,
        digits: 0,
      },
    ];
  }
  if (category === 'ranged') {
    return [
      {
        label: 'Ranged damage',
        value: formatFixed(result.displayRangedDamage, 2),
        unit: '×',
        current: result.displayRangedDamage,
        baseline: compareResult?.displayRangedDamage ?? null,
        digits: 2,
        suffix: '×',
      },
      {
        label: 'Draw speed',
        value: formatFixed(result.displayDrawSpeed, 2),
        unit: '×',
        current: result.displayDrawSpeed,
        baseline: compareResult?.displayDrawSpeed ?? null,
        digits: 2,
        suffix: '×',
      },
      {
        label: 'Durability',
        value: formatInt(result.displayDurability),
        current: result.displayDurability,
        baseline: compareResult?.displayDurability ?? null,
        digits: 0,
      },
    ];
  }
  if (category === 'armor' && gearTypeId !== 'shield') {
    return [
      {
        label: 'Armor',
        value: formatFixed(result.displayArmor, 1),
        current: result.displayArmor,
        baseline: compareResult?.displayArmor ?? null,
        digits: 1,
      },
      {
        label: 'Toughness',
        value: formatFixed(result.displayArmorToughness, 1),
        current: result.displayArmorToughness,
        baseline: compareResult?.displayArmorToughness ?? null,
        digits: 1,
      },
      {
        label: 'Durability',
        value: formatInt(result.displayDurability),
        current: result.displayDurability,
        baseline: compareResult?.displayDurability ?? null,
        digits: 0,
      },
    ];
  }
  if (gearTypeId === 'shield') {
    return [
      {
        label: 'Durability',
        value: formatInt(result.displayDurability),
        current: result.displayDurability,
        baseline: compareResult?.displayDurability ?? null,
        digits: 0,
      },
      {
        label: 'Enchantability',
        value: formatInt(result.displayEnchantmentValue),
        current: result.displayEnchantmentValue,
        baseline: compareResult?.displayEnchantmentValue ?? null,
        digits: 0,
      },
      {
        label: 'Repair eff.',
        value: formatPercent(result.displayRepairEfficiency, 0),
        current: result.displayRepairEfficiency * 100,
        baseline: compareResult ? compareResult.displayRepairEfficiency * 100 : null,
        digits: 0,
        suffix: '%',
      },
    ];
  }
  return [
    {
      label: 'Active traits',
      value: formatInt(activeTraitCount),
      current: activeTraitCount,
      baseline: compareResult
        ? compareResult.traits.filter((t) => t.active).length
        : null,
      digits: 0,
    },
    {
      label: 'Rarity',
      value: formatInt(result.displayRarity),
      current: result.displayRarity,
      baseline: compareResult?.displayRarity ?? null,
      digits: 0,
    },
    {
      label: 'Part slots',
      value: formatInt(activePartSlotCount),
      current: activePartSlotCount,
      baseline: null,
      digits: 0,
    },
  ];
}
