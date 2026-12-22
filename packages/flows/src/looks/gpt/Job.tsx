import { useState, type ReactNode } from 'react';
import { workRequests, payTerms, stores, type WorkRequest } from '../../data/mockData';
import { useHub, money, digits, fils, when, named, type Placement } from './hub';
import { Btn, Chip, Field, I, KeyValue, Modal, Note } from './ui';
import { Mark, jobInfo, branchArea, unitName, type JobInfo } from './JobModel';
import './Job.css';

export function ReviseOffer({ placement: p }: { placement: Placement }) {
  const { t, save, role } = useHub();
  const [editing, edit] = useState(false);
  const [value, setValue] = useState(p.rate ? (p.rate / 1000).toFixed(3) : '');
  const next = fils(value);
  if (role !== 'staff' || p.stage !== 'invited') return null;
  if (!editing)
    return (
      <div className="between">
        {p.previousOffer && (
          <Chip tone="amber">
            {t('Pay updated', 'تم تعديل الأجر')} · <bdi>{money(p.rate)}</bdi>
          </Chip>
        )}
        <Btn small kind="line" icon="pen-line" onClick={() => edit(true)}>
          {t('Revise proposed pay', 'تعديل الأجر المقترح')}
        </Btn>
      </div>
    );
  const aboveManualBill = !payTerms.some((x) => x.requestId === p.requestId) && next > p.bill;
  const valid =
    !aboveManualBill && /^\d{1,7}(?:\.\d{1,3})?$/.test(digits(value)) && next > 0 && next !== p.rate;
  const revise = () => {
    if (!valid) return;
    if (
      save(
        ['Proposed worker pay revised', 'تعديل أجر العامل المقترح'],
        (d) => {
          const row = d.placements.find((x) => x.id === p.id)!;
          row.previousOffer = { rate: row.rate, unit: row.unit };
          row.rate = next;
        },
        p.id,
      )
    )
      edit(false);
  };
  return (
    <div className="tight jb-inset">
      <Field label={t('New worker pay (KWD)', 'أجر العامل الجديد (د.ك)') + ' · ' + unitName(p, t)}>
        <input
          name="offer-rate"
          inputMode="decimal"
          dir="ltr"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      <p className="small">
        {valid
          ? t(
              'The candidate must review this change before accepting. The client rate stays the same.',
              'على المرشح مراجعة التغيير قبل القبول. لا يتغير سعر العميل.',
            )
          : t(
              'Enter a different positive amount with up to three decimal places.',
              'أدخل مبلغًا مختلفًا وموجبًا حتى ثلاث منازل عشرية.',
            )}
      </p>
      <div className="row">
        {aboveManualBill && (
          <Note tone="amber">
            {t(
              'Check the client rate. Manual billing must cover pay.',
              'يجب أن يغطي سعر العميل الأجر اليدوي.',
            )}
          </Note>
        )}
        <Btn onClick={revise} disabled={!valid}>
          {t('Update offer', 'تحديث العرض')}
        </Btn>
        <Btn
          kind="quiet"
          onClick={() => {
            setValue(p.rate ? (p.rate / 1000).toFixed(3) : '');
            edit(false);
          }}
        >
          {t('Cancel', 'إلغاء')}
        </Btn>
      </div>
    </div>
  );
}

function Calendar({ r, info }: { r: WorkRequest; info: JobInfo }) {
  const { ar, t } = useHub();
  return (
    <div className="jb-schedule tight">
      <div className="between">
        <strong className="row">
          <I name="calendar-days" />
          {info.shifts}
        </strong>
        <bdi>{info.window}</bdi>
      </div>
      {info.example && (
        <p className="small muted">
          {t(
            'Example shift in Kuwait time. Confirm the exact hours with staff.',
            'مثال لوردية بتوقيت الكويت. تأكّد من الساعات مع فريق التوظيف.',
          )}
        </p>
      )}
      <KeyValue
        label={t('Work dates', 'فترة العمل')}
        value={when(r.startDate, ar) + ' – ' + when(r.endDate, ar)}
      />
      <KeyValue label={t('Apply by', 'آخر موعد للتقديم')} value={info.deadline} />
    </div>
  );
}

