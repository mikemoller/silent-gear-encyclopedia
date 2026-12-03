export interface StationEntry {
  id: string;
  name: string;
  category: 'alloying' | 'enhancing' | 'utility';
  purpose: string;
  inputs: string;
  keyMechanic: string;
}

export interface ReferenceItemEntry {
  name: string;
  category: 'Station' | 'Blueprint' | 'Upgrade' | 'Repair Kit' | 'Catalyst' | 'Material';
  summary: string;
  details: string;
}

export interface GuideChapterEntry {
  id: string;
  tocLabel: string;
  searchLabel: string;
}

export interface ProgressionTierEntry {
  stage: string;
  materials: string;
  unlocks: string;
  tip: string;
}
