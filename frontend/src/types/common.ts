export type Language = 'en' | 'si' | 'ta';

export const LANGUAGES: readonly Language[] = ['en', 'si', 'ta'];

export type LocalizedText = Record<Language, string>;

export type AreaUnit = 'acres' | 'hectares';

export const AREA_UNITS: readonly AreaUnit[] = ['acres', 'hectares'];

export type ISODateString = string;
