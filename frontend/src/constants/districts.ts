import type { Language, LocalizedText } from '@/types';

export interface District {
  code: string;
  name: LocalizedText;
}

export const DISTRICTS: readonly District[] = [
  { code: 'ampara', name: { en: 'Ampara', si: 'අම්පාර', ta: 'அம்பாறை' } },
  { code: 'anuradhapura', name: { en: 'Anuradhapura', si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்' } },
  { code: 'badulla', name: { en: 'Badulla', si: 'බදුල්ල', ta: 'பதுளை' } },
  { code: 'batticaloa', name: { en: 'Batticaloa', si: 'මඩකලපුව', ta: 'மட்டக்களப்பு' } },
  { code: 'colombo', name: { en: 'Colombo', si: 'කොළඹ', ta: 'கொழும்பு' } },
  { code: 'galle', name: { en: 'Galle', si: 'ගාල්ල', ta: 'காலி' } },
  { code: 'gampaha', name: { en: 'Gampaha', si: 'ගම්පහ', ta: 'கம்பஹா' } },
  { code: 'hambantota', name: { en: 'Hambantota', si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை' } },
  { code: 'jaffna', name: { en: 'Jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்' } },
  { code: 'kalutara', name: { en: 'Kalutara', si: 'කළුතර', ta: 'களுத்துறை' } },
  { code: 'kandy', name: { en: 'Kandy', si: 'මහනුවර', ta: 'கண்டி' } },
  { code: 'kegalle', name: { en: 'Kegalle', si: 'කෑගල්ල', ta: 'கேகாலை' } },
  { code: 'kilinochchi', name: { en: 'Kilinochchi', si: 'කිලිනොච්චිය', ta: 'கிளிநொச்சி' } },
  { code: 'kurunegala', name: { en: 'Kurunegala', si: 'කුරුණෑගල', ta: 'குருநாகல்' } },
  { code: 'mannar', name: { en: 'Mannar', si: 'මන්නාරම', ta: 'மன்னார்' } },
  { code: 'matale', name: { en: 'Matale', si: 'මාතලේ', ta: 'மாத்தளை' } },
  { code: 'matara', name: { en: 'Matara', si: 'මාතර', ta: 'மாத்தறை' } },
  { code: 'monaragala', name: { en: 'Monaragala', si: 'මොණරාගල', ta: 'மொனராகலை' } },
  { code: 'mullaitivu', name: { en: 'Mullaitivu', si: 'මුලතිව්', ta: 'முல்லைத்தீவு' } },
  { code: 'nuwaraEliya', name: { en: 'Nuwara Eliya', si: 'නුවරඑළිය', ta: 'நுவரெலியா' } },
  { code: 'polonnaruwa', name: { en: 'Polonnaruwa', si: 'පොළොන්නරුව', ta: 'பொலன்னறுவை' } },
  { code: 'puttalam', name: { en: 'Puttalam', si: 'පුත්තලම', ta: 'புத்தளம்' } },
  { code: 'ratnapura', name: { en: 'Ratnapura', si: 'රත්නපුර', ta: 'இரத்தினபுரி' } },
  { code: 'trincomalee', name: { en: 'Trincomalee', si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை' } },
  { code: 'vavuniya', name: { en: 'Vavuniya', si: 'වවුනියාව', ta: 'வவுனியா' } },
];

export function getDistrictName(code: string, language: Language): string {
  return DISTRICTS.find((d) => d.code === code)?.name[language] ?? code;
}
