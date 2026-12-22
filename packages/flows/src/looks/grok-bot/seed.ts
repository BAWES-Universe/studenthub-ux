import {
  candidateById,
  hoursEntries,
  payTerms,
  requestById,
  workInvitations,
  type Candidate,
  type WorkInvitation,
  type WorkRequest,
} from '../../data/mockData';
import { addKwd, mulKwd } from './money';
import type { AuditEvent, ContactNote, DraftInvoice, HoursCase, InviteView, LiveInvitation } from './types';

export const DEMO_WORKER_ID = 'C-1013';
export const LOOP_WORKER_ID = 'C-1001';
export const LOOP_CASE_ID = 'TS-R-1042-03';
export const LOOP_INVITE_ID = 'INV-W-002';
export const EXPIRED_INVITE_ID = 'INV-W-007';
export const INELIGIBLE_INVITE_ID = 'INV-W-008';
export const ACCEPTED_INVITE_ID = 'INV-W-001';

export const OFFER_RATES: Record<string, { candidate: string; company: string; unit: 'hour' | 'project' | 'month' }> = {
  'R-1042': { candidate: '3.250', company: '5.000', unit: 'hour' },
  'R-1043': { candidate: '45.000', company: '70.000', unit: 'project' },
  'R-1044': { candidate: '2.750', company: '4.250', unit: 'hour' },
  'R-1045': { candidate: '320.000', company: '410.000', unit: 'month' },
  'R-1046': { candidate: '3.000', company: '4.750', unit: 'hour' },
};

export function eligibility(c: Candidate, req: WorkRequest): { ok: boolean; en: string; ar: string } {
  if (c.idCardStatus !== 'Verified') {
    return { ok: false, en: 'Civil ID is not verified.', ar: 'البطاقة المدنية غير موثّقة.' };
  }
  if (!c.profileComplete) {
    return { ok: false, en: 'Profile is incomplete.', ar: 'الملف غير مكتمل.' };
  }
  const overlap = req.shifts.some((s) => c.availability.includes(s) || c.availability.includes('Full time'));
  if (!overlap) {
    return { ok: false, en: 'Availability does not match this shift.', ar: 'التوفر لا يطابق هذه الوردية.' };
  }
  return { ok: true, en: 'ID verified, profile complete, shift matches.', ar: 'البطاقة موثّقة والملف مكتمل والوردية مناسبة.' };
}

export function inviteView(inv: WorkInvitation): LiveInvitation {
  const c = candidateById(inv.candidateId);
  const req = requestById(inv.requestId);
  let view: InviteView = 'active';
  let ineligibleReasonEn: string | null = null;
  let ineligibleReasonAr: string | null = null;
  if (inv.status === 'Accepted') view = 'accepted';
  else if (inv.status === 'Expired' || inv.status === 'Declined') view = 'expired';
  else if (c && req) {
    const el = eligibility(c, req);
    if (!el.ok) {
      view = 'ineligible';
      ineligibleReasonEn = el.en;
      ineligibleReasonAr = el.ar;
    }
  }
  return { ...inv, view, ineligibleReasonEn, ineligibleReasonAr };
}

export function seedInvitations(): LiveInvitation[] {
  return workInvitations.map(inviteView);
}

export function seedHours(): HoursCase[] {
  return hoursEntries.map((h) => ({
    ...h,
    disputeReason: h.status === 'Rejected' ? 'Clock mismatch on the made-up roster.' : null,
    correctedHours: null,
    correctionNote: null,
    originalHours: h.hours,
  }));
}

export function seedPay() {
  return payTerms.map((p) => ({ ...p }));
}

export function seedAudit(): AuditEvent[] {
  return [
    {
      id: 'AUD-01',
      at: '2026-12-14T09:00:00',
      actor: 'Staff · Layla Hadi',
      role: 'staff',
      action: 'Invitation sent',
      detail: 'INV-W-002 sent to Reem Al-Fadhli for R-1042.',
      caseId: 'INV-W-002',
    },
    {
      id: 'AUD-02',
      at: '2026-12-16T11:20:00',
      actor: 'Noor Salem',
      role: 'worker',
      action: 'Invitation accepted',
      detail: 'INV-W-001 accepted. CTR-1042 signed at 3.250 KWD / hour.',
      caseId: 'INV-W-001',
    },
    {
      id: 'AUD-03',
      at: '2026-12-20T22:10:00',
      actor: 'Noor Salem',
      role: 'worker',
      action: 'Hours submitted',
      detail: 'TS-R-1042-03 manual entry, 6.000 hours, pending employer review.',
      caseId: LOOP_CASE_ID,
    },
  ];
}

