import { DISTRICTS } from '@/constants/districts';
import { MAX_AREA_HECTARES, PADDY_VARIETIES } from '@/constants/paddyVarieties';
import type { TranslationKey, TranslationParams } from '@/i18n';
import type { AccountDetails, AreaUnit, FarmerDetails, FarmerProfileUpdate, LoginRequest } from '@/types';
import { GROWTH_STAGES } from '@/types';

import { convertArea, formatNumber, parseDecimal } from './units';

export interface FieldError {
  key: TranslationKey;
  params?: TranslationParams;
  translatedParams?: Record<string, TranslationKey>;
}

export type FieldErrors<T> = Partial<Record<keyof T, FieldError>>;

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SL_MOBILE_PATTERN = /^(?:\+94|0094|94|0)?7\d{8}$/;

export function normalizeContact(contact: string): string {
  const trimmed = contact.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const digits = trimmed.replace(/[\s-]/g, '');
  return SL_MOBILE_PATTERN.test(digits) ? `0${digits.slice(-9)}` : digits;
}

export function validateContact(contact: string): FieldError | undefined {
  const trimmed = contact.trim();
  if (!trimmed) return { key: 'validation.required' };
  const isEmail = EMAIL_PATTERN.test(trimmed);
  const isPhone = SL_MOBILE_PATTERN.test(trimmed.replace(/[\s-]/g, ''));
  return isEmail || isPhone ? undefined : { key: 'validation.contactInvalid' };
}

export function validatePassword(password: string): FieldError | undefined {
  if (!password) return { key: 'validation.required' };
  if (password.length < 8) return { key: 'validation.passwordShort' };
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return { key: 'validation.passwordWeak' };
  return undefined;
}

export function validateFullName(name: string): FieldError | undefined {
  const trimmed = name.trim();
  if (!trimmed) return { key: 'validation.required' };
  if (trimmed.length < 3) return { key: 'validation.fullNameShort' };
  return undefined;
}

export function validateArea(
  input: string,
  unit: AreaUnit,
): { value?: number; error?: FieldError } {
  if (!input.trim()) return { error: { key: 'validation.required' } };
  const value = parseDecimal(input);
  if (Number.isNaN(value)) return { error: { key: 'validation.areaInvalid' } };
  if (value <= 0) return { error: { key: 'validation.areaPositive' } };
  const max = convertArea(MAX_AREA_HECTARES, 'hectares', unit);
  if (value > max) {
    return {
      error: {
        key: 'validation.areaTooLarge',
        params: { max: formatNumber(max, 0) },
        translatedParams: { unit: `units.${unit}` },
      },
    };
  }
  return { value };
}

export function validateLogin(values: LoginRequest): FieldErrors<LoginRequest> {
  return {
    contact: validateContact(values.contact),
    password: values.password ? undefined : { key: 'validation.required' },
  };
}

export function validateAccount(values: AccountDetails): FieldErrors<AccountDetails> {
  return {
    fullName: validateFullName(values.fullName),
    contact: validateContact(values.contact),
    password: validatePassword(values.password),
    confirmPassword: !values.confirmPassword
      ? { key: 'validation.required' }
      : values.confirmPassword !== values.password
        ? { key: 'validation.passwordMismatch' }
        : undefined,
  };
}

export type FarmerDetailsForm = Omit<FarmerDetails, 'cultivationArea'> & { cultivationArea: string };

export function validateFarmerDetails(
  values: FarmerDetailsForm,
): { errors: FieldErrors<FarmerDetailsForm>; parsed?: FarmerDetails } {
  const area = validateArea(values.cultivationArea, values.areaUnit);
  const errors: FieldErrors<FarmerDetailsForm> = {
    location: values.location.trim().length < 2 ? { key: 'validation.locationShort' } : undefined,
    district: DISTRICTS.some((d) => d.code === values.district)
      ? undefined
      : { key: 'validation.selectDistrict' },
    paddyVariety: PADDY_VARIETIES.includes(values.paddyVariety)
      ? undefined
      : { key: 'validation.selectVariety' },
    cultivationArea: area.error,
  };
  if (hasErrors(errors) || area.value === undefined) return { errors };
  return {
    errors,
    parsed: { ...values, location: values.location.trim(), cultivationArea: area.value },
  };
}

export type ProfileForm = Omit<FarmerProfileUpdate, 'cultivationArea'> & { cultivationArea: string };

export function validateProfile(
  values: ProfileForm,
): { errors: FieldErrors<ProfileForm>; parsed?: FarmerProfileUpdate } {
  const { fullName, ...details } = values;
  const detailResult = validateFarmerDetails(details);
  const errors: FieldErrors<ProfileForm> = {
    ...detailResult.errors,
    fullName: validateFullName(fullName),
  };
  if (hasErrors(errors) || !detailResult.parsed) return { errors };
  return { errors, parsed: { ...detailResult.parsed, fullName: fullName.trim() } };
}

export function isGrowthStage(value: string): value is (typeof GROWTH_STAGES)[number] {
  return (GROWTH_STAGES as readonly string[]).includes(value);
}

export const MAX_CHAT_MESSAGE_LENGTH = 1000;
