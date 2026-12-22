import { useMemo, useState, useRef, type KeyboardEvent } from 'react';
import { companyById, type Store } from '../../data/mockData';
import { named, money, useHub, roleLabels, type T } from './hub';
import { normalize } from './filters';
import { Btn, Chip, Field, Card, Note, Page, Modal, I, KeyValue } from './ui';
import {
  allocations,
  sampleHours,
  approveLine,
  focusInvitation,
  focusPerson,
  columns,
  fitsWindows,
  inScope,
  forStores,
  stateOf,
  emptyLedger,
  fromRow,
  assess,
  rate,
  summary,
  ingest,
  csv,
  amounts,
  display,
  seconds,
  changeable,
  periodLabel,
  type Edit,
  type Band,
  type Sheet,
  type Allocation,
  type Problem,
  type Cell,
} from './period';
import { BatchBills } from './BatchBills';
import { held } from './ResolutionModel';
import './period.css';
const keyFor = (role: string, epoch?: string) =>
  'sg-period:' + periodLabel + ':' + role + ':' + (epoch || 'base');
const loadSheet = (key: string): Sheet => {
  try {
    return JSON.parse(sessionStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
};
function caption(status: string, t: T) {
  return (
    (
      {
        new: t('New', 'جديد'),
        correction: t('Correction', 'تصحيح'),
        warning: t('Check hours', 'راجع الساعات'),
        missing: t('Missing', 'ناقص'),
        locked: t('Approved', 'معتمد'),
        recorded: t('Submitted', 'مسجّل'),
        invalid: t('Check format', 'راجع التنسيق'),
        conflict: t('Newer version', 'إصدار أحدث'),
        reason: t('Reason needed', 'أضف السبب'),
        unchanged: t('Unchanged', 'دون تغيير'),
      } as Record<string, string>
    )[status] ?? status
  );
}
function issue(s: Problem['code'], t: T) {
  return {
    unknown: t('Unknown or outside scope', 'غير معروف أو خارج الصلاحية'),
    duplicate: t('Duplicate · both excluded', 'مكرر · تم استبعاد السطرين'),
    columns: t('Use three columns', 'استخدم ثلاثة أعمدة'),
    exists: t('Local edit preserved', 'تم حفظ تعديلك المحلي'),
    locked: t('Approved · locked', 'معتمد ومقفل'),
    invalid: t('Invalid or missing duration', 'مدة غير صحيحة أو ناقصة'),
    missing: t('Missing', 'ناقص'),
  }[s];
}
export function OwnHours() {
  const { person, data, t, ar, next } = useHub();
  const rows = allocations.filter((a) => a.personId === person.id && stateOf(data).cells[a.id]);
  if (!rows.length) return null;
  return (
    <Card title={t('January · assignment pay', 'يناير · أجور التعيينات')}>
      {rows.map((a) => {
        const row = stateOf(data).cells[a.id];
        return (
          <div key={a.id} className="sg-logrow tight">
            <div className="between">
              <strong>
                {named(a.site, ar)} · <bdi>{a.id}</bdi>
              </strong>
              <Chip tone={row.approved && !(next && held(data, a.id)) ? 'green' : 'amber'}>
                {next && held(data, a.id)
                  ? t('Under review', 'قيد المراجعة')
                  : row.approved
                    ? t('Approved · payment pending', 'معتمد · بانتظار الدفع')
                    : t('Estimate · awaiting approval', 'تقديري · بانتظار الاعتماد')}
              </Chip>
            </div>
            {columns.map((b) => (
              <KeyValue
                key={b}
                label={<bdi>{rate(a.site, b).dates.join(' → ')}</bdi>}
                value={
                  <bdi>
                    {display(row[b])} × {money(rate(a.site, b).pay)}
                  </bdi>
                }
              />
            ))}
            <KeyValue label={t('Total', 'الإجمالي')} value={<bdi>{money(amounts(a, row).pay)}</bdi>} />
            {row.history.length > 0 && (
              <Note>
                {t('Corrected', 'مصحح')} ·{' '}
                <bdi>
                  {money(amounts(a, row.history.at(-1)).pay)} → {money(amounts(a, row).pay)}
                </bdi>
              </Note>
            )}
          </div>
        );
      })}
    </Card>
  );
}
export function Rates({ site, internal }: { site: Store; internal: boolean }) {
  const { t, ar, role } = useHub();
  return (
    <div className="tight">
      {columns.map((b) => {
        const r = rate(site, b);
        return (
          <div className="px-rate tight" key={b}>
            <div className="between">
              <bdi>{r.dates.join(' → ')}</bdi>
              <Chip tone={r.revision ? 'amber' : 'blue'}>
                {r.revision
                  ? t('Rate change', 'تعديل السعر')
                  : r.override
                    ? t('Store override', 'سعر الفرع')
                    : t('Company rate', 'سعر الشركة')}
              </Chip>
            </div>
            {internal && (
              <KeyValue label={t('Worker / hour', 'العامل للساعة')} value={<bdi>{money(r.pay)}</bdi>} />
            )}
            {role !== 'delegate' && (
              <KeyValue label={t('Client / hour', 'العميل للساعة')} value={<bdi>{money(r.bill)}</bdi>} />
            )}
            <div className="small muted">
              {named(site, ar)} · {t('Demo price basis', 'أساس التسعير التجريبي')} <bdi>{r.source}</bdi>
            </div>
          </div>
        );
      })}
    </div>
  );
}
function ApprovedCorrection({ a, row }: { a: Allocation; row: Cell }) {
  const { role, t, data, save, next: checkWindow } = useHub();
  const [edit, start] = useState(false),
    [confirm, check] = useState(false);
  const [entry, change] = useState(() => fromRow(row));
  const book = stateOf(data),
    co = a.site.companyId;
  if (role !== 'staff' || !row.approved) return null;
  if (book.bills[co] || book.prepared.includes(co))
    return (
      <Note>
        {t(
          'Locked after payroll preparation or invoicing. Refer changes to Finance.',
          'السجل مقفل بعد تجهيز الرواتب أو الفوترة. راجع المالية للتغيير.',
        )}
      </Note>
    );
  if (!edit)
    return (
      <Btn kind="line" onClick={() => start(true)}>
        {t('Correct approved hours', 'تصحيح ساعات معتمدة')}
      </Btn>
    );
  const x = seconds(entry.early),
    y = seconds(entry.late);
  const old = amounts(a, row),
    ok =
      x !== null && y !== null && (!checkWindow || fitsWindows(x, y)) && (x !== row.early || y !== row.late);
  const next = ok ? amounts(a, { early: x, late: y }) : null;
  function update(p: Partial<Edit>) {
    check(false);
    change({ ...entry, ...p });
  }
  function replace() {
    if (
      !ok ||
      x === null ||
      y === null ||
      !confirm ||
      !entry.reason.trim() ||
      book.cells[a.id].version !== entry.base
    )
      return;
    if (
      save(
        ['Corrected approved hours · ' + a.id, 'تصحيح الساعات المعتمدة · ' + a.id],
        (d) => {
          d.ledger!.cells[a.id] = {
            early: x,
            late: y,
            version: entry.base + 1,
            approved: true,
            history: [
              ...row.history,
              { early: row.early, late: row.late, role, reason: entry.reason.trim() },
            ],
          };
        },
        a.id,
      )
    )
      start(false);
  }
  return (
    <div className="tight">
      <Note tone="amber">
        {t(
          'This replacement stays approved. History keeps the previous hours and reason.',
          'يبقى السجل البديل معتمداً وتُحفظ الساعات السابقة والسبب.',
        )}
      </Note>
      <div className="px-fields">
        {columns.map((b) => (
          <Field key={b} label={b === 'early' ? '08–15' : '16–31'}>
            <input
              dir="ltr"
              name={'correct-' + b}
              value={entry[b]}
              onChange={(e) => update({ [b]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <Field label={t('Correction reason', 'سبب التصحيح')}>
        <input
          name="approved-reason"
          maxLength={140}
          value={entry.reason}
          onChange={(e) => update({ reason: e.target.value })}
        />
      </Field>
      {next && (
        <>
          <KeyValue
            label={t('Worker pay', 'أجر العامل')}
            value={
              <bdi>
                {money(old.pay)} → {money(next.pay)}
              </bdi>
            }
          />
          <KeyValue
            label={t('Invoice line', 'بند الفاتورة')}
            value={
              <bdi>
                {money(old.total)} → {money(next.total)}
              </bdi>
            }
          />
        </>
      )}
      {ok && (x + y < 3600 || x + y > 180 * 3600) && (
        <Note tone="amber">
          {t(
            'Check unusual hours. Under one hour places this invoice on hold.',
            'راجع الساعات غير المعتادة. أقل من ساعة يعلّق الفاتورة.',
          )}
        </Note>
      )}
      <label className="row">
        <input type="checkbox" checked={confirm} onChange={(e) => check(e.target.checked)} />
        {t('I reviewed the replacement', 'راجعت التصحيح')}
      </label>
      <div className="row">
        <Btn
          kind="line"
          onClick={() => {
            update(fromRow(row));
            start(false);
          }}
        >
          {t('Cancel', 'إلغاء')}
        </Btn>
        <Btn disabled={!ok || !entry.reason.trim() || !confirm} onClick={replace}>
          {t('Replace approved hours', 'استبدال الساعات المعتمدة')}
        </Btn>
      </div>
    </div>
  );
}
export function Period() {
  const {
    role,
    ar,
    t,
    data,
    detail,
    open,
    close,
    save,
    switchSeat,
    go,
    focusCase,
    next: currentWorkspace,
  } = useHub();
  const internal = role === 'staff' || role === 'finance';
  const edit = role === 'staff' || role === 'employer';
  const authorize = role === 'employer' || role === 'group';
  const delegate = role === 'delegate';
  const all = inScope(role, data),
    ledger = stateOf(data);
  const [where, scope] = useState(''),
    [filter, choose] = useState('all'),
    [q, search] = useState('');
  const [selected, pick] = useState<string[]>([]),
    [modal, show] = useState(''),
    [raw, paste] = useState(''),
    [fillA, fill1] = useState(''),
    [fillB, fill2] = useState(''),
    [reviewed, ack] = useState(false);
  const sheetKey = keyFor(role, data.epoch);
  const [sheet, setSheet] = useState<Sheet>(() => (edit ? loadSheet(sheetKey) : {})),
    [error, flag] = useState(false);
  const [notice, say] = useState(''),
    [cursor, setCursor] = useState(''),
    [pending, confirm] = useState<string[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const list = forStores(all),
    active = list.find((a) => a.id === detail);
  const visible = list.filter((a) => !where || a.site.id === where || a.site.companyId === where);
  const get = (a: Allocation) => assess(a, ledger, sheet[a.id], currentWorkspace);
  const action = (a: Allocation) => changeable(get(a));
  const matches = (a: Allocation) => {
    const val = get(a);
    return (
      (filter === 'all' ||
        (cursor === a.id && !!sheet[a.id]) ||
        (filter === 'edited' && !!sheet[a.id]) ||
        (filter === 'check' && ['invalid', 'conflict', 'warning', 'reason'].includes(val)) ||
        filter === val) &&
      (!q ||
        normalize([a.id, a.personId, a.nameEn, a.nameAr, a.site.nameEn, a.site.nameAr].join(' ')).includes(
          normalize(q),
        ))
    );
  };
  const rows = visible.filter(matches);
  const jobs = rows.filter((a) => !ledger.cells[a.id]?.approved);
  const chosen = jobs.filter((a) => selected.includes(a.id));
  const changes = list.filter((a) => sheet[a.id] && action(a));
  const candidates = chosen.filter((a) => get(a) === 'recorded');
  const info = summary(visible, ledger);
  const totals = reviewTotals();
  function reviewTotals() {
    return list
      .filter((a) => pending.includes(a.id))
      .reduce(
        (s, a) => {
          const e = sheet[a.id],
            v = amounts(
              a,
              e ? { early: seconds(e.early) ?? 0, late: seconds(e.late) ?? 0 } : ledger.cells[a.id],
            );
          return { pay: s.pay + v.pay, total: s.total + v.total };
        },
        { pay: 0, total: 0 },
      );
  }
  const details = active ? ledger.cells[active.id] : undefined;
  const inspect = useMemo(
    () => ingest(raw, rows, sheet, ledger, currentWorkspace),
    [raw, where, q, filter, data, sheet],
  );
  function update(next: Sheet) {
    try {
      sessionStorage.setItem(sheetKey, JSON.stringify(next));
      flag(false);
    } catch {
      flag(true);
    }
    setSheet(next);
    say('');
  }
  function modify(a: Allocation, patch: Partial<Edit>) {
    if (!edit || ledger.cells[a.id]?.approved) return;
    update({ ...sheet, [a.id]: { ...(sheet[a.id] || fromRow(ledger.cells[a.id])), ...patch } });
  }
  function dismiss() {
    show('');
    ack(false);
    confirm([]);
  }
  function start(mode: string, items: Allocation[]) {
    confirm(items.map((a) => a.id));
    ack(false);
    show(mode);
  }
  const review = list.filter((a) => pending.includes(a.id));
  const toTime = (a: Allocation) => {
    const e = sheet[a.id];
    if (get(a) === 'conflict') return ledger.cells[a.id];
    return e ? { early: seconds(e.early) ?? 0, late: seconds(e.late) ?? 0 } : ledger.cells[a.id];
  };
  function commit() {
    const approval = modal === 'approve';
    if (!review.length || !reviewed || review.length !== pending.length) return;
    if (approval ? !authorize || review.some((a) => get(a) !== 'recorded') : !edit || !review.every(action))
      return;
    const n = review.length;
    const ok = save(
      approval
        ? ['Approved ' + n + ' roster lines', 'اعتُمد ' + n + ' من سجلات الدوام']
        : ['Submitted ' + n + ' roster lines', 'أُرسل ' + n + ' من سجلات الدوام'],
      (d) => {
        const book = (d.ledger ??= emptyLedger());
        for (const a of review) {
          const prev = book.cells[a.id];
          if (approval) {
            approveLine(book, a, all, prev.version);
            continue;
          }
          const h = toTime(a),
            e = sheet[a.id],
            history = prev
              ? [...prev.history, { early: prev.early, late: prev.late, reason: e.reason.trim(), role }]
              : [];
          book.cells[a.id] = { ...h, history, approved: false, version: (prev?.version ?? 0) + 1 };
        }
      },
      periodLabel,
    );
    if (!ok) return;
    const next = { ...sheet };
    review.forEach((a) => delete next[a.id]);
    if (edit) update(next);
    if (!Object.keys(next).length && filter === 'edited') choose('all');
    pick([]);
    dismiss();
    if (detail) close();
    say(t('Saved to this browser', 'حُفظ في المتصفح') + ' · ' + n + ' ' + t('assignments', 'تعيينات'));
  }
  function focus(id: string, band: Band) {
    setCursor(id);
    const el = pane.current?.querySelector<HTMLInputElement>('[data-clock="' + id + '-' + band + '"]');
    if (el) {
      el.focus();
      el.select();
    }
  }
  function move(e: KeyboardEvent<HTMLInputElement>, i: number, b: Band) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      start('review', changes);
      return;
    }
    if (!['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === 'ArrowUp' || e.shiftKey ? -1 : 1;
    for (let j = i + dir; j >= 0 && j < rows.length; j += dir)
      if (!ledger.cells[rows[j].id]?.approved) {
        focus(rows[j].id, b);
        break;
      }
  }
  function clearEdit(id: string) {
    const next = { ...sheet };
    delete next[id];
    update(next);
  }
  function beginPaste(v = '') {
    paste(v);
    show('paste');
  }
  function useSample() {
    paste(
      ['Assignment ID\t08–15\t16–31', ...rows.map((a, i) => [a.id, ...sampleHours(i)].join('\t'))].join('\n'),
    );
  }
  const toggle = (id: string) =>
    pick(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  function duration(a: Allocation, b: Band, i: number, full = false) {
    const saved = ledger.cells[a.id],
      draft = sheet[a.id] || fromRow(saved);
    if (!edit || saved?.approved || get(a) === 'conflict')
      return <bdi>{saved ? display(saved[b]) : '—'}</bdi>;
    return (
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        data-clock={a.id + '-' + b}
        aria-label={a.id + ' ' + (b === 'early' ? '08–15' : '16–31')}
        dir="ltr"
        placeholder="—"
        value={draft[b]}
        onChange={(e) => modify(a, { [b]: e.target.value })}
        onPaste={(e) => {
          const text = e.clipboardData.getData('text');
          if (/[\n\t]/.test(text.trim())) {
            e.preventDefault();
            beginPaste(text);
          }
        }}
        onFocus={(e) => {
          setCursor(a.id);
          e.target.select();
        }}
        onKeyDown={(e) => {
          if (!full) move(e, i, b);
        }}
      />
    );
  }
  const problemCount = list.filter((a) =>
    ['invalid', 'warning', 'reason', 'conflict'].includes(get(a)),
  ).length;
  const flags = [
    ['all', t('All', 'الكل')],
    ['missing', t('Missing', 'الناقص')],
    ['check', t('Check', 'مراجعة')],
    ['edited', t('Edited', 'المعدل')],
    ['recorded', t('Submitted', 'تم الإرسال')],
    ['locked', t('Approved', 'المعتمد')],
  ];
  const stat = (a: Allocation) => {
    const v = get(a);
    return (
      <Chip
        tone={
          v === 'locked'
            ? 'green'
            : v === 'new' || v === 'recorded'
              ? 'blue'
              : v === 'missing' || v === 'unchanged'
                ? 'gray'
                : 'amber'
        }
      >
        {caption(v, t)}
      </Chip>
    );
  };
  const stats = (a: Allocation) => {
    const line = toTime(a),
      s = amounts(a, line);
    return (
      <div className="tight">
        {internal && <KeyValue label={t('Worker pay', 'أجر العامل')} value={<bdi>{money(s.pay)}</bdi>} />}
        {!delegate && (
          <>
            <KeyValue
              label={t('Labour + fee', 'العمل والرسم')}
              value={
                <bdi>
                  {money(s.labor)} + {money(s.fee)}
                </bdi>
              }
            />
            <KeyValue label={t('Invoice line', 'بند الفاتورة')} value={<bdi>{money(s.total)}</bdi>} />
          </>
        )}
      </div>
    );
  };
  const companyList = [...new Set(all.map((s) => s.companyId))];
  return (
    <Page
      title={t('Hours roster', 'سجل الدوام')}
      eyebrow={t('8–31 January 2027 · Demo period', '٨–٣١ يناير 2027 · فترة تجريبية')}
      actions={
        <>
          {!delegate && (
            <Btn
              kind="line"
              small
              icon="download"
              onClick={() =>
                csv('roster-' + periodLabel, [
                  ['Assignment ID', '08–15', '16–31'],
                  ...rows.map((a) => [
                    a.id,
                    ledger.cells[a.id] ? display(ledger.cells[a.id].early) : '',
                    ledger.cells[a.id] ? display(ledger.cells[a.id].late) : '',
                  ]),
                ])
              }
            >
              {t('CSV template', 'قالب CSV')}
            </Btn>
          )}
          {edit && (
            <Btn icon="clipboard-check" onClick={() => beginPaste()}>
              {t('Paste range', 'لصق نطاق')}
            </Btn>
          )}
        </>
      }
    >
      <section className="px-summary">
        <div>
          <span>{t('Workers', 'العاملون')}</span>
          <b>{new Set(visible.map((a) => a.personId)).size}</b>
        </div>
        <div>
          <span>{t('Submitted', 'مُسجّل')}</span>
          <b>
            {info.count} / {visible.length}
          </b>
        </div>
        <div>
          <span>{t('Approved', 'معتمد')}</span>
          <b>{info.approved}</b>
        </div>
        <div>
          <span>{t('Total hours', 'إجمالي الساعات')}</span>
          <bdi>{display(info.seconds)}</bdi>
        </div>
        <progress value={info.count} max={visible.length || 1} />
      </section>
      {notice && <Note tone="green">{notice}</Note>}
      {error && (
        <Note tone="red">
          {t(
            'Temporary edits only. Keep this tab open or copy the changes.',
            'التعديلات مؤقتة فقط. أبقِ النافذة مفتوحة أو انسخ التغييرات.',
          )}
        </Note>
      )}
      {!delegate && (
        <BatchBills
          key={currentWorkspace && role === 'finance' ? detail : ''}
          list={currentWorkspace && role === 'finance' && companyList.includes(detail) ? list : visible}
          companies={companyList}
        />
      )}
      <section className="px-sheet">
        <div className="px-bar tight">
          <div className="px-fields">
            <input
              type="search"
              data-search=""
              aria-label={t('Search roster', 'بحث في الدوام')}
              placeholder={t('Worker, assignment or store', 'العامل أو التعيين أو الفرع')}
              value={q}
              onChange={(e) => {
                search(e.target.value);
                pick([]);
              }}
            />
            <select
              aria-label={t('Roster scope', 'نطاق السجل')}
              value={where}
              onChange={(e) => {
                scope(e.target.value);
                choose('all');
                pick([]);
              }}
            >
              <option value="">{t('All accessible stores', 'كل الفروع المتاحة')}</option>
              {companyList.map((id) => (
                <optgroup key={id} label={named(companyById(id)!, ar)}>
                  {!delegate && <option value={id}>{named(companyById(id)!, ar)}</option>}
                  {all
                    .filter((x) => x.companyId === id)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {named(x, ar)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="between">
            <div className="row px-chips">
              {flags
                .filter(([v]) => edit || !['check', 'edited'].includes(v))
                .map(([value, text]) => (
                  <Btn
                    small
                    key={value}
                    kind={filter === value ? 'main' : 'quiet'}
                    onClick={() => {
                      setCursor('');
                      choose(value);
                      pick([]);
                    }}
                  >
                    {text}
                    {value === 'check' && problemCount ? ' ' + problemCount : ''}
                  </Btn>
                ))}
            </div>
            {edit && problemCount > 0 && (
              <Btn
                kind="line"
                small
                onClick={() => {
                  const first = list.find((a) =>
                    ['invalid', 'conflict', 'warning', 'reason'].includes(get(a)),
                  );
                  if (!first) return;
                  search('');
                  scope('');
                  choose('check');
                  pick([]);
                  setCursor(first.id);
                  requestAnimationFrame(() => {
                    const el = pane.current?.querySelector<HTMLElement>('[data-item="' + first.id + '"]');
                    el?.focus();
                    el?.scrollIntoView({ block: 'nearest' });
                    open(first.id);
                  });
                }}
              >
                {t('First exception', 'أول استثناء')}
              </Btn>
            )}
            <span className="small muted">
              {rows.length} {t('lines', 'سطر')}{' '}
              {cursor && (
                <>
                  · <bdi>{cursor}</bdi>
                </>
              )}
            </span>
          </div>
          <div className="between">
            <div className="row">
              {(edit || authorize) && (
                <label className="row small">
                  <input
                    type="checkbox"
                    checked={!!jobs.length && chosen.length === jobs.length}
                    disabled={!jobs.length}
                    onChange={() => pick(chosen.length === jobs.length ? [] : jobs.map((a) => a.id))}
                  />
                  {chosen.length || t('Select all', 'تحديد الكل')}
                </label>
              )}
              {edit && (
                <Btn small kind="line" onClick={() => start('fill', chosen)} disabled={!chosen.length}>
                  {t('Fill selected', 'تعبئة المحدد')}
                </Btn>
              )}
              {authorize && (
                <Btn
                  small
                  kind="line"
                  disabled={!candidates.length}
                  onClick={() => start('approve', candidates)}
                >
                  {t('Review approval', 'مراجعة الاعتماد')} · {candidates.length}
                </Btn>
              )}
            </div>
            {edit && (
              <div className="row">
                {!!Object.keys(sheet).length && !error && (
                  <span className="small muted">
                    {t('Tab draft', 'مسودة النافذة')} · {Object.keys(sheet).length}
                  </span>
                )}
                <Btn
                  small
                  disabled={!changes.length}
                  data-batch-review=""
                  onClick={() => start('review', changes)}
                >
                  {t('Review all changes', 'مراجعة التغييرات')} · {changes.length}
                </Btn>
              </div>
            )}
          </div>
        </div>
        <div className="px-head px-line">
          <span />
          <b>{t('Worker & store', 'العامل والفرع')}</b>
          <bdi>08–15</bdi>
          <bdi>16–31</bdi>
          <b>{t('Hours', 'الساعات')}</b>
          <b>{t('Status', 'الحالة')}</b>
          <span />
        </div>
        <div ref={pane} className="px-grid">
          {rows.map((a, i) => {
            const status = get(a),
              d = toTime(a),
              locked = ledger.cells[a.id]?.approved;
            return (
              <div className="px-line" key={a.id} data-roster={a.id} data-current={cursor === a.id}>
                <span>
                  {(authorize || edit) && (
                    <input
                      type="checkbox"
                      aria-label={t('Select ', 'تحديد ') + a.id}
                      checked={selected.includes(a.id) && !locked}
                      disabled={locked}
                      onChange={() => toggle(a.id)}
                    />
                  )}
                </span>
                <button type="button" data-item={a.id} className="px-name" onClick={() => open(a.id)}>
                  <b>{named(a, ar)}</b>
                  <span>
                    <bdi>
                      {a.id} · {a.site.id}
                    </bdi>{' '}
                    · {named(a.site, ar).split(' – ').pop()}
                  </span>
                </button>
                {columns.map((b) => (
                  <div className="px-clock" key={b}>
                    {duration(a, b, i)}
                  </div>
                ))}
                <bdi>{d && status !== 'invalid' ? display(d.early + d.late) : '—'}</bdi>
                <button onClick={() => open(a.id)}>{stat(a)}</button>
                <button
                  className="px-open"
                  aria-label={t('Inspect ', 'تفاصيل ') + a.id}
                  onClick={() => open(a.id)}
                >
                  <I name="chevron-right" size={16} />
                </button>
              </div>
            );
          })}
          {!rows.length && (
            <div className="px-empty">{t('No matching assignments.', 'لا توجد تعيينات مطابقة.')}</div>
          )}
        </div>
      </section>
      <div className="muted small">
        {t(
          'Load exercise from shared profiles. Suffixed names represent separate demo workers. Assignment IDs, dates, store overrides and the split on 16 January are illustrative.',
          'اختبار حجم من الملفات المشتركة. الأسماء المرقّمة تمثّل عاملين تجريبيين مستقلين. أرقام التعيين والفترات وأسعار الفروع والتغيير يوم 16 يناير أمثلة للمراجعة.',
        )}
      </div>
      {edit && (
        <div className="small muted">
          {t(
            'Use decimal hours or h:mm:ss. Enter moves down, Shift+Enter up, Ctrl+Enter opens review. Blank means missing. Enter 0 for no work.',
            'استخدم الساعات العشرية أو س:د:ث. انتقل بالضغط على Enter وارجع مع Shift. اضغط Ctrl وEnter للمراجعة. اكتب 0 لعدم العمل.',
          )}
        </div>
      )}
      {detail &&
        !(currentWorkspace && role === 'finance' && companyList.includes(detail)) &&
        (!active ? (
          <Modal title={t('Unavailable', 'غير متاح')} close={close}>
            <Note tone="red">
              {t('Assignment outside your scope or missing.', 'التعيين خارج صلاحيتك أو غير موجود.')}
            </Note>
          </Modal>
        ) : (
          <Modal
            title={named(active, ar)}
            close={close}
            footer={
              <>
                {sheet[active.id] && (
                  <Btn kind="line" onClick={() => clearEdit(active.id)}>
                    {t('Discard edit', 'تجاهل التعديل')}
                  </Btn>
                )}
                {edit && action(active) && (
                  <Btn onClick={() => start('review', [active])}>{t('Review line', 'مراجعة السطر')}</Btn>
                )}
                {authorize && get(active) === 'recorded' && (
                  <Btn onClick={() => start('approve', [active])}>
                    {t('Review approval', 'مراجعة الاعتماد')}
                  </Btn>
                )}
              </>
            }
          >
            <div className="between">
              <strong>
                <bdi>{active.id}</bdi> · {named(active.site, ar)}
              </strong>
              {stat(active)}
            </div>
            <div className="px-fields">
              {columns.map((b) => (
                <Field key={b} label={b === 'early' ? '08–15 Jan' : '16–31 Jan'}>
                  {duration(active, b, 0, true)}
                </Field>
              ))}
            </div>
            {edit && details && !details.approved && get(active) !== 'conflict' && (
              <Field label={t('Correction reason', 'سبب التصحيح')}>
                <input
                  name="explanation"
                  value={sheet[active.id]?.reason || ''}
                  maxLength={140}
                  onChange={(e) => modify(active, { reason: e.target.value })}
                />
              </Field>
            )}
            {get(active) === 'conflict' && (
              <Note tone="red">
                <strong>
                  {t('Unsaved copy', 'نسخة غير محفوظة')} ·{' '}
                  <bdi>
                    {sheet[active.id].early} + {sheet[active.id].late}
                  </bdi>{' '}
                  · {sheet[active.id].reason}
                </strong>
                <br />
                {t(
                  'Newer hours exist. Copy your edits, discard this draft, then review the new record.',
                  'وُجد تحديث أحدث. انسخ تعديلاتك وتجاهل المسودة ثم راجع السجل المحدّث.',
                )}
              </Note>
            )}
            {get(active) === 'invalid' && (
              <Note tone="amber">
                {t('Enter both periods. Use 0 for no work.', 'أدخل الفترتين. استخدم صفرًا لعدم العمل.')}
              </Note>
            )}
            {details && (
              <KeyValue
                label={t('Saved version', 'الإصدار المحفوظ') + ' ' + details.version}
                value={
                  <bdi>
                    {display(details.early)} + {display(details.late)}
                  </bdi>
                }
              />
            )}
            {!delegate && stats(active)}
            {!delegate && <Rates site={active.site} internal={internal} />}
            {currentWorkspace && held(data, active.id) ? (
              role === 'staff' ? (
                <Btn onClick={() => go('exceptions', active.id)}>
                  {t('Resolve hours dispute', 'حل اعتراض الدوام')}
                </Btn>
              ) : (
                <Note tone="amber">{t('Under review by staff', 'قيد المراجعة من الفريق')}</Note>
              )
            ) : (
              details?.approved &&
              !sheet[active.id] && (
                <ApprovedCorrection key={active.id + '-' + details.version} a={active} row={details} />
              )
            )}
            {details?.history.map((h, i) => (
              <div className="sg-logrow" key={i}>
                {t(...roleLabels[h.role])} ·{' '}
                <bdi>
                  {display(h.early)} + {display(h.late)}
                </bdi>
                {internal && ' · ' + h.reason}
              </div>
            ))}
            {active.personId === focusPerson.id && internal && (
              <Btn
                kind="line"
                onClick={() => {
                  focusCase(focusInvitation.id);
                  switchSeat('worker', 'pay');
                }}
              >
                {t('View as worker', 'عرض كعامل')}
              </Btn>
            )}
            {list
              .filter((a) => a.personId === active.personId && a.id !== active.id)
              .map((a) => (
                <Btn kind="line" key={a.id} onClick={() => open(a.id)}>
                  {t('Other assignment', 'تعيين آخر')} · {a.id} · {named(a.site, ar)}
                </Btn>
              ))}
            <Btn kind="quiet" icon="building" onClick={() => go('company', active.site.id)}>
              {t('Store record', 'سجل الفرع')}
            </Btn>
          </Modal>
        ))}
      {modal === 'paste' && (
        <Modal
          title={t('Paste range', 'لصق نطاق')}
          close={dismiss}
          footer={
            <Btn
              disabled={!Object.keys(inspect.pending).length}
              onClick={() => {
                update({ ...sheet, ...inspect.pending });
                dismiss();
                choose('edited');
                pick([]);
                say(t('Staged for review. No hours submitted.', 'جهزت للمراجعة ولم تُرسل الساعات.'));
              }}
            >
              {t('Stage valid rows', 'تجهيز السطور السليمة')} · {Object.keys(inspect.pending).length}
            </Btn>
          }
        >
          <p>
            {t(
              'Three columns, tab or comma separated. Use the assignment ID so two assignments never collide. Each column holds hours for its own date window.',
              'ثلاثة أعمدة مفصولة بعلامة جدولة أو فاصلة. استخدم رقم التعيين لتمييز الورديات وأدخل ساعات كل فترة.',
            )}
          </p>
          <div className="between">
            <bdi>Assignment ID · 08–15 · 16–31</bdi>
            <Btn kind="line" small onClick={useSample}>
              {t('Load example range', 'تحميل نطاق تجريبي')}
            </Btn>
          </div>
          <textarea
            aria-label={t('Spreadsheet rows', 'صفوف الجدول')}
            data-first=""
            dir="ltr"
            rows={5}
            value={raw}
            onChange={(e) => paste(e.target.value)}
          />
          {raw && (
            <>
              <Note tone={inspect.problems.length ? 'amber' : 'green'}>
                {Object.keys(inspect.pending).length} {t('valid', 'سليمة')} · {inspect.excluded}{' '}
                {t('excluded', 'مستبعدة')} · {inspect.missing} {t('missing', 'ناقصة')}
              </Note>
              <div className="px-errors">
                {inspect.problems.map((p) => (
                  <div key={p.row}>
                    <bdi>
                      {p.row} · {p.id}
                    </bdi>{' '}
                    — {issue(p.code, t)}
                  </div>
                ))}
              </div>
            </>
          )}
        </Modal>
      )}
      {modal === 'fill' && (
        <Modal
          close={dismiss}
          title={t('Fill selected', 'تعبئة المحدد')}
          footer={
            <Btn
              disabled={
                seconds(fillA) === null ||
                seconds(fillB) === null ||
                !review.some((a) => get(a) === 'missing')
              }
              onClick={() => {
                const next = { ...sheet };
                for (const a of review)
                  if (get(a) === 'missing') next[a.id] = { early: fillA, late: fillB, base: 0, reason: '' };
                update(next);
                pick([]);
                dismiss();
              }}
            >
              {t('Fill empty rows', 'تعبئة السطور الفارغة')} ·{' '}
              {review.filter((a) => get(a) === 'missing').length}
            </Btn>
          }
        >
          <Note>
            {t(
              'Only empty rows will change. Saved hours and pending edits are protected.',
              'تتغير السطور الفارغة فقط. تُحفظ الساعات السابقة والتعديلات المعلّقة.',
            )}
          </Note>
          <Field label="08–15 Jan">
            <input name="first" value={fillA} onChange={(e) => fill1(e.target.value)} />
          </Field>
          <Field label="16–31 Jan">
            <input name="last" value={fillB} onChange={(e) => fill2(e.target.value)} />
          </Field>
        </Modal>
      )}
      {['approve', 'review'].includes(modal) && (
        <Modal
          title={
            (modal === 'approve'
              ? t('Approve hours', 'اعتماد الساعات')
              : t('Review changes', 'مراجعة التغييرات')) +
            ' · ' +
            review.length
          }
          close={dismiss}
          footer={
            <Btn disabled={!reviewed || !review.length} onClick={commit}>
              {modal === 'approve'
                ? t('Approve selected', 'اعتماد المحدد')
                : t('Submit changes', 'إرسال التغييرات')}
            </Btn>
          }
        >
          <p>
            {t(
              'Each line is one assignment. Review covers the full selection, including rows hidden by filters.',
              'كل سطر لتعيين واحد. تشمل المراجعة كل المحدد، بما فيه السطور المخفية بالفلاتر.',
            )}
          </p>
          {review.some((a) => get(a) === 'warning') && (
            <Note tone="amber">
              {t(
                'Check zero, under one hour or more than 180 hours before continuing.',
                'راجع الصفر وأقل من ساعة وأكثر من 180 ساعة قبل المتابعة.',
              )}
            </Note>
          )}
          {problemCount > 0 && modal === 'review' && (
            <Note tone="amber">
              {t(
                'Invalid, stale and unexplained rows stay in the draft.',
                'تبقى السطور غير السليمة أو القديمة أو بلا سبب في المسودة.',
              )}
            </Note>
          )}
          <div className="between">
            {internal && (
              <strong>
                {t('Pay', 'الأجر')} · <bdi>{money(totals.pay)}</bdi>
              </strong>
            )}
            <strong>
              {t('Bill including fees', 'الفاتورة مع الرسوم')} · <bdi>{money(totals.total)}</bdi>
            </strong>
          </div>
          <div className="px-review">
            {review.map((a) => {
              const prev = ledger.cells[a.id],
                d = toTime(a),
                amt = amounts(a, d);
              return (
                <div key={a.id} className="sg-logrow tight">
                  <div className="between">
                    <b>
                      {named(a, ar)} ·{' '}
                      <bdi>
                        {a.id} / {a.site.id} / {a.site.companyId}
                      </bdi>
                    </b>
                    {stat(a)}
                  </div>
                  <div className="between">
                    <bdi>
                      {prev && modal === 'review' ? display(prev.early + prev.late) + ' → ' : ''}
                      {display(d.early + d.late)} h ({display(d.early)} + {display(d.late)})
                    </bdi>
                    <strong>
                      <bdi>
                        {internal ? money(amt.pay) + ' / ' : ''}
                        {money(amt.total)}
                      </bdi>
                    </strong>
                  </div>
                  {sheet[a.id]?.reason && <p>{sheet[a.id].reason}</p>}
                </div>
              );
            })}
          </div>
          <label className="row">
            <input type="checkbox" checked={reviewed} onChange={(e) => ack(e.target.checked)} />
            <b>{t('I reviewed these assignments', 'راجعت هذه التعيينات')}</b>
          </label>
        </Modal>
      )}
    </Page>
  );
}
