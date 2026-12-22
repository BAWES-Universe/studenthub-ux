import { useState } from 'react';
import { companyById, storeById, type WorkRequest, type Availability } from '../../data/mockData';
import {
  useHub,
  money,
  labels,
  eligible,
  placed,
  remaining,
  named,
  when,
  type Placement,
  type T,
} from './hub';
import { Btn, I, Chip, Modal, KeyValue, Note } from './ui';
import { Coast } from './Coast';
import './discover.css';
export const shiftName = (s: Availability, t: T) =>
  t(
    s,
    {
      Mornings: 'صباحًا',
      Afternoons: 'بعد الظهر',
      Evenings: 'مساءً',
      Weekends: 'عطلة الأسبوع',
      'Full time': 'دوام كامل',
    }[s],
  );
export function unitName(p: Placement, t: T) {
  return p.unit === 'hour'
    ? t('per hour', 'للساعة')
    : p.unit === 'month'
      ? t('per month', 'للشهر')
      : t('per project', 'للمشروع');
}
export function Mark({ r }: { r: WorkRequest }) {
  const i = Number(r.companyId.slice(-2)) - 1;
  return (
    <span aria-hidden className={'sg-mark paint' + i}>
      <I size={23} name={['coffee', 'layers', 'star', 'wallet', 'sparkles'][i] || 'building'} />
    </span>
  );
}
export function Discover() {
  const {
    t,
    ar,
    request: r,
    data,
    person,
    primary: p,
    save,
    open,
    detail,
    close,
    go,
    inspect,
    focusCase,
  } = useHub();
  const [filter, pick] = useState('all'),
    [q, setQ] = useState('');
  const available = data.requests.filter(
    (x) => x.id !== r.id && remaining(data, x) > 0 && x.status !== 'Closed',
  );
  const results = available.filter(
    (x) =>
      (filter === 'all' ||
        (filter === 'saved' && data.saved.includes(person.id + x.id)) ||
        x.shifts.includes(filter as Availability)) &&
      [x.titleEn, x.titleAr, named(companyById(x.companyId)!, ar), named(storeById(x.storeId)!, ar)]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const show = data.requests.find((x) => x.id === detail);
  const busy = person.assigned || data.placements.some((x) => x.candidateId === person.id && placed(x));
  const eligibleNow =
    eligible(person) && !busy && remaining(data, r) > 0 && r.status !== 'Closed' && p.rate > 0;
  const inactive = p.stage === 'expired' || p.stage === 'declined',
    valid = p.stage === 'invited' && eligibleNow;
  const status =
    p.stage === 'invited'
      ? busy
        ? t('Already assigned', 'لديك تعيين')
        : !eligible(person)
          ? t('ID review needed', 'مراجعة الهوية مطلوبة')
          : !p.rate
            ? t('Rate pending', 'الأجر قيد التحديد')
            : !remaining(data, r)
              ? t('Filled', 'اكتمل العدد')
              : t('Eligible', 'مؤهّل')
      : t(...labels[p.stage]);
  const store = storeById(r.storeId)!,
    co = companyById(r.companyId)!;
  const active = show && data.placements.find((x) => x.candidateId === person.id && x.requestId === show.id);
  const applied =
    show && data.applications.some((a) => a.candidateId === person.id && a.requestId === show.id);
  const accept = () => {
    return (
      valid &&
      save(['Invitation accepted', 'تم قبول الدعوة'], (d) => {
        d.placements.find((x) => x.id === p.id)!.stage = 'accepted';
      })
    );
  };
  return (
    <div className="sg-discover stack">
      <div className="page-top between">
        <h1>{t('Discover', 'اكتشف')}</h1>
        <button
          className="sg-saved row"
          onClick={() => pick(filter === 'saved' ? 'all' : 'saved')}
          aria-pressed={filter === 'saved'}
        >
          <I name="bookmark" size={16} />
          {t('Saved', 'المحفوظة')}
          <b>{data.saved.filter((x) => x.startsWith(person.id)).length}</b>
        </button>
      </div>
      <article className="sg-invite">
        <div className="sg-poster">
          <Coast coffee={r === data.requests[0]} />
          <div className="sg-offer">
            <div className="sg-ribbon" role="status">
              <I name="mail" size={15} />
              {inactive
                ? t(...labels[p.stage])
                : p.stage === 'invited'
                  ? t('Work invitation', 'دعوة للعمل')
                  : t(...labels[p.stage])}
            </div>
            <div>
              <div className="sg-employer">{named(co, ar)}</div>
              <h2>{ar ? r.titleAr : r.titleEn}</h2>
            </div>
            <div className="sg-place">
              <I name="map-pin" />
              {named(store, ar)}
            </div>
            {r.id !== data.requests[0].id && (
              <span className="small">{r.shifts.map((s) => shiftName(s, t)).join(' · ')}</span>
            )}
          </div>
        </div>
        <div className="sg-stub">
          <div>
            <span>{placed(p) ? t('Worker pay', 'أجر العامل') : t('Proposed pay', 'الأجر المقترح')}</span>
            <strong>
              {p.rate ? (
                <>
                  <bdi>{money(p.rate)}</bdi> <small>{unitName(p, t)}</small>
                </>
              ) : (
                t('To be agreed', 'لم يُحدّد بعد')
              )}
            </strong>
          </div>
          <div>
            <span>{t('Shift starts', 'بداية الدوام')}</span>
            <strong>{when(r.startDate, ar)}</strong>
          </div>
          <div>
            <span>{p.stage === 'invited' ? t('Eligibility', 'الأهلية') : t('Status', 'الحالة')}</span>
            <strong className={valid ? 'sg-eligible' : ''}>
              {valid && <I name="circle-check" size={16} />}
              {status}
            </strong>
          </div>
        </div>
        <div className="sg-offer-actions">
          {valid ? (
            <p>
              {t(
                'Accept to join the shortlist. The employer confirms your place.',
                'اقبل الدعوة للانضمام إلى القائمة المختصرة. يؤكد صاحب العمل تعيينك.',
              )}
            </p>
          ) : (
            <p>
              {inactive
                ? t(
                    'This link is closed. You can still explore open roles.',
                    'انتهت صلاحية هذه الدعوة. ما زال بإمكانك تصفّح الفرص.',
                  )
                : p.stage === 'invited'
                  ? t(
                      'Review the missing requirements before accepting.',
                      'تحقّق من المتطلبات الناقصة قبل القبول.',
                    )
                  : p.stage === 'accepted'
                    ? t(
                        'Staff will match you to the shift. Placement is pending.',
                        'سيتولى فريق التوظيف إسناد الوردية. التعيين بانتظار التأكيد.',
                      )
                    : t('Open your placement for next steps.', 'افتح تفاصيل التعيين للمتابعة.')}
            </p>
          )}
          <div className="row">
            <Btn kind="line" onClick={() => open(r.id)}>
              {t('Details', 'التفاصيل')}
            </Btn>
            {valid ? (
              <Btn onClick={accept}>
                {t('Accept invitation', 'قبول الدعوة')}
                <I name="arrow-right" />
              </Btn>
            ) : p.stage === 'invited' || inactive ? (
              <Btn onClick={() => go(inactive ? 'invites' : 'profile')}>
                {inactive ? t('Invitations', 'الدعوات') : t('Check profile', 'مراجعة الملف')}
              </Btn>
            ) : (
              <Btn onClick={() => inspect(p)}>
                {t('Track progress', 'متابعة الطلب')}
                <I name="arrow-right" />
              </Btn>
            )}
          </div>
        </div>
      </article>
      <div className="sg-explore between">
        <h2>
          {filter === 'saved' ? t('Saved roles', 'الفرص المحفوظة') : t('More opportunities', 'فرص أخرى')}
        </h2>
        <label>
          <I name="search" size={16} />
          <input
            type="search"
            data-search=""
            aria-label={t('Search opportunities', 'بحث في الفرص')}
            placeholder={t('Search opportunities', 'بحث في الفرص')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>
      <div className="sg-vacancies">
        {results.map((x) => {
          const id = person.id + x.id,
            marked = data.saved.includes(id);
          return (
            <div className="sg-vacancy" key={x.id}>
              <button data-item="" onClick={() => open(x.id)}>
                <div className="row">
                  <Mark r={x} />
                  <div>
                    <span>{named(companyById(x.companyId)!, ar)}</span>
                    <h3>{ar ? x.titleAr : x.titleEn}</h3>
                  </div>
                </div>
                <div className="row muted small">
                  <span>
                    <I name="map-pin" size={15} />
                    {named(storeById(x.storeId)!, ar).split('–').pop()}
                  </span>
                  <span>
                    <I name="calendar-days" size={15} />
                    {when(x.startDate, ar)}
                  </span>
                  <span>
                    {t('Openings', 'الشواغر')} · {remaining(data, x)}
                  </span>
                </div>
              </button>
              <Btn
                kind="quiet"
                icon={marked ? 'bookmark-check' : 'bookmark'}
                aria-pressed={marked}
                aria-label={t('Save', 'حفظ') + ' ' + x.id}
                onClick={() =>
                  save(
                    marked
                      ? ['Removed from saved', 'أُزيلت من المحفوظات']
                      : ['Opportunity saved', 'حُفظت الفرصة'],
                    (d) => {
                      d.saved = marked ? d.saved.filter((s) => s !== id) : [...d.saved, id];
                    },
                    x.id,
                  )
                }
              />
            </div>
          );
        })}
      </div>
      {!results.length && (
        <Note>
          {t('No matching opportunities.', 'لا توجد فرص مطابقة.')}{' '}
          <Btn
            kind="quiet"
            small
            onClick={() => {
              setQ('');
              pick('all');
            }}
          >
            {t('Show all', 'عرض الكل')}
          </Btn>
        </Note>
      )}
      {show && (
        <Modal
          title={ar ? show.titleAr : show.titleEn}
          close={close}
          footer={
            active ? (
              active.id === p.id && valid ? (
                <>
                  <Btn
                    kind="line"
                    onClick={() => {
                      if (
                        save(['Invitation declined', 'تم رفض الدعوة'], (d) => {
                          d.placements.find((x) => x.id === p.id)!.stage = 'declined';
                        })
                      )
                        close();
                    }}
                  >
                    {t('Decline', 'رفض')}
                  </Btn>
                  <Btn
                    onClick={() => {
                      if (accept()) close();
                    }}
                  >
                    {t('Accept invitation', 'قبول الدعوة')}
                  </Btn>
                </>
              ) : (
                <Btn
                  onClick={() => {
                    focusCase(active.id);
                    inspect(active);
                  }}
                >
                  {t('View status', 'عرض الحالة')}
                </Btn>
              )
            ) : applied ? (
              <Chip tone="green">{t('Applied', 'تم التقديم')}</Chip>
            ) : (
              <Btn
                disabled={!remaining(data, show)}
                onClick={() =>
                  save(
                    ['Application submitted', 'أُرسل طلب التوظيف'],
                    (d) => {
                      d.applications.push({ candidateId: person.id, requestId: show.id });
                    },
                    show.id,
                  )
                }
              >
                {t('Apply with profile', 'التقديم بالملف الشخصي')}
              </Btn>
            )
          }
        >
          <div className="row">
            <Mark r={show} />
            <b>{named(storeById(show.storeId)!, ar)}</b>
          </div>
          <KeyValue label={t('Request', 'الطلب')} value={<bdi>{show.id}</bdi>} />
          <KeyValue
            label={t('Shift', 'الوردية')}
            value={show.shifts.map((s) => shiftName(s, t)).join(' · ')}
          />
          <KeyValue
            label={t('Dates', 'الفترة')}
            value={when(show.startDate, ar) + ' – ' + when(show.endDate, ar)}
          />
          <KeyValue
            label={placed(p) ? t('Worker pay', 'أجر العامل') : t('Proposed pay', 'الأجر المقترح')}
            value={
              active?.rate ? (
                <>
                  <bdi>{money(active.rate)}</bdi> {unitName(active, t)}
                </>
              ) : (
                t('Not listed · confirm before accepting', 'غير معلن · تأكّد من الأجر قبل القبول')
              )
            }
          />
          {active && (
            <Note tone={active.id === p.id && valid ? 'green' : 'amber'}>
              {active.id === p.id ? status : t(...labels[active.stage])} ·{' '}
              {t(
                'Acceptance records interest. Only the employer can confirm the placement.',
                'قبول الدعوة يعبّر عن رغبتك في العمل. يؤكد صاحب العمل التعيين.',
              )}
            </Note>
          )}
        </Modal>
      )}
    </div>
  );
}
