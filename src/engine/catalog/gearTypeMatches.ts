import { GEAR_TYPES } from './gearTypes';

const GEAR_PARENT_MAP: Record<string, string> = {
  all: 'none',
  tool: 'all',
  weapon: 'tool',
  armor: 'all',
  harvest_tool: 'tool',
  melee_weapon: 'weapon',
  ranged_weapon: 'weapon',
  hybrid_weapon: 'weapon',
  curio: 'all',
  projectile: 'all',
};

for (const gt of GEAR_TYPES) {
  GEAR_PARENT_MAP[gt.id] = gt.parent;
}

export function gearTypeMatches(itemType: string, targetType: string): boolean {
  if (targetType === 'all') return true;
  let cur: string | undefined = itemType;
  const seen = new Set<string>();
  while (cur && cur !== 'none' && !seen.has(cur)) {
    if (cur === targetType) return true;
    seen.add(cur);
    cur = GEAR_PARENT_MAP[cur];
  }
  return false;
}
