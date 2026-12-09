import { useCallback, useEffect, useRef, useState } from 'react';

import type { AccountDetails, AreaUnit, CultivationSeason, IrrigationType } from '@/types';
import { isRecord } from '@/utils/guards';
import { readJSON, removeItem, StorageKeys, writeJSON } from '@/utils/storage';
import type { FarmerDetailsForm } from '@/utils/validation';

export interface RegistrationDraft {
  account: Pick<AccountDetails, 'fullName' | 'contact'>;
  farmer: FarmerDetailsForm;
}

export const EMPTY_FARMER_FORM: FarmerDetailsForm = {
  location: '',
  district: '',
  cultivationArea: '',
  areaUnit: 'acres' as AreaUnit,
  paddyVariety: '',
  season: 'maha' as CultivationSeason,
  irrigation: 'irrigated' as IrrigationType,
};

function isDraft(value: unknown): value is RegistrationDraft {
  if (!isRecord(value) || !isRecord(value.account) || !isRecord(value.farmer)) return false;
  const { account, farmer } = value;
  return (
    typeof account.fullName === 'string' &&
    typeof account.contact === 'string' &&
    ['location', 'district', 'cultivationArea', 'paddyVariety'].every((k) => typeof farmer[k] === 'string') &&
    (farmer.areaUnit === 'acres' || farmer.areaUnit === 'hectares') &&
    (farmer.season === 'maha' || farmer.season === 'yala') &&
    (farmer.irrigation === 'irrigated' || farmer.irrigation === 'rainfed')
  );
}

export function useRegistrationDraft() {
  const [draft, setDraft] = useState<RegistrationDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    readJSON(StorageKeys.registrationDraft, isDraft)
      .then(setDraft)
      .finally(() => setLoaded(true));
    return () => clearTimeout(timer.current);
  }, []);

  const save = useCallback((next: RegistrationDraft) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      writeJSON(StorageKeys.registrationDraft, next).catch(() => undefined);
    }, 400);
  }, []);

  const clear = useCallback(async () => {
    clearTimeout(timer.current);
    await removeItem(StorageKeys.registrationDraft);
  }, []);

  return { draft, loaded, save, clear };
}
