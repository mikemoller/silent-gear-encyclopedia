import { formatInt } from './formatInt';

const DEC1_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const DEC2_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatFixed(v: number, digits: 0 | 1 | 2 = 2): string {
  if (!Number.isFinite(v)) return digits === 0 ? '0' : digits === 1 ? '0.0' : '0.00';
  if (digits === 0) return formatInt(v);
  if (digits === 1) return DEC1_FMT.format(v);
  return DEC2_FMT.format(v);
}
