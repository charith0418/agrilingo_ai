import { requestPublishedPlan } from './fertilizerPlanApi';
import type { GrowthStage, PublishedPlanRequest } from '@/types/fertilizer';
import { API_ENDPOINTS, appConfig } from '@/constants/config';
import { DEMO_FERTILIZER_RULE_SET } from '@/mocks/fertilizers';
import type { FertilizerCalculationRequest, FertilizerRecommendation, FertilizerRuleSet } from '@/types';
import { createId, simulateNetwork } from '@/utils/async';
import { calculateRecommendation, isValidRecommendation } from '@/utils/fertilizerCalculator';
import { arrayOf, isFertilizerRecommendation } from '@/utils/guards';
import { readJSON, StorageKeys, writeJSON } from '@/utils/storage';

import { ApiError } from './apiError';
import { httpRequest } from './httpClient';

export interface FertilizerService {
  calculateFertilizer(request: FertilizerCalculationRequest): Promise<FertilizerRecommendation>;
  getRecommendations(farmerId: string): Promise<FertilizerRecommendation[]>;
  getRecommendationById(farmerId: string, id: string): Promise<FertilizerRecommendation>;
}

const isRecommendationList = arrayOf(isFertilizerRecommendation);
const MAX_STORED_CALCULATIONS = 50;

async function readSaved(farmerId: string): Promise<FertilizerRecommendation[]> {
  return (await readJSON(StorageKeys.fertilizerHistory(farmerId), isRecommendationList)) ?? [];
}

async function saveRecommendation(recommendation: FertilizerRecommendation): Promise<void> {
  const saved = await readSaved(recommendation.farmerId);
  const next = [recommendation, ...saved.filter((r) => r.id !== recommendation.id)];
  await writeJSON(
    StorageKeys.fertilizerHistory(recommendation.farmerId),
    next.slice(0, MAX_STORED_CALCULATIONS),
  );
}

export class MockFertilizerService implements FertilizerService {
  constructor(private readonly ruleSet: FertilizerRuleSet = DEMO_FERTILIZER_RULE_SET) {}

  async calculateFertilizer(request: FertilizerCalculationRequest): Promise<FertilizerRecommendation> {
    await simulateNetwork();
    const calculated = calculateRecommendation(request, this.ruleSet);
    if (!isValidRecommendation(calculated)) throw new ApiError('validation');

    const recommendation: FertilizerRecommendation = {
      ...calculated,
      id: createId('fert'),
      farmerId: request.farmerId,
      createdAt: new Date().toISOString(),
    };
    await saveRecommendation(recommendation);
    return recommendation;
  }

  async getRecommendations(farmerId: string): Promise<FertilizerRecommendation[]> {
    await simulateNetwork(0.4);
    return readSaved(farmerId);
  }

  async getRecommendationById(farmerId: string, id: string): Promise<FertilizerRecommendation> {
    await simulateNetwork(0.3);
    const found = (await readSaved(farmerId)).find((r) => r.id === id);
    if (!found) throw new ApiError('notFound');
    return found;
  }
}

export class ApiFertilizerService implements FertilizerService {
  async calculateFertilizer(request: FertilizerCalculationRequest): Promise<FertilizerRecommendation> {
    const result = await httpRequest<FertilizerRecommendation>(API_ENDPOINTS.fertilizerCalculate, {
      method: 'POST',
      body: request,
    });
    if (!isFertilizerRecommendation(result) || !isValidRecommendation(result)) {
      throw new ApiError('validation');
    }
    await saveRecommendation(result);
    return result;
  }

  async getRecommendations(farmerId: string): Promise<FertilizerRecommendation[]> {
    try {
      return await httpRequest<FertilizerRecommendation[]>(
        API_ENDPOINTS.fertilizerRecommendations(farmerId),
      );
    } catch (error) {
      const cached = await readSaved(farmerId);
      if (cached.length > 0) return cached;
      throw error;
    }
  }

  async getRecommendationById(farmerId: string, id: string): Promise<FertilizerRecommendation> {
    const cached = (await readSaved(farmerId)).find((r) => r.id === id);
    if (cached) return cached;
    return httpRequest<FertilizerRecommendation>(API_ENDPOINTS.fertilizerRecommendation(id));
  }
}

export const fertilizerApi: FertilizerService = appConfig.useMockApi
  ? new MockFertilizerService()
  : new ApiFertilizerService();

// The live calculator is independent of the authentication mock switch.
// Farmer identity stays on the device; the calculation endpoint is stateless.
export async function calculatePublishedFertilizer(
  request: PublishedPlanRequest, farmerId: string, stage: GrowthStage, signal?: AbortSignal,
): Promise<FertilizerRecommendation> {
  const plan = await requestPublishedPlan(request, signal);
  const result: FertilizerRecommendation = {
    id: createId('fert'), farmerId, createdAt: new Date().toISOString(),
    area: plan.area, unit: plan.unit === 'acre' ? 'acres' : 'hectares',
    areaInHectares: plan.areaInHectares, stage,
    items: plan.totals.map(({ type, quantityKg }) => ({ type, quantityKg })),
    advice: [], notes: [], ruleSetId: plan.source.datasetVersion,
    ruleSetName: 'RRDI published whole-crop schedule', isOfficial: true, publishedPlan: plan,
  };
  // Existing per-farmer local history retains the full plan, including source and dates.
  await saveRecommendation(result);
  return result;
}