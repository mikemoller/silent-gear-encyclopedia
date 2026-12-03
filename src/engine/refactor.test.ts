import { describe, expect, it } from 'vitest';
import type { CustomAlloyRecipe, GearBuild } from '../types/gear';
import { formatStatModifier } from '../utils/formatStatModifier';
import { getReferencedAlloys } from './alloys/getReferencedAlloys';
import { mergeAlloys } from './alloys/mergeAlloys';
import { BUILTIN_MATERIALS } from './catalog/builtinMaterials';
import { filterMaterialsForAlloyMaker } from './materials/filterMaterialsForAlloyMaker';
import { getMaterialMainStat } from './materials/getMaterialMainStat';

describe('Refactored engine & utility helpers', () => {
  it('merges incoming alloys without duplicating existing ids', () => {
    const a1: CustomAlloyRecipe = {
      id: 'alloy/1',
      name: 'First',
      maker: 'metal_alloyer',
      subMaterialIds: ['iron', 'gold'],
    };
    const a2: CustomAlloyRecipe = {
      id: 'alloy/2',
      name: 'Second',
      maker: 'metal_alloyer',
      subMaterialIds: ['crimson_steel', 'azure_electrum'],
    };
    expect(mergeAlloys([a1], [a1, a2])).toEqual([a2, a1]);
    expect(mergeAlloys([a1], [a1])).toEqual([a1]);
  });

  it('resolves nested referenced alloys in topological dependency order', () => {
    const baseAlloy: CustomAlloyRecipe = {
      id: 'alloy/base',
      name: 'Base Alloy',
      maker: 'metal_alloyer',
      subMaterialIds: ['iron', 'gold'],
    };
    const topAlloy: CustomAlloyRecipe = {
      id: 'alloy/top',
      name: 'Top Alloy',
      maker: 'metal_alloyer',
      subMaterialIds: ['alloy/base', 'crimson_steel'],
    };
    const build: GearBuild = {
      id: 'b1',
      name: 'Alloy Sword',
      gearTypeId: 'sword',
      parts: {
        main: [{ materialId: 'alloy/top', grade: 'NONE', starcharged: 0 }],
      },
      miscUpgrades: [],
    };
    expect(getReferencedAlloys([baseAlloy, topAlloy], build)).toEqual([baseAlloy, topAlloy]);
  });

  it('filters eligible alloy materials by station category and excludes variants', () => {
    const metals = filterMaterialsForAlloyMaker(BUILTIN_MATERIALS, 'metal');
    expect(metals.length).toBeGreaterThan(0);
    expect(metals.every((m) => !m.isVariant && m.source !== 'alloy' && m.categories.includes('metal'))).toBe(
      true
    );

    const organics = filterMaterialsForAlloyMaker(BUILTIN_MATERIALS, 'organic');
    expect(organics.length).toBeGreaterThan(0);
    expect(
      organics.every((m) => m.categories.includes('organic') || m.categories.includes('fabric'))
    ).toBe(true);
  });

  it('caches and returns main material stats consistently', () => {
    const diamond = BUILTIN_MATERIALS.find((m) => m.id === 'diamond')!;
    const dur1 = getMaterialMainStat(diamond, 'durability');
    const dur2 = getMaterialMainStat(diamond, 'durability');
    expect(dur1).toBeGreaterThan(1000);
    expect(dur1).toBe(dur2);
  });

  it('formats number property modifiers cleanly', () => {
    expect(formatStatModifier({ value: 12, operation: 'ADD' })).toBe('+12');
    expect(formatStatModifier({ value: -0.2, operation: 'MULTIPLY_BASE' })).toBe('−20%');
    expect(formatStatModifier({ value: 0.5, operation: 'MULTIPLY_TOTAL' })).toBe('×1.5');
    expect(formatStatModifier({ value: 4, operation: 'MAX' })).toBe('≥4');
    expect(formatStatModifier({ value: 15.25, operation: 'AVERAGE' })).toBe('15.25');
  });
});
