const INT_FMT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function formatInt(v: number): string {
  if (!Number.isFinite(v)) return '0';
  return INT_FMT.format(Math.round(v));
}
