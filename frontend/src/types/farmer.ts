import type { AreaUnit, ISODateString } from './common';

export type CultivationSeason = 'maha' | 'yala';
export type IrrigationType = 'irrigated' | 'rainfed';
export type RegistrationStatus = 'registered' | 'pending';

export interface FarmerProfile {
  id: string;
  fullName: string;
  contact: string;
  location: string;
  district: string;
  cultivationArea: number;
  areaUnit: AreaUnit;
  paddyVariety: string;
  season: CultivationSeason;
  irrigation: IrrigationType;
  status: RegistrationStatus;
  memberSince: ISODateString;
}

export type FarmerProfileUpdate = Pick<
  FarmerProfile,
  | 'fullName'
  | 'location'
  | 'district'
  | 'cultivationArea'
  | 'areaUnit'
  | 'paddyVariety'
  | 'season'
  | 'irrigation'
>;

export interface UpdateFarmerProfileRequest {
  farmerId: string;
  changes: FarmerProfileUpdate;
}
