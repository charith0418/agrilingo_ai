import { API_ENDPOINTS, appConfig } from '@/constants/config';
import type { AuthResult, AuthSession, AuthUser, FarmerProfile, LoginRequest, RegisterRequest } from '@/types';
import { createId, simulateNetwork } from '@/utils/async';
import { isAuthSession } from '@/utils/guards';
import { readJSON, removeItem, StorageKeys, writeJSON } from '@/utils/storage';
import { normalizeContact } from '@/utils/validation';

import { ApiError } from './apiError';
import { httpRequest, setAuthToken } from './httpClient';
import { getAllUsers, getProfile, saveProfile, saveUser } from './mockDatabase';

export interface AuthService {
  login(request: LoginRequest): Promise<AuthResult>;
  register(request: RegisterRequest): Promise<AuthResult>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<AuthUser | null>;
}

async function persistSession(session: AuthSession): Promise<void> {
  setAuthToken(session.token);
  await writeJSON(StorageKeys.session, session);
}

async function clearSession(): Promise<void> {
  setAuthToken(null);
  await removeItem(StorageKeys.session);
}

class MockAuthService implements AuthService {
  async login({ contact, password }: LoginRequest): Promise<AuthResult> {
    await simulateNetwork();
    const normalized = normalizeContact(contact);
    const users = await getAllUsers();
    const user = users.find((u) => normalizeContact(u.contact) === normalized);
    if (!user || user.password !== password) throw new ApiError('invalidCredentials');

    const profile = await getProfile(user.id);
    if (!profile) throw new ApiError('notFound');

    const session: AuthSession = {
      token: `mock-token-${user.id}`,
      user: { id: user.id, fullName: profile.fullName, contact: user.contact },
    };
    await persistSession(session);
    return { session, profile };
  }

  async register({ account, farmer }: RegisterRequest): Promise<AuthResult> {
    await simulateNetwork(1.5);
    const contact = normalizeContact(account.contact);
    const users = await getAllUsers();
    if (users.some((u) => normalizeContact(u.contact) === contact)) {
      throw new ApiError('accountExists');
    }

    const id = createId('farmer');
    const fullName = account.fullName.trim();
    await saveUser({ id, fullName, contact, password: account.password });

    const profile: FarmerProfile = {
      id,
      fullName,
      contact,
      ...farmer,
      status: 'registered',
      memberSince: new Date().toISOString(),
    };
    await saveProfile(profile);

    const session: AuthSession = { token: `mock-token-${id}`, user: { id, fullName, contact } };
    await persistSession(session);
    return { session, profile };
  }

  async logout(): Promise<void> {
    await clearSession();
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const session = await readJSON(StorageKeys.session, isAuthSession);
    if (!session) return null;
    const profile = await getProfile(session.user.id);
    if (!profile) {
      await clearSession();
      return null;
    }
    setAuthToken(session.token);
    return session.user;
  }
}

class ApiAuthService implements AuthService {
  async login(request: LoginRequest): Promise<AuthResult> {
    const result = await httpRequest<AuthResult>(API_ENDPOINTS.login, {
      method: 'POST',
      body: { ...request, contact: normalizeContact(request.contact) },
      anonymous: true,
    });
    await persistSession(result.session);
    return result;
  }

  async register(request: RegisterRequest): Promise<AuthResult> {
    const result = await httpRequest<AuthResult>(API_ENDPOINTS.register, {
      method: 'POST',
      body: request,
      anonymous: true,
    });
    await persistSession(result.session);
    return result;
  }

  async logout(): Promise<void> {
    try {
      await httpRequest<void>(API_ENDPOINTS.logout, { method: 'POST' });
    } finally {
      await clearSession();
    }
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const session = await readJSON(StorageKeys.session, isAuthSession);
    if (!session) return null;
    setAuthToken(session.token);
    try {
      return await httpRequest<AuthUser>(API_ENDPOINTS.currentUser);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthorized') {
        await clearSession();
        return null;
      }
      return session.user;
    }
  }
}

export const authApi: AuthService = appConfig.useMockApi ? new MockAuthService() : new ApiAuthService();
