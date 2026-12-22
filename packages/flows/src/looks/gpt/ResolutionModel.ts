import { useState } from 'react';
import { companyById } from '../../data/mockData';
import { named, type Role, type State, type T } from './hub';
import {
  allocations,
  amounts,
  emptyLedger,
  fitsWindows,
  type Allocation,
  type Time,
  sampleHours,
  stateOf,
  summary,
} from './period';

type Inquiry = {
  base: number;
  target: Time;
  source: [string, string];
  outcome?: 'replaced' | 'retained';
  explanation?: string;
  version?: number;
  actor?: string;
  original?: Time;
  otherLines?: number;
};
export type Move = {
  id: string;
  assignment: string;
  store: string;
  from: string;
  reason: string;
  requestedBy: Role;
  requester: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  decision?: string;
  reviewer?: string;
  until?: string;
};
export type ResolutionState = {
  disputes?: Record<string, Inquiry>;
  moves?: Move[];
  ends?: Record<string, string>;
};

export function firm(id: string, ar: boolean) {
  return named(companyById(id)!, ar).split(' (')[0];
}
export const held = (data: State, id: string) => {
  const dispute = data.resolution?.disputes?.[id];
  return !!dispute && !dispute.outcome;
};
export const locked = (data: State, a: Allocation) => {
  const b = stateOf(data);
  return !!b.bills[a.site.companyId] || b.prepared.includes(a.site.companyId);
};
export const status = (d: State, a: Allocation) => {
  const row = stateOf(d).cells[a.id];
  if (!row) return 'missing';
  if (held(d, a.id)) return 'dispute';
  if (row.early + row.late < 3600 || amounts(a, row).pay <= 0) return 'check';
  if (!row.approved) return 'pending';
  if (d.resolution?.disputes?.[a.id]?.outcome) return 'resolved';
  return 'approved';
};
export type Status = ReturnType<typeof status>;
export const statuses = (t: T) => ({
  dispute: t('Disputed', 'اعتراض'),
  missing: t('Missing', 'ناقص'),
  check: t('Check hours', 'راجع الساعات'),
  pending: t('Awaiting approval', 'بانتظار الاعتماد'),
  resolved: t('Resolved', 'محلول'),
  approved: t('Approved', 'معتمد'),
});
export const reasonRequired = (d: State, a: Allocation) => !['approved', 'resolved'].includes(status(d, a));
export const canLoad = (d: State) => {
  const b = stateOf(d);
  if (Object.keys(b.cells).length || Object.keys(b.bills).length || b.prepared.length) return false;
  try {
    return ['staff', 'employer'].every(
      (role) =>
        !Object.keys(
          JSON.parse(sessionStorage.getItem('sg-period:2027-01:' + role + ':' + (d.epoch || 'base')) || '{}'),
        ).length,
    );
  } catch {
    return false;
  }
};
// Opt-in rehearsal only. Reuse the roster's public sample range. A closed line
// has an illustrative break variance, independent of any candidate appeal.
export function loadExercise(d: State) {
  if (!canLoad(d)) return;
  const b = emptyLedger();
  for (const [index, a] of allocations.entries()) {
    const [early, late] = sampleHours(index);
    // Leave the first subsidiary ready to bill as soon as the dispute clears.
    const outside = a.site.companyId !== allocations[0].site.companyId;
    if (outside && index % 9 === 0) continue;
    const approved = !outside || index % 2 === 0;
    b.cells[a.id] = {
      early: index ? early * 3600 : 22500,
      late: index ? late * 3600 : 0,
      approved,
      version: approved ? 2 : 1,
      history: [],
    };
  }
  d.ledger = b;
  (d.resolution ??= {}).disputes = {
    [allocations[0].id]: {
      base: 2,
      target: { early: 19800, late: 0 },
      source: [
        'Demo store log · 45 min break omitted from the first window',
        'سجل تجريبي للفرع · لم تُخصم استراحة 45 دقيقة من الفترة الأولى',
      ],
    },
  };
}
export function canReplace(d: State, a: Allocation, base: number) {
  const row = stateOf(d).cells[a.id],
    issue = d.resolution?.disputes?.[a.id];
  return !!row?.approved && row.version === base && issue?.base === base && !issue.outcome && !locked(d, a);
}
export function resolve(
  d: State,
  role: Role,
  actor: string,
  a: Allocation,
  base: number,
  reason: string,
  keep: boolean,
) {
  if (role !== 'staff' || !canReplace(d, a, base) || !reason.trim()) return;
  const issue = d.resolution!.disputes![a.id],
    row = d.ledger!.cells[a.id];
  if (!keep && !fitsWindows(issue.target.early, issue.target.late)) return;
  issue.original = { early: row.early, late: row.late };
  issue.otherLines = summary(
    allocations.filter((line) => line.id !== a.id && line.site.companyId === a.site.companyId),
    d.ledger!,
  ).total;
  if (!keep) {
    if (row.early === issue.target.early && row.late === issue.target.late) return;
    row.history.push({ early: row.early, late: row.late, reason: reason.trim(), role });
    row.early = issue.target.early;
    row.late = issue.target.late;
    row.version++;
  }
  issue.version = row.version;
  issue.outcome = keep ? 'retained' : 'replaced';
  issue.explanation = reason.trim();
  issue.actor = actor;
}

// Recover local field drafts without ever replaying them as an accepted action.
export function useScratch<V>(key: string, fallback: V) {
  const [value, set] = useState<V>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) || 'null') ?? fallback;
    } catch {
      return fallback;
    }
  });
  const [error, warn] = useState(false);
  function change(next: V) {
    set(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  function clear() {
    set(fallback);
    try {
      sessionStorage.removeItem(key);
      warn(false);
    } catch {
      warn(true);
    }
  }
  return [value, change, clear, error] as const;
}
