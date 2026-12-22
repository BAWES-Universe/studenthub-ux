import { labor, feeFor } from './hub';
import {
  candidateById,
  clientInvoices,
  companyById,
  hoursEntries,
  payTerms,
  type Candidate,
  type Company,
  type HoursEntry,
  type PayTerms,
} from '../../data/mockData';
import { charge, digits, hoursPay, fils, type Placement, type State } from './hub';

type Entry = {
  source: 'excel' | 'manual' | 'review';
  adjustment: number;
  reason: string;
};

export type FinanceState = {
  inputs?: Record<string, Entry>;
  prepared?: string[];
  matched?: string[];
};
export type Translate = (en: string, ar: string) => string;
type Hold =
  'terms' | 'dates' | 'hours' | 'dispute' | 'approval' | 'suggestion' | 'bank' | 'value' | 'placement';

export type Line = {
  id: string;
  who: Candidate;
  org: Company;
  placement?: Placement;
  terms?: PayTerms;
  logs: HoursEntry[];
  rate: number;
  unit: Placement['unit'];
  hours: number;
  base: number;
  adjustment: number;
  reason: string;
  total: number;
  source?: Entry['source'];
  hold?: Hold;
  prepared: boolean;
};

export const decimal = (amount: number) => (amount / 1000).toFixed(3);
export function parseKwd(raw: string) {
  const value = digits(raw).replace('−', '-');
  if (!/^[+-]?\d{1,10}(\.\d{1,3})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.replace(/^[+-]/, '').split('.');
  return (Number(whole) * 1000 + Number(fraction.padEnd(3, '0'))) * (value.startsWith('-') ? -1 : 1);
}
export function unitName(unit: Placement['unit'], t: Translate) {
  return {
    hour: t('Hourly', 'بالساعة'),
    project: t('Fixed price', 'مبلغ مقطوع'),
    month: t('Monthly', 'شهري'),
  }[unit];
}
export function holdText(hold: Hold, t: Translate) {
  return {
    terms: t('Draft contract', 'عقد مسوّدة'),
    dates: t('Outside contract dates', 'خارج مدة العقد'),
    hours: t('No approved hours', 'لا ساعات معتمدة'),
    dispute: t('Hours disputed', 'اعتراض على الساعات'),
    approval: t('Awaiting approval', 'بانتظار الاعتماد'),
    suggestion: t('Review adjustment', 'مراجعة التعديل'),
    bank: t('Bank details missing', 'بيانات البنك ناقصة'),
    value: t('Check amount', 'تحقق من المبلغ'),
    placement: t('Awaiting work', 'بانتظار الدوام'),
  }[hold];
}

export function sourceLabel(source: Line['source'], t: Translate) {
  if (source === 'excel') return t('Excel review', 'مراجعة Excel');
  if (source === 'manual') return t('Manual input', 'إدخال يدوي');
  if (source === 'review') return t('Reviewed', 'تمت المراجعة');
  return t('From terms', 'حسب الاتفاق');
}

// The shared historical rows stay intact. A salary only counts approved hours
// inside its own agreement. A client invoice never establishes a worker payment.
export function payLines(data: State): Line[] {
  const placements = data.placements.filter((p) =>
    ['confirmed', 'submitted', 'rejected', 'disputed', 'corrected', 'approved'].includes(p.stage),
  );
  const historical = payTerms.filter(
    (term) => !placements.some((p) => p.candidateId === term.candidateId && p.requestId === term.requestId),
  );
  return [...placements, ...historical]
    .map((item): Line => {
      const placement = 'stage' in item ? item : undefined;
      const terms = 'model' in item ? item : undefined;
      const orgId = terms?.companyId ?? data.requests.find((r) => r.id === placement?.requestId)!.companyId;
      const id = item.id;
      const recorded = data.finance?.inputs?.[id];
      const who = candidateById(item.candidateId)!;
      const logs = terms ? hoursEntries.filter((e) => e.payTermsId === terms.id) : [];
      const approved = logs.filter((e) => e.status === 'Approved');
      const valid = terms
        ? approved.filter((e) => e.date >= terms.startDate && (!terms.endDate || e.date <= terms.endDate))
        : [];
      const hours = placement?.hours ?? valid.reduce((n, e) => n + e.hours, 0);
      const rate = placement?.rate ?? fils(terms!.candidateRateKwd);
      const base = placement
        ? hoursPay(placement) - placement.adjustment
        : Math.round(rate * (item.unit === 'hour' ? hours : 1));
      const adjustment = placement?.adjustment ?? recorded?.adjustment ?? 0;
      const total = base + adjustment;
      const prepared = placement?.exportReady ?? data.finance?.prepared?.includes(id) ?? false;
      let hold: Hold | undefined;
      if (placement && placement.stage !== 'approved') {
        hold =
          placement.stage === 'rejected'
            ? 'hours'
            : placement.stage === 'disputed'
              ? 'dispute'
              : placement.stage === 'confirmed'
                ? 'placement'
                : 'approval';
      } else if (terms && (terms.status !== 'Active' || !terms.signedAt)) hold = 'terms';
      else if (approved.length !== valid.length) hold = 'dates';
      else if (item.unit === 'hour' && hours <= 0) hold = 'hours';
      else if (!who.bankName) hold = 'bank';
      else if (placement?.suggested !== undefined) hold = 'suggestion';
      else if (total <= 0) hold = 'value';
      return {
        id,
        who,
        org: companyById(orgId)!,
        placement,
        terms,
        logs,
        rate,
        unit: item.unit,
        hours,
        base,
        adjustment,
        reason: placement?.adjustmentReason ?? recorded?.reason ?? '',
        source: recorded?.source,
        total,
        hold,
        prepared,
      };
    })
    .sort((a, b) => Number(b.id === data.current) - Number(a.id === data.current));
}

export function recordInput(d: State, line: Line, entry: Entry) {
  const placement = d.placements.find((p) => p.id === line.id);
  if (placement) {
    placement.adjustment = entry.adjustment;
    placement.adjustmentReason = entry.reason;
    delete placement.suggested;
  }
  ((d.finance ??= {}).inputs ??= {})[line.id] = entry;
}

export function canPrepare(line: Line) {
  return !line.hold && !line.prepared;
}

export type Bill = {
  id: string;
  org: Company;
  placement?: Placement;
  issuedAt?: string;
  dueAt?: string;
  stage: 'draft' | 'issued' | 'overdue' | 'paid' | 'reconciled';
  amount: number;
  lines: { who?: Candidate; sourceIds: string[]; quantity: number; price: number; amount: number }[];
};

export function bills(data: State): Bill[] {
  const drafts = data.placements
    .filter((p) => ['submitted', 'disputed', 'corrected', 'approved'].includes(p.stage))
    .map((p): Bill => {
      const request = data.requests.find((r) => r.id === p.requestId)!;
      const quantity = p.unit === 'hour' ? p.hours : 1;
      const amount = charge(p);
      return {
        id: p.id,
        placement: p,
        org: companyById(request.companyId)!,
        stage: p.invoice,
        amount,
        lines: [
          {
            who: candidateById(p.candidateId),
            sourceIds: [request.id, p.id],
            quantity,
            price: p.bill,
            amount: labor(p),
          },
          ...(feeFor(p)
            ? [{ sourceIds: [p.id, 'FEE'], quantity: 1, price: feeFor(p), amount: feeFor(p) }]
            : []),
        ],
      };
    });
  const archived = clientInvoices.map((invoice): Bill => ({
    id: invoice.id,
    org: companyById(invoice.companyId)!,
    issuedAt: invoice.issuedAt,
    dueAt: invoice.dueAt,
    stage: data.finance?.matched?.includes(invoice.id)
      ? 'reconciled'
      : invoice.status === 'Paid'
        ? 'paid'
        : invoice.status === 'Overdue'
          ? 'overdue'
          : 'issued',
    amount: fils(invoice.totalKwd),
    lines: invoice.lines.map((row) => {
      const term = payTerms.find((p) => row.sourceIds.includes(p.id));
      return {
        who: term ? candidateById(term.candidateId) : undefined,
        sourceIds: row.sourceIds,
        quantity: row.quantity,
        price: fils(row.unitPriceKwd),
        amount: fils(row.amountKwd),
      };
    }),
  }));
  return [...drafts, ...archived].sort(
    (a, b) => Number(b.id === data.current) - Number(a.id === data.current),
  );
}
