import type { CertificateBook } from './Certificate';
import type { DocumentBook } from './documentStatus';
import type { Ledger } from './period';
import { createContext, useContext } from 'react';
import {
  candidateById,
  workInvitations,
  payTerms,
  workRequests,
  type WorkRequest,
  type Candidate,
} from '../../data/mockData';
import type { FinanceState } from './Finance';
export type Role = 'worker' | 'staff' | 'employer' | 'delegate' | 'support' | 'admin' | 'finance' | 'group';
export type Screen = string;
export type Pair = [string, string];
export type Placement = {
  id: string;
  candidateId: string;
  requestId: string;
  stage:
    | 'applied'
    | 'invited'
    | 'accepted'
    | 'assigned'
    | 'confirmed'
    | 'submitted'
    | 'rejected'
    | 'disputed'
    | 'corrected'
    | 'approved'
    | 'expired'
    | 'declined';
  rate: number;
  bill: number;
  unit: 'hour' | 'project' | 'month';
  hours: number;
  firstHours: number;
  rejection?: string;
  appeals?: import('./Appeals').Appeal[];
  reason: string;
  adjustment: number;
  adjustmentReason: string;
  exportReady: boolean;
  invoice: 'draft' | 'issued' | 'reconciled';
  suggestedNote?: string;
  suggested?: number;
  correction?: string;
  proposed?: number;
  shiftDate?: string;
  previousOffer?: { rate: number; unit: Placement['unit'] };
  response?: string;
  fee?: number;
};
export type Entry = { id: string; role: Role; subject: string; message: Pair };
export interface State {
  journey?: import('./space').Journey;
  business?: import('./Business').BusinessState;
  resolution?: import('./Resolution').ResolutionState;
  current: string;
  placements: Placement[];
  requests: WorkRequest[];
  shortlist: string[];
  contacts: {
    candidateId: string;
    note: string;
    placementId?: string;
    action?: 'handoff' | 'follow';
    stage?: Placement['stage'];
  }[];
  reviewed: string[];
  events: Entry[];
  delegate: boolean;
  finance?: FinanceState;
  revision?: string;
  epoch?: string;
  correspondence?: Record<string, { text: string; date: string; assisted: boolean; role: Role }[]>;
  documents?: DocumentBook;
  certificates?: CertificateBook;
  ledger?: Ledger;
  jobWindows?: Record<string, { start: string; end: string; deadline?: string }>;
  interviews?: Record<
    string,
    {
      date: string;
      time: string;
      by: Role;
      status: 'scheduled' | 'confirmed' | 'unavailable' | 'cancelled';
    }[]
  >;
  saved: string[];
  picked: string[];
  applications: {
    candidateId: string;
    requestId: string;
    note?: string;
    profile?: import('./space').Profile;
    status?: 'shortlisted' | 'rejected';
  }[];
}
export const named = (o: { nameEn: string; nameAr: string }, ar: boolean) => (ar ? o.nameAr : o.nameEn);
export function when(iso: string, ar: boolean) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat(ar ? 'ar-KW-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}
export const money = (f: number) => (Math.round(f) / 1000).toFixed(3) + ' KWD';
export const digits = (s: string) =>
  s
    .trim()
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace('٫', '.');
export const fils = (s: string) => Math.round(Number(digits(s)) * 1000);
export const eligible = (p: Candidate) => p.idCardStatus === 'Verified' && !p.assigned;
export const remaining = (_d: State, r: WorkRequest) => Math.max(0, r.headcount - r.filled);
export const hoursPay = (p: Placement) =>
  p.stage === 'rejected' ? 0 : Math.round((p.unit === 'hour' ? p.hours : 1) * p.rate) + p.adjustment;
export const labor = (p: Placement) => Math.round((p.unit === 'hour' ? p.hours : 1) * p.bill);
export const feeFor = (p: Placement) => (p.hours > 0 ? (p.fee ?? 0) : 0);
export const charge = (p: Placement) => labor(p) + feeFor(p);
export function makePlacement(
  id: string,
  candidateId: string,
  requestId: string,
  rate: number,
  bill: number,
  unit: Placement['unit'],
  stage: Placement['stage'],
): Placement {
  return {
    id,
    candidateId,
    requestId,
    rate,
    fee: unit === 'hour' ? fils(payTerms.find((x) => x.requestId === requestId)?.transferCostKwd ?? '0') : 0,
    bill,
    unit,
    stage,
    hours: 0,
    firstHours: 0,
    reason: '',
    adjustment: 0,
    adjustmentReason: '',
    exportReady: false,
    invoice: 'draft',
  };
}
export function seed(): State {
  const placements = workInvitations.map((i) => {
    // A request's existing terms suggest a rate. Never copy its signatory or hours.
    const terms = payTerms.find((x) => x.requestId === i.requestId);
    return makePlacement(
      i.id,
      i.candidateId,
      i.requestId,
      terms ? fils(terms.candidateRateKwd) : 0,
      terms ? fils(terms.companyRateKwd) : 0,
      terms?.unit ?? 'hour',
      i.status === 'Expired'
        ? 'expired'
        : i.status === 'Declined'
          ? 'declined'
          : i.status === 'Accepted'
            ? 'accepted'
            : 'invited',
    );
  });
  const first = placements.find(
    (p) => p.stage === 'invited' && p.rate && eligible(candidateById(p.candidateId)!),
  )!;
  return {
    current: first.id,
    placements,
    requests: structuredClone(workRequests),
    shortlist: [],
    contacts: [],
    reviewed: [],
    saved: [],
    picked: [],
    applications: [],
    delegate: true,
    events: [],
  };
}
export const roleLabels: Record<Role, Pair> = {
  worker: ['Job seeker', 'الباحث عن عمل'],
  staff: ['Staff', 'التوظيف'],
  employer: ['Employer', 'صاحب العمل'],
  delegate: ['Delegate', 'المندوب'],
  support: ['Support', 'الدعم'],
  admin: ['Admin', 'الإدارة'],
  group: ['Group office', 'إدارة المجموعة'],
  finance: ['Finance', 'المالية'],
};
export const labels: Record<Placement['stage'], Pair> = {
  applied: ['Applied', 'تم التقديم'],
  invited: ['Invited', 'دعوة للعمل'],
  accepted: ['Accepted', 'تم قبول الدعوة'],
  assigned: ['Assigned', 'تم الإسناد'],
  confirmed: ['Confirmed', 'مؤكد'],
  rejected: ['Hours rejected', 'رُفضت الساعات'],
  submitted: ['Hours submitted', 'أُرسلت الساعات'],
  disputed: ['Hours disputed', 'اعتراض على الساعات'],
  corrected: ['Hours corrected', 'عُدّلت الساعات'],
  approved: ['Hours approved', 'اعتُمدت الساعات'],
  expired: ['Expired', 'منتهية'],
  declined: ['Declined', 'مرفوضة'],
};
export const placed = (p: Placement) =>
  ['assigned', 'confirmed', 'submitted', 'rejected', 'disputed', 'corrected', 'approved'].includes(p.stage);
export type T = (en: string, ar: string) => string;
export interface Hub {
  next?: boolean;
  t: T;
  ar: boolean;
  role: Role;
  screen: Screen;
  active?: boolean;
  /** The person in the A/B exercise, independent of the selected Grantee in Preview options. */
  personalSeat?: boolean;
  detail: string;
  data: State;
  person: Candidate;
  request: WorkRequest;
  primary: Placement;
  save: (message: Pair, recipe: (draft: State) => void, targetId?: string) => boolean;
  open: (id: string) => void;
  close: () => void;
  go: (screen: string, id?: string) => void;
  switchSeat: (r: Role, s?: string, id?: string) => void;
  inspect: (p: Placement) => void;
  focusCase: (id: string) => void;
  notify: (text: string) => void;
}
export const Context = createContext<Hub | null>(null);
export function useHub() {
  const h = useContext(Context);
  if (!h) throw Error('Missing workspace');
  return h;
}
