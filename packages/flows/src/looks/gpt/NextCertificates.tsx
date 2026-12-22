import { useState } from 'react';
import {
  candidateById,
  candidates,
  companyById,
  storeById,
  stores,
  type Candidate,
} from '../../data/mockData';
import { CertificatePanel, Download, Paper, type Edition, type Evidence } from './Certificate';
import { named, useHub, when, type Pair, type State, type T } from './hub';
import { allocations, focusPerson, windows } from './period';
import { useSpace } from './space';
import { Avatar, Btn, Card, Chip, Field, Modal, Note, Page } from './ui';

type Source = { id: string; site: string; from: string; through: string; role?: Pair; ongoing?: boolean };
type Entry = Edition & { site: string; reason: string };
type Release = Entry & { author: string; issuer: string };
type Series = {
  id: string;
  owner: string;
  source?: Source;
  draft?: Entry & { author: string };
  issued: Release[];
};
declare module './hub' {
  interface State {
    letters?: Series[];
  }
}

// Freeze open intervals at the end of the training period. An assignment is
// evidence of dates, never of attendance, hours approval or actual compensation.
const asOf = windows.late[1];
function historyFor(data: State, c: Candidate) {
  const rows: Source[] = [];
  function add(id: string, site: string, company: string, from: string, end?: string, role?: Pair) {
    if (
      !from ||
      from > asOf ||
      storeById(site)?.companyId !== company ||
      !companyById(company) ||
      (end && end < from)
    )
      return;
    const ongoing = !end || end > asOf;
    rows.push({ id, site, from, through: ongoing ? asOf : end, ongoing, role });
  }
  for (const p of data.placements) {
    if (
      p.candidateId !== c.id ||
      !['confirmed', 'submitted', 'rejected', 'disputed', 'corrected', 'approved'].includes(p.stage)
    )
      continue;
    const r = data.requests.find((x) => x.id === p.requestId);
    if (r) add(p.id, r.storeId, r.companyId, r.startDate, r.endDate, [r.titleEn, r.titleAr]);
  }
  if (c.assigned && c.assignedStoreId && c.assignedCompanyId && c.assignedStart)
    add(c.id + '-' + c.assignedStoreId, c.assignedStoreId, c.assignedCompanyId, c.assignedStart);
  for (const a of allocations) {
    if (a.personId !== c.id) continue;
    const row = data.ledger?.cells[a.id];
    if (row && (row.early > 0 || row.late > 0))
      add(
        a.id,
        a.site.id,
        a.site.companyId,
        (row.early ? windows.early : windows.late)[0],
        (row.late ? windows.late : windows.early)[1],
      );
  }
  return rows;
}

function place(site: string, ar: boolean) {
  const store = storeById(site),
    company = store && companyById(store.companyId);
  return store && company ? { company: named(company, ar), store: named(store, ar) } : undefined;
}
function evidence(
  c: Candidate,
  id: string,
  site: string,
  first: string,
  last: string,
  ar: boolean,
  t: T,
  source?: Source,
): Evidence | undefined {
  const location = place(site, ar);
  if (!location) return;
  return {
    ...location,
    id,
    reference: c.id,
    recipient: named(c, ar),
    role: source?.role?.[ar ? 1 : 0] || '',
    from: first,
    through: last,
    ar,
    t,
  };
}
const range = (a: string, b: string, ar: boolean) => when(a, ar) + (a === b ? '' : ' – ' + when(b, ar));
const base = (s: Source): Edition => ({ first: s.from, last: s.through, includeRole: !!s.role, version: 1 });
function unavailable(t: T) {
  return (
    <Note tone="red">
      {t('This record is unavailable for this account.', 'هذا السجل غير متاح لهذا الحساب.')}
    </Note>
  );
}