export function seedContacts(): ContactNote[] {
  return [
    {
      id: 'CN-01',
      candidateId: 'C-1001',
      at: '2026-12-15',
      by: 'Staff · Layla Hadi',
      channel: 'In-app',
      textEn: 'Confirmed evening availability for Dana Coffee Salmiya.',
      textAr: 'أكدت التوفر المسائي لقهوة دانة السالمية.',
    },
    {
      id: 'CN-02',
      candidateId: 'C-1013',
      at: '2026-12-14',
      by: 'Staff · Omar Nasser',
      channel: 'Note',
      textEn: 'Barista level 1 on file. Invitation INV-W-002 marked seen.',
      textAr: 'باريستا مستوى 1 في الملف. الدعوة INV-W-002 شوهدت.',
    },
    {
      id: 'CN-03',
      candidateId: 'C-1005',
      at: '2026-12-19',
      by: 'Support · Huda Karim',
      channel: 'In-app',
      textEn: 'ID card expired. Invitation cannot be accepted until review.',
      textAr: 'البطاقة منتهية. لا يمكن قبول الدعوة قبل المراجعة.',
    },
  ];
}

export function draftInvoiceFromHours(hours: HoursCase[], companyId: string): DraftInvoice {
  const lines = hours
    .filter((h) => h.status === 'Approved')
    .map((h) => {
      const pay = payTerms.find((p) => p.id === h.payTermsId);
      const rate = pay?.companyRateKwd ?? '0.000';
      const qty = h.correctedHours ?? h.hours;
      return {
        description: `${h.candidateId} · ${h.id} · approved hours`,
        sourceIds: [h.payTermsId, h.id],
        quantity: qty,
        unitPriceKwd: rate,
        amountKwd: mulKwd(rate, qty),
      };
    })
    .filter((line) => {
      const pay = payTerms.find((p) => line.sourceIds.includes(p.id));
      return pay?.companyId === companyId;
    });
  const totalKwd = lines.reduce((acc, line) => addKwd(acc, line.amountKwd), '0.000');
  return { id: 'INV-DRAFT-1042', companyId, status: 'Draft', lines, totalKwd };
}

export function workerPayFromHours(hours: HoursCase[], candidateId: string): { approvedHours: number; pendingHours: number; amountKwd: string } {
  const mine = hours.filter((h) => h.candidateId === candidateId);
  let approvedHours = 0;
  let pendingHours = 0;
  let amount = '0.000';
  for (const h of mine) {
    const qty = h.correctedHours ?? h.hours;
    const pay = payTerms.find((p) => p.id === h.payTermsId);
    if (h.status === 'Approved') {
      approvedHours += qty;
      if (pay) amount = addKwd(amount, mulKwd(pay.candidateRateKwd, qty));
    } else if (h.status === 'Pending') pendingHours += qty;
  }
  return { approvedHours, pendingHours, amountKwd: amount };
}

export const IMPORT_ROWS = [
  { row: 1, candidateId: 'C-1001', date: '2026-12-21', hours: '5.000', ok: true, error: '' },
  { row: 2, candidateId: 'C-1009', date: '2026-12-21', hours: '4.000', ok: true, error: '' },
  { row: 3, candidateId: 'C-1016', date: '2026-12-21', hours: 'eight', ok: false, error: 'Hours must be a number with up to 3 decimals.' },
  { row: 4, candidateId: 'C-1027', date: '2026-12-21', hours: '0.000', ok: true, error: 'Monthly salary row — hours stay 0.000.' },
];

export const GRANTS = [
  { id: 'GR-01', who: 'Delegate · Rania Fadel', scope: 'Dana Coffee · hours approve/dispute', canInvoice: false },
  { id: 'GR-02', who: 'Employer · Dana Coffee House', scope: 'Own stores, shortlist, invoices', canInvoice: true },
  { id: 'GR-03', who: 'Staff · Layla Hadi', scope: 'Search, assign, document review', canInvoice: false },
  { id: 'GR-04', who: 'Finance · Nasser Demo', scope: 'Hours, export prep, reconciliation', canInvoice: true },
];
