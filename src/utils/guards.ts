import type {
  AuthSession,
  ChatMessage,
  FarmerProfile,
  FertilizerRecommendation,
  Language,
} from '@/types';
import { AREA_UNITS, GROWTH_STAGES, LANGUAGES } from '@/types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function isLanguage(value: unknown): value is Language {
  return isString(value) && (LANGUAGES as readonly string[]).includes(value);
}

export function arrayOf<T>(guard: (v: unknown) => v is T) {
  return (value: unknown): value is T[] => Array.isArray(value) && value.every(guard);
}

export function recordOf<T>(guard: (v: unknown) => v is T) {
  return (value: unknown): value is Record<string, T> =>
    isRecord(value) && Object.values(value).every(guard);
}

export function isAuthSession(value: unknown): value is AuthSession {
  return (
    isRecord(value) &&
    isString(value.token) &&
    isRecord(value.user) &&
    isString(value.user.id) &&
    isString(value.user.fullName) &&
    isString(value.user.contact)
  );
}

export function isFarmerProfile(value: unknown): value is FarmerProfile {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.fullName) &&
    isString(value.contact) &&
    isString(value.location) &&
    isString(value.district) &&
    isFiniteNumber(value.cultivationArea) &&
    isString(value.areaUnit) &&
    (AREA_UNITS as readonly string[]).includes(value.areaUnit) &&
    isString(value.paddyVariety) &&
    (value.season === 'maha' || value.season === 'yala') &&
    (value.irrigation === 'irrigated' || value.irrigation === 'rainfed') &&
    (value.status === 'registered' || value.status === 'pending') &&
    isString(value.memberSince)
  );
}

export function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isRecord(value) &&
    isString(value.id) &&
    (value.role === 'user' || value.role === 'assistant') &&
    isString(value.text) &&
    isLanguage(value.language) &&
    isString(value.createdAt) &&
    (value.status === 'sent' || value.status === 'sending' || value.status === 'failed')
  );
}

export function isFertilizerRecommendation(value: unknown): value is FertilizerRecommendation {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.farmerId) &&
    isString(value.createdAt) &&
    isFiniteNumber(value.area) &&
    isFiniteNumber(value.areaInHectares) &&
    isString(value.unit) &&
    (AREA_UNITS as readonly string[]).includes(value.unit) &&
    isString(value.stage) &&
    (GROWTH_STAGES as readonly string[]).includes(value.stage) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) => isRecord(item) && isString(item.type) && isFiniteNumber(item.quantityKg),
    ) &&
    Array.isArray(value.advice) &&
    Array.isArray(value.notes) &&
    isString(value.ruleSetId) &&
    isString(value.ruleSetName) &&
    typeof value.isOfficial === 'boolean'
  );
}
