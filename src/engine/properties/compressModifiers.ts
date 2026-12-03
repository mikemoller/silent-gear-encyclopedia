import type { NumberPropertyValue, StatOperation } from '../../types/gear';
import { getWeightedAverage } from './getWeightedAverage';

const OPERATIONS: readonly StatOperation[] = [
  'AVERAGE',
  'MAX',
  'ADD',
  'MULTIPLY_BASE',
  'MULTIPLY_TOTAL',
];

/**
 * Exact compressModifiers from NumberProperty.java
 */
export function compressModifiers(mods: NumberPropertyValue[]): NumberPropertyValue[] {
  const result: NumberPropertyValue[] = [];
  for (const op of OPERATIONS) {
    const forOp = mods.filter((m) => m.operation === op);
    if (forOp.length === 1) {
      result.push(forOp[0]);
    } else if (forOp.length > 1) {
      if (op === 'MAX') {
        let best = forOp[0].value;
        for (let i = 1; i < forOp.length; i++) {
          if (forOp[i].value > best) best = forOp[i].value;
        }
        result.push({ value: best, operation: 'MAX' });
      } else {
        result.push({
          value: getWeightedAverage(forOp, op),
          operation: op,
        });
      }
    }
  }
  return result;
}
