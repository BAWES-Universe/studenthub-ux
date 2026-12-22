import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useHub, named, money, roleLabels } from './hub';
import { Btn, Chip, Field, I, Note } from './ui';
import { useSpace } from './space';
import {
  allocations,
  amounts,
  columns,
  display,
  focusPerson,
  forStores,
  inScope,
  fitsWindows,
  rate,
  seconds,
  stateOf,
  summary,
  type Allocation,
  type Time,
} from './period';
import {
  canLoad,
  canReplace,
  firm,
  loadExercise,
  locked,
  resolve,
  status,
  statuses,
  useScratch,
  type Status,
} from './ResolutionModel';
import { Changes, moveFor } from './ResolutionMoves';
import { Reports } from './ResolutionReports';
import './resolution.css';

export type { ResolutionState } from './ResolutionModel';

export function Resolution() {
  const { screen, role, t, next, data, detail } = useHub();
  const { training } = useSpace();
  if (!next || (role !== 'worker' && !training) || (role === 'delegate' && !data.delegate))
    return <Note tone="red">{t('This workspace needs access.', 'يتطلب هذا السجل صلاحية.')}</Note>;
  const from = history.state?.nextFrom;
  const branch =
    inScope(role, data).find(
      (s) =>
        s.id === detail || (!detail.startsWith('ST-') && detail && from === role + '/' + screen + '/' + s.id),
    )?.id || '';
  if (screen === 'reports' && ['finance', 'staff', 'admin'].includes(role)) return <Reports />;
  if (
    (screen === 'exceptions' && role === 'staff') ||
    (screen === 'transfers' && ['staff', 'employer', 'group', 'worker'].includes(role))
  )
    return (
      <Queue key={screen + role + data.epoch + branch} origin={branch} changes={screen === 'transfers'} />
    );
  return <Note tone="red">{t('Outside your scope', 'خارج صلاحيتك')}</Note>;
}
const order: Status[] = ['dispute', 'check', 'missing', 'pending', 'resolved', 'approved'];
function Queue({ changes, origin }: { changes: boolean; origin: string }) {
  const { role, t, ar, data, person, detail, open, close: back, save, screen } = useHub();
  const { navigate } = useSpace();
  const close = () =>
    origin && history.state?.nextFrom === role + '/' + screen + '/' + origin
      ? history.back()
      : history.state?.nextFrom?.startsWith(role + '/' + screen)
        ? back()
        : navigate(role + '/' + screen, true);
  const sites = inScope(role, data);
  const rows =
    role === 'worker'
      ? allocations.filter(
          (a) =>
            a.personId === person.id &&
            data.resolution?.moves?.some((m) => m.assignment === a.id && m.status === 'accepted'),
        )
      : forStores(sites);
  const active = rows.find((a) => a.id === detail);
  const target = sites.find((s) => s.id === detail);
  const key = 'sh-next:resolution:' + data.epoch + role + (changes ? 'moves' : 'hours') + origin;
  const [query, setQuery] = useScratch(key, { q: '', filter: '', branch: origin });
  const [pos, setPos] = useScratch(key + ':point', { top: 0, row: '', index: 0 });
  const { q, filter, branch } = query;
  const box = useRef<HTMLDivElement>(null);
  const detailPane = useRef<HTMLElement>(null);
  const labels = statuses(t);
  const text = q.toLocaleLowerCase().trim().split(/\s+/);
  const tag = (a: Allocation) =>
    role === 'worker'
      ? data.resolution?.moves?.find((m) => m.assignment === a.id && m.status === 'accepted')?.status
      : moveFor(a, data)?.status;
  const match = rows.filter(
    (a) =>
      (!branch || a.site.id === branch) &&
      text.every((w) =>
        [
          a.nameEn,
          a.nameAr,
          a.site.nameEn,
          a.site.nameAr,
          a.id,
          a.personId,
          a.site.id,
          a.site.companyId,
          firm(a.site.companyId, ar),
        ].some((s) => s.toLowerCase().includes(w)),
      ),
  );
  const sorted = match
    .filter(
      (a) =>
        !filter ||
        (changes
          ? tag(a) === filter
          : filter === 'waiting'
            ? !['approved', 'resolved'].includes(status(data, a))
            : status(data, a) === filter),
    )
    .sort((a, b) =>
      changes
        ? Number(tag(b) === 'pending') - Number(tag(a) === 'pending')
        : order.indexOf(status(data, a)) - order.indexOf(status(data, b)),
    );
  // Keep a just-completed item in its original position while navigating
  // back to the queue. Changing a filter releases this temporary pin.
  const pinned = match.find((a) => a.id === pos.row);
  if (pinned && (data.resolution?.disputes?.[pinned.id]?.outcome || (changes && tag(pinned)))) {
    const now = sorted.indexOf(pinned);
    if (now >= 0) sorted.splice(now, 1);
    sorted.splice(pos.index, 0, pinned);
  }
  const selected = detail && !target ? active : undefined;
  const stop = sorted.find((a) => a.id === (selected?.id || pos.row)) ?? sorted[0];
  const book = stateOf(data);
  const empty = canLoad(data);
  const titled = changes ? t('Assignment changes', 'تغييرات التعيين') : t('Hours review', 'مراجعة الدوام');
  const stateLabel = {
    pending: t('Requested', 'طُلِب'),
    accepted: t('Scheduled', 'مجدول'),
    cancelled: t('Cancelled', 'ملغى'),
    rejected: t('Declined', 'مرفوض'),
  };
  function remember(id: string) {
    setPos({
      top: box.current?.scrollTop || 0,
      row: id,
      index: Math.max(
        0,
        sorted.findIndex((a) => a.id === id),
      ),
    });
  }
  function visit(id: string) {
    remember(id);
    open(id);
  }
  function reset(patch: Partial<typeof query>) {
    setQuery({ ...query, ...patch });
    setPos({ top: 0, row: '', index: 0 });
    if (box.current) box.current.scrollTop = 0;
  }
  useLayoutEffect(() => {
    if (selected) {
      if (detailPane.current?.closest('main')) detailPane.current.closest('main')!.scrollTop = 0;
      detailPane.current?.focus({ preventScroll: true });
      detailPane.current?.scrollTo(0, 0);
    }
    const list = box.current;
    if (!list) return;
    if (!selected) {
      const restore = list.querySelector<HTMLButtonElement>('[data-rs="' + pos.row + '"]');
      if (restore) restore.focus({ preventScroll: true });
      else if (pos.row) list.querySelector('button')?.focus({ preventScroll: true });
    }
    list.scrollTop = pos.top;
  }, [detail, empty]);
  const initial = allocations[0];
  if (detail && !target && !active)
    return (
      <div className="tight">
        <Note tone="red">
          {t('This record is unavailable in this workspace.', 'السجل غير متاح في مساحة العمل هذه.')}
        </Note>
        <Btn kind="line" onClick={close}>
          {t('Back to list', 'العودة للقائمة')}
        </Btn>
      </div>
    );
  if (!changes && empty && (!detail || active === initial))
    return (
      <div className="rs-empty">
        <div className="rs-date">
          <I name="calendar-days" />
          {t('January 2027 · Staff', 'يناير 2027 · فريق العمل')}
        </div>
        <h1>{t('Hours review', 'مراجعة الدوام')}</h1>
        <p>
          {t(
            'Your January roster is empty. Start with your spreadsheet or try a period with one disputed entry.',
            'سجل يناير فارغ. ابدأ بجدولك أو جرّب فترة تتضمن اعتراضًا واحدًا.',
          )}
        </p>
        <div className="rs-sample">
          <div className="between">
            <strong>
              {named(initial, ar)} · <bdi>{initial.id}</bdi>
            </strong>
            <Chip tone="amber">{t('Example', 'مثال')}</Chip>
          </div>
          <p>
            {named(initial.site, ar)} ·{' '}
            {t('Break missing in approved hours', 'استراحة غير مخصومة من الساعات المعتمدة')}
          </p>
          <HoursChange old={{ early: 22500, late: 0 }} next={{ early: 19800, late: 0 }} />
          <Btn
            icon="arrow-right"
            onClick={() => {
              if (
                canLoad(data) &&
                save(
                  ['Loaded January example · disputed hours', 'تحميل مثال يناير · ساعات متنازع عليها'],
                  loadExercise,
                  initial.id,
                ) &&
                detail !== initial.id
              )
                visit(initial.id);
            }}
          >
            {t('Load disputed period', 'تحميل فترة الاعتراض')}
          </Btn>
          <small>
            {t(
              '225 assignments · 224 workers · 5 stores · shared with payroll and billing',
              '225 تعيينًا · 224 عاملًا · 5 فروع · مرتبطة بالرواتب والفواتير',
            )}
          </small>
        </div>
        <Btn kind="line" icon="file-spreadsheet" onClick={() => navigate('staff/period')}>
          {t('Enter my own hours batch', 'إدخال دفعة ساعاتي')}
        </Btn>
      </div>
    );
  return (
    <section
      className="rs-surface"
      data-open={!!selected}
      onKeyDown={(e) => {
        if (
          e.key === 'Escape' &&
          selected &&
          !e.defaultPrevented &&
          !document.querySelector('dialog[open]')
        ) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
    >
      <div className="between rs-top">
        <h1>{titled}</h1>
        <span className="rs-date">
          {t(...roleLabels[role])} · {t('January 2027', 'يناير 2027')}
        </span>
      </div>
      <div className="rs-layout">
        <aside className="rs-list">
          <div className="rs-tools">
            <input
              type="search"
              data-search=""
              aria-label={t('Filter assignments', 'بحث التعيينات')}
              placeholder={t('Name, store or assignment', 'الاسم أو الفرع أو التعيين')}
              value={q}
              onChange={(e) => reset({ q: e.target.value })}
              onKeyDown={(e) => {
                if (['Enter', 'ArrowDown'].includes(e.key)) {
                  e.preventDefault();
                  box.current?.querySelector('button')?.focus();
                }
              }}
            />
            <div className="rs-pair">
              {sites.length > 1 && (
                <select
                  aria-label={t('Filter by store', 'تصفية حسب الفرع')}
                  value={branch}
                  onChange={(e) => reset({ branch: e.target.value })}
                >
                  <option value="">{t('All stores', 'كل الفروع')}</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {named(s, ar)}
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label={t('Filter by status', 'تصفية حسب الحالة')}
                value={filter}
                onChange={(e) => reset({ filter: e.target.value })}
              >
                <option value="">{t('All states', 'كل الحالات')}</option>
                {changes ? (
                  Object.entries(stateLabel).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="waiting">{t('Needs attention', 'يتطلب المراجعة')}</option>
                    {order.map((k) => (
                      <option key={k} value={k}>
                        {labels[k]}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
            <div className="between">
              <strong>
                {sorted.length} {t('records', 'سجل')}
              </strong>
              <small>{t('↑ ↓  Select · Enter  Open', '↑ ↓  تحديد · Enter  فتح')}</small>
            </div>
          </div>
          <div
            ref={box}
            className="rs-records"
            onKeyDown={(e) => {
              if (!['ArrowUp', 'ArrowDown', 'j', 'k', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              e.stopPropagation();
              const keys = Array.from(box.current!.querySelectorAll('button'));
              const i = keys.indexOf(document.activeElement as HTMLButtonElement);
              const idx =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? keys.length - 1
                    : i + (['k', 'ArrowUp'].includes(e.key) ? -1 : 1);
              keys[idx]?.focus();
            }}
          >
            {!sorted.length && (
              <div className="tight">
                <p>{t('No matching assignments.', 'لا توجد تعيينات مطابقة.')}</p>
                <Btn kind="line" onClick={() => reset({ q: '', filter: '', branch: '' })}>
                  {t('Clear filters', 'مسح التصفية')}
                </Btn>
              </div>
            )}
            {sorted.map((a) => {
              const s = status(data, a),
                row = book.cells[a.id],
                move = tag(a);
              const label = changes ? (move ? stateLabel[move] : t('January', 'يناير')) : labels[s];
              return (
                <button
                  type="button"
                  className="rs-item"
                  key={a.id}
                  data-rs={a.id}
                  data-item=""
                  tabIndex={stop === a ? 0 : -1}
                  onFocus={(e) => {
                    const previous = box.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]');
                    if (previous) previous.tabIndex = -1;
                    e.currentTarget.tabIndex = 0;
                  }}
                  aria-current={selected === a ? 'true' : undefined}
                  onClick={() => visit(a.id)}
                >
                  <span>
                    <strong>{named(a, ar)}</strong>
                    <small>
                      <bdi>{a.id}</bdi> · {named(a.site, ar)}
                    </small>
                  </span>
                  <span data-tone={changes ? move : s}>
                    {label}
                    {!changes && row && (
                      <small>
                        <bdi>{display(row.early + row.late)}</bdi> {t('h', 'س')}
                      </small>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
        <article
          className="rs-panel"
          tabIndex={-1}
          ref={detailPane}
          aria-label={t('Selected assignment', 'التعيين المحدد')}
        >
          {selected ? (
            <div className="rs-detail" key={selected.id}>
              <div className="between">
                <Btn kind="quiet" icon="arrow-left" small onClick={close}>
                  {t('Back to list', 'العودة للقائمة')}
                </Btn>
                <bdi>
                  {selected.id} · {selected.site.id}
                </bdi>
              </div>
              <div className="tight">
                <h2>{named(selected, ar)}</h2>
                <p>
                  {firm(selected.site.companyId, ar)} · {named(selected.site, ar)}
                </p>
              </div>
              {changes ? <Changes a={selected} /> : <Review a={selected} />}
            </div>
          ) : (
            <div className="rs-detail">
              <h2>
                {changes
                  ? t('Plan the next assignment', 'تخطيط التعيين التالي')
                  : t('Which records need attention?', 'ما السجلات التي تتطلّب المراجعة؟')}
              </h2>
              {changes ? (
                <p>
                  {t(
                    'Choose a January assignment. Approved hours stay at the original store.',
                    'اختر تعيينًا من يناير. تبقى الساعات المعتمدة في الفرع الأصلي.',
                  )}
                </p>
              ) : (
                order.map((k) => {
                  const subset = sorted.filter((a) => status(data, a) === k);
                  return (
                    <button
                      className="rs-entry"
                      key={k}
                      disabled={!subset.length}
                      onClick={() => visit(subset[0].id)}
                    >
                      <span data-tone={k}>{labels[k]}</span>
                      <span className="row">
                        {subset.length} <I name="arrow-right" />
                      </span>
                    </button>
                  );
                })
              )}
              {sorted[0] && (
                <Btn kind="line" onClick={() => visit(sorted[0].id)}>
                  {t('Open first record', 'افتح السجل الأول')}
                </Btn>
              )}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}

const total = (row: Time) => row.early + row.late;
function HoursChange({ old, next }: { old: Time; next: Time }) {
  const { t } = useHub();
  const diff = total(next) - total(old);
  return (
    <div className="rs-flow">
      <div>
        <small>{t('Original hours', 'الساعات الأصلية')}</small>
        <strong>
          <bdi>{display(total(old))}</bdi> {t('h', 'س')}
        </strong>
      </div>
      <div className="rs-arrow">
        <I name="arrow-right" />
        <bdi>
          {diff > 0 ? '+' : diff < 0 ? '−' : ''}
          {display(Math.abs(diff))} {t('h', 'س')}
        </bdi>
      </div>
      <div>
        <small>{t('Store record', 'سجل الفرع')}</small>
        <strong>
          <bdi>{display(total(next))}</bdi> {t('h', 'س')}
        </strong>
      </div>
    </div>
  );
}

function Impact({ label, before, after }: { label: ReactNode; before: number; after: number }) {
  const delta = after - before;
  return (
    <div className="rs-step">
      <div>
        {label}
        <small dir="ltr">
          {money(before)} → {money(after)}
        </small>
      </div>
      <bdi>
        {delta > 0 ? '+' : ''}
        {money(delta)}
      </bdi>
    </div>
  );
}

function Review({ a }: { a: Allocation }) {
  const { data, ar, t, save, role, switchSeat } = useHub();
  const { navigate, profile } = useSpace();
  const book = stateOf(data),
    row = book.cells[a.id],
    co = a.site.companyId;
  const issue = data.resolution?.disputes?.[a.id];
  const [draft, write, discard, error] = useScratch('sh-next:resolution:' + data.epoch + ':reason:' + a.id, {
    reason: '',
    keep: false,
    early: '',
    late: '',
    source: '',
    version: row?.version,
  });
  const [verified, verify] = useState(false);
  const change = (patch: Partial<typeof draft>) => {
    write({ ...draft, ...patch });
    verify(false);
  };
  const actor = profile?.name || t('Staff', 'فريق العمل');
  const links = (
    <div className="row">
      <Btn kind="line" small icon="file-spreadsheet" onClick={() => navigate('staff/period/' + a.id)}>
        {t('Source row', 'السطر الأصلي')}
      </Btn>
      {a.personId === focusPerson.id && (
        <Btn kind="line" small icon="user" onClick={() => navigate('staff/people/' + a.personId)}>
          {t('Person', 'الملف الشخصي')}
        </Btn>
      )}
      <Btn kind="line" small icon="building" onClick={() => navigate('staff/company/' + a.site.id)}>
        {t('Store', 'الفرع')}
      </Btn>
      <Btn kind="line" small onClick={() => navigate('staff/transfers/' + a.id)}>
        {t('Assignment change', 'تغيير التعيين')}
      </Btn>
    </div>
  );
  const rights = role === 'staff' && row?.approved && !locked(data, a);
  if (!row || !row.approved)
    return (
      <>
        <Note>
          {row
            ? t(
                'Submitted hours await the employer. Check the source before review.',
                'الساعات المُدخلة بانتظار صاحب العمل. راجع المصدر أولًا.',
              )
            : t(
                'No hours entered. Enter both periods in the roster.',
                'لم تُدخل الساعات. أدخل الفترتين في سجل الدوام.',
              )}
        </Note>
        {links}
        {row && (
          <Btn
            kind="line"
            onClick={() =>
              switchSeat(co === allocations[0].site.companyId ? 'employer' : 'group', 'period', a.id)
            }
          >
            {t('Open approval workspace', 'فتح مساحة الاعتماد')}
          </Btn>
        )}
      </>
    );
  const work = (entry: Time) => amounts(a, entry);
  const x = seconds(draft.early),
    y = seconds(draft.late);
  const invalidTime = x !== null && y !== null && !fitsWindows(x, y);
  const stale = draft.version !== row.version;
  const source = (
    <details className="rs-source">
      <summary>
        {t('Source, shifts and rates', 'المصدر والفترات والأسعار')} · <bdi>v{row.version}</bdi>
      </summary>
      {columns.map((b) => {
        const r = rate(a.site, b);
        return (
          <div key={b} className="tight">
            <div className="between">
              <strong>
                <bdi>{r.dates.join(' → ')}</bdi>
              </strong>
              <bdi>{r.source}</bdi>
            </div>
            <small>
              {t('Recorded', 'مسجل')} <bdi>{display(row[b])}</bdi> {t('h', 'س')}{' '}
              {issue && (
                <>
                  {' '}
                  · {t('Store', 'الفرع')} <bdi>{display(issue.target[b])}</bdi> {t('h', 'س')}
                </>
              )}
            </small>
            <p>
              {t('Pay', 'الأجر')} <bdi>{money(r.pay)}</bdi> · {t('Bill', 'الفوترة')}{' '}
              <bdi>{money(r.bill)}</bdi>
            </p>
            <small>
              {r.revision
                ? t('Example mid-month revision', 'مثال تعديل منتصف الشهر')
                : r.override
                  ? t('Example store rate', 'مثال سعر الفرع')
                  : t('Sample rate basis', 'أساس السعر التجريبي')}
            </small>
          </div>
        );
      })}
      {links}
    </details>
  );
  const warning = error && (
    <Note tone="amber">
      {t('Draft recovery unavailable. Keep this page open.', 'تعذّر حفظ المسودة. أبقِ الصفحة مفتوحة.')}
    </Note>
  );
  if (!issue)
    return (
      <>
        <div className="between">
          <Chip tone="green">{t('Approved', 'معتمد')}</Chip>
          <strong>
            <bdi>{display(total(row))}</bdi> {t('h', 'س')}
          </strong>
        </div>
        {source}
        {links}
        {rights ? (
          <details className="rs-source">
            <summary>{t('Flag a store discrepancy', 'تسجيل اختلاف مع الفرع')}</summary>
            <p>
              {t(
                'Staff review · record the figures from the store. This puts the draft on hold.',
                'مراجعة الفريق · سجّل ساعات الفرع لتعليق المسودة لحين المراجعة.',
              )}
            </p>
            <div className="rs-pair">
              {columns.map((b) => (
                <Field key={b} label={b === 'early' ? '8–15' : '16–31'}>
                  <input
                    dir="ltr"
                    value={draft[b]}
                    placeholder={display(row[b])}
                    onChange={(e) => change({ [b]: e.target.value })}
                  />
                </Field>
              ))}
            </div>
            <Field label={t('Source of discrepancy', 'مصدر الاختلاف')}>
              <input
                value={draft.source}
                maxLength={140}
                onChange={(e) => change({ source: e.target.value })}
              />
            </Field>
            {warning}
            {invalidTime && (
              <Note tone="red">
                {t(
                  'Hours exceed the available time. January 8–15 has 192 hours and January 16–31 has 384.',
                  'الساعات تتجاوز المدة المتاحة. من 8 إلى 15 يناير 192 ساعة ومن 16 إلى 31 يناير 384 ساعة.',
                )}
              </Note>
            )}
            {stale ? (
              <Btn kind="line" onClick={discard}>
                {t('New version · clear stale draft', 'إصدار أحدث · مسح المسودة القديمة')}
              </Btn>
            ) : (
              <Btn
                disabled={
                  invalidTime ||
                  !draft.source.trim() ||
                  x === null ||
                  y === null ||
                  (x === row.early && y === row.late)
                }
                onClick={() => {
                  if (
                    invalidTime ||
                    !rights ||
                    x === null ||
                    y === null ||
                    !draft.source.trim() ||
                    stale ||
                    (x === row.early && y === row.late)
                  )
                    return;
                  if (
                    save(
                      ['Staff opened an hours review', 'بدأ الفريق مراجعة الدوام'],
                      (d) => {
                        if (
                          locked(d, a) ||
                          d.ledger?.cells[a.id]?.version !== row.version ||
                          d.resolution?.disputes?.[a.id]
                        )
                          return;
                        const cases = ((d.resolution ??= {}).disputes ??= {});
                        cases[a.id] = {
                          base: row.version,
                          source: [draft.source, draft.source],
                          target: { early: x, late: y },
                        };
                      },
                      a.id,
                    )
                  )
                    discard();
                }}
              >
                {t('Open review', 'فتح المراجعة')}
              </Btn>
            )}
          </details>
        ) : (
          <Note>
            {t('Payroll or invoice locked. Refer to Finance.', 'الرواتب أو الفاتورة مقفلة. راجع المالية.')}
          </Note>
        )}
      </>
    );
  const old = issue.original ?? row;
  const keep = issue.outcome ? issue.outcome === 'retained' : draft.keep;
  const before = work(old),
    after = work(keep ? old : issue.target);
  const lines = allocations.filter((line) => line.site.companyId === co);
  const subtotal = issue.otherLines ?? summary(lines, book).total - work(row).total;
  const editable = rights && canReplace(data, a, issue.base);
  const act = () => {
    if (!editable || !verified || !draft.reason.trim() || stale) return;
    if (
      save(
        keep
          ? ['Retained original hours · ' + a.id, 'إبقاء الساعات الأصلية · ' + a.id]
          : ['Replaced approved hours · ' + a.id, 'تصحيح الساعات المعتمدة · ' + a.id],
        (d) => resolve(d, role, actor, a, draft.version!, draft.reason, keep),
        a.id,
      )
    ) {
      discard();
      verify(false);
    }
  };
  return (
    <>
      <div className="rs-fact">
        <div className="between">
          <Chip tone={issue.outcome ? 'green' : 'amber'}>
            {issue.outcome ? t('Resolved', 'محلول') : t('Disputed · on hold', 'اعتراض · معلّق')}
          </Chip>
          <small>
            <bdi>{co}</bdi> · {t('January', 'يناير')}
          </small>
        </div>
        <HoursChange old={old} next={issue.target} />
        <p>{t(...issue.source)}</p>
      </div>
      {source}
      <div className="rs-impact" aria-live="polite">
        <h3>{issue.outcome ? t('Recorded effect', 'الأثر المسجّل') : t('If you save', 'أثر الحفظ')}</h3>
        <Impact label={t('Worker pay', 'أجر العامل')} before={before.pay} after={after.pay} />
        <Impact label={t('Invoice line', 'بند الفاتورة')} before={before.total} after={after.total} />
        <Impact
          label={
            <>
              {firm(co, ar)} · {t('January', 'يناير')}
            </>
          }
          before={subtotal + before.total}
          after={subtotal + after.total}
        />
        <small>
          {t('Line includes a fee of', 'يتضمن البند رسمًا قدره')} <bdi>{money(after.fee)}</bdi> ·{' '}
          {keep
            ? t('Amounts stay unchanged.', 'تبقى المبالغ كما هي.')
            : t('Only this line changes.', 'التأثير على السطر فقط.')}
        </small>
      </div>
      {issue.outcome ? (
        <div className="tight">
          <Note tone="green">
            <strong>
              {issue.outcome === 'replaced'
                ? t('Correction saved · still approved', 'حُفظ التصحيح وبقي معتمدًا')
                : t('Original hours retained', 'أُبقيت الساعات الأصلية')}
            </strong>
            <br />
            {issue.actor} · {t('Staff', 'فريق العمل')} ·{' '}
            <bdi>
              v{issue.base} → v{issue.version}
            </bdi>
            <br />
            {issue.explanation}
          </Note>
          <div className="row">
            {a.personId === focusPerson.id && (
              <Btn small kind="line" icon="wallet" onClick={() => navigate('worker/pay')}>
                {t('Worker pay', 'أجر العامل')}
              </Btn>
            )}
            <Btn
              small
              kind="line"
              icon="building"
              onClick={() =>
                switchSeat(co === allocations[0].site.companyId ? 'employer' : 'group', 'period', a.id)
              }
            >
              {t('Company record', 'سجل الشركة')}
            </Btn>
            <Btn small kind="line" icon="receipt-text" onClick={() => switchSeat('finance', 'period', co)}>
              {t('Finance invoices', 'فواتير المالية')}
            </Btn>
          </div>
        </div>
      ) : !editable || stale ? (
        <>
          <Note tone="red">
            {t(
              'This version is locked or has changed. Review the source again.',
              'تغيّر هذا الإصدار أو أُقفل. راجع المصدر.',
            )}
          </Note>
          {stale && editable && (
            <Btn
              kind="line"
              onClick={() => {
                discard();
                verify(false);
              }}
            >
              {t('Clear old draft and reload', 'مسح المسودة القديمة وإعادة التحميل')}
            </Btn>
          )}
        </>
      ) : (
        <div className="tight rs-decision">
          {!keep && (total(issue.target) > 180 * 3600 || total(issue.target) < 3600) && (
            <Note tone="amber">
              {t(
                'Unusual hours. Recheck both periods before confirming.',
                'ساعات غير معتادة. راجع الفترتين قبل التأكيد.',
              )}
            </Note>
          )}
          <div className="rs-pair">
            <button aria-pressed={!keep} onClick={() => change({ keep: false })}>
              {t('Use store hours', 'اعتماد سجل الفرع')}
            </button>
            <button aria-pressed={keep} onClick={() => change({ keep: true })}>
              {t('Keep original', 'إبقاء الأصل')}
            </button>
          </div>
          <Field label={t('Reason for the record', 'سبب القرار للسجل')}>
            <input
              aria-required="true"
              name="resolution-reason"
              value={draft.reason}
              maxLength={255}
              onChange={(e) => change({ reason: e.target.value })}
            />
          </Field>
          {warning}
          <label className="rs-agree">
            <input type="checkbox" checked={verified} onChange={(e) => verify(e.target.checked)} />
            {t('I checked the source. Hours stay approved.', 'راجعت المصدر. تبقى الساعات معتمدة.')}
          </label>
          <div className="between">
            <div>
              <strong>
                {actor} · {t('Staff', 'فريق العمل')}
              </strong>
              <small>
                {firm(co, ar)} · {named(a.site, ar)} · <bdi>{a.id}</bdi>
              </small>
            </div>
            <Btn disabled={!verified || !draft.reason.trim()} onClick={act} icon="check">
              {keep ? t('Keep hours', 'إبقاء الساعات') : t('Save correction', 'حفظ التصحيح')}
            </Btn>
          </div>
        </div>
      )}
      <details className="rs-source">
        <summary>{t('History', 'السجل')}</summary>
        {[...data.events]
          .reverse()
          .filter((e) => e.subject === a.id)
          .map((e) => (
            <div key={e.id}>
              <bdi>{e.id}</bdi> · {t(...roleLabels[e.role])} · {t(...e.message)}
            </div>
          ))}
        {row.history.map((r, i) => (
          <div key={i}>
            {t('Prior hours', 'الساعات السابقة')} · <bdi>{display(total(r))}</bdi> · {r.reason}
          </div>
        ))}
      </details>
    </>
  );
}
