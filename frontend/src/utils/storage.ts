import AsyncStorage from '@react-native-async-storage/async-storage';

export const StorageKeys = {
  session: 'agrilingo:auth:session',
  language: 'agrilingo:settings:language',
  mockUsers: 'agrilingo:mock:users',
  farmerProfiles: 'agrilingo:farmer:profiles',
  registrationDraft: 'agrilingo:registration:draft',
  chat: (farmerId: string) => `agrilingo:chat:${farmerId}`,
  fertilizerHistory: (farmerId: string) => `agrilingo:fertilizer:${farmerId}`,
} as const;

export type TypeGuard<T> = (value: unknown) => value is T;

export async function readJSON<T>(key: string, guard: TypeGuard<T>): Promise<T | null> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(key);
  } catch (error) {
    console.warn(`[storage] Failed to read "${key}"`, error);
    return null;
  }
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  if (parsed !== undefined && guard(parsed)) return parsed;
  console.warn(`[storage] Discarding corrupted value for "${key}"`);
  await removeItem(key);
  return null;
}

export async function writeJSON<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.warn(`[storage] Failed to remove "${key}"`, error);
  }
}
