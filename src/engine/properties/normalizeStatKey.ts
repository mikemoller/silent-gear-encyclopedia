export function normalizeStatKey(statKey: string): string {
  return statKey.startsWith('armor/') ? 'armor' : statKey;
}
