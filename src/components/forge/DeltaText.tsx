import { formatSigned } from '../../utils/formatSigned';

interface DeltaTextProps {
  current: number;
  baseline: number | null;
  digits?: 0 | 1 | 2;
  suffix?: string;
}

export function DeltaText({
  current,
  baseline,
  digits = 2,
  suffix = '',
}: DeltaTextProps) {
  if (baseline === null) return null;
  const diff = current - baseline;
  if (Math.abs(diff) < 0.005) return null;
  const pos = diff > 0;
  return (
    <span className={`stat-delta ${pos ? 'stat-delta-pos' : 'stat-delta-neg'}`}>
      {formatSigned(diff, digits, suffix)}
    </span>
  );
}
