import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, FlaskConical, GitCompareArrows, Link2 } from 'lucide-react';
import { computeGearBuild } from '../../engine/builds/computeGearBuild';
import { createDefaultBuild } from '../../engine/builds/createDefaultBuild';
import { computeRepairPerMaterial } from '../../engine/calculators/computeRepairPerMaterial';
import { GEAR_TYPE_BY_ID } from '../../engine/catalog/gearTypeById';
import { GEAR_TYPES } from '../../engine/catalog/gearTypes';
import { gearTypeMatches } from '../../engine/catalog/gearTypeMatches';
import { MISC_UPGRADE_PARTS } from '../../engine/catalog/miscUpgradeParts';
import { REPAIR_KIT_TIERS } from '../../engine/catalog/repairKitTiers';
import { useAppState } from '../../hooks/useAppState';
import type {
  GearBuild,
  GearCategory,
  MaterialDef,
  MaterialGrade,
  MaterialSlotEntry,
  PartTypeId,
  StarlightTier,
} from '../../types/gear';
import { workspaceLoaders } from '../../utils/workspaceLoaders';
import { WorkspaceHeader } from '../ui/WorkspaceHeader';
import { computeLeadStats } from './computeLeadStats';
import { ForgeGearSelector } from './ForgeGearSelector';
import { ForgeMobileDock } from './ForgeMobileDock';
import { ForgeOptionalUpgrades } from './ForgeOptionalUpgrades';
import { ForgePartSlotCard } from './ForgePartSlotCard';
import { ForgeReadoutPanel } from './ForgeReadoutPanel';
import { ForgeSavedBuildsPanel } from './ForgeSavedBuildsPanel';
import { ForgeTraitsPanel } from './ForgeTraitsPanel';
import { ForgeUtilityBar } from './ForgeUtilityBar';

const AZURE_REPAIR_KIT = REPAIR_KIT_TIERS[REPAIR_KIT_TIERS.length - 1];

const MATERIAL_SOURCE_RANK: Record<MaterialDef['source'], number> = {
  alloy: 0,
  custom: 1,
  core: 2,
  mod_compat: 3,
};

