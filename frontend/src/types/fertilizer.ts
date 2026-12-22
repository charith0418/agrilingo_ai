import type { AreaUnit, ISODateString } from './common';

export type GrowthStage =
  | 'landPreparation'
  | 'basal'
  | 'tillering'
  | 'panicleInitiation'
  | 'flowering';

export const GROWTH_STAGES: readonly GrowthStage[] = [
  'landPreparation',
  'basal',
  'tillering',
  'panicleInitiation',
  'flowering',
];

export type FertilizerType = 'urea' | 'tsp' | 'mop' | 'organic';

export type FertilizerAdviceKey =
  | 'applyEvenly'
  | 'topDressing'
  | 'soilMoisture'
  | 'timing'
  | 'mixSoil'
  | 'organicFirst'
  | 'drainBefore'
  | 'avoidRain';

export type FertilizerNoteKey =
  | 'soilTest'
  | 'excessNitrogen'
  | 'floweringLimit'
  | 'protectiveGear';

export interface StageRule {
  ratesKgPerHectare: Partial<Record<FertilizerType, number>>;
  advice: readonly FertilizerAdviceKey[];
  notes: readonly FertilizerNoteKey[];
}

export interface FertilizerRuleSet {
  id: string;
  name: string;
  isOfficial: boolean;
  stages: Record<GrowthStage, StageRule>;
}

export interface FertilizerCalculationRequest {
  farmerId: string;
  area: number;
  unit: AreaUnit;
  stage: GrowthStage;
}

export interface FertilizerItem {
  type: FertilizerType;
  quantityKg: number;
}

export interface FertilizerRecommendation {
  id: string;
  farmerId: string;
  createdAt: ISODateString;
  area: number;
  unit: AreaUnit;
  areaInHectares: number;
  stage: GrowthStage;
  items: FertilizerItem[];
  advice: FertilizerAdviceKey[];
  notes: FertilizerNoteKey[];
  ruleSetId: string;
  ruleSetName: string;
  isOfficial: boolean;
}
