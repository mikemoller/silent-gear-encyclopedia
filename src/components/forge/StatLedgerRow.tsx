import { DeltaText } from './DeltaText';

interface StatLedgerRowProps {
  label: string;
  formattedValue: string;
  current?: number;
  baseline?: number | null;
  digits?: 0 | 1 | 2;
  suffix?: string;
}

export function StatLedgerRow({
  label,
  formattedValue,
  current,
  baseline = null,
  digits = 2,
  suffix = '',
}: StatLedgerRowProps) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className="stat-value-group">
        {current !== undefined ? (
          <DeltaText current={current} baseline={baseline} digits={digits} suffix={suffix} />
        ) : null}
        <span className="stat-value">{formattedValue}</span>
      </span>
    </div>
  );
}
