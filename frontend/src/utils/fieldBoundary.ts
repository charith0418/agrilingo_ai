export type FieldPoint = { latitude: number; longitude: number };
export type MeasurementMethod = 'map' | 'gps';
export type BoundaryMeasurement = {
  points: FieldPoint[];
  method: MeasurementMethod;
  squareMeters: number;
  acres: number;
  hectares: number;
  worstAccuracyMeters: number | null;
};
export type BoundaryError = 'few' | 'invalid' | 'crossed' | 'small' | 'wide';
export type BoundaryResult = { ok: true; squareMeters: number; acres: number; hectares: number } | { ok: false; reason: BoundaryError };

const R = 6371008.8;
export const SQUARE_METERS_PER_ACRE = 4046.8564224;
const rad = Math.PI / 180;
export const MAX_POINTS = 600;

export function isFieldPoint(p: FieldPoint): boolean {
  return Number.isFinite(p.latitude) && Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
}

export function distanceMeters(a: FieldPoint, b: FieldPoint): number {
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const v = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) *
    Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.max(0, Math.min(1, v))));
}

type XY = { x: number; y: number };
function orient(a: XY, b: XY, c: XY) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function intersects(a: XY, b: XY, c: XY, d: XY): boolean {
  const eps = 1e-7;
  const on = (p: XY, q: XY, r: XY) =>
    Math.abs(orient(p, q, r)) <= eps &&
    r.x >= Math.min(p.x, q.x) - eps && r.x <= Math.max(p.x, q.x) + eps &&
    r.y >= Math.min(p.y, q.y) - eps && r.y <= Math.max(p.y, q.y) + eps;
  if (on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b)) return true;
  return (orient(a, b, c) > 0) !== (orient(a, b, d) > 0) &&
    (orient(c, d, a) > 0) !== (orient(c, d, b) > 0);
}

// Suitable for local field-sized polygons, not cadastral surveying.
export function measureBoundary(points: readonly FieldPoint[]): BoundaryResult {
  const n = points.length;
  if (n < 3) return { ok: false, reason: 'few' };
  if (n > MAX_POINTS || points.some(p => !isFieldPoint(p))) return { ok: false, reason: 'invalid' };
  const start = points[0]!;
  if (points.some(p => distanceMeters(p, start) > 5000)) return { ok: false, reason: 'wide' };
  const avgLat = points.reduce((sum, p) => sum + p.latitude, 0) / n;
  const xy = points.map(p => ({
    x: (p.longitude - start.longitude) * rad * R * Math.cos(avgLat * rad),
    y: (p.latitude - start.latitude) * rad * R,
  }));
  if (xy.some(p => Math.abs(p.x) > 5000 || Math.abs(p.y) > 5000)) return { ok: false, reason: 'wide' };
  let twiceArea = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = xy[i]!, b = xy[j]!;
    if (Math.hypot(a.x - b.x, a.y - b.y) < 0.5) return { ok: false, reason: 'invalid' };
    twiceArea += a.x * b.y - b.x * a.y;
    for (let k = i + 1; k < n; k++) {
      const m = (k + 1) % n;
      if (i === k || j === k || m === i) continue;
      if (intersects(a, b, xy[k]!, xy[m]!)) return { ok: false, reason: 'crossed' };
    }
  }
  const squareMeters = Math.abs(twiceArea) / 2;
  if (!Number.isFinite(squareMeters) || squareMeters < 1) return { ok: false, reason: 'small' };
  return { ok: true, squareMeters, acres: squareMeters / SQUARE_METERS_PER_ACRE, hectares: squareMeters / 10000 };
}

export type FieldBoundaryMapProps = {
  points: FieldPoint[];
  center: FieldPoint | null;
  centerRequest: number;
  locationPoint?: FieldPoint | null;
  locationAccuracy?: number | null;
  locationLabel?: string;
  editable: boolean;
  showPolygon: boolean;
  onPoint: (p: FieldPoint) => void;
  unavailableLabel: string;
};
