import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { authApi } from '@/services/authApi';
import { farmerApi } from '@/services/farmerApi';
import type { AuthUser, FarmerProfile, FarmerProfileUpdate, LoginRequest, RegisterRequest } from '@/types';
import { removeItem, StorageKeys } from '@/utils/storage';

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

interface SessionContextValue {
  status: SessionStatus;
  user: AuthUser | null;
  profile: FarmerProfile | null;
  login: (request: LoginRequest, keepSignedIn?: boolean) => Promise<FarmerProfile>;
  register: (request: RegisterRequest) => Promise<FarmerProfile>;
  logout: () => Promise<void>;
  updateProfile: (changes: FarmerProfileUpdate) => Promise<FarmerProfile>;
  refreshProfile: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await authApi.getCurrentUser();
        if (!current) {
          if (active) setStatus('signedOut');
          return;
        }
        const loaded = await farmerApi.getFarmerProfile(current.id).catch(() => null);
        if (!active) return;
        setUser(current);
        setProfile(loaded);
        setStatus('signedIn');
      } catch {
        if (active) setStatus('signedOut');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (request: LoginRequest, keepSignedIn = true) => {
    const result = await authApi.login(request);
    if (!keepSignedIn) await removeItem(StorageKeys.session);
    setUser(result.session.user);
    setProfile(result.profile);
    setStatus('signedIn');
    return result.profile;
  }, []);

  const register = useCallback(async (request: RegisterRequest) => {
    const result = await authApi.register(request);
    setUser(result.session.user);
    setProfile(result.profile);
    setStatus('signedIn');
    return result.profile;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setProfile(null);
    setStatus('signedOut');
  }, []);

  const updateProfile = useCallback(
    async (changes: FarmerProfileUpdate) => {
      if (!user) throw new Error('Not signed in');
      const updated = await farmerApi.updateFarmerProfile({ farmerId: user.id, changes });
      setProfile(updated);
      return updated;
    },
    [user],
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    setProfile(await farmerApi.getFarmerProfile(user.id));
  }, [user]);

  const value = useMemo(
    () => ({ status, user, profile, login, register, logout, updateProfile, refreshProfile }),
    [status, user, profile, login, register, logout, updateProfile, refreshProfile],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}

export function useSignedInUser(): AuthUser {
  const { user } = useSession();
  if (!user) throw new Error('useSignedInUser used while signed out');
  return user;
}
