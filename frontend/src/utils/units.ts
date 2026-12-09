import type { AreaUnit } from '@/types';

export const HECTARES_PER_ACRE = 0.404686;

export function toHectares(value: number, unit: AreaUnit): number {
  return unit === 'hectares' ? value : value * HECTARES_PER_ACRE;
}

export function convertArea(value: number, from: AreaUnit, to: AreaUnit): number {
  if (from === to) return value;
  return to === 'hectares' ? value * HECTARES_PER_ACRE : value / HECTARES_PER_ACRE;
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function parseDecimal(input: string): number {
  const normalised = input.trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(normalised)) return Number.NaN;
  return Number(normalised);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  return String(roundTo(value, maxDecimals));
}
