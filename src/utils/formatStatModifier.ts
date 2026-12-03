import type { NumberPropertyValue } from '../types/gear';
import { formatCompact } from './formatCompact';
import { formatInt } from './formatInt';

export function formatStatModifier(m: NumberPropertyValue): string {
  const v = m.value;
  switch (m.operation) {
    case 'ADD':
      return `${v >= 0 ? '+' : '−'}${formatCompact(Math.abs(v), 2)}`;
    case 'MULTIPLY_BASE':
      return `${v >= 0 ? '+' : '−'}${formatInt(Math.abs(v * 100))}%`;
    case 'MULTIPLY_TOTAL':
      return `×${formatCompact(1 + v, 2)}`;
    case 'MAX':
      return `≥${formatCompact(v, 2)}`;
    default:
      return formatCompact(v, 2);
  }
}
