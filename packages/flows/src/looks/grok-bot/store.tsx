import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { candidateById, requestById } from '../../data/mockData';
import { emptyFilters, type FilterState } from './filters';
import { addKwd, mulKwd } from './money';
import {
  DEMO_WORKER_ID,
  LOOP_CASE_ID,
  LOOP_WORKER_ID,
  OFFER_RATES,
  seedAudit,
  seedContacts,
  seedHours,
  seedInvitations,
  seedPay,
} from './seed';
import type {
  AuditEvent,
  ContactNote,
  DraftInvoice,
  HoursCase,
  Lang,
  LiveInvitation,
  LivePay,
  QueueReturn,
  Role,
  Theme,
} from './types';

const STORAGE = 'gb-studenthub-mock-v1';

export interface StoreState {
  lang: Lang;
  theme: Theme;
  role: Role;
  brickOpen: boolean;
  panel: boolean;
  workerId: string;
  employerCompanyId: string;
  delegateMode: boolean;
  invitations: LiveInvitation[];
  hours: HoursCase[];
  pay: LivePay[];
  invoices: DraftInvoice[];
  audit: AuditEvent[];
  contacts: ContactNote[];
  filters: FilterState;
  selectedIds: string[];
  shortlist: string[];
  openCandidateId: string | null;
  queueReturn: QueueReturn | null;
  denied: string | null;
  saveError: string | null;
  salaryDraft: string;
  adjustDraft: string;
  failNextSave: boolean;
  adminOrgId: string;
  paletteOpen: boolean;
  lastSearchMs: number;
  lastPaletteMs: number;
  demoNote: string | null;
}

type Action =
  | { type: 'hydrate'; state: StoreState }
  | { type: 'patch'; patch: Partial<StoreState> }
  | { type: 'audit'; event: Omit<AuditEvent, 'id' | 'at'> };

function nowIso() {
  return new Date().toISOString();
}

function initial(lang: Lang): StoreState {
  const hours = seedHours();
  return {
    lang,
    theme: 'light',
    role: 'worker',
    brickOpen: false,
    panel: false,
    workerId: DEMO_WORKER_ID,
    employerCompanyId: 'CO-01',
    delegateMode: false,
    invitations: seedInvitations(),
    hours,
    pay: seedPay(),
    invoices: [liveDraft(hours, seedPay(), 'CO-01'), liveDraft(hours, seedPay(), 'CO-05'), liveDraft(hours, seedPay(), 'CO-02')],
    audit: seedAudit(),
    contacts: seedContacts(),
    filters: emptyFilters(),
    selectedIds: [],
    shortlist: [],
    openCandidateId: null,
    queueReturn: null,
    denied: null,
    saveError: null,
    salaryDraft: '3.250',
    adjustDraft: '0.250',
    failNextSave: false,
    adminOrgId: 'ORG-001',
    paletteOpen: false,
    lastSearchMs: 0,
    lastPaletteMs: 0,
    demoNote: null,
  };
}

export function liveDraft(hours: HoursCase[], pay: LivePay[], companyId: string): DraftInvoice {
  const lines = hours
    .filter((h) => h.status === 'Approved')
    .flatMap((h) => {
      const terms = pay.find((p) => p.id === h.payTermsId);
      if (!terms || terms.companyId !== companyId) return [];
      const qty = h.correctedHours ?? h.hours;
      return [
        {
          description: `${h.candidateId} · ${h.id}`,
          sourceIds: [h.payTermsId, h.id],
          quantity: qty,
          unitPriceKwd: terms.companyRateKwd,
          amountKwd: mulKwd(terms.companyRateKwd, qty),
        },
      ];
    });
  return {
    id: `INV-DRAFT-${companyId}`,
    companyId,
    status: 'Draft',
    lines,
    totalKwd: lines.reduce((acc, l) => addKwd(acc, l.amountKwd), '0.000'),
  };
}

