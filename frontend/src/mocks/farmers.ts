import type { FarmerProfile } from "@/types";

export interface MockUserRecord {
  id: string;
  fullName: string;
  contact: string;
  password: string;
}

export const DEMO_CREDENTIALS = {
  contact: "0771234567",
  password: "Farmer123",
} as const;

export const SEED_USERS: readonly MockUserRecord[] = [
  {
    id: "farmer-001",
    fullName: "Nimal Perera",
    contact: DEMO_CREDENTIALS.contact,
    password: DEMO_CREDENTIALS.password,
  },
  {
    id: "farmer-002",
    fullName: "Kumaran Selvarajah",
    contact: "kumaran@example.com",
    password: "Farmer123",
  },
];

export const SEED_PROFILES: Readonly<Record<string, FarmerProfile>> = {
  "farmer-001": {
    id: "farmer-001",
    fullName: "Devindi Nimsara",
    contact: DEMO_CREDENTIALS.contact,
    location: "Buttala",
    district: "monaragala",
    cultivationArea: 2.5,
    areaUnit: "acres",
    paddyVariety: "Bg 300",
    season: "maha",
    irrigation: "irrigated",
    status: "registered",
    memberSince: "2026-06-10T09:00:00.000Z",
  },
  "farmer-002": {
    id: "farmer-002",
    fullName: "Kumaran Selvarajah",
    contact: "kumaran@example.com",
    location: "Vellaveli",
    district: "batticaloa",
    cultivationArea: 1.5,
    areaUnit: "hectares",
    paddyVariety: "Bg 358",
    season: "maha",
    irrigation: "rainfed",
    status: "registered",
    memberSince: "2026-08-22T09:00:00.000Z",
  },
};
