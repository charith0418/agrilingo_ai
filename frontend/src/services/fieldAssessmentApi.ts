import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { fetch } from 'expo/fetch';
import { appConfig } from '@/constants/config';
import type { FieldSurvey, AssessmentAnalysis } from '@/screens/FieldAssessmentScreen';

// These are the exact endpoints of the migrated FastAPI backend.
const ENDPOINTS = {
  quick: '/api/field-assessment/automatic',
  detailed: '/api/field-assessment/automatic-summary?include_leaf_details=true',
  counts: '/api/field-assessment/calculate',
  guidance: '/api/recommendations/field',
} as const;

export class FieldAssessmentError extends Error {
  constructor(
    public readonly code: 'config' | 'validation' | 'format' | 'size' | 'network' | 'timeout' | 'server' | 'invalid' | 'cancelled',
    public readonly status?: number,
  ) {
    super(code);
    this.name = 'FieldAssessmentError';
  }
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

type Sample = {
  pointId: number;
  photoIndex: number;
  uri: string;
  zoneName: string;
};

export type FieldGuidanceGroup = {
  id: string;
  inputDisease: string;
  name: string;
  count: number;
  status: 'available' | 'not_available';
  description: string;
  symptoms: string[];
  cause: string;
  immediate: string[];
  management: string[];
  prevention: string[];
  expert: string;
  disclaimer: string;
  message: string;
};

type ParsedImages = Pick<AssessmentAnalysis,
  'predictions' | 'meanSeverity' | 'validSeverityCount' | 'advisorySeverityCount' | 'classificationCount'>;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FieldAssessmentError('invalid');
  }
  return value as Record<string, unknown>;
}

const cleanText = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const textList = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(cleanText).filter(Boolean) : [];
const percent = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

function abortCheck(signal: AbortSignal) {
  if (signal.aborted) throw new FieldAssessmentError('cancelled');
}

function serverBase() {
  const base = appConfig.detectionApiBaseUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+$/.test(base)) throw new FieldAssessmentError('config');
  return base;
}

async function request(
  path: string,
  signal: AbortSignal,
  timeoutMs: number,
  makeRequest: (url: string, signal: AbortSignal) => Promise<Awaited<ReturnType<typeof fetch>>>,
): Promise<unknown> {
  abortCheck(signal);
  const url = serverBase() + path;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel);
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  try {
    if (__DEV__) console.log('[FieldAssessment] Request:', url);
    const response = await makeRequest(url, controller.signal);
    if (__DEV__) console.log('[FieldAssessment] HTTP:', response.status);
    if (!response.ok) {
      const code = response.status === 413 ? 'size' : response.status === 415 ? 'format'
        : [400, 422].includes(response.status) ? 'validation' : 'server';
      throw new FieldAssessmentError(code, response.status);
    }
    let result: unknown;
    try { result = await response.json(); }
    catch { throw new FieldAssessmentError('invalid'); }
    abortCheck(signal);
    if (timedOut) throw new FieldAssessmentError('timeout');
    return result;
  } catch (error) {
    if (__DEV__) console.warn('[FieldAssessment] Request failed:', error);
    if (signal.aborted) throw new FieldAssessmentError('cancelled');
    if (timedOut) throw new FieldAssessmentError('timeout');
    if (error instanceof FieldAssessmentError) throw error;
    throw new FieldAssessmentError('network');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

function postJson(path: string, body: unknown, signal: AbortSignal) {
  return request(path, signal, 30000, (url, requestSignal) => fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: requestSignal,
  }));
}

// Quick: exactly five different locations. Detailed: exactly five zones, three photos each.
export function makeSamples(survey: FieldSurvey): Sample[] {
  const perPoint = survey.mode === 'detailed' ? 3 : 1;
  if (survey.points.length !== 5 || new Set(survey.points.map(p => p.id)).size !== 5
    || survey.points.some(p => !Number.isSafeInteger(p.id) || p.id < 1 || p.photos.length !== perPoint)) {
    throw new FieldAssessmentError('validation');
  }
  const samples = survey.points.flatMap(point => point.photos.map((uri, photoIndex) => ({
    pointId: point.id, photoIndex, uri, zoneName: 'Location ' + point.id,
  })));
  if (samples.some(s => !s.uri.trim()) || new Set(samples.map(s => s.uri)).size !== samples.length) {
    throw new FieldAssessmentError('validation');
  }
  return samples;
}