export function liveWorkerPay(hours: HoursCase[], pay: LivePay[], candidateId: string) {
  const mine = hours.filter((h) => h.candidateId === candidateId);
  let approvedHours = 0;
  let pendingHours = 0;
  let disputedHours = 0;
  let amountKwd = '0.000';
  for (const h of mine) {
    const qty = h.correctedHours ?? h.hours;
    const terms = pay.find((p) => p.id === h.payTermsId);
    if (h.status === 'Approved') {
      approvedHours += qty;
      if (terms) amountKwd = addKwd(amountKwd, mulKwd(terms.candidateRateKwd, qty));
    } else if (h.status === 'Pending') pendingHours += qty;
    else disputedHours += qty;
  }
  return { approvedHours, pendingHours, disputedHours, amountKwd };
}

function reducer(state: StoreState, action: Action): StoreState {
  if (action.type === 'hydrate') return action.state;
  if (action.type === 'patch') return { ...state, ...action.patch };
  const event: AuditEvent = {
    ...action.event,
    id: `AUD-${String(state.audit.length + 1).padStart(2, '0')}`,
    at: nowIso(),
  };
  return { ...state, audit: [event, ...state.audit] };
}

interface StoreApi {
  state: StoreState;
  patch: (patch: Partial<StoreState>) => void;
  audit: (event: Omit<AuditEvent, 'id' | 'at'>) => void;
  reset: () => void;
  acceptInvite: (id: string) => void;
  declineInvite: (id: string) => void;
  assign: (candidateId: string, requestId: string) => void;
  confirmPlacement: (payId: string) => void;
  approveHours: (id: string) => void;
  disputeHours: (id: string, reason: string) => void;
  correctHours: (id: string, hours: number, note: string) => void;
  tryIssueInvoice: () => void;
  saveSalary: () => void;
  toggleSelect: (id: string) => void;
  toggleShortlist: (id: string) => void;
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, lang, initial);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoreState;
      dispatch({ type: 'hydrate', state: { ...initial(lang), ...parsed, lang: parsed.lang ?? lang, paletteOpen: false } });
    } catch {
      /* keep seed */
    }
  }, [lang]);

  useEffect(() => {
    const persisted = { ...state, paletteOpen: false };
    sessionStorage.setItem(STORAGE, JSON.stringify(persisted));
    document.documentElement.lang = state.lang;
  }, [state]);

  const patch = useCallback((p: Partial<StoreState>) => dispatch({ type: 'patch', patch: p }), []);
  const audit = useCallback((event: Omit<AuditEvent, 'id' | 'at'>) => dispatch({ type: 'audit', event }), []);

  const reset = useCallback(() => {
    sessionStorage.removeItem(STORAGE);
    dispatch({ type: 'hydrate', state: initial(state.lang) });
  }, [state.lang]);

  const acceptInvite = useCallback(
    (id: string) => {
      const inv = state.invitations.find((i) => i.id === id);
      if (!inv || inv.view !== 'active') return;
      const invitations = state.invitations.map((i) =>
        i.id === id ? { ...i, status: 'Accepted' as const, view: 'accepted' as const, respondedAt: '2026-12-22' } : i,
      );
      patch({ invitations, demoNote: 'Invitation accepted. Staff can assign with both rates.' });
      audit({
        actor: candidateById(inv.candidateId)?.nameEn ?? inv.candidateId,
        role: 'worker',
        action: 'Invitation accepted',
        detail: `${id} accepted for ${inv.requestId}.`,
        caseId: id,
      });
    },
    [state.invitations, patch, audit],
  );

  const declineInvite = useCallback(
    (id: string) => {
      const inv = state.invitations.find((i) => i.id === id);
      if (!inv || inv.view !== 'active') return;
      patch({
        invitations: state.invitations.map((i) =>
          i.id === id ? { ...i, status: 'Declined' as const, view: 'expired' as const, respondedAt: '2026-12-22' } : i,
        ),
      });
      audit({
        actor: candidateById(inv.candidateId)?.nameEn ?? inv.candidateId,
        role: 'worker',
        action: 'Invitation declined',
        detail: `${id} declined.`,
        caseId: id,
      });
    },
    [state.invitations, patch, audit],
  );

  const assign = useCallback(
    (candidateId: string, requestId: string) => {
      const req = requestById(requestId);
      if (!req) return;
      const rates = OFFER_RATES[requestId] ?? { candidate: '3.000', company: '4.500', unit: 'hour' as const };
      const id = `CTR-${candidateId.slice(2)}-${requestId.slice(2)}`;
      const pay: LivePay = {
        id,
        candidateId,
        companyId: req.companyId,
        storeId: req.storeId,
        requestId,
        model: rates.unit === 'hour' ? 'hourly' : rates.unit === 'project' ? 'fixed_price' : 'monthly_salary',
        candidateRateKwd: rates.candidate,
        companyRateKwd: rates.company,
        unit: rates.unit,
        salaryDay: rates.unit === 'month' ? 28 : null,
        transferCostKwd: '0.250',
        startDate: req.startDate,
        endDate: req.endDate,
        status: 'Draft',
        signedAt: null,
      };
      const nextPay = [...state.pay.filter((p) => p.id !== id), pay];
      patch({ pay: nextPay, demoNote: 'Assignment saved with candidate and company rates.' });
      audit({
        actor: 'Staff · Layla Hadi',
        role: 'staff',
        action: 'Candidate assigned',
        detail: `${candidateId} assigned to ${requestId} at ${rates.candidate} / ${rates.company} KWD.`,
        caseId: id,
      });
    },
    [state.pay, patch, audit],
  );

  const confirmPlacement = useCallback(
    (payId: string) => {
      const pay = state.pay.map((p) => (p.id === payId ? { ...p, status: 'Active' as const, signedAt: '2026-12-22' } : p));
      patch({ pay, demoNote: 'Placement confirmed. Hours can now be approved.' });
      audit({
        actor: 'Employer · Dana Coffee House',
        role: 'employer',
        action: 'Placement confirmed',
        detail: `${payId} is now active.`,
        caseId: payId,
      });
    },
    [state.pay, patch, audit],
  );

  const refreshMoney = useCallback(
    (hours: HoursCase[], pay: LivePay[]) => ({
      hours,
      invoices: [liveDraft(hours, pay, 'CO-01'), liveDraft(hours, pay, 'CO-05'), liveDraft(hours, pay, 'CO-02')],
    }),
    [],
  );

  const approveHours = useCallback(
    (id: string) => {
      if (state.delegateMode && state.role === 'employer') {
        /* scoped delegate MAY approve hours */
      }
      const hours = state.hours.map((h) => (h.id === id ? { ...h, status: 'Approved' as const } : h));
      patch({ ...refreshMoney(hours, state.pay), demoNote: 'Hours approved. Pay and draft invoice updated.' });
      audit({
        actor: state.delegateMode ? 'Delegate · Rania Fadel' : 'Employer · Dana Coffee House',
        role: 'employer',
        action: 'Hours approved',
        detail: `${id} approved.`,
        caseId: id,
      });
    },
    [state.hours, state.pay, state.delegateMode, patch, audit, refreshMoney],
  );

  const disputeHours = useCallback(
    (id: string, reason: string) => {
      const hours = state.hours.map((h) =>
        h.id === id ? { ...h, status: 'Rejected' as const, disputeReason: reason } : h,
      );
      patch({ ...refreshMoney(hours, state.pay), demoNote: 'Timesheet disputed. Staff queue now shows the case.' });
      audit({
        actor: state.delegateMode ? 'Delegate · Rania Fadel' : 'Employer · Dana Coffee House',
        role: 'employer',
        action: 'Timesheet disputed',
        detail: `${id}: ${reason}`,
        caseId: id,
      });
    },
    [state.hours, state.pay, state.delegateMode, patch, audit, refreshMoney],
  );

  const correctHours = useCallback(
    (id: string, hoursValue: number, note: string) => {
      const hours = state.hours.map((h) =>
        h.id === id
          ? {
              ...h,
              hours: hoursValue,
              correctedHours: hoursValue,
              correctionNote: note,
              status: 'Approved' as const,
            }
          : h,
      );
      patch({
        ...refreshMoney(hours, state.pay),
        demoNote: 'Correction is live on worker pay, staff queue, and employer draft invoice.',
      });
      audit({
        actor: 'Staff · Layla Hadi',
        role: 'staff',
        action: 'Hours corrected once',
        detail: `${id} corrected to ${hoursValue.toFixed(3)} hours. ${note}`,
        caseId: id,
      });
    },
    [state.hours, state.pay, patch, audit, refreshMoney],
  );

  const tryIssueInvoice = useCallback(() => {
    if (state.delegateMode) {
      patch({ denied: 'invoice' });
      audit({
        actor: 'Delegate · Rania Fadel',
        role: 'employer',
        action: 'Denied action',
        detail: 'Scoped delegate tried to issue an invoice outside hours scope.',
      });
      return;
    }
    patch({
      invoices: state.invoices.map((inv) =>
        inv.companyId === state.employerCompanyId ? { ...inv, status: 'Issued' as const } : inv,
      ),
    });
    audit({
      actor: 'Employer · Dana Coffee House',
      role: 'employer',
      action: 'Invoice issued',
      detail: 'Draft invoice marked issued in this mock. No money moved.',
    });
  }, [state.delegateMode, state.invoices, state.employerCompanyId, patch, audit]);

  const saveSalary = useCallback(() => {
    if (state.failNextSave) {
      patch({ saveError: 'fail', failNextSave: false });
      audit({
        actor: 'Finance · Nasser Demo',
        role: 'finance',
        action: 'Save failed',
        detail: 'Salary input save failed. Draft values were kept.',
      });
      return;
    }
    patch({ saveError: null, demoNote: 'Salary input saved in this mock.' });
    audit({
      actor: 'Finance · Nasser Demo',
      role: 'finance',
      action: 'Salary input saved',
      detail: `Draft rate ${state.salaryDraft} KWD kept with 3 decimals.`,
    });
  }, [state.failNextSave, state.salaryDraft, patch, audit]);

  const toggleSelect = useCallback(
    (id: string) => {
      const selectedIds = state.selectedIds.includes(id)
        ? state.selectedIds.filter((x) => x !== id)
        : [...state.selectedIds, id];
      patch({ selectedIds });
    },
    [state.selectedIds, patch],
  );

  const toggleShortlist = useCallback(
    (id: string) => {
      const shortlist = state.shortlist.includes(id)
        ? state.shortlist.filter((x) => x !== id)
        : [...state.shortlist, id].slice(0, 4);
      patch({ shortlist });
    },
    [state.shortlist, patch],
  );

  const api = useMemo<StoreApi>(
    () => ({
      state,
      patch,
      audit,
      reset,
      acceptInvite,
      declineInvite,
      assign,
      confirmPlacement,
      approveHours,
      disputeHours,
      correctHours,
      tryIssueInvoice,
      saveSalary,
      toggleSelect,
      toggleShortlist,
    }),
    [
      state,
      patch,
      audit,
      reset,
      acceptInvite,
      declineInvite,
      assign,
      confirmPlacement,
      approveHours,
      disputeHours,
      correctHours,
      tryIssueInvoice,
      saveSalary,
      toggleSelect,
      toggleShortlist,
    ],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('Store missing');
  return ctx;
}

export { LOOP_CASE_ID, LOOP_WORKER_ID };
