import { appConfig } from '@/constants/config';
import type { PublishedFertilizerPlan, PublishedPlanRequest, PublishedFertilizerQuantity } from '@/types/fertilizer';

export class FertilizerPlanError extends Error {
  constructor(public readonly code: 'config' | 'network' | 'timeout' | 'cancelled' | 'unsupported' | 'validation' | 'invalid' | 'server') {
    super(code);
    this.name = 'FertilizerPlanError';
  }
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const types = ['urea', 'tsp', 'mop', 'zincSulphate'];
const isDate = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const value = new Date(v + 'T00:00:00Z');
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === v;
};
const dayAfter = (start: string, days: number) => {
  const d = new Date(start + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
function quantity(v: unknown): v is PublishedFertilizerQuantity {
  return record(v) && typeof v.type === 'string' && types.includes(v.type)
    && finite(v.rateKgPerHectare) && v.rateKgPerHectare > 0 && v.rateKgPerHectare <= 10000
    && finite(v.quantityKg) && v.quantityKg >= 0;
}
function quantities(v: unknown, hectares: number): v is PublishedFertilizerQuantity[] {
  return Array.isArray(v) && v.length > 0 && v.every(quantity)
    && new Set(v.map(i => i.type)).size === v.length
    && v.every(i => Math.abs(i.quantityKg - i.rateKgPerHectare * hectares) <= 0.0011);
}
export function isPublishedPlan(value: unknown): value is PublishedFertilizerPlan {
  if (!record(value) || value.basis !== 'generalPublishedSchedule' || !finite(value.area) || value.area <= 0
    || !finite(value.areaInHectares) || value.areaInHectares <= 0
    || (value.unit !== 'acre' && value.unit !== 'hectare')
    || (value.zone !== 'dryIntermediate' && value.zone !== 'wet')
    || (value.irrigation !== 'irrigated' && value.irrigation !== 'rainfed')
    || (value.maturityMonths !== 3 && value.maturityMonths !== 3.5 && value.maturityMonths !== 4)
    || (value.plantingDate !== null && !isDate(value.plantingDate))) return false;
  const hectares = value.area * (value.unit === 'acre' ? 0.40468564224 : 1);
  if (Math.abs(hectares - value.areaInHectares) > 0.000001 || !quantities(value.totals, hectares)
    || !Array.isArray(value.schedule) || value.schedule.length !== 5
    || !record(value.source) || !text(value.source.publisher) || !text(value.source.datasetVersion)
    || !isDate(value.source.retrievedOn) || typeof value.source.url !== 'string'
    || !/^https:\/\/doa\.gov\.lk\/rrdi_fertilizerrecomendation_(irrigated|rainfed)_(izdz|wz)\/$/.test(value.source.url)
    || !Array.isArray(value.guidance) || value.guidance.length === 0 || !value.guidance.every(text)) return false;
  const expectedUrl = 'https://doa.gov.lk/rrdi_fertilizerrecomendation_' + value.irrigation + '_' + (value.zone === 'wet' ? 'wz' : 'izdz') + '/';
  if (value.source.url !== expectedUrl) return false;
  const weeks = value.maturityMonths === 3 ? [0, 2, 4, 6, 7] : value.maturityMonths === 3.5 ? [0, 2, 4, 6, 8] : [0, 2, 4, 7, 9];
  const sums: Record<string, number> = {};
  const start = value.plantingDate;
  for (let i = 0; i < weeks.length; i++) {
    const row: unknown = value.schedule[i];
    if (!record(row) || row.week !== weeks[i] || row.daysAfterEstablishment !== weeks[i] * 7
      || row.plannedDate !== (start === null ? null : dayAfter(start, weeks[i] * 7))
      || !quantities(row.items, hectares)) return false;
    for (const item of row.items) sums[item.type] = (sums[item.type] || 0) + item.rateKgPerHectare;
  }
  return Object.keys(sums).length === value.totals.length
    && value.totals.every(i => Math.abs((sums[i.type] ?? 0) - i.rateKgPerHectare) < 0.000001);
}

export async function requestPublishedPlan(body: PublishedPlanRequest, signal?: AbortSignal): Promise<PublishedFertilizerPlan> {
  const base = appConfig.detectionApiBaseUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+$/.test(base)) throw new FertilizerPlanError('config');
  if (signal?.aborted) throw new FertilizerPlanError('cancelled');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel);
  let timeout = false;
  const timer = setTimeout(() => { timeout = true; controller.abort(); }, 30000);
  try {
    const response = await fetch(base + '/api/fertilizer/calculate', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (__DEV__) console.log('[Fertilizer] HTTP:', response.status);
    if (response.status === 422) {
      const error: unknown = await response.json().catch(() => null);
      const code = record(error) && record(error.detail) ? error.detail.code : undefined;
      throw new FertilizerPlanError(
        code === 'sourceMissingAgeGroup' || code === 'sourceInconsistentZincSchedule' || code === 'profileUnavailable'
          ? 'unsupported' : 'validation',
      );
    }
    if (!response.ok) throw new FertilizerPlanError('server');
    const value: unknown = await response.json().catch(() => null);
    if (signal?.aborted) throw new FertilizerPlanError('cancelled');
    if (timeout) throw new FertilizerPlanError('timeout');
    if (!isPublishedPlan(value) || value.area !== body.area || value.unit !== body.unit
      || value.zone !== body.zone || value.irrigation !== body.irrigation
      || value.maturityMonths !== body.maturityMonths || value.plantingDate !== body.plantingDate) {
      throw new FertilizerPlanError('invalid');
    }
    return value;
  } catch (error) {
    if (signal?.aborted) throw new FertilizerPlanError('cancelled');
    if (timeout) throw new FertilizerPlanError('timeout');
    if (error instanceof FertilizerPlanError) throw error;
    throw new FertilizerPlanError('network');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}