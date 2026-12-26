import { Platform } from 'react-native';

import { File } from 'expo-file-system';

import { fetch } from 'expo/fetch';

import {
  appConfig,
  API_ENDPOINTS,
} from '@/constants/config';

// ==========================================
// TYPES
// ==========================================

export type DetectionLanguage =
  | 'en'
  | 'si'
  | 'ta';

export type LeafPhoto = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number;
};

export type DetectionResult = {
  id: string;
  imageUri: string;
  disease: string;
  status: 'completed' | 'partial';
  inconclusive: boolean;
  severityPercent: number | null;
};

export type DiseaseGuidance = {
  status: 'available' | 'not_available';
  name: string;
  cause: string;
  symptoms: string[];
  management: string[];
  prevention: string[];
  disclaimer: string;
  expertGuidance: string;
  message: string;
};

// ==========================================
// ERROR HANDLING
// ==========================================

export class DetectionError extends Error {
  constructor(
    public readonly code:
      | 'config'
      | 'format'
      | 'size'
      | 'timeout'
      | 'network'
      | 'server'
      | 'invalid'
      | 'cancelled'
  ) {
    super(code);

    this.name = 'DetectionError';
  }
}

// ==========================================
// TEMPORARY RESULT STORAGE
// ==========================================

const MAX_BYTES = 10 * 1024 * 1024;

let lastResult: DetectionResult | null =
  null;

let nextResult = 0;

export function storeDetectionResult(
  result: Omit<DetectionResult, 'id'>
): string {
  const id =
    String(Date.now()) +
    '-' +
    String(++nextResult);

  lastResult = {
    ...result,
    id,
  };

  return id;
}

export function getDetectionResult(
  id: string | undefined
): DetectionResult | null {
  return id && lastResult?.id === id
    ? lastResult
    : null;
}

// ==========================================
// RESPONSE VALIDATION
// ==========================================

function record(
  value: unknown
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw new DetectionError('invalid');
  }

  return value as Record<string, unknown>;
}

function stringValue(
  value: unknown
): string {
  return typeof value === 'string'
    ? value.trim()
    : '';
}

function strings(
  value: unknown
): string[] {
  return Array.isArray(value)
    ? value
        .map(stringValue)
        .filter(Boolean)
    : [];
}

// ==========================================
// BACKEND CONFIGURATION
// ==========================================

function baseUrl(): string {
  const url =
    appConfig.detectionApiBaseUrl
      .trim()
      .replace(/\/+$/, '');

  if (!/^https?:\/\/[^\s/]+$/.test(url)) {
    throw new DetectionError('config');
  }

  return url;
}

function failIfAborted(
  signal: AbortSignal
): void {
  if (signal.aborted) {
    throw new DetectionError(
      'cancelled'
    );
  }
}

// ==========================================
// HTTP REQUEST HANDLER
// ==========================================

async function request<T>(
  path: string,

  signal: AbortSignal,

  timeoutMs: number,

  perform: (
    url: string,
    signal: AbortSignal
  ) => Promise<
    Awaited<ReturnType<typeof fetch>>
  >,

  decode: (json: unknown) => T
): Promise<T> {
  failIfAborted(signal);

  const url = baseUrl() + path;

  if (__DEV__) {
    console.log(
      '[Detection] Request URL:',
      url
    );
  }

  const controller =
    new AbortController();

  const cancel = () => {
    controller.abort();
  };

  signal.addEventListener(
    'abort',
    cancel
  );

  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;

    controller.abort();
  }, timeoutMs);

  try {
    const response = await perform(
      url,
      controller.signal
    );

    if (__DEV__) {
      console.log(
        '[Detection] Response status:',
        response.status
      );
    }

    failIfAborted(signal);

    if (timedOut) {
      throw new DetectionError(
        'timeout'
      );
    }

    // HTTP ERROR HANDLING

    if (!response.ok) {
      if (response.status === 413) {
        throw new DetectionError(
          'size'
        );
      }

      if (response.status === 415) {
        throw new DetectionError(
          'format'
        );
      }

      if (__DEV__) {
        console.warn(
          '[Detection] Backend HTTP error:',
          response.status
        );
      }

      throw new DetectionError(
        'server'
      );
    }

    // JSON RESPONSE

    let json: unknown;

    try {
      json = await response.json();
    } catch {
      throw new DetectionError(
        'invalid'
      );
    }

    failIfAborted(signal);

    if (timedOut) {
      throw new DetectionError(
        'timeout'
      );
    }

    const result = decode(json);

    if (__DEV__) {
      console.log(
        '[Detection] Response processed successfully'
      );
    }

    return result;
  } catch (error) {
    if (__DEV__) {
      console.warn(
        '[Detection] Request failed:',
        error
      );
    }

    if (signal.aborted) {
      throw new DetectionError(
        'cancelled'
      );
    }

    if (timedOut) {
      throw new DetectionError(
        'timeout'
      );
    }

    if (
      error instanceof DetectionError
    ) {
      throw error;
    }

    throw new DetectionError(
      'network'
    );
  } finally {
    clearTimeout(timer);

    signal.removeEventListener(
      'abort',
      cancel
    );
  }
}

// ==========================================
// IMAGE FORMAT VALIDATION
// ==========================================

function imageType(
  photo: LeafPhoto
): 'image/jpeg' | 'image/png' {
  const mime =
    photo.mimeType?.toLowerCase();

  if (
    mime === 'image/jpeg' ||
    mime === 'image/jpg'
  ) {
    return 'image/jpeg';
  }

  if (mime === 'image/png') {
    return 'image/png';
  }

  if (
    mime &&
    mime !== 'application/octet-stream'
  ) {
    throw new DetectionError(
      'format'
    );
  }

  const name = (
    photo.fileName || photo.uri
  )
    .split('?')[0]
    .toLowerCase();

  if (/\.jpe?g$/.test(name)) {
    return 'image/jpeg';
  }

  if (/\.png$/.test(name)) {
    return 'image/png';
  }

  throw new DetectionError('format');
}

