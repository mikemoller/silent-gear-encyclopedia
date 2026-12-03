import { describe, expect, it } from 'vitest';
import type { CustomAlloyRecipe, GearBuild } from '../types/gear';
import { isValidGearBuild } from './builds/isValidGearBuild';
import { buildUrlString } from './url/buildUrlString';
import { createBuildShareUrl } from './url/createBuildShareUrl';
import { decodeAlloysFromUrl } from './url/decodeAlloysFromUrl';
import { decodeBuildFromUrl } from './url/decodeBuildFromUrl';
import { encodeAlloysForUrl } from './url/encodeAlloysForUrl';
import { encodeBuildForUrl } from './url/encodeBuildForUrl';
import { isValidPartTab } from './url/isValidPartTab';
import { isValidPresetId } from './url/isValidPresetId';
import { readUrlState } from './url/readUrlState';

const SAMPLE_BUILD: GearBuild = {
  id: 'b1',
  name: 'Crimson Katana — Endgame',
  gearTypeId: 'katana',
  parts: {
    main: [
      { materialId: 'crimson_steel', grade: 'MAX', starcharged: 3 },
      { materialId: 'azure_electrum', grade: 'S', starcharged: 2 },
    ],
    rod: [{ materialId: 'blaze_rod', grade: 'NONE', starcharged: 0 }],
    coating: [{ materialId: 'netherite', grade: 'SS', starcharged: 1 }],
  },
  miscUpgrades: ['magnetic_upgrade'],
  damageRatio: 0.35,
};

const COMPARE_BUILD: GearBuild = {
  id: 'b2',
  name: 'Diamond Pickaxe',
  gearTypeId: 'pickaxe',
  parts: {
    main: [{ materialId: 'diamond', grade: 'NONE', starcharged: 0 }],
    rod: [{ materialId: 'wood', grade: 'NONE', starcharged: 0 }],
  },
  miscUpgrades: [],
};

const SAMPLE_ALLOY: CustomAlloyRecipe = {
  id: 'alloy/crimson-azure',
  name: 'Crimson-Azure Alloy',
  maker: 'metal_alloyer',
  subMaterialIds: ['crimson_steel', 'azure_electrum'],
};

describe('urlState & shareable links', () => {
  it('keeps navigation URLs clean without build, compare, pack, slot, or alloys', () => {
    expect(buildUrlString({ tab: 'forge' }, '/silent-gear-encyclopedia/')).toBe(
      '/silent-gear-encyclopedia/'
    );
    expect(
      buildUrlString({ tab: 'learn', section: 'starlight' }, '/silent-gear-encyclopedia/')
    ).toBe('/silent-gear-encyclopedia/?tab=learn&section=starlight');
    expect(
      buildUrlString(
        { tab: 'materials', materialId: 'crimson_steel' },
        '/silent-gear-encyclopedia/'
      )
    ).toBe('/silent-gear-encyclopedia/?tab=materials&material=crimson_steel');
    expect(
      buildUrlString(
        { tab: 'traits', subTab: 'grader' },
        '/silent-gear-encyclopedia/'
      )
    ).toBe('/silent-gear-encyclopedia/?tab=traits&tool=grader');
    expect(
      buildUrlString(
        { tab: 'traits', subTab: 'traits', traitId: 'malleable' },
        '/silent-gear-encyclopedia/'
      )
    ).toBe('/silent-gear-encyclopedia/?tab=traits&trait=malleable');
  });

  it('round-trips builds through URL encoding including unicode names and modifiers', () => {
    const encoded = encodeBuildForUrl(SAMPLE_BUILD);
    expect(encoded.length).toBeGreaterThan(0);
    expect(encoded).not.toMatch(/[+/=]/);

    const decoded = decodeBuildFromUrl(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded!.name).toBe(SAMPLE_BUILD.name);
    expect(decoded!.gearTypeId).toBe(SAMPLE_BUILD.gearTypeId);
    expect(decoded!.parts).toEqual(SAMPLE_BUILD.parts);
    expect(decoded!.miscUpgrades).toEqual(SAMPLE_BUILD.miscUpgrades);
    expect(decoded!.damageRatio).toBeCloseTo(0.35, 5);
  });

  it('creates shareable build URLs with pack, build, optional compare, and optional alloys', () => {
    const shareUrl = createBuildShareUrl({
      build: SAMPLE_BUILD,
      preset: 'atm10',
      compareBuild: COMPARE_BUILD,
      alloys: [SAMPLE_ALLOY],
      baseUrl: 'https://mikemoller.github.io/silent-gear-encyclopedia/',
    });

    const parsed = new URL(shareUrl);
    expect(parsed.origin + parsed.pathname).toBe(
      'https://mikemoller.github.io/silent-gear-encyclopedia/'
    );

    const state = readUrlState(parsed.search);
    expect(state.tab).toBe('forge');
    expect(state.preset).toBe('atm10');
    expect(state.buildEncoded).toBeTruthy();
    expect(state.compareEncoded).toBeTruthy();
    expect(state.alloysEncoded).toBeTruthy();

    const decodedBuild = decodeBuildFromUrl(state.buildEncoded!);
    expect(decodedBuild?.gearTypeId).toBe('katana');
    expect(decodedBuild?.name).toBe(SAMPLE_BUILD.name);

    const decodedCompare = decodeBuildFromUrl(state.compareEncoded!);
    expect(decodedCompare?.gearTypeId).toBe('pickaxe');

    const decodedAlloys = decodeAlloysFromUrl(state.alloysEncoded!);
    expect(decodedAlloys).toEqual([SAMPLE_ALLOY]);
  });

  it('omits compare and alloys params from share URLs when not needed', () => {
    const shareUrl = createBuildShareUrl({
      build: COMPARE_BUILD,
      preset: 'vanilla',
      compareBuild: null,
      alloys: [],
      baseUrl: 'https://example.com/',
    });

    const parsed = new URL(shareUrl);
    expect(parsed.searchParams.get('pack')).toBe('vanilla');
    expect(parsed.searchParams.get('build')).toBeTruthy();
    expect(parsed.searchParams.has('compare')).toBe(false);
    expect(parsed.searchParams.has('alloys')).toBe(false);
  });

  it('rejects malformed encoded builds and alloys cleanly', () => {
    expect(decodeBuildFromUrl('not-valid-base64!!!')).toBeNull();
    expect(decodeAlloysFromUrl('not-valid-base64!!!')).toEqual([]);
    expect(encodeAlloysForUrl([])).toBe('');
  });

  it('validates GearBuild, PartTypeId, and ModpackPresetId from storage', () => {
    expect(isValidGearBuild(SAMPLE_BUILD)).toBe(true);
    expect(isValidGearBuild(null)).toBe(false);
    expect(
      isValidGearBuild({ id: 'x', name: 'x', gearTypeId: '', parts: {}, miscUpgrades: [] })
    ).toBe(false);
    expect(
      isValidGearBuild({
        id: 'x',
        name: 'x',
        gearTypeId: 'sword',
        parts: { main: [{ materialId: 'iron', grade: 'BAD', starcharged: 0 }] },
        miscUpgrades: [],
      })
    ).toBe(false);
    expect(isValidPartTab('rod')).toBe(true);
    expect(isValidPartTab('invalid')).toBe(false);
    expect(isValidPresetId('atm10')).toBe(true);
    expect(isValidPresetId('unknown')).toBe(false);
  });
});
