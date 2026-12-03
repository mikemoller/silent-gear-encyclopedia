import type { GraderProbabilityRow } from '../../types/gear';
import { clamp } from '../../utils/clamp';
import { GRADE_BONUS_PERCENT } from '../catalog/gradeBonusPercent';
import { GRADES } from '../catalog/grades';

/**
 * Normal CDF using Abramowitz & Stegun approximation (error < 1.5e-7)
 */
function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

/**
 * Exact analytical grade probability distribution from MaterialGrade.selectWithCatalyst:
 * medianOrdinal = clamp(baseMedianOrdinal + catalystTier - 1, 1, 9)
 * val = clamp(round(stdDev * N(0,1) + medianOrdinal), 1, 9)
 */
export function computeGraderProbabilities(
  catalystTier: number,
  baseMedianOrdinal = 3,
  stdDev = 1.5
): GraderProbabilityRow[] {
  const maxOrd = GRADES.length - 1; // 9 (MAX)
  const medianOrd = clamp(baseMedianOrdinal + catalystTier - 1, 1, maxOrd);

  const probs: number[] = [];
  for (let k = 1; k <= maxOrd; k++) {
    let p: number;
    if (stdDev <= 0) {
      p = k === medianOrd ? 1 : 0;
    } else if (k === 1) {
      p = normalCdf((1.5 - medianOrd) / stdDev);
    } else if (k === maxOrd) {
      p = 1 - normalCdf((maxOrd - 0.5 - medianOrd) / stdDev);
    } else {
      p =
        normalCdf((k + 0.5 - medianOrd) / stdDev) -
        normalCdf((k - 0.5 - medianOrd) / stdDev);
    }
    probs.push(Math.max(0, p));
  }

  // Compute suffix cumulative sums in O(n)
  const rows: GraderProbabilityRow[] = new Array(probs.length);
  let cum = 0;
  for (let i = probs.length - 1; i >= 0; i--) {
    cum += probs[i];
    const grade = GRADES[i + 1];
    rows[i] = {
      grade,
      bonusPercent: GRADE_BONUS_PERCENT[grade],
      probability: probs[i],
      cumulativeAtLeast: cum,
      expectedRolls: cum > 1e-9 ? 1 / cum : Infinity,
    };
  }
  return rows;
}
