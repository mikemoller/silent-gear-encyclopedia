import { useMemo, useState } from 'react';
import { computeGearBuild } from '../../engine/builds/computeGearBuild';
import { createDefaultBuild } from '../../engine/builds/createDefaultBuild';
import { computeRepairPerMaterial } from '../../engine/calculators/computeRepairPerMaterial';
import { GEAR_TYPES } from '../../engine/catalog/gearTypes';
import { REPAIR_KIT_TIERS } from '../../engine/catalog/repairKitTiers';
import type { MaterialDef } from '../../types/gear';
import { formatCompact } from '../../utils/formatCompact';
import { formatInt } from '../../utils/formatInt';

const REPAIRABLE_GEAR_TYPES = GEAR_TYPES.filter((g) => g.category !== 'curio');

interface RepairKitCalculatorProps {
  nonVariantMainMats: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
}

export function RepairKitCalculator({
  nonVariantMainMats,
  materialMap,
}: RepairKitCalculatorProps) {
  const [repairMatId, setRepairMatId] = useState('crimson_steel');
  const [repairGearId, setRepairGearId] = useState('pickaxe');

  const repairMat = materialMap.get(repairMatId) ?? nonVariantMainMats[0];
  const repairGearRes = useMemo(() => {
    const b = createDefaultBuild(repairGearId);
    if (repairMat) {
      b.parts.main = [{ materialId: repairMat.id, grade: 'NONE', starcharged: 0 }];
    }
    return computeGearBuild(b, materialMap);
  }, [repairGearId, repairMat, materialMap]);

  return (
    <div className="panel stack-md">
      <div>
        <h2 style={{ fontSize: 'var(--text-lg)' }}>Repair Kit Calculator</h2>
        <p className="secondary-text" style={{ marginTop: 4 }}>
          Durability restored per stored material unit across all 5 kit tiers (Quick vs Anvil +10%
          bonus).
        </p>
      </div>
      <div className="two-col">
        <div>
          <label htmlFor="rep-mat" className="field-label">
            Primary material
          </label>
          <select
            id="rep-mat"
            className="field-select"
            value={repairMat?.id ?? ''}
            onChange={(e) => setRepairMatId(e.target.value)}
          >
            {nonVariantMainMats.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rep-gear" className="field-label">
            Gear type
          </label>
          <select
            id="rep-gear"
            className="field-select"
            value={repairGearId}
            onChange={(e) => setRepairGearId(e.target.value)}
          >
            {REPAIRABLE_GEAR_TYPES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {repairMat ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Repair kit</th>
                <th className="num-col">Quick / unit</th>
                <th className="num-col">Anvil / unit</th>
                <th className="num-col">Full repairs / kit</th>
              </tr>
            </thead>
            <tbody>
              {REPAIR_KIT_TIERS.map((kit) => {
                const q = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'quick');
                const a = computeRepairPerMaterial(repairMat, repairGearRes, kit, 'anvil');
                return (
                  <tr key={kit.id}>
                    <td>
                      <strong>{kit.name.replace(' Repair Kit', '')}</strong>
                    </td>
                    <td className="num num-col">+{formatInt(q.durabilityRestoredPerUnit)}</td>
                    <td className="num num-col">+{formatInt(a.durabilityRestoredPerUnit)}</td>
                    <td className="num num-col">{formatCompact(q.fullRepairsPerFullKit, 1)}×</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
