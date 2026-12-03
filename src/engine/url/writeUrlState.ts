import type { AppNavUrlState } from '../../types/navigation';
import { buildUrlString } from './buildUrlString';

export function writeUrlState(state: AppNavUrlState, push = false): void {
  const nextUrl = buildUrlString(state);
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  if (push) {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}
