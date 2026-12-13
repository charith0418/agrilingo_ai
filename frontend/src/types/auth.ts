import type { FarmerProfile, FarmerProfileUpdate } from './farmer';

export interface AuthUser {
  id: string;
  fullName: string;
  contact: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface LoginRequest {
  contact: string;
  password: string;
}

export interface AccountDetails {
  fullName: string;
  contact: string;
  password: string;
  confirmPassword: string;
}

export type FarmerDetails = Omit<FarmerProfileUpdate, 'fullName'>;

export interface RegisterRequest {
  account: Omit<AccountDetails, 'confirmPassword'>;
  farmer: FarmerDetails;
}

export interface AuthResult {
  session: AuthSession;
  profile: FarmerProfile;
}
