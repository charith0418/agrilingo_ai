import { SEED_PROFILES, SEED_USERS, type MockUserRecord } from '@/mocks/farmers';
import type { FarmerProfile } from '@/types';
import { arrayOf, isFarmerProfile, isRecord, recordOf } from '@/utils/guards';
import { readJSON, StorageKeys, writeJSON } from '@/utils/storage';

const isMockUser = (value: unknown): value is MockUserRecord =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.fullName === 'string' &&
  typeof value.contact === 'string' &&
  typeof value.password === 'string';

const isMockUserList = arrayOf(isMockUser);
const isProfileMap = recordOf(isFarmerProfile);

export async function getStoredUsers(): Promise<MockUserRecord[]> {
  return (await readJSON(StorageKeys.mockUsers, isMockUserList)) ?? [];
}

export async function getAllUsers(): Promise<MockUserRecord[]> {
  const stored = await getStoredUsers();
  const storedIds = new Set(stored.map((u) => u.id));
  return [...SEED_USERS.filter((u) => !storedIds.has(u.id)), ...stored];
}

export async function saveUser(user: MockUserRecord): Promise<void> {
  const stored = await getStoredUsers();
  const next = [...stored.filter((u) => u.id !== user.id), user];
  await writeJSON(StorageKeys.mockUsers, next);
}

export async function getProfile(farmerId: string): Promise<FarmerProfile | null> {
  const stored = await readJSON(StorageKeys.farmerProfiles, isProfileMap);
  return stored?.[farmerId] ?? SEED_PROFILES[farmerId] ?? null;
}

export async function saveProfile(profile: FarmerProfile): Promise<void> {
  const stored = (await readJSON(StorageKeys.farmerProfiles, isProfileMap)) ?? {};
  await writeJSON(StorageKeys.farmerProfiles, { ...stored, [profile.id]: profile });
}