export function ForgeSimulator() {
  const {
    state: { build, compareBuild, savedBuilds, materials, materialMap, extraTraitMap, presetId },
    actions: {
      setBuild,
      setCompareBuild,
      saveBuild,
      deleteSavedBuild,
      setAlloyModalOpen,
      inspectTrait,
      inspectMaterial,
      copyShareLink,
    },
  } = useAppState();

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const gearType = GEAR_TYPE_BY_ID.get(build.gearTypeId) ?? GEAR_TYPES[0];
  const [activeCategory, setActiveCategory] = useState<GearCategory>(gearType.category);

  const displayedCategory =
    GEAR_TYPES.some((g) => g.id === build.gearTypeId && g.category === activeCategory)
      ? activeCategory
      : gearType.category;

  const gearTypesInCategory = useMemo(
    () => GEAR_TYPES.filter((g) => g.category === displayedCategory),
    [displayedCategory]
  );

  const result = useMemo(
    () => computeGearBuild(build, materialMap, extraTraitMap),
    [build, materialMap, extraTraitMap]
  );

  const compareResult = useMemo(
    () => (compareBuild ? computeGearBuild(compareBuild, materialMap, extraTraitMap) : null),
    [compareBuild, materialMap, extraTraitMap]
  );

  const compareGearType = compareBuild ? (GEAR_TYPE_BY_ID.get(compareBuild.gearTypeId) ?? null) : null;

  const materialsForPart = useMemo(() => {
    const cache = new Map<PartTypeId, MaterialDef[]>();
    const partTypes: PartTypeId[] = [...gearType.requiredParts, ...gearType.optionalParts];
    for (const pt of partTypes) {
      const list = materials
        .filter((m) => {
          if (m.isVariant) return false;
          if (!m.parts[pt]) return false;
          if (m.gearTypeBlacklist.some((bl) => gearTypeMatches(gearType.id, bl))) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const r = MATERIAL_SOURCE_RANK[a.source] - MATERIAL_SOURCE_RANK[b.source];
          return r !== 0 ? r : a.name.localeCompare(b.name);
        });
      cache.set(pt, list);
    }
    return cache;
  }, [materials, gearType]);

  const validUpgrades = useMemo(() => {
    return MISC_UPGRADE_PARTS.filter((u) => {
      if (!u.upgradeGearTypes) return true;
      const { matchParents, types } = u.upgradeGearTypes;
      return types.some((t) =>
        matchParents ? gearTypeMatches(gearType.id, t) : gearType.id === t
      );
    });
  }, [gearType.id]);

  const selectGearType = useCallback(
    (nextId: string) => {
      const nextGt = GEAR_TYPE_BY_ID.get(nextId);
      if (!nextGt) return;
      setActiveCategory(nextGt.category);
      const nextDefault = createDefaultBuild(nextId, `${nextGt.name} Build`);
      const curMain = build.parts.main?.[0];
      if (curMain && materialMap.get(curMain.materialId)?.parts.main) {
        nextDefault.parts.main = [curMain];
      }
      if (
        nextGt.requiredParts.includes('rod') &&
        build.parts.rod?.[0] &&
        materialMap.get(build.parts.rod[0].materialId)?.parts.rod
      ) {
        nextDefault.parts.rod = [build.parts.rod[0]];
      }
      setBuild(nextDefault);
    },
    [build, materialMap, setBuild]
  );

  const updateSlotEntries = useCallback(
    (pt: PartTypeId, nextEntries: MaterialSlotEntry[]) => {
      const nextParts = { ...build.parts };
      if (nextEntries.length === 0) {
        delete nextParts[pt];
      } else {
        nextParts[pt] = nextEntries;
      }
      setBuild({ ...build, parts: nextParts });
    },
    [build, setBuild]
  );

  const addMaterialToSlot = useCallback(
    (pt: PartTypeId) => {
      const pool = materialsForPart.get(pt) ?? [];
      if (pool.length === 0) return;
      const current = build.parts[pt] ?? [];
      const fallbackId = current[current.length - 1]?.materialId ?? pool[0].id;
      updateSlotEntries(pt, [
        ...current,
        {
          materialId: fallbackId,
          grade: current[0]?.grade ?? 'NONE',
          starcharged: current[0]?.starcharged ?? 0,
        },
      ]);
    },
    [build.parts, materialsForPart, updateSlotEntries]
  );

  const toggleMiscUpgrade = useCallback(
    (upgId: string) => {
      const exists = build.miscUpgrades.includes(upgId);
      setBuild({
        ...build,
        miscUpgrades: exists
          ? build.miscUpgrades.filter((x) => x !== upgId)
          : [...build.miscUpgrades, upgId],
      });
    },
    [build, setBuild]
  );

  const applyEnhancementToAll = useCallback(
    (grade: MaterialGrade, starcharged: StarlightTier) => {
      const nextParts: GearBuild['parts'] = {};
      for (const [pt, entries] of Object.entries(build.parts)) {
        if (!entries) continue;
        nextParts[pt as PartTypeId] = entries.map((e) => ({
          ...e,
          grade,
          starcharged,
        }));
      }
      setBuild({ ...build, parts: nextParts });
    },
    [build, setBuild]
  );

  const handleCopyLink = async () => {
    const ok = await copyShareLink();
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const activePartSlots: PartTypeId[] = [
    ...gearType.requiredParts,
    ...gearType.optionalParts.filter((pt) => (build.parts[pt]?.length ?? 0) > 0),
  ];
  const unaddedOptionalSlots = gearType.optionalParts.filter(
    (pt) => (build.parts[pt]?.length ?? 0) === 0
  );

  const primaryMatId = build.parts.main?.[0]?.materialId;
  const primaryMat = primaryMatId ? materialMap.get(primaryMatId) : undefined;
  const repairPreview = useMemo(() => {
    if (!primaryMat || !result.valid || result.displayDurability <= 0) return null;
    return {
      quick: computeRepairPerMaterial(primaryMat, result, AZURE_REPAIR_KIT, 'quick'),
      anvil: computeRepairPerMaterial(primaryMat, result, AZURE_REPAIR_KIT, 'anvil'),
    };
  }, [primaryMat, result]);

  const { activeTraits, inactiveTraits, hasDamageScalingTrait } = useMemo(() => {
    const active = [];
    const inactive = [];
    let damageScaling = false;
    for (const t of result.traits) {
      if (t.active) {
        active.push(t);
        if (
          !damageScaling &&
          t.effects.some(
            (e) =>
              e.type === 'silentgear:number_property_modifier' &&
              Object.values(
                (e.property_modifiers as Record<string, { multiply_damage_ratio?: boolean }>) ?? {}
              ).some((m) => m.multiply_damage_ratio)
          )
        ) {
          damageScaling = true;
        }
      } else {
        inactive.push(t);
      }
    }
    return { activeTraits: active, inactiveTraits: inactive, hasDamageScalingTrait: damageScaling };
  }, [result.traits]);

  const leadStats = useMemo(
    () =>
      computeLeadStats(
        gearType.category,
        gearType.id,
        result,
        compareResult,
        activeTraits.length,
        activePartSlots.length
      ),
    [gearType.category, gearType.id, result, compareResult, activeTraits.length, activePartSlots.length]
  );

  const scrollToReadout = () => {
    document.getElementById('forge-readout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section aria-labelledby="forge-heading" className="forge-workspace-has-dock">
      <WorkspaceHeader
        headingId="forge-heading"
        title="Forge Simulator"
        subtitle={`${gearType.name} workbench: ${gearType.description}`}
      >
        <button
          type="button"
          className="btn"
          onClick={() => setAlloyModalOpen(true)}
          onMouseEnter={() => void workspaceLoaders.loadAlloyWorkbenchModal()}
        >
          <FlaskConical size={15} aria-hidden="true" />
          Alloy workbench
        </button>

        <button
          type="button"
          className={`btn ${compareBuild ? 'btn-toggled' : ''}`}
          aria-pressed={Boolean(compareBuild)}
          onClick={() =>
            compareBuild ? setCompareBuild(null) : setCompareBuild(structuredClone(build))
          }
        >
          <GitCompareArrows size={15} aria-hidden="true" />
          {compareBuild ? 'Stop compare' : 'Compare'}
        </button>

        <button type="button" className="btn" onClick={handleCopyLink}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
          {copied ? 'Link copied' : 'Share link'}
        </button>

        <button type="button" className="btn btn-primary" onClick={() => saveBuild(build)}>
          <Bookmark size={15} aria-hidden="true" />
          Save build
        </button>
      </WorkspaceHeader>

      <ForgeGearSelector
        displayedCategory={displayedCategory}
        gearTypeId={build.gearTypeId}
        gearTypesInCategory={gearTypesInCategory}
        onSelectCategory={setActiveCategory}
        onSelectGearType={selectGearType}
      />

      <ForgeUtilityBar
        presetId={presetId}
        onLoadTemplate={setBuild}
        onApplyEnhancementToAll={applyEnhancementToAll}
        onReset={() => setBuild(createDefaultBuild(build.gearTypeId))}
      />

      <div className="forge-grid">
        <div className="slot-list">
          {activePartSlots.map((pt) => (
            <ForgePartSlotCard
              key={pt}
              partType={pt}
              gearType={gearType}
              isRequired={gearType.requiredParts.includes(pt)}
              entries={build.parts[pt] ?? []}
              pool={materialsForPart.get(pt) ?? []}
              materialMap={materialMap}
              onAddMaterial={addMaterialToSlot}
              onUpdateEntries={updateSlotEntries}
              onInspectMaterial={inspectMaterial}
            />
          ))}

          <ForgeOptionalUpgrades
            gearTypeName={gearType.name}
            unaddedOptionalSlots={unaddedOptionalSlots}
            validUpgrades={validUpgrades}
            activeMiscUpgrades={build.miscUpgrades}
            hasDamageScalingTrait={hasDamageScalingTrait}
            damageRatio={build.damageRatio ?? 0}
            onAddOptionalSlot={addMaterialToSlot}
            onToggleMiscUpgrade={toggleMiscUpgrade}
            onChangeDamageRatio={(ratio) => setBuild({ ...build, damageRatio: ratio })}
          />
        </div>

        <aside id="forge-readout" className="forge-sticky" aria-label="Calculated gear statistics">
          <ForgeReadoutPanel
            build={build}
            gearType={gearType}
            result={result}
            compareBuild={compareBuild}
            compareResult={compareResult}
            compareGearType={compareGearType}
            materialMap={materialMap}
            leadStats={leadStats}
            primaryMat={primaryMat}
            repairPreview={repairPreview}
            onChangeName={(name) => setBuild({ ...build, name })}
            onUpdateBaseline={() => setCompareBuild(structuredClone(build))}
          />

          <ForgeTraitsPanel
            activeTraits={activeTraits}
            inactiveTraits={inactiveTraits}
            onInspectTrait={inspectTrait}
          />

          <ForgeSavedBuildsPanel
            savedBuilds={savedBuilds}
            onLoadBuild={setBuild}
            onCompareBuild={setCompareBuild}
            onCopyShareLink={copyShareLink}
            onDeleteBuild={deleteSavedBuild}
          />
        </aside>
      </div>

      <ForgeMobileDock
        gearType={gearType}
        build={build}
        materialMap={materialMap}
        leadStats={leadStats}
        onScrollToReadout={scrollToReadout}
      />
    </section>
  );
}