type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

// Recognize the encoded image, not the Android MIME label or filename.
// JPG and JPEG have the same JPEG file signature.
export function detectImageMime(bytes: Uint8Array): ImageMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((n, i) => bytes[i] === n)) {
    return 'image/png';
  }
  if (bytes.length >= 12 && [0x52, 0x49, 0x46, 0x46].every((n, i) => bytes[i] === n)
      && [0x57, 0x45, 0x42, 0x50].every((n, i) => bytes[i + 8] === n)) {
    return 'image/webp';
  }
  return null;
}

function imageExtension(mime: ImageMime) {
  return mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
}

// Keep valid JPEG, PNG and WebP originals. If the device's file metadata,
// byte reader, or actual format is incompatible, ask the native image decoder
// to create a real JPEG in the cache. Do not rename an unsupported file.
async function prepareNativePhoto(
  uri: string,
  label: string,
  temporaryFiles: File[],
  signal: AbortSignal,
): Promise<File> {
  try {
    const original = new File(uri);
    if (!original.exists || !original.size) {
      throw new Error('Image file is unavailable or empty');
    }
    if (original.size > MAX_IMAGE_BYTES) throw new FieldAssessmentError('size');
    const rawMime = (original.type || '').toLowerCase();
    const actualMime = detectImageMime((await original.bytes()).subarray(0, 12));
    abortCheck(signal);
    const correctExtension = actualMime === 'image/jpeg'
      ? /\.jpe?g$/i.test(original.name)
      : !!actualMime && original.name.toLowerCase().endsWith('.' + imageExtension(actualMime));
    if (__DEV__) console.log('[FieldAssessment] Inspect:', label,
      'bytes:', original.size, 'source MIME:', rawMime || '(empty)',
      'detected MIME:', actualMime || '(unknown)', 'extension matches:', correctExtension);
    if (actualMime && rawMime === actualMime && correctExtension) return original;
  } catch (error) {
    abortCheck(signal);
    if (error instanceof FieldAssessmentError && error.code === 'size') throw error;
    if (__DEV__) console.warn('[FieldAssessment] Original photo read failed:', label, error);
  }

  abortCheck(signal);
  if (__DEV__) console.log('[FieldAssessment] Converting to JPEG:', label);
  try {
    // Retain original dimensions to avoid losing detail relevant to leaf analysis.
    const converted = await manipulateAsync(uri, [], {
      compress: 0.95,
      format: SaveFormat.JPEG,
      base64: false,
    });
    const output = new File(converted.uri);
    if (converted.uri !== uri) temporaryFiles.push(output);
    abortCheck(signal);
    if (!output.exists || !output.size) {
      throw new Error('JPEG conversion produced no readable file');
    }
    if (output.size > MAX_IMAGE_BYTES) throw new FieldAssessmentError('size');
    if (__DEV__) console.log('[FieldAssessment] JPEG ready:', label,
      'bytes:', output.size, 'MIME:', output.type || '(empty)',
      'dimensions:', converted.width, converted.height);
    return output;
  } catch (error) {
    abortCheck(signal);
    if (__DEV__) console.warn('[FieldAssessment] JPEG conversion failed:', label, error);
    if (error instanceof FieldAssessmentError) throw error;
    throw new FieldAssessmentError('format');
  }
}

