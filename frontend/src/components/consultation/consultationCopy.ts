import { useTranslation } from '@/context/LanguageContext';
import { appConfig } from '@/constants/config';

export const CONSULTATION_DEMO = __DEV__ && appConfig.useMockApi;

export const SPECIALTIES = {
  disease: ['Paddy diseases', 'වී රෝග', 'நெல் நோய்கள்'],
  nutrition: ['Soil and fertilizer', 'පස සහ පොහොර', 'மண் மற்றும் உரம்'],
  pests: ['Pest control', 'පළිබෝධ පාලනය', 'பூச்சிக் கட்டுப்பாடு'],
  water: ['Water management', 'ජල කළමනාකරණය', 'நீர் மேலாண்மை'],
  growth: ['Crop growth', 'වගා වර්ධනය', 'பயிர் வளர்ச்சி'],
  general: ['Other farming problems', 'වෙනත් වගා ගැටලු', 'பிற விவசாயப் பிரச்சினைகள்'],
} as const;

export type Specialty = keyof typeof SPECIALTIES;
export type Localized = readonly [string, string, string];

export function useConsultationCopy() {
  const { language } = useTranslation();
  return (words: Localized) => words[language === 'si' ? 1 : language === 'ta' ? 2 : 0];
}
