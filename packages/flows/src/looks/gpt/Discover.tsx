import { useState } from 'react';
import { useHub, money, placed, when } from './hub';
import { Btn, I, Chip, Note } from './ui';
import { Coast } from './Coast';
import { normalize } from './filters';
import { JobRoute } from './Job';
import { Mark, jobInfo, unitName } from './JobModel';
import './discover.css';
export { Mark, shiftName, unitName } from './JobModel';

export function Discover() {
  const h = useHub(),
    { t, ar, request: r, data, person, primary: p, open, go, inspect } = h;
  const [filter, pick] = useState('all'),
    [q, setQ] = useState('');
  const all = data.requests.map((x) => ({ x, j: jobInfo(x, h) }));
  const offer = all.find(({ x }) => x.id === r.id)!.j;
  const query = normalize(q);
  const results = all.filter(({ x, j }) => {
    if (
      filter === 'saved'
        ? !j.marked
        : filter === 'closed'
          ? !j.closed
          : filter === 'applied'
            ? !j.applied
            : j.closed || (!query && x.id === r.id)
    )
      return false;
    return !query || j.search.includes(query);
  });
  const available =
    results.length >= 2
      ? results
      : [...results, ...all.filter(({ x, j }) => !j.closed && !results.some((a) => a.x.id === x.id))];
  const compare = available.length > 1 ? 'compare~' + available[0].x.id + '~' + available[1].x.id : '';
  const saveds = all.filter(({ j }) => j.marked).length,
    applied = all.filter(({ j }) => j.applied).length;
  const valid = offer.canAccept && !offer.changed;
  const inactive = p.stage === 'expired' || p.stage === 'declined' || (offer.closed && !placed(p));
  return (
    <div className="sg-discover stack">
      <div className="page-top between">
        <h1>{t('Discover', 'اكتشف')}</h1>
        <div className="row jb-actions">
          {compare && (
            <button data-compare-jobs="" className="sg-saved row" onClick={() => open(compare)}>
              <I name="columns-2" size={16} />
              {t('Compare jobs', 'قارن الوظائف')}
            </button>
          )}
          <button
            className="sg-saved row"
            onClick={() => pick(filter === 'saved' ? 'all' : 'saved')}
            aria-pressed={filter === 'saved'}
          >
            <I name="bookmark" size={16} />
            {t('Saved', 'المحفوظة')}
            <b>{saveds}</b>
          </button>
        </div>
      </div>
      <article className="sg-invite">
        <div className="sg-poster">
          <Coast coffee={r === data.requests[0]} />
          <div className="sg-offer">
            <div className="sg-ribbon" role="status">
              <I name="mail" size={15} />
              {offer.changed
                ? t('Pay changed', 'تغيّر الأجر')
                : offer.invited && !inactive
                  ? t('Work invitation', 'دعوة للعمل')
                  : offer.status}
            </div>
            <div>
              <button className="sg-employer" onClick={() => open(r.id + '~company')}>
                {offer.label}
                <I name="arrow-up-right" size={15} />
              </button>
              <h2>
                <button onClick={() => open(r.id)}>{offer.title}</button>
              </h2>
            </div>
            <div className="sg-place">
              <I name="map-pin" />
              {offer.store}
            </div>
            {r.id !== data.requests[0].id && <span className="small">{offer.shifts}</span>}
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
            <div className="jb-window">
              {offer.example && <>{t('Example', 'مثال')} · </>}
              <bdi>{offer.window}</bdi>
            </div>
          </div>
          <div>
            <span>{offer.invited ? t('Eligibility', 'الأهلية') : t('Status', 'الحالة')}</span>
            <strong className={offer.canAccept ? 'sg-eligible' : ''}>
              {offer.canAccept && <I name="circle-check" size={16} />}
              {offer.eligibility}
            </strong>
          </div>
        </div>
        <div className="sg-offer-actions">
          <div>
            {offer.changed ? (
              <p>
                {t(
                  'The proposed pay has changed. Review both amounts before accepting.',
                  'تغيّر الأجر المقترح. راجع المبلغين قبل القبول.',
                )}
              </p>
            ) : valid ? (
              <>
                <p>
                  {t(
                    'Accept to join the shortlist. The employer confirms.',
                    'القبول يضمّك للقائمة المختصرة. يؤكّد صاحب العمل التعيين.',
                  )}
                </p>
                <button className="jb-message" onClick={() => open(r.id)}>
                  {t('Message', 'الرسالة')} · “{offer.suggested}” <I name="pen-line" size={12} />
                </button>
              </>
            ) : (
              <p>{offer.next}</p>
            )}
          </div>
          <div className="row">
            <Btn kind="line" onClick={() => open(r.id)}>
              {t('Details', 'التفاصيل')}
            </Btn>
            {valid ? (
              <Btn onClick={() => offer.respond(true, offer.suggested)}>
                {t('Accept invitation', 'قبول الدعوة')}
                <I name="arrow-right" />
              </Btn>
            ) : offer.changed ? (
              <Btn onClick={() => open(r.id)}>{t('Review changes', 'مراجعة التغييرات')}</Btn>
            ) : offer.invited || inactive ? (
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
          {filter === 'saved'
            ? t('Saved roles', 'الفرص المحفوظة')
            : filter === 'applied'
              ? t('Applications', 'طلبات التوظيف')
              : filter === 'closed'
                ? t('Closed roles', 'الفرص المغلقة')
                : t('More opportunities', 'فرص أخرى')}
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
      <div className="row jb-facets">
        {[
          ['all', t('Open', 'مفتوحة')],
          [
            'applied',
            (h.personalSeat ? t('Direct applications', 'طلبات مباشرة') : t('Applications', 'طلباتي')) +
              ' · ' +
              applied,
          ],
          ['closed', t('Closed', 'مغلقة')],
        ].map(([key, label]) => (
          <button key={key} aria-pressed={filter === key} onClick={() => pick(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="sg-vacancies">
        {results.map(({ x, j }) => (
          <div className="sg-vacancy" key={x.id}>
            <button data-item={x.id} onClick={() => open(x.id)}>
              <div className="row">
                <Mark r={x} />
                <div>
                  <span>{j.label}</span>
                  <h3>{ar ? x.titleAr : x.titleEn}</h3>
                </div>
              </div>
              <div className="row muted small">
                <span>
                  <I name="map-pin" size={15} />
                  {j.store.split('–').pop()}
                </span>
                <span>
                  <I name="calendar-days" size={15} />
                  {when(x.startDate, ar)}
                </span>
                {!j.closed && (
                  <span>
                    {t('Openings', 'الشواغر')} · {j.count}
                  </span>
                )}
              </div>
              <div className="between jb-price">
                <bdi>{j.pay}</bdi>
                {j.status !== t('Open', 'مفتوحة') ? (
                  <Chip tone={j.closed ? 'gray' : 'blue'}>{j.status}</Chip>
                ) : (
                  <I name="arrow-right" size={16} />
                )}
              </div>
            </button>
            <Btn
              kind="quiet"
              icon={j.marked ? 'bookmark-check' : 'bookmark'}
              aria-pressed={j.marked}
              aria-label={t('Save', 'حفظ') + ' ' + x.id}
              onClick={j.toggle}
            />
          </div>
        ))}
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
      <JobRoute key={person.id} />
    </div>
  );
}
