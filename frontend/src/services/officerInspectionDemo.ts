// Fictional officer workspace only. Never read or write live farmer registrations.
import { measureBoundary, type FieldPoint } from '@/utils/fieldBoundary';

export type OfficerCaseStatus = 'awaiting' | 'reviewing' | 'correction' | 'approved';
export type DemoCase = {
  id: string;
  sampleNumber: number;
  status: OfficerCaseStatus;
  declaredAcres: number;
  estimatedAcres: number;
  boundary: FieldPoint[];
  visited: boolean;
  rightsChecked: boolean;
  checkedAcres: string;
  note: string;
  photoUri: string | null;
};

function makeBoundary(latitude: number, longitude: number, width: number, height: number): FieldPoint[] {
  const lat = height / 111195;
  const lon = width / (111195 * Math.cos(latitude * Math.PI / 180));
  return [
    { latitude, longitude },
    { latitude, longitude: longitude + lon },
    { latitude: latitude + lat, longitude: longitude + lon },
    { latitude: latitude + lat, longitude },
  ];
}

export function createOfficerDemoCases(): DemoCase[] {
  const rows: readonly [number, OfficerCaseStatus, number, number, number][] = [
    [1, 'awaiting', 3, 100, 100],
    [2, 'awaiting', 1.5, 80, 75],
    [3, 'reviewing', 4, 120, 115],
  ];
  return rows.map(([n, status, declaredAcres, width, height]) => {
    // Synthetic practice polygons, not identified farmer properties.
    const boundary = makeBoundary(7.9 + n * 0.009, 80.7 + n * 0.009, width, height);
    const m = measureBoundary(boundary);
    if (!m.ok) throw new Error('Invalid demo boundary');
    return {
      id: 'DEMO-OFF-' + String(n).padStart(3, '0'),
      sampleNumber: n, status, declaredAcres, estimatedAcres: m.acres, boundary,
      visited: false, rightsChecked: false, checkedAcres: '', note: '', photoUri: null,
    };
  });
}

export function readAcres(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function differenceNeedsNote(c: DemoCase): boolean {
  const n = readAcres(c.checkedAcres);
  // Demo comparison only; this is not a government tolerance rule.
  return n !== null && (Math.abs(n - c.estimatedAcres) >= 0.01 || Math.abs(n - c.declaredAcres) >= 0.01);
}

export function canApproveDemo(c: DemoCase): boolean {
  return c.status === 'reviewing' && c.visited && c.rightsChecked &&
    readAcres(c.checkedAcres) !== null && (!differenceNeedsNote(c) || Boolean(c.note.trim()));
}

export function canRequestDemoCorrection(c: DemoCase): boolean {
  return c.status === 'reviewing' && Boolean(c.note.trim());
}

export function decideDemo(c: DemoCase, decision: 'approved' | 'correction'): DemoCase {
  if (decision === 'approved' ? !canApproveDemo(c) : !canRequestDemoCorrection(c)) {
    throw new Error('Demo decision requirements not satisfied');
  }
  return { ...c, status: decision, note: c.note.trim() };
}
