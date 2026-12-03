import { formatFixed } from './formatFixed';
import { formatInt } from './formatInt';

const COMPACT_DEC2_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatCompact(v: number, maxDigits = 2): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-4) return formatInt(v);
  if (maxDigits === 1) return formatFixed(v, 1);
  return COMPACT_DEC2_FMT.format(v);
}
