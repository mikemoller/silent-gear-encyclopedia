import { useState } from 'react';
import { getStatDisplayLabel } from '../../engine/catalog/getStatDisplayLabel';
import { STARLIGHT_TIERS } from '../../engine/catalog/starlightTiers';
import { getMaterialChargingValue } from '../../engine/materials/getMaterialChargingValue';
import { applyMaterialModifiers } from '../../engine/properties/applyMaterialModifiers';
import { computeNumberProperty } from '../../engine/properties/computeNumberProperty';
import type { MaterialDef, StarlightTier } from '../../types/gear';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { formatSigned } from '../../utils/formatSigned';

const STARLIGHT_PREVIEW_STATS: readonly string[] = [
  'durability',
  'armor_durability',
  'attack_damage',
  'harvest_speed',
  'ranged_damage',
  'armor',
  'armor_toughness',
  'magic_armor',
  'enchantment_value',
];

const INT_STAT_KEYS = new Set(['durability', 'armor_durability', 'enchantment_value']);
const TIER_OPTIONS: readonly StarlightTier[] = [1, 2, 3];

interface StarlightSimulatorProps {
  nonVariantMainMats: MaterialDef[];
  materialMap: Map<string, MaterialDef>;
}

export function StarlightSimulator({
  nonVariantMainMats,
  materialMap,
}: StarlightSimulatorProps) {
  const [starMatId, setStarMatId] = useState('crimson_steel');
  const [starTier, setStarTier] = useState<StarlightTier>(3);

  const starMat = materialMap.get(starMatId) ?? nonVariantMainMats[0];
  const starChargingVal = starMat ? getMaterialChargingValue(starMat) : 0;
  const starRarity = starMat
    ? computeNumberProperty('rarity', starMat.parts.main?.stats.rarity ?? [], true)
    : 20;
  const starWorkTicks = Math.round(5 * Math.max(5, Math.min(500, starRarity)));
  const starDrain = starTier > 0 ? 150 + 50 * starTier * starTier : 0;

  return (
    <div className="panel stack-lg">
      <div className="row-between">
        <div>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Starlight Charger Stat Simulator</h2>
          <p className="secondary-text" style={{ marginTop: 4 }}>
            Exact <code className="mono">StarchargedMaterialModifier.java</code> stat scaling for
            any material at Tier I, II, or III.
          </p>
        </div>
        <div className="segmented" role="group" aria-label="Starlight charge tier">
          {TIER_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              className="segmented-item"
              aria-pressed={starTier === t}
              onClick={() => setStarTier(t)}
            >
              Tier {t}
            </button>
          ))}
        </div>
      </div>

      <div className="starlight-controls-row">
        <div>
          <label htmlFor="star-mat-select" className="field-label">
            Material
          </label>
          <select
            id="star-mat-select"
            className="field-select"
            value={starMat?.id ?? ''}
            onChange={(e) => setStarMatId(e.target.value)}
          >
            {nonVariantMainMats.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (charging {formatFixed(getMaterialChargingValue(m), 2)})
              </option>
            ))}
          </select>
        </div>
        <div className="well row-wrap" style={{ gap: 'var(--space-5)' }}>
          <div>
            <div className="meta-text">Charging value</div>
            <div className="num" style={{ fontWeight: 600 }}>
              {formatFixed(starChargingVal, 2)}
            </div>
          </div>
          <div>
            <div className="meta-text">Effective charge</div>
            <div className="num" style={{ fontWeight: 600 }}>
              {formatFixed(starTier * starChargingVal, 2)}
            </div>
          </div>
          <div>
            <div className="meta-text">Charge time / energy</div>
            <div className="num" style={{ fontWeight: 600 }}>
              {formatFixed(starWorkTicks / 20, 1)} s · {formatInt(starWorkTicks * starDrain)}{' '}
              starlight
            </div>
          </div>
        </div>
      </div>

      {starMat ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Main property</th>
                <th className="num-col">Base</th>
                <th className="num-col">{STARLIGHT_TIERS[starTier].name}</th>
                <th className="num-col">Gain</th>
              </tr>
            </thead>
            <tbody>
              {STARLIGHT_PREVIEW_STATS.map((sk) => {
                const raw = starMat.parts.main?.stats[sk];
                if (!raw || raw.length === 0) return null;
                const baseVal = computeNumberProperty(sk, raw, true);
                const chargedMods = applyMaterialModifiers(
                  sk,
                  raw,
                  'NONE',
                  starTier,
                  starChargingVal
                );
                const chargedVal = computeNumberProperty(sk, chargedMods, true);
                const delta = chargedVal - baseVal;
                const digits: 0 | 2 = INT_STAT_KEYS.has(sk) ? 0 : 2;
                return (
                  <tr key={sk}>
                    <td>
                      <strong>{getStatDisplayLabel(sk)}</strong>
                    </td>
                    <td className="num num-col">{formatFixed(baseVal, digits)}</td>
                    <td className="num num-col" style={{ fontWeight: 600 }}>
                      {formatFixed(chargedVal, digits)}
                    </td>
                    <td className="num num-col">
                      <span className={delta > 0 ? 'stat-delta stat-delta-pos' : 'meta-text'}>
                        {delta > 0 ? formatSigned(delta, digits) : '0'}
                      </span>
                    </td>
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
