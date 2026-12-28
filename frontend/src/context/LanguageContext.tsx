import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_LANGUAGE, translate, type TranslateFn, type TranslationKey } from '@/i18n';
import { toApiError } from '@/services/apiError';
import type { Language } from '@/types';
import { isLanguage } from '@/utils/guards';
import { readJSON, StorageKeys, writeJSON } from '@/utils/storage';
import type { FieldError } from '@/utils/validation';

interface LanguageContextValue {
  language: Language;
  isReady: boolean;
  setLanguage: (language: Language) => void;
  t: TranslateFn;
  tError: (error: FieldError | undefined) => string | undefined;
  tApiError: (error: unknown) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    readJSON(StorageKeys.language, isLanguage)
      .then((stored) => {
        if (active && stored) setLanguageState(stored);
      })
      .finally(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    writeJSON(StorageKeys.language, next).catch((error) =>
      console.warn('[language] Failed to persist language', error),
    );
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const t: TranslateFn = (key, params) => translate(language, key, params);
    return {
      language,
      isReady,
      setLanguage,
      t,
      tError: (error) => {
        if (!error) return undefined;
        const extra: Record<string, string> = {};
        for (const [name, key] of Object.entries(error.translatedParams ?? {})) {
          extra[name] = t(key);
        }
        return t(error.key, { ...error.params, ...extra });
      },
      tApiError: (error) => t(`errors.${toApiError(error).code}` as TranslationKey),
    };
  }, [language, isReady, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useTranslation must be used inside LanguageProvider');
  return context;
}
