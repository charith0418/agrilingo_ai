import type {
  FertilizerCalculationRequest,
  FertilizerItem,
  FertilizerRecommendation,
  FertilizerRuleSet,
  FertilizerType,
} from '@/types';

import { roundTo, toHectares } from './units';

const MAX_SANE_RATE_KG_PER_HA = 10000;

export type CalculatedRecommendation = Omit<FertilizerRecommendation, 'id' | 'farmerId' | 'createdAt'>;

export function calculateRecommendation(
  request: Omit<FertilizerCalculationRequest, 'farmerId'>,
  ruleSet: FertilizerRuleSet,
): CalculatedRecommendation {
  const rule = ruleSet.stages[request.stage];
  const areaInHectares = toHectares(request.area, request.unit);

  const items: FertilizerItem[] = (Object.entries(rule.ratesKgPerHectare) as [FertilizerType, number][])
    .filter(([, rate]) => rate > 0)
    .map(([type, rate]) => ({ type, quantityKg: roundTo(rate * areaInHectares, 1) }));

  return {
    area: request.area,
    unit: request.unit,
    areaInHectares: roundTo(areaInHectares, 3),
    stage: request.stage,
    items,
    advice: [...rule.advice],
    notes: [...rule.notes],
    ruleSetId: ruleSet.id,
    ruleSetName: ruleSet.name,
    isOfficial: ruleSet.isOfficial,
  };
}

export function isValidRecommendation(result: CalculatedRecommendation): boolean {
  return (
    Number.isFinite(result.area) &&
    result.area > 0 &&
    result.areaInHectares > 0 &&
    result.items.length > 0 &&
    result.items.every(
      (item) =>
        Number.isFinite(item.quantityKg) &&
        item.quantityKg > 0 &&
        item.quantityKg <= MAX_SANE_RATE_KG_PER_HA * result.areaInHectares,
    )
  );
}
