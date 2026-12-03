import type { AppNavUrlState } from '../../types/navigation';

/** Build a clean navigation URL (never includes build, compare, pack, slot, or alloys). */
export function buildUrlString(
  state: AppNavUrlState,
  pathname = window.location.pathname
): string {
  const params = new URLSearchParams();
  if (state.tab !== 'forge') params.set('tab', state.tab);
  if (state.section) params.set('section', state.section);
  if (state.materialId) params.set('material', state.materialId);
  if (state.traitId) params.set('trait', state.traitId);
  if (state.subTab && state.subTab !== 'traits') params.set('tool', state.subTab);

  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ''}`;
}
