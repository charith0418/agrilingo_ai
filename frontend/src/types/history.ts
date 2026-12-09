import type { AreaUnit, ISODateString, LocalizedText } from './common';
import type { GrowthStage } from './fertilizer';

export type DiseaseSeverity = 'low' | 'moderate' | 'high';

export interface DiseaseHistoryItem {
  kind: 'disease';
  id: string;
  date: ISODateString;
  diseaseName: LocalizedText;
  severity: DiseaseSeverity;
  reportId: string;
}

export interface FertilizerHistoryItem {
  kind: 'fertilizer';
  id: string;
  date: ISODateString;
  stage: GrowthStage;
  area: number;
  unit: AreaUnit;
  recommendationId: string;
}

export type HistoryItem = DiseaseHistoryItem | FertilizerHistoryItem;
export type HistoryFilter = 'all' | HistoryItem['kind'];
