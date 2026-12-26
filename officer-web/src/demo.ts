// Development-only fixtures — never use these as real government records.
export type Status = 'submitted' | 'reviewing' | 'inspection' | 'correction' | 'verified';
export type Subsidy = 'not-applied' | 'pending' | 'approved' | 'distributed';
export interface FarmerCase {
  id: string;
  name: string;
  district: string;
  submitted: string;
  acres: number;
  estimate: number;
  status: Status;
  subsidy: Subsidy;
  inspectionDate?: string;
}
export const DEMO_LOGIN = { email: 'officer@example.invalid', password: 'Officer123' } as const;
export function checkDemoLogin(email: string, password: string) {
  return email.trim().toLowerCase() === DEMO_LOGIN.email && password === DEMO_LOGIN.password;
}
export const STATUS_LABEL: Record<Status, string> = {
  submitted: 'New application', reviewing: 'Under review', inspection: 'Inspection required',
  correction: 'Correction requested', verified: 'Verified',
};
export const SUBSIDY_LABEL: Record<Subsidy, string> = {
  'not-applied': 'Not applied', pending: 'Pending', approved: 'Approved', distributed: 'Distributed',
};
function day(offset: number): string {
  const now = new Date(Date.now() + 330 * 60000);
  now.setUTCDate(now.getUTCDate() + offset);
  return now.toISOString().slice(0,10);
}
export function demoCases(): FarmerCase[] {
  return [
    { id:'DEMO-FR-008', name:'Sample farmer 08', district:'Badulla', submitted:day(0), acres:2.5, estimate:2.31, status:'submitted', subsidy:'not-applied' },
    { id:'DEMO-FR-007', name:'Sample farmer 07', district:'Kandy', submitted:day(-1), acres:1.8, estimate:1.72, status:'reviewing', subsidy:'not-applied' },
    { id:'DEMO-FR-006', name:'Sample farmer 06', district:'Badulla', submitted:day(-1), acres:3.0, estimate:2.46, status:'inspection', subsidy:'not-applied', inspectionDate:day(1) },
    { id:'DEMO-FR-005', name:'Sample farmer 05', district:'Monaragala', submitted:day(-2), acres:2.0, estimate:1.14, status:'correction', subsidy:'not-applied' },
    { id:'DEMO-FR-004', name:'Sample farmer 04', district:'Kandy', submitted:day(-3), acres:2.2, estimate:2.12, status:'verified', subsidy:'pending' },
    { id:'DEMO-FR-003', name:'Sample farmer 03', district:'Badulla', submitted:day(-4), acres:1.5, estimate:1.47, status:'verified', subsidy:'approved' },
    { id:'DEMO-FR-002', name:'Sample farmer 02', district:'Monaragala', submitted:day(-5), acres:4, estimate:3.91, status:'verified', subsidy:'distributed' },
    { id:'DEMO-FR-001', name:'Sample farmer 01', district:'Badulla', submitted:day(-6), acres:2.75, estimate:2.63, status:'verified', subsidy:'distributed' },
  ];
}
export type Page = 'dashboard'|'farmers'|'fields'|'inspections'|'subsidies'|'distribution'|'reports'|'settings';
export function rowsForPage(rows: readonly FarmerCase[], page: Page): FarmerCase[] {
  return rows.filter(row => {
    if (page === 'fields') return row.status !== 'verified';
    if (page === 'inspections') return row.status === 'inspection';
    if (page === 'subsidies') return row.status === 'verified' && row.subsidy !== 'not-applied';
    if (page === 'distribution') return row.status === 'verified' && (row.subsidy === 'approved' || row.subsidy === 'distributed');
    return true;
  });
}
export function filterCases(rows: readonly FarmerCase[], query: string, status: Status|'all', district: string) {
  const q=query.trim().toLowerCase();
  return rows.filter(row => (status==='all'||row.status===status) && (!district||row.district===district) && (!q||[row.id,row.name,row.district,STATUS_LABEL[row.status],SUBSIDY_LABEL[row.subsidy]].join(' ').toLowerCase().includes(q)));
}
export function summary(rows: readonly FarmerCase[]) {
  return { verified:rows.filter(r=>r.status==='verified').length, pending:rows.filter(r=>r.status!=='verified').length,
    inspections:rows.filter(r=>r.status==='inspection').length,
    approved:rows.filter(r=>r.subsidy==='approved'||r.subsidy==='distributed').length };
}
export function dateLabel(date: string) {
  return new Date(date+'T00:00:00Z').toLocaleDateString('en-LK',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
