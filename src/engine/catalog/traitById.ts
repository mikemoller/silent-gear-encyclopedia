import type { TraitDef } from '../../types/gear';
import { TRAITS } from './traits';

export const TRAIT_BY_ID = new Map<string, TraitDef>(TRAITS.map((t) => [t.id, t]));
