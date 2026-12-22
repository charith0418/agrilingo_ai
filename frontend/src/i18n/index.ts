import type { Language } from '@/types';

import en from './en';
import si from './si';
import ta from './ta';
import type { TranslationKey, TranslationParams, Translations } from './types';

export type { TranslateFn, TranslationKey, TranslationParams, Translations } from './types';

export const DEFAULT_LANGUAGE: Language = 'en';

const dictionaries: Record<Language, Translations> = { en, si, ta };

function lookup(dictionary: Translations, key: string): string | undefined {
  let node: unknown = dictionary;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function translate(
  language: Language,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const template = lookup(dictionaries[language], key) ?? lookup(en, key) ?? key;
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
