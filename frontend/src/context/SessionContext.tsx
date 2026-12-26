import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { authApi } from '@/services/authApi';

import { farmerApi } from '@/services/farmerApi';


import type {
  AuthUser,
  FarmerProfile,
  FarmerProfileUpdate,
  LoginRequest,
  RegisterRequest,
} from '@/types';

import {
  removeItem,
  StorageKeys,
} from '@/utils/storage';

// ==========================================
// SESSION TYPES
// ==========================================

type SessionStatus =
  | 'loading'
  | 'signedOut'
  | 'signedIn';

interface SessionContextValue {

  status: SessionStatus;

  user: AuthUser | null;

  profile: FarmerProfile | null;

  login: (
    request: LoginRequest,
    keepSignedIn?: boolean,
  ) => Promise<FarmerProfile>;

  register: (
    request: RegisterRequest,
  ) => Promise<FarmerProfile>;

  logout: () => Promise<void>;

  updateProfile: (
    changes: FarmerProfileUpdate,
  ) => Promise<FarmerProfile>;

  refreshProfile: () => Promise<void>;
}

// ==========================================
// CREATE CONTEXT
// ==========================================

const SessionContext =
  createContext<SessionContextValue | null>(
    null,
  );

// ==========================================
// SESSION PROVIDER
// ==========================================

export function SessionProvider({
  children,
}: {
  children: ReactNode;
}) {

  const [status, setStatus] =
    useState<SessionStatus>('loading');

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [profile, setProfile] =
    useState<FarmerProfile | null>(null);

  // ========================================
  // LOAD SESSION
  // ========================================

  useEffect(() => {

    let active = true;

    // --------------------------------------
    // NORMAL AUTHENTICATION
    // --------------------------------------

    (async () => {

      try {

        const current =
          await authApi.getCurrentUser();

        if (!current) {

          if (active) {
            setStatus('signedOut');
          }

          return;
        }

        const loaded =
          await farmerApi
            .getFarmerProfile(current.id)
            .catch(() => null);

        if (!active) {
          return;
        }

        setUser(current);

        setProfile(loaded);

        setStatus('signedIn');

      } catch {

        if (active) {
          setStatus('signedOut');
        }

      }

    })();

    return () => {
      active = false;
    };

  }, []);

  // ========================================
  // LOGIN
  // ========================================

  const login = useCallback(

    async (
      request: LoginRequest,
      keepSignedIn = true,
    ) => {

      const result =
        await authApi.login(request);

      if (!keepSignedIn) {

        await removeItem(
          StorageKeys.session,
        );

      }

      setUser(result.session.user);

      setProfile(result.profile);

      setStatus('signedIn');

      return result.profile;
    },

    [],
  );

  // ========================================
  // REGISTER
  // ========================================

  const register = useCallback(

    async (
      request: RegisterRequest,
    ) => {

      const result =
        await authApi.register(request);

      setUser(result.session.user);

      setProfile(result.profile);

      setStatus('signedIn');

      return result.profile;
    },

    [],
  );

  // ========================================
  // LOGOUT
  // ========================================

  const logout = useCallback(

    async () => {

      await authApi.logout();

      setUser(null);

      setProfile(null);

      setStatus('signedOut');
    },

    [],
  );

  // ========================================
  // UPDATE FARMER PROFILE
  // ========================================

  const updateProfile = useCallback(

    async (
      changes: FarmerProfileUpdate,
    ) => {

      if (!user) {

        throw new Error('Not signed in');
      }

      const updated =
        await farmerApi.updateFarmerProfile({

          farmerId: user.id,

          changes,
        });

      setProfile(updated);

      return updated;

    },

    [user],
  );

  // ========================================
  // REFRESH FARMER PROFILE
  // ========================================

  const refreshProfile = useCallback(

    async () => {

      if (!user) {
        return;
      }

      const updated =
        await farmerApi.getFarmerProfile(
          user.id,
        );

      setProfile(updated);
    },

    [user],
  );

  // ========================================
  // CONTEXT VALUE
  // ========================================

  const value = useMemo(

    () => ({
      status,
      user,
      profile,
      login,
      register,
      logout,
      updateProfile,
      refreshProfile,
    }),

    [
      status,
      user,
      profile,
      login,
      register,
      logout,
      updateProfile,
      refreshProfile,
    ],
  );

  return (

    <SessionContext.Provider value={value}>

      {children}

    </SessionContext.Provider>

  );
}

// ==========================================
// USE SESSION
// ==========================================

export function useSession():
  SessionContextValue {

  const context = useContext(
    SessionContext,
  );

  if (!context) {

    throw new Error(
      'useSession must be used inside SessionProvider',
    );
  }

  return context;
}

// ==========================================
// GET SIGNED-IN USER
// ==========================================

export function useSignedInUser(): AuthUser {

  const { user } = useSession();

  if (!user) {

    throw new Error(
      'useSignedInUser used while signed out',
    );
  }

  return user;
}