async function uploadSamples(samples: Sample[], detailed: boolean, signal: AbortSignal) {
  const temporaryFiles: File[] = [];
  try {
    return await request(
      detailed ? ENDPOINTS.detailed : ENDPOINTS.quick,
      signal,
      detailed ? 900000 : 600000,
      async (url, requestSignal) => {
        const form = new FormData();
        let totalBytes = 0;
        for (const sample of samples) {
          abortCheck(requestSignal);
          const label = 'location-' + sample.pointId + '-' + (sample.photoIndex + 1);
          let size: number;
          try {
            if (Platform.OS === 'web') {
              const source = await fetch(sample.uri, { signal: requestSignal });
              if (!source.ok) throw new FieldAssessmentError('format');
              const blob = await source.blob();
              size = blob.size;
              if (!size) throw new FieldAssessmentError('format');
              if (size > MAX_IMAGE_BYTES || totalBytes + size > MAX_TOTAL_BYTES) {
                throw new FieldAssessmentError('size');
              }
              const mime = detectImageMime(new Uint8Array(await blob.slice(0, 12).arrayBuffer()));
              if (!mime) throw new FieldAssessmentError('format');
              abortCheck(requestSignal);
              // Normalize nonstandard or absent browser MIME values without re-encoding.
              const normalized = blob.slice(0, size, mime);
              form.append('images', normalized, label + '.' + imageExtension(mime));
            } else {
              const file = await prepareNativePhoto(sample.uri, label, temporaryFiles, requestSignal);
              size = file.size;
              if (size > MAX_IMAGE_BYTES || totalBytes + size > MAX_TOTAL_BYTES) {
                throw new FieldAssessmentError('size');
              }
              form.append('images', file);
            }
          } catch (error) {
            if (__DEV__) console.warn('[FieldAssessment] Photo rejected:', label, error);
            abortCheck(requestSignal);
            if (error instanceof FieldAssessmentError) throw error;
            throw new FieldAssessmentError('format');
          }
          totalBytes += size;
        }
        form.append('location_names', JSON.stringify(samples.map(s => s.zoneName)));
        abortCheck(requestSignal);
        if (__DEV__) console.log('[FieldAssessment] Uploading photos:', samples.length, 'bytes:', totalBytes);
        return fetch(url, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: form,
          signal: requestSignal,
        });
      },
    );
  } finally {
    for (const temporary of temporaryFiles) {
      try { if (temporary.exists) await temporary.delete(); } catch {
        // Cache cleanup must not replace a valid analysis result or the original error.
      }
    }
  }
}

// Use actual backend indices to associate predictions with the right photo.
export function parseImages(json: unknown, samples: Sample[], detailed: boolean): ParsedImages {
  const data = object(json);
  const raw = detailed ? data.leaf_details : data.locations;
  if (!Array.isArray(raw) || raw.length !== samples.length ||
    (detailed ? data.total_images : data.total_locations) !== samples.length) {
    throw new FieldAssessmentError('invalid');
  }

  const seen = new Set<number>();
  let advisorySeverityCount = 0;
  const predictions = raw.map(value => {
    const item = object(value);
    const number = item.location_number;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < 1 || number > samples.length || seen.has(number)) {
      throw new FieldAssessmentError('invalid');
    }
    seen.add(number);
    const sample = samples[number - 1];
    if (item.location_name !== sample.zoneName ||
      (detailed && (item.zone_name !== sample.zoneName || item.leaf_number !== sample.photoIndex + 1))) {
      throw new FieldAssessmentError('invalid');
    }
    const label = item.analysis_status === 'completed' ? cleanText(item.possible_disease) : '';
    const severity = item.severity_status === 'experimental_estimate' ? percent(item.estimated_affected_area_percent) : null;
    if (severity !== null && item.severity_advisory === true) advisorySeverityCount++;
    return { pointId: sample.pointId, photoIndex: sample.photoIndex, disease: label || null, severity };
  });
  const validSeverityCount = predictions.filter(p => p.severity !== null).length;
  const classificationCount = predictions.filter(p => p.disease !== null).length;
  const meanSeverity = validSeverityCount ? percent(data.estimated_mean_sampled_leaf_severity_percent) : null;
  if (
    validSeverityCount !== data.valid_severity_estimates ||
    classificationCount !== data.successfully_analyzed_images ||
    (validSeverityCount > 0 && meanSeverity === null)
  ) {
    throw new FieldAssessmentError('invalid');
  }
  return { predictions, validSeverityCount, advisorySeverityCount, classificationCount, meanSeverity };
}

async function calculateObservedIncidence(survey: FieldSurvey, signal: AbortSignal) {
  const locations = survey.points.map(point => {
    const total = Number(point.observed);
    const symptomatic = Number(point.symptomatic);
    if (!/^\d+$/.test(point.observed) || !/^\d+$/.test(point.symptomatic) ||
        !Number.isSafeInteger(total) || !Number.isSafeInteger(symptomatic) || total < 1 || symptomatic < 0 || symptomatic > total) {
      throw new FieldAssessmentError('validation');
    }
    return { location_name: 'Location ' + point.id, total_plants: total, symptomatic_plants: symptomatic };
  });

  const raw = await postJson(ENDPOINTS.counts, {
    // Counts refer to observed symptoms, not a confirmed disease.
    disease_name: 'Unconfirmed disease-like symptoms',
    locations,
  }, signal);
  const data = object(raw);
  const value = percent(data.sampled_incidence_percentage);
  const total = locations.reduce((sum, location) => sum + location.total_plants, 0);
  const symptomatic = locations.reduce((sum, location) => sum + location.symptomatic_plants, 0);
  if (value === null || data.total_sampled_plants !== total || data.total_symptomatic_plants !== symptomatic) {
    throw new FieldAssessmentError('invalid');
  }
  return value;
}

