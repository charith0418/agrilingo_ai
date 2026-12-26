// Frontend test fixtures only. Never import these into production authentication.
export const VOLUNTEER_DEMO = {
  contact: 'volunteer@example.invalid',
  password: 'Volunteer123',
  reference: 'DEMO-VOL-001',
} as const;

export type VolunteerSpecialty = 'disease' | 'nutrition' | 'pests' | 'water' | 'growth' | 'general';
export type VolunteerMode = 'remote' | 'visit' | 'both';
export type VolunteerDraft = {
  name: string;
  contact: string;
  password: string;
  confirmPassword: string;
  qualification: string;
  experience: string;
  specialties: VolunteerSpecialty[];
  districts: string[];
  mode: VolunteerMode | null;
  samplePhotoUri: string | null;
};

export function emptyVolunteerDraft(): VolunteerDraft {
  return {
    name: '', contact: '', password: '', confirmPassword: '',
    qualification: '', experience: '', specialties: [], districts: [],
    mode: null, samplePhotoUri: null,
  };
}

export type VolunteerError =
  | 'name' | 'contact' | 'password' | 'confirmPassword'
  | 'qualification' | 'experience' | 'specialties' | 'districts' | 'mode';

export function validateVolunteerStep(draft: VolunteerDraft, step: number): VolunteerError | null {
  if (step === 0) {
    if (draft.name.trim().length < 2) return 'name';
    const contact = draft.contact.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) &&
        !/^(?:\+94|0)7\d{8}$/.test(contact.replace(/[\s-]/g, ''))) return 'contact';
    if (draft.password.length < 8 || !/[A-Za-z]/.test(draft.password) || !/\d/.test(draft.password)) return 'password';
    if (draft.password !== draft.confirmPassword) return 'confirmPassword';
  }
  if (step === 1) {
    if (!draft.qualification.trim()) return 'qualification';
    if (!/^\d{1,2}$/.test(draft.experience.trim()) || Number(draft.experience) > 70) return 'experience';
  }
  if (step === 2) {
    if (!draft.specialties.length) return 'specialties';
    if (!draft.mode) return 'mode';
    if (draft.mode !== 'remote' && !draft.districts.length) return 'districts';
  }
  return null;
}

export function demoVolunteerLogin(contact: string, password: string): boolean {
  return contact.trim().toLowerCase() === VOLUNTEER_DEMO.contact && password === VOLUNTEER_DEMO.password;
}

export function createVolunteerDemoApplication(draft: VolunteerDraft): { reference: string; status: 'pending' } {
  for (let step = 0; step < 3; step++) {
    if (validateVolunteerStep(draft, step)) throw new Error('Incomplete demo application');
  }
  // No submitted draft, password, photo or identity is persisted.
  return { reference: 'DEMO-VOL-' + Date.now().toString(36).toUpperCase(), status: 'pending' };
}