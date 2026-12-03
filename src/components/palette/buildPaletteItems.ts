import { GUIDE_CHAPTERS } from '../../data/guideChapters';
import { MODPACK_PRESETS } from '../../data/modpackPresets';
import { GEAR_TYPES } from '../../engine/catalog/gearTypes';
import type { MaterialDef, TraitDef } from '../../types/gear';
import type { ModpackPresetId } from '../../types/presets';
import type { PaletteItem } from '../../types/ui';

interface BuildPaletteItemsArgs {
  query: string;
  materials: MaterialDef[];
  traits: TraitDef[];
  onClose: () => void;
  onOpenAlloyWorkbench: () => void;
  onSelectPreset: (presetId: ModpackPresetId) => void;
  onSelectGearType: (gearTypeId: string) => void;
  onSelectMaterial: (id: string) => void;
  onSelectTrait: (id: string) => void;
  onNavigateLearn: (sectionId: string) => void;
}

const FEATURED_GEAR_IDS = new Set([
  'pickaxe',
  'katana',
  'paxel',
  'sword',
  'bow',
  'chestplate',
]);

export function buildPaletteItems({
  query,
  materials,
  traits,
  onClose,
  onOpenAlloyWorkbench,
  onSelectPreset,
  onSelectGearType,
  onSelectMaterial,
  onSelectTrait,
  onNavigateLearn,
}: BuildPaletteItemsArgs): PaletteItem[] {
  const q = query.trim().toLowerCase();
  const match = (s: string) => !q || s.toLowerCase().includes(q);
  const results: PaletteItem[] = [];

  if (match('alloy workbench mixer create custom alloy')) {
    results.push({
      id: 'act-alloy',
      group: 'Actions',
      label: 'Open Alloy Workbench',
      meta: '2–4 materials',
      onSelect: () => {
        onClose();
        onOpenAlloyWorkbench();
      },
    });
  }

  for (const p of MODPACK_PRESETS) {
    if (match(`pack preset ${p.name} ${p.description}`)) {
      results.push({
        id: `preset-${p.id}`,
        group: 'Packs',
        label: `Switch pack: ${p.shortName}`,
        meta: p.mcVersion,
        onSelect: () => {
          onSelectPreset(p.id);
          onClose();
        },
      });
    }
  }

  const gearPool = q ? GEAR_TYPES : GEAR_TYPES.filter((g) => FEATURED_GEAR_IDS.has(g.id));
  let gearCount = 0;
  for (const g of gearPool) {
    if (match(`${g.name} ${g.category} ${g.description}`)) {
      results.push({
        id: `gear-${g.id}`,
        group: 'Forge Gear Types',
        label: g.name,
        meta: `${g.category} · ${g.mainMaterialCount} main`,
        onSelect: () => {
          onSelectGearType(g.id);
          onClose();
        },
      });
      if (++gearCount >= (q ? 14 : 6)) break;
    }
  }

  const matList = q ? materials : materials.filter((m) => !m.isVariant);
  let matCount = 0;
  for (const m of matList) {
    if (match(`${m.name} ${m.id} ${m.categories.join(' ')} ${m.ingredient}`)) {
      results.push({
        id: `mat-${m.id}`,
        group: 'Materials',
        label: m.name,
        meta: m.categories.slice(0, 2).join(', ') || m.source,
        color: m.color,
        onSelect: () => {
          onSelectMaterial(m.id);
          onClose();
        },
      });
      if (++matCount >= (q ? 16 : 8)) break;
    }
  }

  let traitCount = 0;
  for (const t of traits) {
    if (match(`${t.name} ${t.id} ${t.description}`)) {
      results.push({
        id: `trait-${t.id}`,
        group: 'Traits',
        label: t.name,
        meta: `Max Lv.${t.maxLevel}`,
        onSelect: () => {
          onSelectTrait(t.id);
          onClose();
        },
      });
      if (++traitCount >= (q ? 12 : 6)) break;
    }
  }

  let learnCount = 0;
  for (const sec of GUIDE_CHAPTERS) {
    if (match(`${sec.searchLabel} guide learn encyclopedia`)) {
      results.push({
        id: `learn-${sec.id}`,
        group: 'Encyclopedia',
        label: sec.searchLabel,
        meta: 'Learn',
        onSelect: () => {
          onNavigateLearn(sec.id);
          onClose();
        },
      });
      if (++learnCount >= (q ? 9 : 4)) break;
    }
  }

  return results;
}
