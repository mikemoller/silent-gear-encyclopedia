import { useState } from 'react';
import { STARLIGHT_TIERS } from '../../engine/catalog/starlightTiers';
import { formatInt } from '../../utils/formatInt';

const CHARGER_TIERS: readonly (1 | 2 | 3)[] = [1, 2, 3];
const GRID_CELLS = Array.from({ length: 49 }, (_, idx) => {
  const row = Math.floor(idx / 7);
  const col = idx % 7;
  return {
    idx,
    isCenter: row === 3 && col === 3,
    isCorner: (row === 0 || row === 6) && (col === 0 || col === 6),
  };
});

interface StarlightMultiblockDiagramProps {
  onOpenStarlightSimulator: () => void;
}

export function StarlightMultiblockDiagram({
  onOpenStarlightSimulator,
}: StarlightMultiblockDiagramProps) {
  const [chargerTier, setChargerTier] = useState<1 | 2 | 3>(3);
  const activeChargerMeta = STARLIGHT_TIERS[chargerTier];

  return (
    <div className="panel panel-tight stack-md">
      <div className="panel-header" style={{ marginBottom: 0 }}>
        <h3 className="panel-title">Top-down 7×7 layout (4 corner pillars at ±3, ±3)</h3>
        <div className="segmented" role="group" aria-label="Starlight Charger Tier">
          {CHARGER_TIERS.map((t) => (
            <button
              key={t}
              type="button"
              className="segmented-item"
              aria-pressed={chargerTier === t}
              onClick={() => setChargerTier(t)}
            >
              Tier {t}
            </button>
          ))}
        </div>
      </div>

      <div className="multiblock-wrap">
        <div
          className="multiblock-grid"
          role="img"
          aria-label="7 by 7 Starlight Charger multiblock with charger in center and 4 corner pillars 3 blocks tall"
        >
          {GRID_CELLS.map(({ idx, isCenter, isCorner }) => (
            <div
              key={idx}
              className={`mb-cell ${
                isCenter ? 'mb-cell-charger' : isCorner ? 'mb-cell-pillar' : ''
              }`}
              title={
                isCenter
                  ? 'Starlight Charger (open to night sky)'
                  : isCorner
                    ? `3-block pillar topped with ${activeChargerMeta.pillarCap}`
                    : 'Open floor / air'
              }
            >
              {isCenter ? 'SC' : isCorner ? `T${chargerTier}` : ''}
            </div>
          ))}
        </div>

        <div className="stack-sm" style={{ flex: '1 1 240px' }}>
          <div>
            <div className="meta-text">Corner pillar cap (3 blocks tall, Y + 2)</div>
            <strong>{activeChargerMeta.pillarCap}</strong>
          </div>
          <div>
            <div className="meta-text">Required catalyst dust</div>
            <strong>{activeChargerMeta.catalyst.replace(/\s*\(#.*\)/, '')}</strong>
          </div>
          <div>
            <div className="meta-text">Drain rate &amp; duration</div>
            <span className="num">
              {formatInt(activeChargerMeta.drainPerTick)} starlight/tick · 5 × rarity ticks (open
              night sky)
            </span>
          </div>
          <div>
            <button type="button" className="btn btn-sm" onClick={onOpenStarlightSimulator}>
              Simulate Starlight stat gains
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
