import type { ModpackPreset } from '../types/presets';
import { ATM10_MATERIALS } from './atm10Materials';
import { ATM10_TRAITS } from './atm10Traits';
import { PROGTECH_MATERIALS } from './progtechMaterials';

export const MODPACK_PRESETS: readonly ModpackPreset[] = [
  {
    id: 'vanilla',
    name: 'Silent Gear (Core 1.21.1)',
    shortName: 'Core 1.21.1',
    mcVersion: '1.21.1',
    description:
      'Pure Minecraft + Silent Gear native materials (Crimson Iron, Blaze Gold, Crimson Steel, Azure Silver, Azure Electrum, Tyrian Steel, Dimerald, High-Carbon Steel).',
    includeModCompat: false,
    extraMaterials: [],
    extraTraits: [],
  },
  {
    id: 'progtech',
    name: 'ProgTech',
    shortName: 'ProgTech',
    mcVersion: '1.21.1',
    description:
      'Core Silent Gear + modded compat metals + ProgTech Cataclysm alloys (Ancient Metal, Cursium, Ignitium with Ignitium Coating).',
    includeModCompat: true,
    extraMaterials: PROGTECH_MATERIALS,
    extraTraits: [],
    attribution: 'Custom material stats sourced from ProgTech (Cataclysm integration).',
  },
  {
    id: 'atm10',
    name: 'All the Mods 10 (ATM10)',
    shortName: 'ATM10',
    mcVersion: '1.21.1',
    description:
      'Core Silent Gear + modded compat metals + ATM10 endgame plates & traits (Allthemodium, Vibranium, Unobtainium, Uru Metal).',
    includeModCompat: true,
    extraMaterials: ATM10_MATERIALS,
    extraTraits: ATM10_TRAITS,
    attribution: 'Factual stat tables aligned with All the Mods 10 (1.21.1).',
  },
  {
    id: 'kitchen_sink',
    name: 'Kitchen-Sink (All Compat Metals)',
    shortName: 'All Compat',
    mcVersion: '1.21.1',
    description:
      'Enables all 26 built-in Silent Gear c: tag mod-compat metals (Steel, Osmium, Refined Obsidian, Titanium, Platinum, Enderium, Signalum, Lumium, Invar, Uranium, etc.).',
    includeModCompat: true,
    extraMaterials: [],
    extraTraits: [],
  },
];
