import type { ComputedGearResult, GearBuild, GearTypeDef, MaterialDef } from '../../types/gear';
import type { LeadStat } from '../../types/ui';
import { formatFixed } from '../../utils/formatFixed';
import { formatInt } from '../../utils/formatInt';
import { formatPercent } from '../../utils/formatPercent';
import { formatSigned } from '../../utils/formatSigned';
import { DeltaText } from './DeltaText';
import { GearEmblem } from './GearEmblem';
import { StatLedgerRow } from './StatLedgerRow';

interface ForgeReadoutPanelProps {
  build: GearBuild;
  gearType: GearTypeDef;
  result: ComputedGearResult;
  compareBuild: GearBuild | null;
  compareResult: ComputedGearResult | null;
  compareGearType: GearTypeDef | null;
  materialMap: Map<string, MaterialDef>;
  leadStats: LeadStat[];
  primaryMat: MaterialDef | undefined;
  repairPreview: {
    quick: { unitsForFullRepair: number };
    anvil: { unitsForFullRepair: number };
  } | null;
  onChangeName: (name: string) => void;
  onUpdateBaseline: () => void;
}

export function ForgeReadoutPanel({
  build,
  gearType,
  result,
  compareBuild,
  compareResult,
  compareGearType,
  materialMap,
  leadStats,
  primaryMat,
  repairPreview,
  onChangeName,
  onUpdateBaseline,
}: ForgeReadoutPanelProps) {
  const compareTypeMismatch = Boolean(
    compareGearType && compareGearType.category !== gearType.category
  );

  return (
    <div className="panel">
      <div className="readout-head">
        <GearEmblem
          gearTypeId={gearType.id}
          category={gearType.category}
          build={build}
          materialMap={materialMap}
        />
        <div className="readout-title-wrap">
          <input
            type="text"
            enterKeyHint="done"
            className="readout-name-input"
            aria-label="Build name"
            value={build.name}
            onChange={(e) => onChangeName(e.target.value)}
          />
          <div className="readout-meta">
            <span>{gearType.name}</span>
            {result.harvestTier ? (
              <span className="chip chip-info num">
                Tier {result.harvestTier.levelHint} · {result.harvestTier.name.replace(/_/g, ' ')}
              </span>
            ) : null}
            <span className="chip num">Rarity {formatInt(result.displayRarity)}</span>
          </div>
        </div>
      </div>

      {compareResult ? (
        <div className="well stack-xs" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="row-between">
            <span className="meta-text">
              Baseline:{' '}
              <strong style={{ color: 'var(--ink-primary)' }}>{compareBuild?.name}</strong>
            </span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onUpdateBaseline}>
              Update baseline
            </button>
          </div>
          {compareTypeMismatch && compareGearType ? (
            <span className="chip chip-warning" style={{ alignSelf: 'flex-start' }}>
              Comparing {gearType.name} against {compareGearType.name}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="lead-stat-strip">
        {leadStats.map((item) => (
          <div key={item.label} className="lead-stat-cell">
            <span className="lead-stat-label">{item.label}</span>
            <span className="lead-stat-val">
              {item.value}
              {item.unit ? <span className="lead-stat-unit">{item.unit}</span> : null}
            </span>
            <DeltaText
              current={item.current}
              baseline={item.baseline}
              digits={item.digits}
              suffix={item.suffix}
            />
          </div>
        ))}
      </div>

      <div className="stat-rows">
        {gearType.category === 'melee' || gearType.category === 'tool' ? (
          <>
            <StatLedgerRow
              label="Attack speed"
              formattedValue={`${formatFixed(result.displayAttackSpeed, 2)}/s`}
              current={result.displayAttackSpeed}
              baseline={compareResult?.displayAttackSpeed ?? null}
              digits={2}
            />
            {gearType.category === 'tool' ? (
              <StatLedgerRow
                label="Sustained DPS"
                formattedValue={formatFixed(result.displayDps, 2)}
                current={result.displayDps}
                baseline={compareResult?.displayDps ?? null}
                digits={2}
              />
            ) : null}
          </>
        ) : null}

        {gearType.category === 'ranged' ? (
          <>
            <StatLedgerRow
              label="Projectile speed"
              formattedValue={`${formatFixed(result.displayProjectileSpeed, 2)}×`}
              current={result.displayProjectileSpeed}
              baseline={compareResult?.displayProjectileSpeed ?? null}
              digits={2}
            />
            <StatLedgerRow
              label="Accuracy"
              formattedValue={formatPercent(result.displayProjectileAccuracy, 0)}
              current={result.displayProjectileAccuracy * 100}
              baseline={compareResult ? compareResult.displayProjectileAccuracy * 100 : null}
              digits={0}
              suffix="%"
            />
          </>
        ) : null}

        {gearType.category === 'armor' && gearType.id !== 'shield' ? (
          <>
            <StatLedgerRow
              label="Knockback resistance"
              formattedValue={formatFixed(result.displayKnockbackResistance, 2)}
              current={result.displayKnockbackResistance}
              baseline={compareResult?.displayKnockbackResistance ?? null}
              digits={2}
            />
            <StatLedgerRow
              label="Magic armor"
              formattedValue={formatFixed(result.displayMagicArmor, 1)}
              current={result.displayMagicArmor}
              baseline={compareResult?.displayMagicArmor ?? null}
              digits={1}
            />
          </>
        ) : null}

        {gearType.category !== 'curio' && gearType.id !== 'shield' ? (
          <>
            <StatLedgerRow
              label="Enchantability"
              formattedValue={formatInt(result.displayEnchantmentValue)}
              current={result.displayEnchantmentValue}
              baseline={compareResult?.displayEnchantmentValue ?? null}
              digits={0}
            />
            <StatLedgerRow
              label="Repair efficiency"
              formattedValue={formatPercent(result.displayRepairEfficiency, 0)}
            />
          </>
        ) : null}

        {Math.abs(result.displayAttackReach) > 0.01 ? (
          <StatLedgerRow
            label="Attack reach"
            formattedValue={formatSigned(result.displayAttackReach, 2, ' blk')}
          />
        ) : null}

        {Math.abs(result.displayBlockReach) > 0.01 ? (
          <StatLedgerRow
            label="Block reach"
            formattedValue={formatSigned(result.displayBlockReach, 2, ' blk')}
          />
        ) : null}
      </div>

      {repairPreview && primaryMat ? (
        <div
          className="meta-text"
          style={{
            marginTop: 'var(--space-3)',
            paddingTop: 'var(--space-3)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <strong style={{ color: 'var(--ink-secondary)' }}>
            Azure Repair Kit ({primaryMat.name}):
          </strong>{' '}
          <span className="num">{formatFixed(repairPreview.quick.unitsForFullRepair, 2)}</span>{' '}
          units quick ·{' '}
          <span className="num">{formatFixed(repairPreview.anvil.unitsForFullRepair, 2)}</span>{' '}
          units in Anvil (0 to 100%)
        </div>
      ) : null}
    </div>
  );
}
