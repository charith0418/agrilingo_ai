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

export type FertilizerType = 'urea' | 'tsp' | 'mop' | 'organic' | 'zincSulphate';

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
  publishedPlan?: PublishedFertilizerPlan;
}

export type FertilizerZone = 'dryIntermediate' | 'wet';
export type FertilizerIrrigation = 'irrigated' | 'rainfed';
export type FertilizerMaturity = 3 | 3.5 | 4;
export type PublishedFertilizerType = Exclude<FertilizerType, 'organic'>;
export interface PublishedPlanRequest {
  area: number;
  unit: 'acre' | 'hectare';
  zone: FertilizerZone;
  irrigation: FertilizerIrrigation;
  maturityMonths: FertilizerMaturity;
  plantingDate: string | null;
  language: 'en' | 'si' | 'ta';
}
export interface PublishedFertilizerQuantity {
  type: PublishedFertilizerType;
  rateKgPerHectare: number;
  quantityKg: number;
}
export interface PublishedFertilizerPlan extends Omit<PublishedPlanRequest, 'language'> {
  areaInHectares: number;
  basis: 'generalPublishedSchedule';
  totals: PublishedFertilizerQuantity[];
  schedule: { week: number; daysAfterEstablishment: number; plannedDate: string | null; items: PublishedFertilizerQuantity[] }[];
  source: { publisher: string; url: string; retrievedOn: string; datasetVersion: string };
  guidance: string[];
}