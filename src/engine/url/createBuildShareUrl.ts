import type { ShareBuildLinkOptions } from '../../types/navigation';
import { encodeAlloysForUrl } from './encodeAlloysForUrl';
import { encodeBuildForUrl } from './encodeBuildForUrl';

export function createBuildShareUrl({
  build,
  preset,
  compareBuild,
  alloys,
  baseUrl,
}: ShareBuildLinkOptions): string {
  const params = new URLSearchParams();
  if (preset) params.set('pack', preset);
  const encodedBuild = encodeBuildForUrl(build);
  if (encodedBuild) params.set('build', encodedBuild);
  if (compareBuild) {
    const encodedCompare = encodeBuildForUrl(compareBuild);
    if (encodedCompare) params.set('compare', encodedCompare);
  }
  if (alloys && alloys.length > 0) {
    const encodedAlloys = encodeAlloysForUrl(alloys);
    if (encodedAlloys) params.set('alloys', encodedAlloys);
  }

  const qs = params.toString();
  const originAndPath = baseUrl ?? `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}${qs ? `?${qs}` : ''}`;
}
