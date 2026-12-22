import {
  candidates,
  hoursEntries,
  candidateById,
  companies,
  stores,
  payTerms,
  workInvitations,
  type Store,
} from '../../data/mockData';
import { digits, fils, named, type Role, type State } from './hub';

// Load exercise only. Derive slots, display names, locations and all prices from shared fixtures.
// No generated candidate is an account, a signed contract or a change to the shared data.
const hourly = payTerms.filter((p) => p.unit === 'hour' && p.status === 'Active');
export const branches = stores.filter((s) => hourly.some((p) => p.companyId === s.companyId));
export const members = companies.filter((c) => branches.some((s) => s.companyId === c.id));
export const groupName = (ar: boolean) =>
  ar
    ? 'مجموعة ' + members.map((c) => c.nameEn[0]).join('') + ' التجريبية'
    : members.map((c) => c.nameEn[0]).join('') + ' Group';
export const brand = (s: Store, ar: boolean) => named(s, ar).split(' – ')[0];
export const periodLabel = '2027-01';
export function inScope(role: Role, data: State) {
  if (role === 'worker' || role === 'support') return [];
  if (role === 'delegate') return data.delegate ? [branches[0]] : [];
  if (role === 'employer') return branches.filter((s) => s.companyId === members[0].id);
  return branches;
}
export const focusInvitation = workInvitations.find(
  (i) => i.requestId === hourly[0].requestId && i.status === 'Sent',
)!;
export const focusPerson = candidateById(focusInvitation.candidateId)!;
export const code = (i: number) => 'A-' + String(i + 1).padStart(3, '0');
function allocate(index: number) {
  const slot = index === 224 ? 0 : index;
  const site = index === 224 ? branches[1] : branches[index % branches.length];
  const candidate = slot === 0 ? focusPerson : candidates[(slot - 1) % candidates.length];
  const suffix = slot ? ' · ' + String(slot + 1).padStart(3, '0') : '';
  return {
    id: code(index),
    site,
    personId: slot ? 'W-' + String(slot + 1).padStart(3, '0') : candidate.id,
    nameEn: candidate.nameEn + suffix,
    nameAr: candidate.nameAr + suffix,
  };
}
export const allocations = Array.from({ length: 225 }, (_, i) => allocate(i));
export type Allocation = (typeof allocations)[number];
export const forStores = (list: Store[]) => allocations.filter((a) => list.some((s) => s.id === a.site.id));
export type Cell = {
  early: number;
  late: number;
  version: number;
  approved: boolean;
  history: { early: number; late: number; reason: string; role: Role }[];
};
export type Ledger = {
  cells: Record<string, Cell>;
  bills: Record<string, { amount: number; paid: boolean }>;
  prepared: string[];
};
export const emptyLedger = (): Ledger => ({ cells: {}, bills: {}, prepared: [] });
export const stateOf = (data: State) => data.ledger ?? emptyLedger();
// The roster's “Load example range” and both navigation variants use the same values.
export function sampleHours(index: number) {
  const logs = hoursEntries.filter((e) => e.status === 'Approved');
  return [logs[index % logs.length].hours, logs[(index + 1) % logs.length].hours];
}
export function approveLine(book: Ledger, a: Allocation, sites: Store[], version: number) {
  const current = book.cells[a.id];
  if (
    !sites.some((s) => s.id === a.site.id && s.companyId === a.site.companyId) ||
    !current ||
    current.version !== version ||
    current.approved ||
    book.bills[a.site.companyId] ||
    book.prepared.includes(a.site.companyId)
  )
    return false;
  current.approved = true;
  current.version++;
  return true;
}
export const columns = ['early', 'late'] as const;
export type Band = (typeof columns)[number];
export const windows = { early: ['2027-01-08', '2027-01-15'], late: ['2027-01-16', '2027-01-31'] };
export function rate(site: Store, band: Band) {
  const company = hourly.find((t) => t.companyId === site.companyId)!;
  const alternate = hourly.find((t) => t.companyId !== site.companyId)!;
  // The revision and store override are comparisons, never an inferred live agreement.
  const override = site.id === branches[1].id;
  const revision = site.id === branches[0].id && band === 'late';
  const source = revision || override ? alternate : company;
  return {
    source: source.id,
    pay: fils(source.candidateRateKwd),
    bill: fils(source.companyRateKwd),
    fee: fils(source.transferCostKwd),
    override,
    revision,
    dates: windows[band],
  };
}
export function seconds(raw: string) {
  const s = digits(raw);
  if (/^\d{1,3}:\d{2}(:\d{2})?$/.test(s)) {
    const [h, m, v = 0] = s.split(':').map(Number);
    return m < 60 && v < 60 ? h * 3600 + m * 60 + v : null;
  }
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(s)) return null;
  const n = Number(s) * 3600;
  return Math.abs(n - Math.round(n)) < 1e-7 ? Math.round(n) : null;
}
export function display(n: number) {
  return n % 36 === 0
    ? String(n / 3600)
    : [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
        .map((v) => String(v).padStart(2, '0'))
        .join(':');
}
export type Time = Pick<Cell, 'early' | 'late'>;
export function amounts(a: Allocation, row?: Time) {
  let pay = 0,
    labor = 0,
    fee = 0;
  const first = rate(a.site, 'early'),
    last = rate(a.site, 'late');
  if (first.source === last.source && row) {
    const totalSeconds = row.early + row.late;
    pay = Math.round((totalSeconds * first.pay) / 3600);
    labor = Math.round((totalSeconds * first.bill) / 3600);
    fee = totalSeconds > 0 ? first.fee : 0;
    return { pay, labor, fee, total: labor + fee };
  }
  for (const b of columns) {
    const r = rate(a.site, b),
      duration = row?.[b] ?? 0;
    if (duration > 0) {
      pay += Math.round((duration * r.pay) / 3600);
      labor += Math.round((duration * r.bill) / 3600);
      fee = r.fee;
    }
  }
  return { pay, labor, fee, total: labor + fee };
}
export function summary(list: Allocation[], l: Ledger) {
  return list.reduce(
    (s, a) => {
      const row = l.cells[a.id];
      if (!row) return s;
      const value = amounts(a, row);
      return {
        count: s.count + 1,
        approved: s.approved + Number(row.approved),
        pay: s.pay + value.pay,
        fees: s.fees + value.fee,
        total: s.total + value.total,
        seconds: s.seconds + row.early + row.late,
      };
    },
    { count: 0, approved: 0, pay: 0, fees: 0, total: 0, seconds: 0 },
  );
}
export type Edit = { early: string; late: string; base: number; reason: string };
export type Sheet = Record<string, Edit>;
export function fromRow(row?: Cell): Edit {
  return {
    early: row ? display(row.early) : '',
    late: row ? display(row.late) : '',
    base: row?.version ?? 0,
    reason: '',
  };
}
export function fitsWindows(early: number, late: number) {
  const max = (band: Band) => (Date.parse(windows[band][1]) - Date.parse(windows[band][0])) / 1000 + 86400;
  return early >= 0 && late >= 0 && early <= max('early') && late <= max('late');
}
export function assess(a: Allocation, l: Ledger, entry?: Edit, checkWindow = false) {
  const current = l.cells[a.id];
  if (!entry) return current?.approved ? 'locked' : current ? 'recorded' : 'missing';
  if ((current?.version ?? 0) !== entry.base) return 'conflict';
  if (current?.approved || l.bills[a.site.companyId]) return 'locked';
  const x = seconds(entry.early),
    y = seconds(entry.late);
  if (x === null || y === null || (checkWindow && !fitsWindows(x, y))) return 'invalid';
  if (current && current.early === x && current.late === y) return 'unchanged';
  if (current && !entry.reason.trim()) return 'reason';
  if (x + y === 0 || x + y > 180 * 3600 || x + y < 3600) return 'warning';
  return current ? 'correction' : 'new';
}
export const changeable = (s: string) => ['new', 'correction', 'warning'].includes(s);
export type Problem = {
  row: number;
  id: string;
  code: 'unknown' | 'duplicate' | 'columns' | 'exists' | 'locked' | 'invalid' | 'missing';
};
export function ingest(text: string, visible: Allocation[], sheet: Sheet, l: Ledger, checkWindow = false) {
  const lines = text
    .replace(/[\r\n]+$/, '')
    .split(/\r?\n/)
    .map((line) => line.split(/[\t,;]/).map((v) => v.trim().replace(/^"(.*)"$/, '$1')));
  if (/^(assignment( id)?|id|الإسناد)$/i.test(lines[0][0])) lines.shift();
  const pending: Sheet = {},
    problems: Problem[] = [];
  const seen = new Set<string>();
  lines.forEach((cells, idx) => {
    const id = digits(cells[0]).toUpperCase();
    const a = visible.find((x) => x.id === id);
    const bad = (code: Problem['code']) => problems.push({ row: idx + 1, id, code });
    if (!a) {
      bad('unknown');
      return;
    }
    if (seen.has(id)) {
      delete pending[id];
      bad('duplicate');
      return;
    }
    seen.add(id);
    if (cells.length !== 3) {
      bad('columns');
      return;
    }
    if (l.cells[id]?.approved || l.bills[a.site.companyId]) {
      bad('locked');
      return;
    }
    if (sheet[id]) {
      bad('exists');
      return;
    }
    if (
      seconds(cells[1]) === null ||
      seconds(cells[2]) === null ||
      (checkWindow && !fitsWindows(seconds(cells[1])!, seconds(cells[2])!))
    ) {
      bad('invalid');
      return;
    }
    pending[id] = {
      early: digits(cells[1]),
      late: digits(cells[2]),
      base: l.cells[id]?.version ?? 0,
      reason: '',
    };
  });
  return {
    pending,
    problems,
    excluded: lines.length - Object.keys(pending).length,
    missing: visible.filter((a) => !pending[a.id] && !l.cells[a.id] && !sheet[a.id]).length,
  };
}
export function csv(name: string, rows: (string | number)[][]) {
  const q = (v: string | number) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const blob = new Blob(['\uFEFF' + rows.map((x) => x.map(q).join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
