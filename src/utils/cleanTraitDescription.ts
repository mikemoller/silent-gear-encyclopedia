const PLACEHOLDER_DESC_RE = /todo|not tested/i;

export function cleanTraitDescription(desc: string): string {
  if (!desc || PLACEHOLDER_DESC_RE.test(desc)) {
    return 'Defined in Silent Gear 1.21.1 trait registry (no base material uses it in this pack).';
  }
  return desc;
}
