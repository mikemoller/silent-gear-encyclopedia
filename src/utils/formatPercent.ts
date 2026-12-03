import { formatFixed } from './formatFixed';

export function formatPercent(ratio: number, digits: 0 | 1 | 2 = 0): string {
  return `${formatFixed(ratio * 100, digits)}%`;
}
