import { formatFixed } from './formatFixed';

export function formatSigned(v: number, digits: 0 | 1 | 2 = 2, suffix = ''): string {
  if (!Number.isFinite(v)) return `0${suffix}`;
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  return `${sign}${formatFixed(Math.abs(v), digits)}${suffix}`;
}
