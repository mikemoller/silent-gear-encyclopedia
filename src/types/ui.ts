export interface LeadStat {
  label: string;
  value: string;
  unit?: string;
  current: number;
  baseline: number | null;
  digits: 0 | 1 | 2;
  suffix?: string;
}

export interface PaletteItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  color?: string;
  onSelect: () => void;
}