// ==========================================
// PARSE AI ASSESSMENT RESULT
// ==========================================

export function parseAssessment(
  json: unknown,
  imageUri: string
): Omit<DetectionResult, 'id'> {
  const body = record(json);

  const disease = record(
    body.disease
  );

  const leaf = record(
    body.leaf_assessment
  );

  const label = stringValue(
    disease.possible_disease
  );

  if (
    !label ||
    (
      body.status !== 'completed' &&
      body.status !== 'partial'
    )
  ) {
    throw new DetectionError(
      'invalid'
    );
  }

  const inconclusive =
    disease.prediction_status ===
      'inconclusive' ||
    label.toLowerCase() ===
      'inconclusive';

  const raw =
    leaf.estimated_affected_area_percent;

  // Experimental visual discoloration.
  // This is not validated disease severity.

  const severityPercent =
    leaf.status ===
      'experimental_estimate' &&

    [
      'Low',
      'Moderate',
      'High',
    ].includes(
      stringValue(
        leaf.severity_level
      )
    ) &&

    typeof raw === 'number' &&

    Number.isFinite(raw) &&

    raw >= 0 &&

    raw <= 100

      ? raw
      : null;

  return {
    imageUri,

    disease: label,

    status: body.status,

    inconclusive,

    severityPercent,
  };
}

// ==========================================
// LIVE DISEASE DETECTION
// ==========================================

export async function assessLeaf(
  photo: LeafPhoto,
  signal: AbortSignal
) {
  // IMAGE SIZE VALIDATION

  if (
    photo.fileSize !== undefined &&
    photo.fileSize > MAX_BYTES
  ) {
    throw new DetectionError('size');
  }

  const type = imageType(photo);

  const name =
    type === 'image/png'
      ? 'leaf.png'
      : 'leaf.jpg';

  // BACKEND REQUEST

  return request(
    API_ENDPOINTS.detectionAssess +
      '?include_overlay=false',

    signal,

    appConfig.detectionTimeoutMs,

    async (url, requestSignal) => {
      const form = new FormData();

      // ===================================
      // WEB UPLOAD
      // ===================================

      if (Platform.OS === 'web') {
        const image = await fetch(
          photo.uri,
          {
            signal: requestSignal,
          }
        );

        if (!image.ok) {
          throw new DetectionError(
            'format'
          );
        }

        const blob =
          await image.blob();

        if (blob.size > MAX_BYTES) {
          throw new DetectionError(
            'size'
          );
        }

        if (blob.size === 0) {
          throw new DetectionError(
            'format'
          );
        }

        form.append(
          'file',
          blob,
          name
        );
      } else {

        // =================================
        // ANDROID & IOS UPLOAD
        // =================================

        // Actual Expo file object.
        // Do not use a plain URI object
        // cast as a Blob.

        const file = new File(
          photo.uri
        );

        // Verify local file

        if (!file.exists) {
          throw new DetectionError(
            'format'
          );
        }

        if (file.size === 0) {
          throw new DetectionError(
            'format'
          );
        }

        if (file.size > MAX_BYTES) {
          throw new DetectionError(
            'size'
          );
        }

        if (__DEV__) {
          console.log(
            '[Detection] File ready'
          );

          console.log(
            '[Detection] File size:',
            file.size
          );

          console.log(
            '[Detection] File type:',
            file.type
          );
        }

        // Attach actual native file.

        form.append(
          'file',
          file
        );
      }

      failIfAborted(requestSignal);

      // ===================================
      // SEND MULTIPART REQUEST
      // ===================================

      if (__DEV__) {
        console.log(
          '[Detection] Uploading image...'
        );
      }

      // Do NOT set Content-Type manually.
      // Fetch generates the multipart boundary.

      return fetch(url, {
        method: 'POST',

        headers: {
          Accept: 'application/json',
        },

        body: form,

        signal: requestSignal,
      });
    },

    json =>
      parseAssessment(
        json,
        photo.uri
      )
  );
}

// ==========================================
// RECOMMENDATION RESPONSE
// ==========================================

export function parseGuidance(
  json: unknown
): DiseaseGuidance {
  const data = record(json);

  if (
    data.status !== 'available' &&
    data.status !== 'not_available'
  ) {
    throw new DetectionError(
      'invalid'
    );
  }

  return {
    status: data.status,

    name: stringValue(
      data.name
    ),

    cause: stringValue(
      data.cause
    ),

    symptoms: strings(
      data.symptoms
    ),

    management: [
      ...strings(
        data.immediate_actions
      ),

      ...strings(
        data.management
      ),
    ],

    prevention: strings(
      data.prevention
    ),

    disclaimer: stringValue(
      data.disclaimer
    ),

    expertGuidance: stringValue(
      data.expert_guidance
    ),

    message: stringValue(
      data.message
    ),
  };
}

// ==========================================
// GET AGRICULTURAL RECOMMENDATIONS
// ==========================================

export function getDiseaseGuidance(
  disease: string,
  lang: DetectionLanguage,
  signal: AbortSignal
) {
  const query =
    '?disease=' +
    encodeURIComponent(disease) +
    '&lang=' +
    encodeURIComponent(lang);

  return request(
    API_ENDPOINTS.diseaseRecommendation +
      query,

    signal,

    20000,

    (url, requestSignal) =>
      fetch(url, {
        method: 'GET',

        headers: {
          Accept: 'application/json',
        },

        signal: requestSignal,
      }),

    parseGuidance
  );
}