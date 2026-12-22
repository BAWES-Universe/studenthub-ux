import type { HoursEntry, PayTerms, WorkInvitation } from '../../data/mockData';

export type Lang = 'en' | 'ar';
export type Theme = 'light' | 'dark';
export type Role = 'worker' | 'employer' | 'staff' | 'admin' | 'finance';
export type Touchpoint = 'Standalone Web' | 'CoWebsite' | 'Reply Card / Brick Artifact' | 'Agent-only';

export type InviteView = 'active' | 'accepted' | 'expired' | 'ineligible';

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  role: Role | 'system';
  action: string;
  detail: string;
  caseId?: string;
}

export interface ContactNote {
  id: string;
  candidateId: string;
  at: string;
  by: string;
  channel: 'In-app' | 'Visit' | 'Note';
  textEn: string;
  textAr: string;
}

export interface HoursCase extends HoursEntry {
  disputeReason: string | null;
  correctedHours: number | null;
  correctionNote: string | null;
  originalHours: number;
}

export interface LiveInvitation extends WorkInvitation {
  view: InviteView;
  ineligibleReasonEn: string | null;
  ineligibleReasonAr: string | null;
}

export interface LivePay extends PayTerms {}

export interface DraftInvoice {
  id: string;
  companyId: string;
  status: 'Draft' | 'Issued';
  lines: { description: string; sourceIds: string[]; quantity: number; unitPriceKwd: string; amountKwd: string }[];
  totalKwd: string;
}

export interface QueueReturn {
  hash: string;
  scrollY: number;
}

export type Route =
  | { name: 'home' }
  | { name: 'discover'; inviteId?: string }
  | { name: 'invite'; inviteId: string }
  | { name: 'worker'; page: string }
  | { name: 'employer'; page: string }
  | { name: 'staff'; page: string; candidateId?: string }
  | { name: 'admin'; page: string }
  | { name: 'finance'; page: string }
  | { name: 'case'; caseId: string }
  | { name: 'brick' };
