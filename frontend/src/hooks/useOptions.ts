import { useMemo } from 'react';

import type { SelectOption } from '@/components/common/SelectField';
import { DISTRICTS } from '@/constants/districts';
import { PADDY_VARIETIES } from '@/constants/paddyVarieties';
import { useTranslation } from '@/context/LanguageContext';
import type { AreaUnit, CultivationSeason, GrowthStage, IrrigationType } from '@/types';
import { AREA_UNITS, GROWTH_STAGES } from '@/types';

export function useFormOptions() {
  const { t, language } = useTranslation();

  return useMemo(() => {
    const districts: SelectOption<string>[] = DISTRICTS.map((d) => ({ value: d.code, label: d.name[language] })).sort(
      (a, b) => a.label.localeCompare(b.label, language),
    );
    const varieties: SelectOption<string>[] = PADDY_VARIETIES.map((v) => ({ value: v, label: v }));
    const units: SelectOption<AreaUnit>[] = AREA_UNITS.map((u) => ({ value: u, label: t(`units.${u}`) }));
    const stages: SelectOption<GrowthStage>[] = GROWTH_STAGES.map((s) => ({
      value: s,
      label: t(`fertilizer.stages.${s}`),
    }));
    const seasons: SelectOption<CultivationSeason>[] = (['maha', 'yala'] as const).map((s) => ({
      value: s,
      label: t(`seasons.${s}`),
    }));
    const irrigation: SelectOption<IrrigationType>[] = (['irrigated', 'rainfed'] as const).map((i) => ({
      value: i,
      label: t(`irrigation.${i}`),
    }));
    return { districts, varieties, units, stages, seasons, irrigation };
  }, [t, language]);
}
