import { ChevronDown } from 'lucide-react';
import type { GearBuild, GearTypeDef, MaterialDef } from '../../types/gear';
import type { LeadStat } from '../../types/ui';
import { GearEmblem } from './GearEmblem';

interface ForgeMobileDockProps {
  gearType: GearTypeDef;
  build: GearBuild;
  materialMap: Map<string, MaterialDef>;
  leadStats: LeadStat[];
  onScrollToReadout: () => void;
}

export function ForgeMobileDock({
  gearType,
  build,
  materialMap,
  leadStats,
  onScrollToReadout,
}: ForgeMobileDockProps) {
  return (
    <div className="mobile-readout-dock" aria-label="Live gear summary">
      <div className="dock-metrics">
        <GearEmblem
          gearTypeId={gearType.id}
          category={gearType.category}
          build={build}
          materialMap={materialMap}
          size="sm"
        />
        {leadStats.slice(0, 2).map((item) => (
          <div key={item.label} className="dock-metric-item">
            <span className="dock-metric-label">{item.label}</span>
            <span className="dock-metric-val">
              {item.value}
              {item.unit ?? ''}
            </span>
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-sm" onClick={onScrollToReadout}>
        Stats <ChevronDown size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