export function parseFieldGuidance(json: unknown) {
  const data = object(json);
  if (!Array.isArray(data.results) || data.results.length === 0) throw new FieldAssessmentError('invalid');
  const recommendations: string[] = [];
  const diseaseNames: Record<string, string> = Object.create(null);
  const guidanceGroups: FieldGuidanceGroup[] = [];
  for (const [index, item] of data.results.entries()) {
    const entry = object(item);
    const guidance = object(entry.recommendation);
    if (guidance.status !== 'available' && guidance.status !== 'not_available') throw new FieldAssessmentError('invalid');
    const input = cleanText(guidance.input_disease);
    const name = cleanText(guidance.name) || input;
    const count = entry.sample_count;
    if (!name || typeof count !== 'number' || !Number.isSafeInteger(count) || count <= 0) {
      throw new FieldAssessmentError('invalid');
    }
    if (input && name) diseaseNames[input] = name;
    const group: FieldGuidanceGroup = {
      id: (cleanText(guidance.disease_id) || input) + '-' + index,
      inputDisease: input, name, count,
      status: guidance.status,
      description: cleanText(guidance.description),
      symptoms: textList(guidance.symptoms),
      cause: cleanText(guidance.cause),
      immediate: textList(guidance.immediate_actions),
      management: textList(guidance.management),
      prevention: textList(guidance.prevention),
      expert: cleanText(guidance.expert_guidance),
      disclaimer: cleanText(guidance.disclaimer),
      message: cleanText(guidance.message),
    };
    guidanceGroups.push(group);
    // Preserve string[] for the existing visit draft and PDF compatibility.
    const lines = group.status === 'available'
      ? [group.description, ...group.immediate, ...group.management, ...group.prevention, group.expert, group.disclaimer]
      : [group.message, group.expert, group.disclaimer];
    for (const line of lines.filter(Boolean)) {
      const recommendation = name + ': ' + line;
      if (!recommendations.includes(recommendation)) recommendations.push(recommendation);
    }
  }
  return { recommendations, diseaseNames, guidanceGroups };
}

export async function analyzeFieldSamples(
  survey: FieldSurvey,
  signal: AbortSignal,
): Promise<AssessmentAnalysis> {
  const samples = makeSamples(survey);

  // The manual count endpoint is separate from photographic model predictions.
  const observedIncidence = survey.mode === 'detailed'
    ? await calculateObservedIncidence(survey, signal) : null;

  const response = await uploadSamples(samples, survey.mode === 'detailed', signal);
  const parsed = parseImages(response, samples, survey.mode === 'detailed');

  // Only successfully classified images contribute to the recommendation request.
  const counts: Record<string, number> = Object.create(null);
  for (const prediction of parsed.predictions) {
    if (prediction.disease) counts[prediction.disease] = (counts[prediction.disease] || 0) + 1;
  }

  let recommendations: string[] = [];
  let diseaseNames: Record<string, string> = Object.create(null);
  let guidanceUnavailable = false;
  let guidanceGroups: FieldGuidanceGroup[] = [];
  if (Object.keys(counts).length > 0) {
    try {
      const guidance = await postJson(ENDPOINTS.guidance, {
        prediction_counts: counts,
        lang: survey.language,
      }, signal);
      ({ recommendations, diseaseNames, guidanceGroups } = parseFieldGuidance(guidance));
      guidanceUnavailable = recommendations.length === 0;
    } catch (error) {
      abortCheck(signal);
      if (__DEV__) console.warn('[FieldAssessment] Guidance unavailable:', error);
      guidanceUnavailable = true;
    }
  } else {
    guidanceUnavailable = true;
  }

  abortCheck(signal);
  return { ...parsed, recommendations, diseaseNames, guidanceGroups, observedIncidence, guidanceUnavailable };
}