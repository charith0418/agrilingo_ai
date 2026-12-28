import { API_ENDPOINTS, appConfig } from '@/constants/config';
import type { FarmerProfile, UpdateFarmerProfileRequest } from '@/types';
import { simulateNetwork } from '@/utils/async';

import { ApiError } from './apiError';
import { httpRequest } from './httpClient';
import { getProfile, saveProfile } from './mockDatabase';

export interface FarmerService {
  getFarmerProfile(farmerId: string): Promise<FarmerProfile>;
  updateFarmerProfile(request: UpdateFarmerProfileRequest): Promise<FarmerProfile>;
}

class MockFarmerService implements FarmerService {
  async getFarmerProfile(farmerId: string): Promise<FarmerProfile> {
    await simulateNetwork(0.5);
    const profile = await getProfile(farmerId);
    if (!profile) throw new ApiError('notFound');
    return profile;
  }

  async updateFarmerProfile({ farmerId, changes }: UpdateFarmerProfileRequest): Promise<FarmerProfile> {
    await simulateNetwork();
    const current = await getProfile(farmerId);
    if (!current) throw new ApiError('notFound');
    const updated: FarmerProfile = { ...current, ...changes };
    await saveProfile(updated);
    return updated;
  }
}

class ApiFarmerService implements FarmerService {
  getFarmerProfile(farmerId: string): Promise<FarmerProfile> {
    return httpRequest<FarmerProfile>(API_ENDPOINTS.farmerProfile(farmerId));
  }

  updateFarmerProfile({ farmerId, changes }: UpdateFarmerProfileRequest): Promise<FarmerProfile> {
    return httpRequest<FarmerProfile>(API_ENDPOINTS.farmerProfile(farmerId), {
      method: 'PATCH',
      body: changes,
    });
  }
}

export const farmerApi: FarmerService = appConfig.useMockApi
  ? new MockFarmerService()
  : new ApiFarmerService();
