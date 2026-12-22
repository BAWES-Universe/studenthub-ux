import { feeFor, labor } from './hub';
import { useState, type FormEvent } from 'react';
import {
  candidateById,
  companyById,
  storeById,
  stores,
  workRequests,
  type Availability,
  type WorkRequest,
} from '../../data/mockData';
import { Coast } from './Coast';
import { bills, type Bill } from './FinanceBook';
import {
  digits,
  labels,
  money,
  named,
  placed,
  remaining,
  useHub,
  when,
  type Placement,
  type State,
  type T,
} from './hub';
import { Avatar, Btn, Card, Chip, Field, I, KeyValue, Modal, Note, Page } from './ui';
import { normalize, optionLabel } from './filters';
import './employer.css';

import { Interview } from './Interview';
const home = workRequests[0];
const org = companyById(home.companyId)!;
const branches = stores.filter((s) => s.companyId === org.id);
const shifts: Availability[] = ['Mornings', 'Afternoons', 'Evenings', 'Weekends', 'Full time'];
const roles = [...new Set(workRequests.map((r) => r.role))];
const demoToday = '2026-12-22';

function choices(data: State, request: WorkRequest) {
  const cases = data.placements.filter((p) => p.requestId === request.id);
  const accepted = cases.filter((p) => p.stage === 'accepted' || placed(p));
  // Staff bookmarks belong to the main request. Acceptance adds a person to that request only.
  const ids = new Set([
    ...accepted.map((p) => p.candidateId),
    ...data.applications
      .filter((a) => a.requestId === request.id && a.status === 'shortlisted')
      .map((a) => a.candidateId),
    ...(request.id === home.id ? data.shortlist : []),
  ]);
  return [...ids]
    .map((id) => ({ person: candidateById(id)!, record: cases.find((p) => p.candidateId === id) }))
    .filter((row) => !row.record || !['declined', 'expired'].includes(row.record.stage))
    .sort((a, b) => Number(b.record?.id === data.current) - Number(a.record?.id === data.current));
}

