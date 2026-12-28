import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type FieldPin = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  capturedAt: number;
};

export type FieldLocation = {
  town: string;
  pin: FieldPin | null;
};

export type LocationSuggestion = {
  label: string;
  source: 'device' | 'directory' | 'manual';
};

export const EMPTY_FIELD_LOCATION: FieldLocation = { town: '', pin: null };

// Starter directory, not an exhaustive gazetteer and not ranked by distance.
// Expand from a verified Sri Lankan locality dataset or the project's search API.
const TOWNS = [
  'Ambalantota', 'Anuradhapura', 'Beliatta', 'Dambulla', 'Hambantota',
  'Kandy', 'Kebithigollewa', 'Kurunegala', 'Matale', 'Matara',
  'Medawachchiya', 'Mihintale', 'Nochchiyagama', 'Polonnaruwa', 'Ranna',
  'Tangalle', 'Thambuttegama', 'Tissamaharama', 'Vavuniya', 'Walasmulla',
  'Weeraketiya',
];

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export function searchTowns(query: string, detected: string[] = []): LocationSuggestion[] {
  const q = normalize(query);
  const options: LocationSuggestion[] = [
    ...detected.map(label => ({ label, source: 'device' as const })),
    ...TOWNS.map(label => ({ label, source: 'directory' as const })),
  ];
  const seen = new Set<string>();
  // With an empty query, only show GPS-derived suggestions, not arbitrary towns.
  return options.filter(item => {
    const key = normalize(item.label);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return q ? key.includes(q) : item.source === 'device';
  }).sort((a, b) => Number(!normalize(a.label).startsWith(q)) - Number(!normalize(b.label).startsWith(q))).slice(0, 8);
}

export type DeviceLocationResult =
  | { status: 'ok'; pin: FieldPin; suggestions: string[] }
  | { status: 'denied' | 'unavailable' };

export async function getFieldLocationSuggestions(): Promise<DeviceLocationResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return { status: 'unavailable' };
    const pin: FieldPin = { latitude, longitude, accuracy: accuracy ?? null, capturedAt: position.timestamp };
    // Expo's native reverse geocoder is not available on web.
    // Keep the coordinates as an unconfirmed candidate; the farmer can search a town.
    if (Platform.OS === 'web') return { status: 'ok', pin, suggestions: [] };
    let suggestions: string[] = [];
    try {
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
      // These are the returned locality labels, NOT a list of all nearby towns.
      const labels = addresses.flatMap(a => [a.city, a.district, a.subregion]);
      suggestions = [...new Set(labels.filter((label): label is string => typeof label === 'string' && label.trim().length > 0).map(label => label.trim()))];
    } catch {
      // GPS can still be useful when reverse geocoding is unavailable.
    }
    return { status: 'ok', pin, suggestions };
  } catch {
    return { status: 'unavailable' };
  }
}
