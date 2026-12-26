// Local development workflow only: no real field, payment, or GPS verification.
import { changeDemoRequest, createDemoRequests, type DemoRequest } from './volunteerWorkspaceDemo';

export type VisitReportInput = {
  observations: string;
  recommendations: string;
  photos: string[];
};
export type VisitRecord = {
  startedAt: string;
  completedAt?: string;
  report?: VisitReportInput;
};
// Sri Lanka calendar days are derived without depending on the device timezone.
// Each workspace has a fixed 14-day practice window.
export const VISIT_SLOTS = ['08:00–10:00', '10:30–12:30', '14:00–16:00'] as const;
export type VisitSlot = 0 | 1 | 2;
export type BookingSlot = { date: string; slot: VisitSlot };
export type VisitCalendar = {
  baseDate: string;
  appointments: Record<string, BookingSlot>;
  closed: string[];
};
export type SlotIssue = 'closed' | 'booked' | 'unassigned';

export function sriLankaDate(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10);
}
export function addCalendarDays(date: string, days: number): string {
  const value = new Date(date + 'T00:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function formatVisitDate(date: string, language: string, short = false): string {
  const locale = language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-LK';
  const value = new Date(date + 'T00:00:00Z');
  return value.toLocaleDateString(locale, {
    timeZone: 'UTC', weekday: short ? 'short' : 'long', day: 'numeric', month: short ? 'short' : 'long',
  });
}
export function slotKey(date: string, slot: VisitSlot): string { return date + ':' + slot; }
function isCalendarDate(calendar: VisitCalendar, date: string) {
  return Array.from({ length: 14 }, (_, i) => addCalendarDays(calendar.baseDate, i)).includes(date);
}
export function bookedVisit(state: VolunteerWorkspaceState, date: string, slot: VisitSlot, exceptId?: string): DemoRequest | undefined {
  return state.requests.find(r => {
    const appointment = state.calendar.appointments[r.id];
    return r.id !== exceptId && r.kind === 'visit' && (r.status === 'accepted' || r.status === 'completed') &&
      appointment?.date === date && appointment.slot === slot;
  });
}
export function appointmentIssue(state: VolunteerWorkspaceState, id: string): SlotIssue | null {
  const appointment = state.calendar.appointments[id];
  if (!appointment || !isCalendarDate(state.calendar, appointment.date) || ![0,1,2].includes(appointment.slot)) return 'unassigned';
  if (bookedVisit(state, appointment.date, appointment.slot, id)) return 'booked';
  if (state.calendar.closed.includes(slotKey(appointment.date, appointment.slot))) return 'closed';
  return null;
}
export function toggleVisitSlot(state: VolunteerWorkspaceState, date: string, slot: VisitSlot): VolunteerWorkspaceState {
  if (!isCalendarDate(state.calendar, date) || ![0,1,2].includes(slot)) throw new Error('Invalid calendar slot.');
  if (bookedVisit(state, date, slot)) throw new Error('An accepted appointment cannot be blocked.');
  const key = slotKey(date, slot);
  const closed = state.calendar.closed.includes(key) ? state.calendar.closed.filter(x => x !== key) : [...state.calendar.closed, key];
  return { ...state, calendar: { ...state.calendar, closed } };
}

export type VolunteerWorkspaceState = {
  requests: DemoRequest[];
  visits: Record<string, VisitRecord>;
  calendar: VisitCalendar;
};

export function createVisitWorkspace(): VolunteerWorkspaceState {
  const requests = createDemoRequests();
  const baseDate = sriLankaDate();
  const appointments: Record<string, BookingSlot> = {};
  for (const r of requests) {
    if (r.kind === 'visit') appointments[r.id] = {
      date: addCalendarDays(baseDate, r.slot === 'today' ? 0 : r.slot === 'tomorrow' ? 1 : 2),
      slot: r.slot === 'nextDay' ? 1 : 0,
    };
  }
  return { requests, visits: {}, calendar: { baseDate, appointments, closed: [] } };
}

function acceptedVisit(state: VolunteerWorkspaceState, id: string) {
  const request = state.requests.find(r => r.id === id);
  if (!request || request.kind !== 'visit' || request.status !== 'accepted') {
    throw new Error('Only accepted sample field visits can be inspected.');
  }
}

export function decideWorkspaceRequest(
  state: VolunteerWorkspaceState,
  id: string,
  next: 'accepted' | 'declined' | 'completed',
  available: boolean,
): VolunteerWorkspaceState {
  const request = state.requests.find(r => r.id === id);
  if (request?.kind === 'visit' && next === 'completed') {
    throw new Error('Complete a field visit using an inspection report.');
  }
  if (request?.kind === 'visit' && next === 'accepted') {
    const issue = appointmentIssue(state, id);
    if (issue) throw new Error('Sample appointment slot is ' + issue);
  }
  return { ...state, requests: changeDemoRequest(state.requests, id, next, available) };
}

export function startDemoVisit(state: VolunteerWorkspaceState, id: string): VolunteerWorkspaceState {
  acceptedVisit(state, id);
  if (state.visits[id]) throw new Error('Inspection already started.');
  return { ...state, visits: { ...state.visits, [id]: { startedAt: new Date().toISOString() } } };
}

export function finishDemoVisit(
  state: VolunteerWorkspaceState,
  id: string,
  input: VisitReportInput,
): VolunteerWorkspaceState {
  acceptedVisit(state, id);
  const record = state.visits[id];
  if (!record || record.completedAt) throw new Error('Start the inspection first.');
  const observations = input.observations.trim();
  const recommendations = input.recommendations.trim();
  if (!observations || !recommendations || observations.length > 1500 || recommendations.length > 1500) {
    throw new Error('Enter valid observation and recommendation text.');
  }
  if (input.photos.length > 3 || input.photos.some(uri => typeof uri !== 'string' || !uri.trim())) {
    throw new Error('Invalid sample attachments.');
  }
  return {
    ...state,
    requests: changeDemoRequest(state.requests, id, 'completed', false),
    visits: {
      ...state.visits,
      [id]: {
        ...record,
        completedAt: new Date().toISOString(),
        report: { observations, recommendations, photos: [...input.photos] },
      },
    },
  };
}