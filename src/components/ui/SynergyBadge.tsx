import { formatPercent } from '../../utils/formatPercent';

interface SynergyBadgeProps {
  synergy: number;
  label?: string;
}

export function SynergyBadge({ synergy, label = 'Synergy' }: SynergyBadgeProps) {
  const toneClass =
    synergy > 1 ? 'chip-positive' : synergy < 1 ? 'chip-negative' : '';

  return (
    <span className={`chip num ${toneClass}`}>
      {label} {formatPercent(synergy, 0)}
    </span>
  );
}
