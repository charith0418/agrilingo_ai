// In-memory development fixtures. No identity verification, payments, withdrawals,
// bank details, or actual volunteer accounts are processed by these functions.
import type { DemoRequest } from './volunteerWorkspaceDemo';
import type { VolunteerSpecialty } from './volunteerAuthPreview';

export type ProfileDraft = {
  name: string;
  qualification: string;
  experience: string;
  specialties: VolunteerSpecialty[];
  districts: string[];
  certificateUri: string | null;
};

export const PROFILE_SPECIALTIES: VolunteerSpecialty[] = ['disease','nutrition','pests','water','growth','general'];

export function emptyDemoProfile(): ProfileDraft {
  return { name: '', qualification: '', experience: '', specialties: ['disease','nutrition'], districts: [], certificateUri: null };
}

export function validateDemoProfile(value: ProfileDraft, districtCodes: readonly string[]): ProfileDraft {
  const name = value.name.trim();
  const qualification = value.qualification.trim();
  const experience = value.experience.trim();
  const specialties = [...new Set(value.specialties)];
  const districts = [...new Set(value.districts)];
  if (name.length < 2 || name.length > 80) throw new Error('Invalid practice name');
  if (!qualification || qualification.length > 200) throw new Error('Invalid practice qualification');
  if (!/^\d{1,2}$/.test(experience) || Number(experience) > 70) throw new Error('Invalid years of experience');
  if (!specialties.length || specialties.some(s => !PROFILE_SPECIALTIES.includes(s))) throw new Error('Choose a specialty');
  if (!districts.length || districts.some(d => !districtCodes.includes(d))) throw new Error('Choose a valid practice district');
  if (value.certificateUri !== null && !value.certificateUri.trim()) throw new Error('Invalid practice image');
  return { name, qualification, experience: String(Number(experience)), specialties, districts, certificateUri: value.certificateUri };
}

export type DemoPayment = {
  requestId: string;
  amountLkr: number;
  status: 'pending' | 'received';
  createdAt: string;
  receivedAt?: string;
};

export function completedVisits(requests: readonly DemoRequest[]) {
  return requests.filter(r => r.kind === 'visit' && r.status === 'completed');
}
function assertEligible(requests: readonly DemoRequest[], id: string) {
  if (!completedVisits(requests).some(r => r.id === id)) throw new Error('Only completed sample field visits are eligible.');
}
export function addSamplePayment(requests: readonly DemoRequest[], payments: readonly DemoPayment[], id: string, amountLkr: number): DemoPayment[] {
  assertEligible(requests, id);
  if (payments.some(p => p.requestId === id)) throw new Error('Sample payment already exists.');
  if (!Number.isSafeInteger(amountLkr) || amountLkr <= 0 || amountLkr > 1000000) throw new Error('Invalid test amount.');
  return [{ requestId: id, amountLkr, status: 'pending', createdAt: new Date().toISOString() }, ...payments];
}
export function receiveSamplePayment(requests: readonly DemoRequest[], payments: readonly DemoPayment[], id: string): DemoPayment[] {
  assertEligible(requests, id);
  const payment = payments.find(p => p.requestId === id);
  if (!payment || payment.status !== 'pending') throw new Error('Only pending sample payments may be marked received.');
  return payments.map(p => p.requestId === id ? { ...p, status: 'received', receivedAt: new Date().toISOString() } : p);
}
export function samplePaymentSummary(requests: readonly DemoRequest[], payments: readonly DemoPayment[]) {
  const completed = completedVisits(requests);
  const eligible = payments.filter(p => completed.some(r => r.id === p.requestId));
  return {
    completed: completed.length,
    pending: eligible.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amountLkr, 0),
    received: eligible.filter(p => p.status === 'received').reduce((sum, p) => sum + p.amountLkr, 0),
    unrecorded: completed.filter(r => !eligible.some(p => p.requestId === r.id)).length,
  };
}