export function Company({
  r,
  info,
  back,
  guestOpen,
}: {
  r: WorkRequest;
  info: JobInfo;
  back: () => void;
  guestOpen?: (id: string) => void;
}) {
  const h = useHub(),
    { ar, t, data, open } = h;
  const [site, setSite] = useState(r.storeId);
  const branches = stores.filter((s) => s.companyId === r.companyId);
  const chosen = branches.find((s) => s.id === site) ?? info.branch;
  const available = (guestOpen ? workRequests : data.requests).filter(
    (x) => x.companyId === r.companyId && x.storeId === chosen.id && !jobInfo(x, h).closed,
  );
  const industry = (
    {
      Cafés: 'المقاهي',
      Retail: 'التجزئة',
      Events: 'الفعاليات',
      Grocery: 'المواد الغذائية',
      Fitness: 'اللياقة البدنية',
    } as Record<string, string>
  )[info.company.sector];
  return (
    <Modal
      title={t('Company & stores', 'الشركة والفروع')}
      close={back}
      footer={
        <Btn icon="arrow-left" kind="line" onClick={back}>
          {t('Back to job', 'العودة للوظيفة')}
        </Btn>
      }
    >
      <div className="jb-company stack">
        <div className="jb-account">
          <Mark r={r} />
          <div>
            <div className="kicker">{t('Hiring company', 'جهة التوظيف')}</div>
            <h2>{info.label}</h2>
            <p className="muted small">{ar && industry ? industry : info.company.sector}</p>
          </div>
        </div>
        <div className="tight">
          <h3>{t('Choose a store', 'اختر الفرع')}</h3>
          {branches.map((s) => (
            <button
              className="jb-branch"
              key={s.id}
              aria-pressed={s.id === chosen.id}
              onClick={() => setSite(s.id)}
            >
              <I name="map-pin" />
              <div>
                <b>{named(s, ar)}</b>
                <p className="muted small">
                  {branchArea(s, ar)} · <bdi>{s.id}</bdi>
                </p>
              </div>
              {chosen.id === s.id && <I name="check" />}
            </button>
          ))}
        </div>
        <div className="tight">
          <KeyValue label={t('Store brand', 'العلامة التجارية')} value={named(chosen, ar).split(' – ')[0]} />
          <KeyValue
            label={t('Address', 'العنوان')}
            value={t('Street address not listed', 'عنوان الشارع غير متاح')}
          />
        </div>
        <div className="tight">
          <h3>{t('Open at this store', 'فرص هذا الفرع')}</h3>
          {available.length ? (
            available.map((x) => (
              <button
                className="jb-branch"
                key={x.id}
                onClick={() => (x.id === r.id ? back() : (guestOpen || open)(x.id))}
              >
                <I name="briefcase-business" />
                <b>{ar ? x.titleAr : x.titleEn}</b>
                <I name="arrow-right" />
              </button>
            ))
          ) : (
            <p className="muted">{t('No open roles at this store.', 'لا توجد شواغر في هذا الفرع.')}</p>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Job({ r, pair }: { r: WorkRequest; pair: string }) {
  const h = useHub(),
    { t, open, close, detail, inspect, focusCase, go } = h;
  const j = jobInfo(r, h),
    p = j.offer;
  const [approval, check] = useState(''),
    [decline, reject] = useState(false),
    [reason, setReason] = useState('');
  const [note, setNote] = useState(
    j.invited ? j.suggested : t('I’d like to apply for', 'أرغب في التقدم لوظيفة') + ' ' + j.title + '.',
  );
  const [thanks, thanksFor] = useState(false);
  const company = detail.endsWith('~company');
  const route = r.id + (pair ? '~' + pair : '');
  const back = () =>
    pair
      ? open('compare~' + pair)
      : h.next && history.state?.nextFrom?.startsWith('guest/')
        ? go('discover')
        : close();
  if (company) return <Company r={r} info={j} back={() => open(route)} />;

  const change = p?.previousOffer;
  const offerKey = [p?.id, p?.rate, p?.unit, change?.rate, change?.unit].join('/');
  const checked = offerKey === approval;
  const canRespond = j.invited && !j.closed;
  const needsProfile = !!h.next && !h.data.journey?.profile && j.canApply;
  const statusAction = p && (
    <Btn
      onClick={() => {
        focusCase(p.id);
        inspect(p);
      }}
    >
      {t('View status', 'عرض الحالة')}
    </Btn>
  );
  const footer = decline ? (
    <>
      <Btn kind="line" onClick={() => reject(false)}>
        {t('Cancel', 'إلغاء')}
      </Btn>
      <Btn
        kind="bad"
        disabled={!reason.trim()}
        onClick={() => {
          if (j.respond(false, reason)) close();
        }}
      >
        {t('Confirm decline', 'تأكيد الرفض')}
      </Btn>
    </>
  ) : canRespond ? (
    <>
      <Btn kind="line" onClick={() => reject(true)}>
        {t('Decline', 'رفض')}
      </Btn>
      {j.canAccept ? (
        <Btn
          disabled={!note.trim() || (j.changed && !checked)}
          onClick={() => {
            if (j.respond(true, note, checked)) {
              if (h.next && p) inspect(p);
              else close();
            }
          }}
        >
          {t('Accept invitation', 'قبول الدعوة')}
        </Btn>
      ) : (
        <Btn onClick={() => go('profile')}>{t('Check profile', 'مراجعة الملف')}</Btn>
      )}
    </>
  ) : needsProfile ? (
    <Btn onClick={() => go('account', r.id)}>{t('Add profile to apply', 'أكمل ملفك للتقديم')}</Btn>
  ) : j.canApply ? (
    <Btn
      disabled={!note.trim()}
      onClick={() => {
        if (j.apply(note)) thanksFor(true);
      }}
    >
      {t('Apply with profile', 'التقديم بالملف الشخصي')}
      <I name="arrow-right" />
    </Btn>
  ) : p ? (
    statusAction
  ) : (
    <Btn kind="line" icon="arrow-left" onClick={back}>
      {pair ? t('Back to comparison', 'العودة للمقارنة') : t('Back to results', 'العودة للنتائج')}
    </Btn>
  );
  return (
    <Modal
      title={
        <>
          {t('Job details', 'تفاصيل الوظيفة')} · <bdi>{r.id}</bdi>
        </>
      }
      close={back}
      footer={
        <>
          {(h.personalSeat || h.next) && (canRespond || j.canApply) && (
            <div className="day-personal">
              <I name="user" size={15} />
              {t('Personal', 'شخصي')} ·{' '}
              {canRespond
                ? named(h.person, h.ar)
                : h.data.journey?.profile?.name ||
                  (h.next ? t('Profile required', 'الملف مطلوب') : named(h.person, h.ar))}
            </div>
          )}
          {!decline && !needsProfile && (j.canApply || j.canAccept) && (
            <label className="jb-editor">
              <span>
                <I name="pen-line" size={14} />
                {t('Message to recruitment · fictional details only', 'رسالة للتوظيف · معلومات تجريبية فقط')}
              </span>
              <input
                name="candidate-note"
                autoComplete="off"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
                placeholder={t('Message required', 'الرسالة مطلوبة')}
              />
            </label>
          )}
          {footer}
        </>
      }
    >
      <div className="jb-detail stack">
        {decline ? (
          <div className="tight">
            <h3>{j.title}</h3>
            <Field
              label={t(
                'Why are you declining? Tell the recruitment team.',
                'لماذا ترفض الدعوة؟ اكتب لفريق التوظيف.',
              )}
            >
              <textarea
                autoFocus
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('Fictional details only', 'بيانات تجريبية فقط')}
              />
            </Field>
          </div>
        ) : (
          <>
            <div className="between">
              <div className="row">
                <Chip tone={j.closed ? 'gray' : j.applied ? 'green' : 'blue'}>{j.status}</Chip>
                {pair && (
                  <Btn icon="arrow-left" kind="quiet" small onClick={back}>
                    {t('Comparison', 'المقارنة')}
                  </Btn>
                )}
              </div>
              <Btn
                small
                kind="line"
                icon={j.marked ? 'bookmark-check' : 'bookmark'}
                aria-pressed={j.marked}
                onClick={j.toggle}
              >
                {j.marked ? t('Saved', 'محفوظة') : t('Save', 'حفظ')}
              </Btn>
            </div>
            <div className="tight">
              <h2>{j.title}</h2>
              <div className="row muted small">
                <I size={15} name="map-pin" />
                {j.store} · {j.location}
              </div>
            </div>
            <button className="jb-company-link" onClick={() => open(route + '~company')}>
              <Mark r={r} />
              <div className="tight">
                <span>{t('Hiring company', 'جهة التوظيف')}</span>
                <b>{j.label}</b>
                <span>
                  {t('Brand', 'العلامة التجارية')} · {j.brand}
                </span>
              </div>
              <I name="chevron-right" />
            </button>
            <div className="jb-terms tight">
              {j.changed && change && (
                <Note tone="amber">
                  <strong>{t('The proposed pay changed', 'تغيّر الأجر المقترح')}</strong>
                  <p>
                    {t('Before', 'سابقًا')} ·{' '}
                    <bdi>
                      {change.rate
                        ? money(change.rate) + ' ' + unitName(change, t)
                        : t('Not listed', 'غير مُعلن')}
                    </bdi>
                  </p>
                  <p>
                    {t('Now', 'الآن')} · <bdi>{j.pay}</bdi>
                  </p>
                </Note>
              )}
              <KeyValue
                label={
                  p &&
                  ['assigned', 'confirmed', 'submitted', 'disputed', 'corrected', 'approved'].includes(
                    p.stage,
                  )
                    ? t('Worker pay', 'الأجر')
                    : t('Proposed pay', 'الأجر المقترح')
                }
                value={<bdi>{j.pay}</bdi>}
              />
              <Calendar r={r} info={j} />
            </div>
            {j.changed && (
              <label className="row jb-review">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => check(e.target.checked ? offerKey : '')}
                />
                {t('I reviewed the new pay.', 'راجعتُ الأجر الجديد.')}
              </label>
            )}
            <div className="tight">
              <div className="between">
                <h3>{t('What you’ll do', 'مهام العمل')}</h3>
                <Chip>{t('Example brief', 'وصف تجريبي')}</Chip>
              </div>
              <p>{j.duty}</p>
              <KeyValue label={t('Suggested skills', 'المهارات المقترحة')} value={j.skill} />
              <KeyValue label={t('Openings', 'الشواغر')} value={j.closed ? 0 : j.count} />
            </div>
            <div className="tight">
              <h3>{t('Requirements', 'المتطلبات')}</h3>
              <p>
                {t(
                  'Check your availability for the listed shifts. This preview checks civil ID status and current assignments before acceptance.',
                  'تأكّد من تفرّغك للورديات المذكورة. تتحقّق المعاينة من البطاقة المدنية والتعيينات الحالية قبل القبول.',
                )}
              </p>
              <p className="small muted">
                {t(
                  'The employer has not listed additional requirements.',
                  'لم تُذكر شروط إضافية من جهة التوظيف.',
                )}
              </p>
            </div>
            <Note tone={thanks ? 'green' : j.closed || (j.invited && !j.canAccept) ? 'amber' : 'blue'}>
              {thanks && (
                <p>
                  <b>{t('Application submitted', 'تم إرسال الطلب')}</b>
                </p>
              )}
              {j.next}
            </Note>
            {(p?.response || j.application?.note) && (
              <div className="tight jb-inset">
                {j.application?.note && (
                  <>
                    <b>{t('Your application', 'رسالة التقديم')}</b>
                    <p dir="auto">{j.application.note}</p>
                  </>
                )}
                {p?.response && (
                  <>
                    <b>{t('Your reply', 'ردّك')}</b>
                    <p dir="auto">{p.response}</p>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

function Compare({ left, right }: { left: WorkRequest; right: WorkRequest }) {
  const h = useHub(),
    { t, ar, open, close, data } = h;
  const pair = [left, right],
    items = pair.map((x) => jobInfo(x, h));
  const options = data.requests.filter((x) => pair.includes(x) || !jobInfo(x, h).closed);
  const line = (label: string, field: (j: JobInfo, r: WorkRequest) => ReactNode) => (
    <div className="jb-compare-row">
      <strong>{label}</strong>
      {items.map((j, i) => (
        <div key={pair[i].id}>{field(j, pair[i])}</div>
      ))}
    </div>
  );
  return (
    <Modal
      title={t('Compare jobs', 'قارن الوظائف')}
      close={close}
      footer={
        <div className="jb-choose">
          {items.map((_, i) => (
            <Btn
              key={pair[i].id}
              data-pick={pair[i].id}
              kind={i ? 'line' : 'main'}
              onClick={() => open(pair[i].id + '~' + left.id + '~' + right.id)}
            >
              {t('View job', 'عرض الوظيفة')} {i + 1} <I name="arrow-right" size={15} />
            </Btn>
          ))}
        </div>
      }
    >
      <div className="jb-compare">
        <div className="jb-compare-head">
          {items.map((j, i) => (
            <div className="tight" key={pair[i].id}>
              <Mark r={pair[i]} />
              <b>{j.title}</b>
              <select
                aria-label={t('Change job', 'غيّر الوظيفة') + ' ' + (i + 1)}
                value={pair[i].id}
                onChange={(e) =>
                  open('compare~' + (i ? left.id + '~' + e.target.value : e.target.value + '~' + right.id))
                }
              >
                {options
                  .filter((x) => x.id !== pair[1 - i].id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.id}
                      {x.id !== pair[i].id && ' · ' + (ar ? x.titleAr : x.titleEn)}
                    </option>
                  ))}
              </select>
            </div>
          ))}
        </div>
        {line(t('Proposed pay', 'الأجر المقترح'), (j) => (
          <bdi>{j.pay}</bdi>
        ))}
        {line(t('Shifts', 'الورديات'), (j) => (
          <>
            {j.shifts}
            <br />
            <bdi>{j.window}</bdi> {j.example && t('(example)', '(مثال)')}
          </>
        ))}
        {line(t('Work dates', 'فترة العمل'), (_, r) => (
          <>
            {when(r.startDate, ar)} – {when(r.endDate, ar)}
          </>
        ))}
        {line(t('Hiring company', 'جهة التوظيف'), (j) => j.label)}
        {line(t('Store', 'الفرع'), (j) => (
          <>
            {j.store}
            <br />
            {j.location}
          </>
        ))}
        {line(t('Suggested skills', 'المهارات المقترحة'), (j) => j.skill)}
        {line(t('Apply by', 'آخر موعد للتقديم'), (j) => j.deadline)}
        {line(t('Status', 'الحالة'), (j) => j.status)}
      </div>
    </Modal>
  );
}

export function JobRoute() {
  const { data, detail, t, close } = useHub();
  const [id, x, y] = detail.split('~');
  const [r, left, right] = [id, x, y].map((key) => data.requests.find((j) => j.id === key));
  if (!detail) return null;
  if (id === 'compare' && left && right && left !== right) return <Compare left={left} right={right} />;
  if (!r)
    return (
      <Modal title={t('Job unavailable', 'الوظيفة غير متاحة')} close={close}>
        <Note>{t('This position is no longer listed.', 'هذه الوظيفة غير مُدرجة حاليًا.')}</Note>
      </Modal>
    );
  return <Job key={r.id} r={r} pair={left && right && left !== right ? x + '~' + y : ''} />;
}
