import AsyncStorage from '@react-native-async-storage/async-storage';

// Local frontend simulation only. No official application, assignment or approval.
export type PreviewAreaUnit = 'acres' | 'hectares';
export type PreviewAreaSource = 'manual' | 'map' | 'gps';

export type DemoInspectionRequest = {
  reference: string;
  createdAt: string;
  status: 'awaitingInspection';
};

export type RegistrationPreview = {
  schema: 1;
  preparedAt: string;
  estimatedArea: number | null;
  unit: PreviewAreaUnit;
  source?: PreviewAreaSource;
  demoRequest?: DemoInspectionRequest;
};

const writes = new Set<string>();
function key(farmerId: string) {
  if (!farmerId.trim()) throw new Error('Account required');
  return 'agrilingo:government-registration-preview:v1:' + encodeURIComponent(farmerId);
}
function validDate(v: unknown): v is string {
  return typeof v === 'string' && Number.isFinite(Date.parse(v));
}
function isDemoRequest(v: unknown): v is DemoInspectionRequest {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return typeof r.reference === 'string' && /^DEMO-[0-9A-Z]+$/.test(r.reference) &&
    validDate(r.createdAt) && r.status === 'awaitingInspection';
}
function isPreview(input: unknown): input is RegistrationPreview {
  if (typeof input !== 'object' || input === null) return false;
  const v = input as Record<string, unknown>;
  return v.schema === 1 && validDate(v.preparedAt) &&
    (v.unit === 'acres' || v.unit === 'hectares') &&
    (v.source === undefined || v.source === 'manual' || v.source === 'map' || v.source === 'gps') &&
    (v.estimatedArea === null ||
      (typeof v.estimatedArea === 'number' && Number.isFinite(v.estimatedArea) && v.estimatedArea > 0)) &&
    (v.demoRequest === undefined || (v.estimatedArea !== null && isDemoRequest(v.demoRequest)));
}

export async function getRegistrationPreview(farmerId: string): Promise<RegistrationPreview | null> {
  const raw = await AsyncStorage.getItem(key(farmerId));
  if (raw === null) return null;
  const parsed: unknown = JSON.parse(raw);
  if (!isPreview(parsed)) throw new Error('Invalid local registration preview');
  return {
    schema: 1, preparedAt: parsed.preparedAt, estimatedArea: parsed.estimatedArea,
    unit: parsed.unit, source: parsed.source ?? 'manual',
    ...(parsed.demoRequest ? { demoRequest: {
      reference: parsed.demoRequest.reference,
      createdAt: parsed.demoRequest.createdAt,
      status: 'awaitingInspection' as const,
    } } : {}),
  };
}

async function storePreview(
  farmerId: string,
  estimatedArea: number | null,
  unit: PreviewAreaUnit,
  source: PreviewAreaSource,
  submit: boolean,
): Promise<'saved' | 'existing-request'> {
  const storageKey = key(farmerId);
  if (writes.has(storageKey)) throw new Error('Request already in progress');
  writes.add(storageKey);
  try {
    const previous = await getRegistrationPreview(farmerId);
    // Never silently overwrite a pending demo request with a different estimate.
    if (previous?.demoRequest) return 'existing-request';
    const now = new Date().toISOString();
    const value: RegistrationPreview = {
      schema: 1, preparedAt: now, estimatedArea, unit, source,
      ...(submit ? { demoRequest: {
        reference: 'DEMO-' + Date.now().toString(36).toUpperCase(),
        createdAt: now,
        status: 'awaitingInspection' as const,
      } } : {}),
    };
    if (!isPreview(value)) throw new Error('Invalid preview');
    // Keep only the local summary. No names, contacts, GPS, field photos or addresses.
    await AsyncStorage.setItem(storageKey, JSON.stringify(value));
    return 'saved';
  } finally {
    writes.delete(storageKey);
  }
}

export async function saveRegistrationPreview(
  farmerId: string,
  estimatedArea: number | null,
  unit: PreviewAreaUnit,
  source: PreviewAreaSource = 'manual',
): Promise<'saved' | 'existing-request'> {
  return storePreview(farmerId, estimatedArea, unit, source, false);
}

export async function submitDemoInspectionRequest(
  farmerId: string,
  estimatedArea: number,
  unit: PreviewAreaUnit,
  source: PreviewAreaSource = 'manual',
): Promise<'saved' | 'existing-request'> {
  if (!Number.isFinite(estimatedArea) || estimatedArea <= 0) throw new Error('Valid area required');
  return storePreview(farmerId, estimatedArea, unit, source, true);
}

export async function clearRegistrationPreview(farmerId: string): Promise<void> {
  const storageKey = key(farmerId);
  if (writes.has(storageKey)) throw new Error('Request already in progress');
  writes.add(storageKey);
  try {
    await AsyncStorage.removeItem(storageKey);
  } finally {
    writes.delete(storageKey);
  }
}
