import type { ISODateString, LocalizedText } from './common';
import type { DiseaseSeverity } from './history';

export interface DiseaseReport {
  id: string;
  farmerId: string;
  createdAt: ISODateString;
  diseaseName: LocalizedText;
  assessment: LocalizedText;
  severity: DiseaseSeverity;
  confidence: number;
  farmerName: string;
  location: string;
  cultivationArea: string;
  description: LocalizedText;
  guidance: LocalizedText[];
}
