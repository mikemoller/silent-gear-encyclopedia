import type { GearBuild } from '../../types/gear';
import type { ModpackPresetId } from '../../types/presets';

interface StarterTemplate {
  id: string;
  label: string;
  build: GearBuild;
}

const CORE_TEMPLATES: readonly StarterTemplate[] = [
  {
    id: 'tpl-crimson-katana',
    label: 'Crimson Steel Katana (S · SC II)',
    build: {
      id: 'tpl-crimson-katana',
      name: 'Crimson Steel Katana',
      gearTypeId: 'katana',
      parts: {
        main: [
          { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
          { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
          { materialId: 'crimson_steel', grade: 'S', starcharged: 2 },
        ],
        rod: [{ materialId: 'blaze_rod', grade: 'A', starcharged: 0 }],
        grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
        tip: [{ materialId: 'quartz', grade: 'S', starcharged: 0 }],
        coating: [{ materialId: 'netherite', grade: 'S', starcharged: 1 }],
      },
      miscUpgrades: [],
    },
  },
  {
    id: 'tpl-tyrian-paxel',
    label: 'Tyrian Paxel (MAX · SC III)',
    build: {
      id: 'tpl-tyrian-paxel',
      name: 'Tyrian Endgame Paxel',
      gearTypeId: 'paxel',
      parts: {
        main: [
          { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
          { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
          { materialId: 'azure_electrum', grade: 'MAX', starcharged: 3 },
        ],
        rod: [{ materialId: 'blaze_gold', grade: 'MAX', starcharged: 3 }],
        binding: [{ materialId: 'fluffy_string', grade: 'NONE', starcharged: 0 }],
        grip: [{ materialId: 'wool', grade: 'NONE', starcharged: 0 }],
        tip: [{ materialId: 'redstone', grade: 'MAX', starcharged: 0 }],
        coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
      },
      miscUpgrades: ['magnetic_upgrade'],
    },
  },
  {
    id: 'tpl-tyrian-chest',
    label: 'Tyrian Chestplate (MAX · SC III)',
    build: {
      id: 'tpl-tyrian-chest',
      name: 'Tyrian Bastion Chestplate',
      gearTypeId: 'chestplate',
      parts: {
        main: [
          { materialId: 'tyrian_steel', grade: 'MAX', starcharged: 3 },
          { materialId: 'crimson_steel', grade: 'MAX', starcharged: 3 },
        ],
        lining: [{ materialId: 'fluffy_fabric', grade: 'NONE', starcharged: 0 }],
        coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
      },
      miscUpgrades: [],
    },
  },
];

const PROGTECH_TEMPLATE: StarterTemplate = {
  id: 'tpl-progtech-ignitium',
  label: 'ProgTech Ignitium Katana (MAX · SC III)',
  build: {
    id: 'tpl-progtech-ignitium',
    name: 'ProgTech Ignitium Katana',
    gearTypeId: 'katana',
    parts: {
      main: [
        { materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 },
        { materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 },
        { materialId: 'progtech/cursium', grade: 'MAX', starcharged: 3 },
      ],
      rod: [{ materialId: 'blaze_rod', grade: 'MAX', starcharged: 0 }],
      grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
      tip: [{ materialId: 'progtech/ancient_metal', grade: 'MAX', starcharged: 0 }],
      coating: [{ materialId: 'progtech/ignitium', grade: 'MAX', starcharged: 3 }],
    },
    miscUpgrades: [],
  },
};

const ATM10_TEMPLATE: StarterTemplate = {
  id: 'tpl-atm10-unob',
  label: 'ATM10 Unobtainium Katana (MAX · SC III)',
  build: {
    id: 'tpl-atm10-unob',
    name: 'ATM10 Unobtainium Katana',
    gearTypeId: 'katana',
    parts: {
      main: [
        { materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 3 },
        { materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 3 },
        { materialId: 'atm10/vibranium', grade: 'MAX', starcharged: 3 },
      ],
      rod: [{ materialId: 'atm10/vibranium', grade: 'MAX', starcharged: 0 }],
      grip: [{ materialId: 'fine_silk_cloth', grade: 'NONE', starcharged: 0 }],
      tip: [{ materialId: 'atm10/unobtainium', grade: 'MAX', starcharged: 0 }],
      coating: [{ materialId: 'netherite', grade: 'MAX', starcharged: 3 }],
    },
    miscUpgrades: [],
  },
};

export function getStarterTemplates(presetId: ModpackPresetId): readonly StarterTemplate[] {
  if (presetId === 'progtech') return [PROGTECH_TEMPLATE, ...CORE_TEMPLATES];
  if (presetId === 'atm10') return [ATM10_TEMPLATE, ...CORE_TEMPLATES];
  return CORE_TEMPLATES;
}
