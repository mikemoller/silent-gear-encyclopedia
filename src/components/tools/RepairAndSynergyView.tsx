import type { MaterialDef } from '../../types/gear';
import { RepairKitCalculator } from './RepairKitCalculator';
import { SynergySandbox } from './SynergySandbox';

interface RepairAndSynergyViewProps {
  nonVariantMainMats: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
}

export function RepairAndSynergyView({
  nonVariantMainMats,
  materialMap,
}: RepairAndSynergyViewProps) {
  return (
    <div className="two-col-equal">
      <RepairKitCalculator nonVariantMainMats={nonVariantMainMats} materialMap={materialMap} />
      <SynergySandbox nonVariantMainMats={nonVariantMainMats} materialMap={materialMap} />
    </div>
  );
}
