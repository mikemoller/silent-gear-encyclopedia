import type { GearCategory } from './types';

const INT_FMT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const DEC1_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const DEC2_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const COMPACT_DEC2_FMT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInt(v: number): string {
  if (!Number.isFinite(v)) return '0';
  return INT_FMT.format(Math.round(v));
}

export function formatFixed(v: number, digits: 0 | 1 | 2 = 2): string {
  if (!Number.isFinite(v)) return digits === 0 ? '0' : digits === 1 ? '0.0' : '0.00';
  if (digits === 0) return INT_FMT.format(Math.round(v));
  if (digits === 1) return DEC1_FMT.format(v);
  return DEC2_FMT.format(v);
}

export function formatCompact(v: number, maxDigits = 2): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v - Math.round(v)) < 1e-4) return INT_FMT.format(Math.round(v));
  if (maxDigits === 1) return DEC1_FMT.format(v);
  return COMPACT_DEC2_FMT.format(v);
}

export function formatSigned(v: number, digits: 0 | 1 | 2 = 2, suffix = ''): string {
  if (!Number.isFinite(v)) return `0${suffix}`;
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  return `${sign}${formatFixed(Math.abs(v), digits)}${suffix}`;
}

export function formatPercent(ratio: number, digits: 0 | 1 | 2 = 0): string {
  return `${formatFixed(ratio * 100, digits)}%`;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export function toRoman(n: number): string {
  return ROMAN[n] ?? String(n);
}

export function getMainPartLabel(gearTypeId: string, category: GearCategory, gearName: string): string {
  if (category === 'armor') {
    if (gearTypeId === 'shield') return 'Shield Plate';
    if (gearTypeId === 'elytra') return 'Elytra Wings';
    return `${gearName} Plates`;
  }
  if (category === 'melee') {
    if (gearTypeId === 'mace') return 'Mace Head';
    if (gearTypeId === 'trident') return 'Trident Prongs';
    return `${gearName} Blade`;
  }
  if (category === 'ranged') {
    if (gearTypeId === 'arrow') return 'Arrowhead';
    if (gearTypeId === 'fishing_rod') return 'Rod Frame';
    return `${gearName} Limbs`;
  }
  if (category === 'curio') {
    return `${gearName} Band`;
  }
  return `${gearName} Head`;
}