export function NextCertificates() {
  const { t, ar, screen, data, role, detail, person, go, open } = useHub();
  const w = useSpace();
  const staff = role === 'staff' && screen === 'letters' && w.roles.includes('staff');
  const worker = role === 'worker' && screen === 'history' && person.id === focusPerson.id;
  const [id, mode, key, extra] = detail.split('~');
  const c = candidateById(id || focusPerson.id);
  if (!w.signed || !(staff || worker) || !c || (!staff && c.id !== person.id) || extra !== undefined)
    return unavailable(t);
  const rows = historyFor(data, c);
  const all = (data.letters || []).filter((x) => x.owner === c.id);
  const visible = all.filter((x) => staff || x.issued.length);
  const old = data.placements.filter((p) => {
    const book = data.certificates?.[p.id];
    return p.candidateId === c.id && book?.owner === c.id && (book.issued.length || (staff && book.draft));
  });
  const title = staff
    ? t('Issue certificates', 'إصدار الشهادات')
    : t('Certificates & work history', 'الشهادات وسجل العمل');
  const source = rows.find((x) => x.id === key);
  const current = visible.find((x) => x.id === key);
  const nextId = 'EXP-' + c.id + '-' + (all.length + 1);
  const action = (kind: string, target: string) => open([c.id, kind, target].join('~'));
  const back = () => go(screen, staff ? c.id : undefined);
  // Never resolve a draft by ID outside the selected candidate or staff context.
  const creating = staff && mode === 'manual' && key === nextId;
  const preparing = staff && mode === 'prepare' && source && !all.some((x) => x.source?.id === source.id);
  const editing = staff && mode === 'edit' && current;
  const reviewing = staff && mode === 'review' && current?.draft;
  const viewing = mode === 'view' && current?.issued[0];
  const copy = mode === 'history' && source && worker;
  if (mode && !(creating || preparing || editing || reviewing || viewing || copy))
    return (
      <Page
        title={title}
        actions={
          <Btn kind="line" onClick={back}>
            {t('All certificates', 'كل الشهادات')}
          </Btn>
        }
      >
        {unavailable(t)}
      </Page>
    );
  const series: Series = current || {
    owner: c.id,
    id: nextId,
    source: preparing ? source : undefined,
    issued: [],
  };
  const pick = (candidate: string) => go(screen, candidate);
  const actor = data.journey?.profile?.name || data.journey?.nameAtSignup || 'DEMO';
  const personLabel = (
    <div className="row">
      <Avatar candidate={c} />
      <div>
        <strong>{named(c, ar)}</strong>
        <div className="small muted">
          <bdi>{c.id}</bdi> · {staff ? t('Recipient', 'المستلم') : t('My records', 'سجلاتي')}
        </div>
      </div>
    </div>
  );

  return (
    <Page
      title={title}
      eyebrow={staff ? t('Recruiting', 'التوظيف') : t('My work', 'عملي')}
      actions={
        staff ? (
          <Btn icon="plus" onClick={() => action('manual', nextId)}>
            {t('New manual certificate', 'شهادة يدوية جديدة')}
          </Btn>
        ) : undefined
      }
    >
      <div className="between">
        {personLabel}
        {staff && (
          <Field label={t('Candidate', 'المرشح')}>
            <select value={c.id} onChange={(e) => pick(e.target.value)}>
              {candidates.map((x) => (
                <option key={x.id} value={x.id}>
                  {named(x, ar)} · {x.id}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      <Card title={t('Work history', 'سجل العمل')} className="tight">
        {!rows.length ? (
          <div className="between">
            <p className="muted">
              {t('No started assignment on record yet.', 'لا يوجد تعيين بدأ العمل فيه بعد.')}
            </p>
            <Btn kind="line" small onClick={() => (staff ? go('people', c.id) : go('discover'))}>
              {staff ? t('View candidate', 'عرض المرشح') : t('Find jobs', 'ابحث عن وظيفة')}
            </Btn>
          </div>
        ) : (
          <p className="small muted">
            {t(
              'Confirmed assignments through the demo date. A history PDF records service dates, even while hours await approval.',
              'تعيينات مؤكّدة حتى تاريخ التجربة. يبيّن ملف سجل العمل فترة الخدمة حتى لو لم تعتمد الساعات بعد.',
            )}{' '}
            · {when(asOf, ar)}
          </p>
        )}
        {rows.map((s) => {
          const record = evidence(c, s.id, s.site, s.from, s.through, ar, t, s)!;
          const linked = all.find((x) => x.source?.id === s.id);
          return (
            <div key={s.id} className="sg-edition between">
              <div className="tight">
                <strong>
                  {record.company} · {record.store}
                </strong>
                <div className="row small">
                  <bdi>{s.id}</bdi> · {range(s.from, s.through, ar)}
                  {s.ongoing && <Chip tone="blue">{t('Ongoing', 'مستمر')}</Chip>}
                </div>
              </div>
              <div className="row">
                {staff ? (
                  linked ? (
                    <Btn
                      small
                      kind="line"
                      onClick={() => action(linked.draft ? 'review' : 'view', linked.id)}
                    >
                      {linked.draft
                        ? t('Review draft', 'مراجعة المسودة')
                        : t('View certificate', 'عرض الشهادة')}
                    </Btn>
                  ) : (
                    <Btn small icon="file-check" onClick={() => action('prepare', s.id)}>
                      {t('Prepare certificate', 'إعداد شهادة')}
                    </Btn>
                  )
                ) : (
                  <>
                    <Btn small kind="quiet" icon="eye" onClick={() => action('history', s.id)}>
                      {t('Preview', 'معاينة')}
                    </Btn>
                    <Download source={record} mode="source" edition={base(s)} />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </Card>

      <Card title={t('Experience certificates', 'شهادات الخبرة')} className="tight">
        {!visible.length && !old.length && (
          <p className="muted">
            {staff
              ? t(
                  'Start with a work record or enter a manual certificate.',
                  'اختر سجل عمل أو أنشئ شهادة يدوياً.',
                )
              : t(
                  'No staff-issued certificate yet. Released copies appear here.',
                  'لم يصدر فريق التوظيف شهادة بعد. ستظهر نسختك هنا بعد إصدارها.',
                )}
          </p>
        )}
        {visible.map((item) => {
          const issued = item.issued[0],
            draft = staff ? item.draft : undefined;
          const entry = issued || draft;
          const record =
            entry && evidence(c, item.id, entry.site, entry.first, entry.last, ar, t, item.source);
          if (!record) return null;
          return (
            <div key={item.id} className="sg-edition tight">
              <div className="between">
                <strong>
                  {record.company} · {record.store}
                </strong>
                <div className="row">
                  {issued && (
                    <Chip tone="green">
                      {issued.version === 1 ? t('Issued', 'صادرة') : t('Corrected', 'مصححة')}{' '}
                      <bdi>v{issued.version}</bdi>
                    </Chip>
                  )}
                  {draft && (
                    <Chip tone="amber">
                      {t('Staff draft', 'مسودة الفريق')} <bdi>v{draft.version}</bdi>
                    </Chip>
                  )}
                </div>
              </div>
              <div className="small muted">
                <bdi>{item.id}</bdi> · {range(entry.first, entry.last, ar)} ·{' '}
                {item.source ? <bdi>{item.source.id}</bdi> : t('Manual entry', 'إدخال يدوي')}
              </div>
              <div className="row">
                {issued && (
                  <>
                    <Download source={record} mode="issued" edition={issued} />
                    <Btn small kind="line" icon="eye" onClick={() => action('view', item.id)}>
                      {t('View & history', 'عرض وسجل الإصدارات')}
                    </Btn>
                  </>
                )}
                {staff && (
                  <Btn
                    small
                    kind={draft ? 'main' : 'line'}
                    onClick={() => action(draft ? 'review' : 'edit', item.id)}
                  >
                    {draft ? t('Review draft', 'مراجعة المسودة') : t('Correct certificate', 'تصحيح الشهادة')}
                  </Btn>
                )}
              </div>
            </div>
          );
        })}
        {old.map((p) => (
          <details key={p.id} open>
            <summary>
              {t('Approved shift edition', 'شهادة الوردية المعتمدة')} · <bdi>{p.id}</bdi>
            </summary>
            <CertificatePanel candidateId={c.id} placementId={p.id} />
          </details>
        ))}
        <p className="small muted">
          {t(
            'Unsigned DEMO copies. The correction process is a proposal.',
            'نسخ DEMO بلا توقيع. آلية التصحيح مقترحة.',
          )}
        </p>
        {staff && (
          <p className="small muted">
            {t(
              'Signing authority, automatic release and Exam eligibility are unverified. Those actions are on hold.',
              'لم يتم التحقق من صلاحية التوقيع والإصدار التلقائي وأهلية شهادات الاختبارات. هذه الإجراءات معلقة.',
            )}
          </p>
        )}
      </Card>
      <div className="row">
        {staff && c.id === focusPerson.id && (
          <Btn kind="line" onClick={() => w.navigate('worker/history')}>
            {t('Open my certificates', 'عرض شهاداتي')}
          </Btn>
        )}
        {!staff && w.roles.includes('staff') && (
          <Btn kind="line" onClick={() => w.navigate('staff/letters/' + c.id)}>
            {t('Open staff issuance', 'فتح الإصدار بصفة موظف')}
          </Btn>
        )}
        <Btn kind="quiet" onClick={w.help}>
          {t('Get help with this record', 'المساعدة في هذا السجل')}
        </Btn>
      </div>
      {copy && (
        <Modal
          title={t('Work history', 'سجل العمل')}
          close={back}
          footer={
            <Download
              source={evidence(c, source.id, source.site, source.from, source.through, ar, t, source)!}
              mode="source"
              edition={base(source)}
            />
          }
        >
          <Paper
            source={evidence(c, source.id, source.site, source.from, source.through, ar, t, source)!}
            mode="source"
            edition={base(source)}
          />
        </Modal>
      )}
      {(creating || preparing || editing || reviewing || viewing) && (
        <LetterDialog
          key={detail}
          c={c}
          series={series}
          mode={mode}
          actor={actor}
          close={back}
          open={action}
        />
      )}
    </Page>
  );
}

function LetterDialog({
  c,
  series,
  mode,
  actor,
  close,
  open,
}: {
  c: Candidate;
  series: Series;
  mode: string;
  actor: string;
  close: () => void;
  open: (kind: string, target: string) => void;
}) {
  const { ar, t, data, save, role } = useHub();
  const { roles, signed } = useSpace();
  const { source, draft, issued, id } = series;
  const active = issued[0];
  const view = mode === 'view',
    check = mode === 'review';
  const next = issued.length + 1;
  const initial: Entry = {
    site: draft?.site ?? active?.site ?? source?.site ?? '',
    first: draft?.first ?? active?.first ?? source?.from ?? '',
    last: draft?.last ?? active?.last ?? source?.through ?? '',
    includeRole: draft?.includeRole ?? active?.includeRole ?? !!source?.role,
    version: next,
    reason: draft?.reason || '',
  };
  const key = 'sh-next:letter:' + data.epoch + ':' + id + ':' + (source?.id || 'manual') + ':' + next;
  const [edit, set] = useState<Entry>(() => {
    if (view || check) return initial;
    try {
      const cache = JSON.parse(sessionStorage.getItem(key) || 'null');
      return cache?.basis === JSON.stringify(initial) ? cache.edit : initial;
    } catch {
      return initial;
    }
  });
  const [error, fail] = useState(false);
  const [cached, cache] = useState(true);
  function change(p: Partial<Entry>) {
    const value = { ...edit, ...p };
    set(value);
    try {
      sessionStorage.setItem(key, JSON.stringify({ basis: JSON.stringify(initial), edit: value }));
      cache(true);
    } catch {
      cache(false);
    }
  }
  const e = view ? active : check ? draft! : edit;
  const record = evidence(c, id, e.site, e.first, e.last, ar, t, source);
  const valid =
    !!record &&
    (!source || e.site === source.site) &&
    e.first.length === 10 &&
    e.last.length === 10 &&
    e.first <= e.last &&
    e.last <= (source?.through || asOf) &&
    e.first >= (source?.from || '0001-01-01');
  const changed =
    !active ||
    e.first !== active.first ||
    e.last !== active.last ||
    e.site !== active.site ||
    e.includeRole !== active.includeRole;
  const ready = valid && changed && (!active || !!e.reason.trim()) && e.version === next;
  const staff = signed && role === 'staff' && roles.includes('staff');
  const stillPresent =
    !source || historyFor(data, c).some((s) => JSON.stringify(s) === JSON.stringify(source));
  function commit() {
    if (!staff || view || !ready || !stillPresent || (check && !draft)) return;
    const label: Pair = check
      ? active
        ? ['Issued correction', 'إصدار تصحيح']
        : ['Issued Experience certificate', 'إصدار شهادة خبرة']
      : ['Saved staff draft', 'حفظ مسودة فريق التوظيف'];
    const success = save(
      [label[0] + ' · ' + actor, label[1] + ' · ' + actor],
      (d) => {
        const items = (d.letters ??= []);
        const entry = items.find((x) => x.id === id);
        if (entry && JSON.stringify(entry) !== JSON.stringify(series)) return;
        const target = entry ?? structuredClone(series);
        if (target.owner !== c.id || target.issued.length + 1 !== next) return;
        if (check) {
          if (!target.draft || JSON.stringify(target.draft) !== JSON.stringify(draft)) return;
          target.issued.unshift({ ...target.draft, issuer: actor });
          delete target.draft;
        } else {
          target.draft = { ...edit, author: actor };
        }
        if (!entry) items.unshift(target);
      },
      id,
    );
    if (!success) {
      fail(true);
      return;
    }
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* a changed draft or version invalidates this cache */
    }
    open(check ? 'view' : 'review', id);
  }
  const label = view
    ? t('Certificate of Appreciation', 'شهادة تقدير')
    : check
      ? t('Review draft', 'مراجعة المسودة')
      : active
        ? t('Correct certificate', 'تصحيح الشهادة')
        : t('Prepare certificate', 'إعداد شهادة');
  return (
    <Modal
      title={label}
      close={close}
      footer={
        view && record ? (
          <Download source={record} mode="issued" edition={e} />
        ) : (
          staff && (
            <>
              {check && (
                <Btn kind="line" onClick={() => open('edit', id)}>
                  {t('Edit', 'تعديل')}
                </Btn>
              )}
              <Btn
                onClick={commit}
                disabled={
                  !ready ||
                  !stillPresent ||
                  (!check && !!draft && JSON.stringify(edit) === JSON.stringify(initial))
                }
              >
                {check
                  ? active
                    ? t('Issue correction', 'إصدار التصحيح')
                    : t('Issue certificate', 'إصدار الشهادة')
                  : active
                    ? t('Save correction draft', 'حفظ مسودة التصحيح')
                    : t('Save draft', 'حفظ المسودة')}
              </Btn>
            </>
          )
        )
      }
    >
      <div className="between">
        <div>
          <strong>{named(c, ar)}</strong> · <bdi>{c.id}</bdi>
        </div>
        <Chip tone={view ? 'green' : 'amber'}>
          {view ? t('Issued', 'صادرة') : t('Staff only', 'للفريق فقط')} <bdi>v{e.version}</bdi>
        </Chip>
      </div>
      <div className="small muted">
        <bdi>{id}</bdi> ·{' '}
        {source ? (
          <>
            <bdi>{source.id}</bdi> · {range(source.from, source.through, ar)}
          </>
        ) : (
          t('Manual entry · no linked work record', 'إدخال يدوي · بلا سجل عمل مرتبط')
        )}
      </div>
      {!view && !check && staff && (
        <>
          {!source && (
            <>
              <Note>
                {t(
                  'Use fictional details. Manual dates do not add a placement. This demo requires a store and dates for the printed copy.',
                  'استخدم معلومات وهمية. التواريخ اليدوية لا تضيف تعييناً. تتطلب المعاينة فرعاً وتواريخ للنسخة المطبوعة.',
                )}
              </Note>
              <Field label={t('Company and store', 'الشركة والفرع')}>
                <select data-first value={e.site} onChange={(ev) => change({ site: ev.target.value })}>
                  <option value="">{t('Select a store', 'اختر فرعاً')}</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {named(companyById(s.companyId)!, ar)} · {named(s, ar)}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
          <div className="grid2">
            <Field label={t('From', 'من')}>
              <input
                type="date"
                value={e.first}
                min={source?.from}
                max={source?.through || asOf}
                onChange={(ev) => change({ first: ev.target.value })}
              />
            </Field>
            <Field label={t('Through', 'إلى')}>
              <input
                type="date"
                value={e.last}
                min={e.first || source?.from}
                max={source?.through || asOf}
                onChange={(ev) => change({ last: ev.target.value })}
              />
            </Field>
          </div>
          {source?.role && (
            <label className="row">
              <input
                type="checkbox"
                checked={e.includeRole}
                onChange={(ev) => change({ includeRole: ev.target.checked })}
              />
              {t('Include job title', 'تضمين المسمى الوظيفي')}
            </label>
          )}
          {active && (
            <Field label={t('Correction reason · staff only', 'سبب التصحيح · للفريق فقط')}>
              <input
                value={e.reason}
                maxLength={130}
                onChange={(ev) => change({ reason: ev.target.value })}
              />
            </Field>
          )}
          {!cached && (
            <Note tone="amber">
              {t(
                'Keep this page open. The local draft could not be stored.',
                'أبقِ الصفحة مفتوحة. تعذر حفظ المسودة محلياً.',
              )}
            </Note>
          )}
          {!valid && !!e.first && !!e.last && (
            <Note tone="red">
              {t(
                'Check the store and service dates. Latest possible date',
                'تحقق من الفرع وفترة الخدمة. آخر تاريخ متاح',
              )}{' '}
              · {when(source?.through || asOf, ar)}
            </Note>
          )}
          {active && !changed && (
            <Note>
              {t('Change what appears on the certificate before saving.', 'غيّر بيانات الشهادة قبل الحفظ.')}
            </Note>
          )}
        </>
      )}
      {error && (
        <Note tone="red">
          {t(
            'No changes saved. Your entries are still here. Try again.',
            'لم تُحفظ التغييرات. ما زالت بياناتك هنا. حاول مجدداً.',
          )}
        </Note>
      )}
      {!view && !stillPresent && (
        <Note tone="red">
          {t(
            'The original work record changed. Check it with support before release.',
            'تغيّر سجل العمل الأصلي. راجعه مع الدعم قبل الإصدار.',
          )}
        </Note>
      )}
      {valid && record && <Paper mode={view ? 'issued' : 'draft'} source={record} edition={e} />}
      {check && draft && (
        <>
          <div className="small">
            {t('Drafted by', 'أعدّها')} · {draft.author}
            {draft.reason && <> · {draft.reason}</>}
          </div>
          <Note>
            {t('Issuing as staff', 'إصدار بصفة موظف')} · {actor}.{' '}
            {t(
              'The recipient will see this unsigned DEMO copy immediately.',
              'ستظهر نسخة DEMO غير الموقعة للمستلم فوراً.',
            )}
          </Note>
        </>
      )}
      {active && (
        <div>
          <h3>{t('Issue history', 'سجل الإصدار')}</h3>
          {issued.map((v) => (
            <div className="sg-series" key={v.version}>
              <bdi style={{ flexShrink: 0 }}>v{v.version}</bdi>
              <div>
                <strong>
                  {v.version === 1
                    ? t('Issued by staff', 'أصدرها الفريق')
                    : t('Corrected by staff', 'صححها الفريق')}
                  {staff && <> · {v.issuer}</>}
                </strong>
                <p className="small muted">
                  {place(v.site, ar)?.store} · {range(v.first, v.last, ar)}
                  {v.includeRole && source?.role && <> · {source.role[ar ? 1 : 0]}</>}
                </p>
                {staff && v.reason && <p className="small">{v.reason}</p>}
              </div>
            </div>
          ))}
          {active.version > 1 && (
            <p className="small muted">
              {t(
                'Only the latest edition is offered here. Previous downloads still exist.',
                'تتوفر أحدث نسخة هنا. النسخ المنزلة سابقاً لا تزال موجودة.',
              )}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