function NewRequest({ close }: { close: () => void }) {
  const { data, t, ar, role, save } = useHub();
  const delegate = role === 'delegate';
  const allowed = branches.filter((x) => !delegate || x.id === home.storeId);
  const [store, setStore] = useState(home.storeId);
  const [job, setJob] = useState(home.role);
  const [from, startTime] = useState(''),
    [until, endTime] = useState(''),
    [deadline, setDeadline] = useState('');
  const [count, setCount] = useState('1');
  const [start, setStart] = useState(home.startDate),
    [end, setEnd] = useState(home.endDate);
  const [selected, select] = useState<Availability[]>(home.shifts);
  const [titleEn, title] = useState(''),
    [titleAr, arabic] = useState('');
  const [error, showError] = useState(false);
  const headcount = Number(digits(count));
  const suggestion = (rtl: boolean) =>
    [optionLabel(job, rtl), ...selected.map((s) => optionLabel(s, rtl))].join(' · ');
  const en = titleEn.trim() || suggestion(false),
    arab = titleAr.trim() || suggestion(true);
  const issue = !allowed.some((s) => s.id === store)
    ? t('Choose a store you manage.', 'اختر فرعًا تديره.')
    : !!from !== !!until ||
        (from !== '' && from === until) ||
        (deadline !== '' && (deadline > start || deadline < demoToday))
      ? t('Check the shift window or application deadline.', 'راجع وقت الوردية وآخر موعد للتقديم.')
      : !/^[0-9]{1,3}$/.test(digits(count)) || headcount < 1
        ? t('Enter a whole number between 1 and 999.', 'أدخل عددًا صحيحًا بين 1 و999.')
        : !start || !end || start < demoToday || end < start
          ? t(
              'Choose dates from today, ending on or after the start.',
              'اختر تاريخ بداية من اليوم وتاريخ نهاية يساويه أو يليه.',
            )
          : !selected.length
            ? t('Choose at least one shift.', 'اختر وردية واحدة على الأقل.')
            : !/[A-Za-z]/.test(en) || !/[ء-ي]/.test(arab)
              ? t('Use English and Arabic for the two titles.', 'اكتب العنوانين بالإنجليزية والعربية.')
              : '';
  function create(e: FormEvent) {
    e.preventDefault();
    if (issue) {
      showError(true);
      return;
    }
    const id = 'R-' + (Math.max(...data.requests.map((r) => Number(r.id.slice(2)))) + 1);
    const next: WorkRequest = {
      id,
      companyId: org.id,
      storeId: store,
      titleEn: en,
      titleAr: arab,
      role: job,
      headcount,
      filled: 0,
      startDate: start,
      endDate: end,
      shifts: selected,
      status: 'Open',
    };
    if (
      save(
        ['Requested workers · ' + en, 'طلب عمالة · ' + arab],
        (d) => {
          d.requests.push(next);
          if (from || deadline)
            (d.jobWindows ??= {})[id] = { start: from, end: until, deadline: deadline || undefined };
        },
        id,
      )
    )
      close();
  }
  return (
    <Modal
      title={t('Request workers', 'طلب عمالة')}
      close={close}
      footer={
        <>
          {error && issue && <Note tone="red">{issue}</Note>}
          <Btn type="submit" form="sg-request" icon="plus">
            {t('Create request', 'إنشاء الطلب')}
          </Btn>
        </>
      }
    >
      <form className="stack" id="sg-request" onSubmit={create} noValidate>
        <Field label={t('Store', 'الفرع')}>
          <select value={store} onChange={(e) => setStore(e.target.value)}>
            {allowed.map((s) => (
              <option key={s.id} value={s.id}>
                {named(s, ar)}
              </option>
            ))}
          </select>
        </Field>
        <div className="er-fields">
          <Field label={t('Role', 'المسمّى الوظيفي')}>
            <select value={job} onChange={(e) => setJob(e.target.value)}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {optionLabel(r, ar)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('Workers needed', 'عدد العاملين')}>
            <input value={count} onChange={(e) => setCount(e.target.value)} inputMode="numeric" dir="ltr" />
          </Field>
        </div>
        <div className="er-fields">
          <Field label={t('Start date', 'تاريخ البداية')}>
            <input
              type="date"
              min={demoToday}
              value={start}
              onChange={(e) => setStart(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Field label={t('End date', 'تاريخ النهاية')}>
            <input
              type="date"
              min={start || demoToday}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              dir="ltr"
            />
          </Field>
        </div>
        <div className="er-fields">
          <Field label={t('From · optional', 'من · اختياري')}>
            <input type="time" value={from} onChange={(e) => startTime(e.target.value)} />
          </Field>
          <Field label={t('Until · optional', 'إلى · اختياري')}>
            <input type="time" value={until} onChange={(e) => endTime(e.target.value)} />
          </Field>
        </div>
        <Field label={t('Application deadline · optional', 'آخر موعد للتقديم · اختياري')}>
          <input
            type="date"
            min={demoToday}
            max={start}
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </Field>
        <fieldset className="tight er-shifts">
          <legend>{t('Shifts', 'الورديات')}</legend>
          <div className="er-options">
            {shifts.map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={selected.includes(s)}
                onClick={() =>
                  select(selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s])
                }
              >
                <I name={selected.includes(s) ? 'check' : 'plus'} size={14} />
                {optionLabel(s, ar)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="tight">
          <Field label={t('English title', 'العنوان بالإنجليزية')}>
            <input
              type="text"
              lang="en"
              dir="ltr"
              maxLength={90}
              value={titleEn}
              placeholder={suggestion(false)}
              onChange={(e) => title(e.target.value)}
            />
          </Field>
          <Field label={t('Arabic title', 'العنوان بالعربية')}>
            <input
              type="text"
              lang="ar"
              dir="rtl"
              maxLength={90}
              value={titleAr}
              placeholder={suggestion(true)}
              onChange={(e) => arabic(e.target.value)}
            />
          </Field>
          <p className="small muted">
            {t(
              'Leave a title blank to use the suggested wording in Discover.',
              'اترك أي عنوان فارغًا لاستخدام النص المقترح في صفحة اكتشف.',
            )}
          </p>
        </div>
      </form>
    </Modal>
  );
}

function Candidates({ request }: { request: WorkRequest }) {
  const { data, ar, t, role, open, save } = useHub();
  const rows = choices(data, request);
  if (!rows.length)
    return (
      <Note>
        {t(
          'No candidates yet. The shortlist updates when staff recommend someone or a worker accepts an invitation.',
          'لا يوجد مرشحون بعد. تتحدّث القائمة عند ترشيح أحد المتقدمين أو قبول دعوة عمل.',
        )}
      </Note>
    );
  return (
    <div className="er-candidates">
      {rows.map(({ person, record }) => {
        const selected = data.picked.includes(person.id);
        const visible = record && (record.stage === 'accepted' || placed(record));
        const canPick = role === 'employer' && request.id === home.id && (!record || !placed(record));
        const mark = () => {
          if (!canPick) return;
          save(
            selected
              ? ['Preference removed · ' + person.nameEn, 'إلغاء التفضيل · ' + person.nameAr]
              : ['Preferred · ' + person.nameEn, 'تفضيل · ' + person.nameAr],
            (d) => {
              d.picked = selected ? d.picked.filter((id) => id !== person.id) : [...d.picked, person.id];
            },
            record?.id ?? request.id,
          );
        };
        return (
          <article key={person.id} className="sg-card stack">
            {role === 'employer' && <Interview request={request} who={person.id} />}
            <div className="between">
              <div className="row">
                <Avatar candidate={person} size={42} />
                <h3>{named(person, ar)}</h3>
              </div>
              <Chip tone={record?.stage === 'assigned' ? 'amber' : 'blue'}>
                {visible ? t(...labels[record.stage]) : t('Shortlisted', 'مرشّح')}
              </Chip>
            </div>
            <div className="tight">
              <KeyValue
                label={t('Availability', 'أوقات التفرّغ')}
                value={person.availability.map((x) => optionLabel(x, ar)).join(' · ')}
              />
              <KeyValue
                label={t('Skills', 'المهارات')}
                value={person.skills.map((x) => optionLabel(x, ar)).join(' · ')}
              />
              <KeyValue
                label={t('Experience', 'الخبرة')}
                value={person.experience.map((x) => optionLabel(x, ar)).join(' · ') || '—'}
              />
            </div>
            <div className="row">
              {visible && (
                <Btn
                  kind={record.stage === 'assigned' ? 'main' : 'line'}
                  onClick={() => open(record.id)}
                  data-item={record.id}
                >
                  {record.stage === 'assigned'
                    ? t('Review placement', 'مراجعة التعيين')
                    : t('View progress', 'عرض التقدّم')}
                  <I name="arrow-right" size={16} />
                </Btn>
              )}
              {canPick && (
                <Btn
                  kind="quiet"
                  icon={selected ? 'bookmark-check' : 'bookmark'}
                  aria-pressed={selected}
                  onClick={mark}
                >
                  {selected ? t('Preferred', 'مفضّل') : t('Prefer for role', 'تفضيل للوظيفة')}
                </Btn>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Requests({ requests, account }: { requests: WorkRequest[]; account: string }) {
  const { data, t, ar, detail, open } = useHub();
  const [create, newRequest] = useState(false);
  const [preview, show] = useState<WorkRequest>();
  const [q, query] = useState('');
  const results = requests.filter((r) =>
    normalize([r.id, r.titleEn, r.titleAr, named(storeById(r.storeId)!, ar)].join(' ')).includes(
      normalize(q),
    ),
  );
  return (
    <Page
      title={t('Work requests', 'طلبات التوظيف')}
      eyebrow={account}
      actions={
        <Btn
          icon="plus"
          onClick={() => {
            query('');
            newRequest(true);
          }}
        >
          {t('Request workers', 'طلب عمالة')}
        </Btn>
      }
    >
      {requests.length > 1 && (
        <input
          type="search"
          data-search=""
          value={q}
          placeholder={t('Find a request or store', 'ابحث عن طلب أو فرع')}
          aria-label={t('Find a request or store', 'ابحث عن طلب أو فرع')}
          onChange={(e) => query(e.target.value)}
        />
      )}
      {!results.length && <Note>{t('No matching requests.', 'لا توجد طلبات مطابقة.')}</Note>}
      {results
        .slice()
        .reverse()
        .map((r) => {
          const rows = choices(data, r);
          const first = rows.find((x) => x.record?.stage === 'assigned') ?? rows[0];
          const item = first?.record;
          const assigned = item?.stage === 'assigned';
          return (
            <article className="er-request sg-card" key={r.id}>
              <div className="er-brief stack">
                <div className="er-poster row">
                  <span className="er-scene">
                    <Coast coffee={r.role === home.role} />
                  </span>
                  <div className="tight">
                    <div className="row">
                      <Chip tone={remaining(data, r) ? 'green' : 'gray'}>
                        {remaining(data, r) ? t('Recruiting', 'التوظيف متاح') : t('Filled', 'اكتمل العدد')}
                      </Chip>
                      <bdi className="muted small">{r.id}</bdi>
                    </div>
                    <h2>{t(r.titleEn, r.titleAr)}</h2>
                    <span className="muted small">{named(storeById(r.storeId)!, ar)}</span>
                  </div>
                </div>
                <div className="er-dates row">
                  <span>
                    <I name="calendar-days" size={16} />
                    {when(r.startDate, ar)} – {when(r.endDate, ar)}
                  </span>
                  <span>
                    <I name="clock" size={16} />
                    {r.shifts.map((s) => optionLabel(s, ar)).join(' · ')}
                  </span>
                </div>
              </div>
              <div className="er-progress tight">
                <div className="between">
                  <strong>
                    {remaining(data, r)} {t('open', 'شاغر')}
                  </strong>
                  <span>
                    {r.filled} {t('of', 'من')} {r.headcount} {t('filled', 'مكتمل')}
                  </span>
                </div>
                <progress
                  value={r.filled}
                  max={r.headcount}
                  aria-label={t('Workers assigned', 'العمال المعيّنون')}
                />
              </div>
              <div className="er-steps between">
                {first ? (
                  <div className="row">
                    <Avatar candidate={first.person} />
                    <div>
                      <strong>{named(first.person, ar)}</strong>
                      <p className="muted small">
                        {assigned
                          ? t('Ready for employer confirmation', 'بانتظار تأكيد صاحب العمل')
                          : item?.stage === 'accepted'
                            ? t('Accepted · Awaiting staff assignment', 'قُبلت الدعوة · بانتظار إسناد الفريق')
                            : item && placed(item)
                              ? t(...labels[item.stage])
                              : t('Recommended by staff', 'بتوصية فريق التوظيف')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <span className="muted">
                    {t('Waiting for the first candidate', 'بانتظار المرشّح الأول')}
                  </span>
                )}
                <div className="row">
                  {item && placed(item) && (
                    <Btn onClick={() => open(item.id)} data-item={item.id}>
                      {assigned ? t('Review placement', 'مراجعة التعيين') : t('View timesheet', 'عرض الدوام')}
                      <I name="arrow-right" />
                    </Btn>
                  )}
                  <Btn kind={item && placed(item) ? 'line' : 'main'} icon="users" onClick={() => show(r)}>
                    {t('Review shortlist', 'مراجعة المرشحين')} · {rows.length}
                  </Btn>
                </div>
              </div>
            </article>
          );
        })}
      {create && !detail && <NewRequest close={() => newRequest(false)} />}
      {preview && !detail && (
        <Modal title={t(preview.titleEn, preview.titleAr)} close={() => show(undefined)}>
          <Candidates request={preview} />
        </Modal>
      )}
    </Page>
  );
}

function Timesheets({ records, account }: { records: Placement[]; account: string }) {
  const { t, ar, open, data } = useHub();
  const rows = records
    .filter(placed)
    .sort((a, b) => Number(b.id === data.current) - Number(a.id === data.current));
  return (
    <Page eyebrow={account} title={t('Timesheets', 'سجلات الدوام')}>
      {!rows.length && (
        <Note>
          {t(
            'Assigned workers appear here. Review the shortlist while staff complete the placement.',
            'تظهر هنا سجلات العمال المعيّنين. راجع المرشحين إلى أن يكتمل التعيين.',
          )}
        </Note>
      )}
      {rows.map((p) => {
        const c = candidateById(p.candidateId)!;
        const request = data.requests.find((r) => r.id === p.requestId)!;
        return (
          <button key={p.id} type="button" data-item={p.id} className="er-time" onClick={() => open(p.id)}>
            <Avatar candidate={c} size={44} />
            <span className="tight">
              <strong>{named(c, ar)}</strong>
              <span className="small muted">
                <bdi>{p.requestId}</bdi> · {when(p.shiftDate ?? request.startDate, ar)}
              </span>
            </span>
            <span className="er-hours">
              {p.hours ? (
                <>
                  <bdi>{p.hours}</bdi> {t('h', 'س')}
                </>
              ) : (
                '—'
              )}
            </span>
            <Chip tone={p.stage === 'approved' ? 'green' : p.stage === 'disputed' ? 'amber' : 'blue'}>
              {t(...labels[p.stage])}
            </Chip>
            <I name="chevron-right" />
          </button>
        );
      })}
    </Page>
  );
}

function billStatus(b: Bill, t: T) {
  return {
    draft: t('Draft', 'مسوّدة'),
    issued: t('Issued', 'صادرة'),
    paid: t('Paid', 'مدفوعة'),
    overdue: t('Overdue', 'متأخرة'),
    reconciled: t('Reconciled', 'تمت المطابقة'),
  }[b.stage];
}

function Statements({ account }: { account: string }) {
  const { data, t, ar, role, open, go } = useHub();
  if (role === 'delegate')
    return (
      <Page eyebrow={account} title={t('Invoices', 'الفواتير')}>
        <Note tone="red">
          {t(
            'Access denied. Your store grant covers requests and timesheet review. Only the employer can view invoices.',
            'الوصول مرفوض. صلاحية الفرع تشمل الطلبات ومراجعة الدوام. يمكن لصاحب العمل فقط عرض الفواتير.',
          )}
        </Note>
        <div>
          <Btn kind="line" onClick={() => go('hours')}>
            {t('View timesheets', 'عرض سجلات الدوام')}
          </Btn>
        </div>
      </Page>
    );
  const items = bills(data).filter((b) => b.org.id === org.id);
  const current = items.filter((b) => b.placement);
  const past = items.filter((b) => !b.placement);
  return (
    <Page eyebrow={account} title={t('Invoices', 'الفواتير')}>
      <h2>{t('Current work', 'العمل الحالي')}</h2>
      {!current.length && (
        <Note>
          {t('The first hours submission creates a draft.', 'تظهر مسوّدة الفاتورة مع أول سجل دوام مُرسل.')}
        </Note>
      )}
      {current.map((b) => {
        const p = b.placement!,
          line = b.lines[0];
        return (
          <Card key={b.id} className="er-invoice stack">
            <div className="between">
              <div className="row">
                <Avatar candidate={line.who!} />
                <div>
                  <h3>{named(line.who!, ar)}</h3>
                  <bdi className="small muted">
                    {p.requestId} · {b.id}
                  </bdi>
                </div>
              </div>
              <Chip tone={b.stage === 'draft' ? 'amber' : 'green'}>{billStatus(b, t)}</Chip>
            </div>
            <div className="between">
              <span className="muted">
                <bdi>
                  {line.quantity} × {money(line.price)}
                </bdi>
              </span>
              <strong className="er-total">
                <bdi>{money(b.amount)}</bdi>
              </strong>
            </div>
            {feeFor(p) > 0 && (
              <KeyValue
                label={t('Labour + proposed transfer fee', 'قيمة العمل + رسم التحويل المقترح')}
                value={
                  <bdi>
                    {money(labor(p))} + {money(feeFor(p))}
                  </bdi>
                }
              />
            )}
            {p.stage === 'disputed' && (
              <Note tone="amber">
                {t('On hold during the hours dispute.', 'متوقفة لحين تسوية الاعتراض على الساعات.')}
              </Note>
            )}
            {p.firstHours > 0 && p.firstHours !== p.hours && (
              <Note>
                {t('Hours corrected', 'تصحيح الدوام')} ·{' '}
                <bdi>
                  {p.firstHours} → {p.hours}
                </bdi>{' '}
                {t('hours', 'ساعة')}
              </Note>
            )}
            <div>
              <Btn kind="line" data-item={p.id} onClick={() => open(p.id)}>
                {t('Review timesheet', 'مراجعة الدوام')}
                <I name="arrow-right" />
              </Btn>
            </div>
          </Card>
        );
      })}
      <h2>{t('Invoice history', 'الفواتير السابقة')}</h2>
      {past.map((b) => (
        <details key={b.id} className="sg-card er-history">
          <summary>
            <bdi>{b.id}</bdi>
            <Chip tone={b.stage === 'reconciled' ? 'green' : 'gray'}>{billStatus(b, t)}</Chip>
            <strong>
              <bdi>{money(b.amount)}</bdi>
            </strong>
          </summary>
          <div className="tight">
            <KeyValue label={t('Issued', 'تاريخ الإصدار')} value={when(b.issuedAt!, ar)} />
            <KeyValue label={t('Due', 'تاريخ الاستحقاق')} value={when(b.dueAt!, ar)} />
            {b.lines.map((line) => (
              <KeyValue
                key={line.sourceIds.join()}
                label={line.who ? named(line.who, ar) : line.sourceIds.join(' · ')}
                value={
                  <bdi>
                    {line.quantity} × {money(line.price)}
                  </bdi>
                }
              />
            ))}
          </div>
        </details>
      ))}
    </Page>
  );
}

export default function Employer() {
  const { data, t, ar, role, screen, primary } = useHub();
  const delegate = role === 'delegate';
  const account = named(delegate ? storeById(home.storeId)! : org, ar);
  const list = data.requests.filter(
    (r) => r.companyId === org.id && (!delegate || r.storeId === home.storeId),
  );
  const records = data.placements.filter((p) => list.some((r) => r.id === p.requestId));
  const [key, setKey] = useState(primary.requestId);
  const selected = list.find((r) => r.id === key) ?? list[0];
  if (screen === 'requests') return <Requests account={account} requests={list} />;
  if (screen === 'hours') return <Timesheets account={account} records={records} />;
  if (screen === 'statements') return <Statements account={account} />;
  return (
    <Page eyebrow={account} title={t('Shortlist', 'القائمة المختصرة')}>
      <Field label={t('Work request', 'طلب التوظيف')}>
        <select value={selected.id} onChange={(e) => setKey(e.target.value)}>
          {list.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} · {t(r.titleEn, r.titleAr)}
            </option>
          ))}
        </select>
      </Field>
      <Candidates request={selected} />
    </Page>
  );
}
