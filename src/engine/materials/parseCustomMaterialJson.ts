import type {
  HarvestTier,
  MaterialDef,
  MaterialPartData,
  NumberPropertyValue,
  StatOperation,
  TraitCondition,
  TraitRef,
} from '../../types/gear';

const WORD_START_RE = /\b\w/g;
const SAFE_ID_RE = /[^a-z0-9_-]/g;

function normalizeUnknownStatValue(v: unknown): NumberPropertyValue[] {
  if (typeof v === 'number') {
    return [{ value: v, operation: 'AVERAGE' }];
  }
  if (Array.isArray(v)) {
    return v.flatMap(normalizeUnknownStatValue);
  }
  if (v && typeof v === 'object' && 'value' in v) {
    const obj = v as { value: number; operation?: string };
    return [
      {
        value: Number(obj.value),
        operation: (obj.operation?.toUpperCase() as StatOperation) || 'AVERAGE',
      },
    ];
  }
  return [];
}

/**
 * Parse a user-provided Silent Gear 1.21.1 JSON material file (e.g. from KubeJS or a datapack).
 */
export function parseCustomMaterialJson(
  jsonText: string,
  fallbackId = 'custom_material'
): { material?: MaterialDef; error?: string } {
  try {
    const raw = JSON.parse(jsonText) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') {
      return { error: 'JSON root must be an object.' };
    }
    const properties = raw.properties as Record<string, Record<string, unknown>> | undefined;
    if (!properties || typeof properties !== 'object') {
      return {
        error: 'Missing "properties" object. Expected a Silent Gear 1.21.1 material JSON.',
      };
    }

    const display = (raw.display as Record<string, unknown>) ?? {};
    const crafting = (raw.crafting as Record<string, unknown>) ?? {};
    const nameObj = display.name as Record<string, string> | string | undefined;
    let name = fallbackId.replace(/_/g, ' ').replace(WORD_START_RE, (c) => c.toUpperCase());
    if (typeof nameObj === 'string') {
      name = nameObj;
    } else if (nameObj?.text) {
      name = nameObj.text;
    } else if (nameObj?.translate) {
      const tail = nameObj.translate.split('.').pop() ?? fallbackId;
      name = tail.replace(/_/g, ' ').replace(WORD_START_RE, (c) => c.toUpperCase());
    }

    let color = '#D97706';
    if (typeof display.color === 'string') {
      const hex = display.color.replace('#', '');
      color = `#${hex.length === 8 ? hex.slice(2) : hex.slice(0, 6)}`.toUpperCase();
    }

    const parts: Record<string, MaterialPartData> = {};
    for (const [rawPartKey, pmap] of Object.entries(properties)) {
      const pk = rawPartKey.replace('silentgear:', '');
      const stats: Record<string, NumberPropertyValue[]> = {};
      const traits: TraitRef[] = [];
      let harvestTier: HarvestTier | null = null;
      let additive = false;

      for (const [sk, sv] of Object.entries(pmap)) {
        if (sk === 'additive') {
          additive = Boolean(sv);
        } else if (sk === 'traits' && Array.isArray(sv)) {
          for (const t of sv) {
            if (t && typeof t === 'object' && 'trait' in t) {
              traits.push({
                trait: String((t as Record<string, unknown>).trait).replace('silentgear:', ''),
                level: Number((t as Record<string, unknown>).level ?? 1),
                conditions:
                  ((t as Record<string, unknown>).conditions as TraitCondition[]) ?? [],
              });
            }
          }
        } else if (sk === 'harvest_tier' && sv && typeof sv === 'object') {
          const ht = sv as Record<string, string>;
          harvestTier = {
            name: ht.name ?? '0',
            levelHint: String(ht.level_hint ?? '0'),
            incorrectBlocksTag: ht.incorrect_blocks_for_tool ?? '',
          };
        } else {
          const norm = normalizeUnknownStatValue(sv);
          if (norm.length > 0) stats[sk] = norm;
        }
      }

      parts[pk] = { stats, traits, harvestTier, additive };
    }

    if (Object.keys(parts).length === 0) {
      return { error: 'No valid part properties found in this material JSON.' };
    }

    const ing = crafting.ingredient as Record<string, string> | undefined;
    const ingLabel = ing?.item ?? (ing?.tag ? `#${ing.tag}` : 'Custom JSON');

    const safeId = `custom/${fallbackId.toLowerCase().replace(SAFE_ID_RE, '_')}`;

    return {
      material: {
        id: safeId,
        name,
        parent: null,
        isVariant: false,
        source: 'custom',
        color,
        textureType: String(display.main_texture_type ?? 'HIGH_CONTRAST'),
        categories: Array.isArray(crafting.categories)
          ? (crafting.categories as string[])
          : ['custom'],
        ingredient: ingLabel,
        canSalvage: Boolean(crafting.can_salvage ?? true),
        additive: false,
        gearTypeBlacklist: Array.isArray(crafting.gear_type_blacklist)
          ? (crafting.gear_type_blacklist as string[]).map((s) => s.replace('silentgear:', ''))
          : [],
        parts,
      },
    };
  } catch (err) {
    return {
      error: `Could not parse JSON: ${err instanceof Error ? err.message : 'Invalid syntax'}.`,
    };
  }
}
