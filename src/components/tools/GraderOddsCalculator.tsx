import { useMemo, useState } from 'react';
import { computeGraderProbabilities } from '../../engine/calculators/computeGraderProbabilities';
import { GRADER_CATALYSTS } from '../../engine/catalog/graderCatalysts';
import { formatFixed } from '../../utils/formatFixed';
import { formatPercent } from '../../utils/formatPercent';

export function GraderOddsCalculator() {
  const [catalystTier, setCatalystTier] = useState(3);
  const [stdDev, setStdDev] = useState(1.5);

  const graderRows = useMemo(
    () => computeGraderProbabilities(catalystTier, 3, stdDev),
    [catalystTier, stdDev]
  );

  const maxGraderProb = useMemo(() => {
    let max = 0.01;
    for (const r of graderRows) {
      if (r.probability > max) max = r.probability;
    }
    return max;
  }, [graderRows]);

  return (
    <div className="panel stack-lg">
      <div className="row-between" style={{ alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Material Grader Probability Calculator</h2>
          <p className="secondary-text" style={{ marginTop: 4 }}>
            Exact Gaussian curve from <code className="mono">MaterialGrade.java</code>. Re-rolling
            never downgrades an existing grade.
          </p>
        </div>
        <div className="row-wrap">
          <label htmlFor="grader-stddev" className="meta-text">
            Std dev (default 1.5)
          </label>
          <input
            id="grader-stddev"
            type="number"
            inputMode="decimal"
            step={0.1}
            min={0.5}
            max={4}
            className="field-input num"
            style={{ width: 88 }}
            value={stdDev}
            onChange={(e) => setStdDev(Math.max(0.1, Number(e.target.value) || 1.5))}
          />
        </div>
      </div>

      <div className="grader-catalyst-desktop" role="group" aria-label="Grader catalyst tier">
        {GRADER_CATALYSTS.map((c) => (
          <button
            key={c.tier}
            type="button"
            className="gear-pill"
            aria-pressed={catalystTier === c.tier}
            onClick={() => setCatalystTier(c.tier)}
          >
            {c.name} (median {c.median})
          </button>
        ))}
      </div>

      <div className="grader-catalyst-mobile">
        <label htmlFor="grader-catalyst-select" className="field-label">
          Catalyst tier
        </label>
        <select
          id="grader-catalyst-select"
          className="field-select"
          value={catalystTier}
          onChange={(e) => setCatalystTier(Number(e.target.value))}
        >
          {GRADER_CATALYSTS.map((c) => (
            <option key={c.tier} value={c.tier}>
              {c.name} (median {c.median})
            </option>
          ))}
        </select>
      </div>

      <div className="bar-chart">
        <div className="bar-row meta-text" style={{ fontWeight: 600 }}>
          <span>Grade</span>
          <span>Single-roll probability (scaled to peak)</span>
          <span style={{ textAlign: 'end' }}>Exact %</span>
          <span className="bar-rolls" style={{ textAlign: 'end' }}>
            Avg rolls ≥
          </span>
        </div>
        {graderRows.map((row) => {
          const ratio = row.probability <= 0.00005 ? 0 : row.probability / maxGraderProb;
          return (
            <div key={row.grade} className="bar-row">
              <span className="bar-grade-cell num">
                <strong style={{ fontWeight: 600 }}>{row.grade}</strong>
                <span className="meta-text">+{row.bonusPercent}%</span>
              </span>
              <div className="bar-track" aria-hidden="true">
                <div className="bar-fill" style={{ transform: `scaleX(${Math.min(1, ratio)})` }} />
              </div>
              <span className="num" style={{ textAlign: 'end' }}>
                {formatPercent(row.probability, 2)}
              </span>
              <span
                className="bar-rolls num secondary-text"
                style={{ textAlign: 'end' }}
                title={`Cumulative P(Grade >= ${row.grade}) = ${formatPercent(row.cumulativeAtLeast, 2)}`}
              >
                {row.expectedRolls > 9999 ? '>9,999' : `~${formatFixed(row.expectedRolls, 1)}×`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
