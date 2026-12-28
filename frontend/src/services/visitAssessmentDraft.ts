import type { FieldSurvey, AssessmentAnalysis } from '@/screens/FieldAssessmentScreen';

export type AssessmentAttachment = {
  id: string;
  ownerId: string | null;
  survey: FieldSurvey;
  analysis: AssessmentAnalysis | null;
  expiresAt: number;
};

// Temporary, in-memory handoff. No image URI, location, or report is put in the URL.
// A server-owned assessment ID will replace this when backend integration is ready.
let current: AssessmentAttachment | null = null;

export function prepareVisitAssessment(survey: FieldSurvey, analysis: AssessmentAnalysis | null, ownerId: string | null): string {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  current = { id, ownerId, survey, analysis, expiresAt: Date.now() + 30 * 60 * 1000 };
  return id;
}

export function getVisitAssessment(id: string | undefined, ownerId: string | null): AssessmentAttachment | null {
  if (!current || current.id !== id || current.expiresAt <= Date.now()) return null;
  if (current.ownerId !== null && current.ownerId !== ownerId) return null;
  return current;
}

export function clearVisitAssessment(id?: string) {
  if (id && current?.id === id) current = null;
}
