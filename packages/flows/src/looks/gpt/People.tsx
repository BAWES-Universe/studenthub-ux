import { useScratch } from './space';
import { applicationRecord, withDocumentStatus, withStaffCertificates } from './documentStatus';
import { useMemo, useState } from 'react';
import { candidates, storeById, workRequests, staffSearchFilters, type Candidate } from '../../data/mockData';
import { named, when, placed, remaining, useHub, type Placement } from './hub';
import { Avatar, Btn, Chip, I, Modal, Note, Page } from './ui';
import { filterPeople, normalize, optionLabel, searchIndex, type Facets } from './filters';
import { activeFacets, facetSummary, facetTitle, FiltersBody } from './PeopleFilters';
import { PeopleDetail } from './PeopleDetail';
import './people.css';

const listing = workRequests[0];

const skill = staffSearchFilters.find((field) => field.candidateFields.includes('skills'))!;
const available = staffSearchFilters.find((field) => field.candidateFields.includes('assigned'))!;
const identity = staffSearchFilters.find((field) => field.candidateFields.includes('idCardStatus'))!;

function Status({ candidate, record }: { candidate: Candidate; record?: Placement }) {
  const { t, ar, data } = useHub();
  if (record && placed(record)) return <Chip tone="green">{t('Assigned', 'تم التعيين')}</Chip>;
  if (candidate.assigned) return <Chip>{t('On assignment', 'على رأس العمل')}</Chip>;
  if (candidate.idCardStatus !== 'Verified')
    return (
      <Chip tone="amber">
        {t('ID', 'البطاقة')} · {optionLabel(candidate.idCardStatus, ar)}
      </Chip>
    );
  if (record)
    switch (record.stage) {
      case 'invited':
        return <Chip tone="blue">{t('Invited', 'تمت الدعوة')}</Chip>;
      case 'accepted':
        return <Chip tone="green">{t('Accepted', 'قُبلت الدعوة')}</Chip>;
      case 'applied':
        return <Chip tone="blue">{t('Applied', 'تم التقديم')}</Chip>;
      case 'expired':
        return <Chip tone="amber">{t('Expired', 'منتهية')}</Chip>;
      case 'declined':
        return <Chip>{t('Declined', 'اعتذر عن العمل')}</Chip>;
    }
  if (data.applications.some((a) => a.candidateId === candidate.id && a.requestId === listing.id))
    return <Chip tone="blue">{t('Applied', 'تم التقديم')}</Chip>;
  return <Chip tone="green">{t('Available', 'متاح')}</Chip>;
}

function Compare({
  people,
  close,
  remove,
}: {
  people: Candidate[];
  close: () => void;
  remove: (id: string) => void;
}) {
  const { t, ar, open, data } = useHub();
  return (
    <Modal title={t('Compare shortlist', 'مقارنة المرشحين')} close={close}>
      <div className="tight">
        <div className="row">
          <I name="briefcase-business" />
          <strong>{t(listing.titleEn, listing.titleAr)}</strong>
          <bdi>{listing.id}</bdi>
        </div>
        {!people.length ? (
          <Note>
            {t(
              'Bookmark two candidates to compare skills and shifts.',
              'احفظ مرشحين للمقارنة بين المهارات وأوقات الدوام.',
            )}
          </Note>
        ) : (
          <div
            className="pg-compare"
            tabIndex={0}
            role="region"
            aria-label={t('Compare candidates', 'مقارنة المرشحين')}
          >
            {people.map((person) => (
              <article key={person.id}>
                <button
                  className="pg-compare-person"
                  type="button"
                  onClick={() => {
                    close();
                    open(person.id);
                  }}
                >
                  <Avatar candidate={person} size={38} />
                  <strong>{named(person, ar)}</strong>
                  <I name="arrow-up-right" size={15} />
                </button>
                <Status
                  candidate={person}
                  record={data.placements.find(
                    (p) => p.candidateId === person.id && p.requestId === listing.id,
                  )}
                />
                <dl>
                  {[
                    [t('Home', 'السكن'), t(person.homeArea, person.homeAreaAr)],
                    [
                      t('Availability', 'أوقات التفرّغ'),
                      person.availability.map((a) => optionLabel(a, ar)).join(' · '),
                    ],
                    [t('Skills', 'المهارات'), person.skills.map((a) => optionLabel(a, ar)).join(' · ')],
                    [t('Civil ID', 'البطاقة المدنية'), optionLabel(person.idCardStatus, ar)],
                    [
                      t('Certificates', 'الشهادات'),
                      person.certificates.map((a) => optionLabel(a, ar)).join(' · ') || '—',
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <Btn
                  small
                  kind="line"
                  onClick={() => {
                    close();
                    open(person.id);
                  }}
                >
                  {t('Review', 'مراجعة')}
                </Btn>
                <Btn small kind="quiet" onClick={() => remove(person.id)}>
                  {t('Remove', 'إزالة')}
                </Btn>
              </article>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function People() {
  const { data, save, open, detail, close, t, ar } = useHub();
  const [query, setQuery] = useScratch(data, 'people-query', '');
  const [facets, setFacets] = useScratch<Facets>(data, 'people-facets', {});
  const [filter, setFilter] = useState<number | null>(null);
  const [shortOnly, setShortOnly] = useScratch(data, 'people-saved', false);
  const { active: visible } = useHub();
  const [comparing, compare] = useState(false);
  const [sort, setSort] = useScratch(data, 'people-sort', 'match');
  const request = data.requests.find((x) => x.id === listing.id) ?? listing;
  const store = storeById(request.storeId)!;
  const records = useMemo(
    () => new Map(data.placements.filter((p) => p.requestId === request.id).map((p) => [p.candidateId, p])),
    [data.placements, request.id],
  );
  const people = useMemo(
    () =>
      candidates.map((base) => {
        const snapshot = applicationRecord(data, base, listing.id);
        const person = withStaffCertificates(data, withDocumentStatus(data, snapshot));
        const assignment = data.placements.find((p) => p.candidateId === person.id && placed(p));
        const job = assignment && data.requests.find((r) => r.id === assignment.requestId);
        return job
          ? {
              ...person,
              assigned: true,
              assignedCompanyId: job.companyId,
              assignedStoreId: job.storeId,
              assignedStart: job.startDate,
            }
          : person;
      }),
    [data.placements, data.requests, data.documents, data.certificates, data.letters, data.applications],
  );
  const terms = useMemo(
    () =>
      new Map(
        people.map((p) => [
          p.id,
          searchIndex(p) +
            ' ' +
            normalize(
              data.applications.find((a) => a.candidateId === p.id && a.requestId === listing.id)?.profile
                ?.name || '',
            ),
        ]),
      ),
    [people, data.applications],
  );
  const shortlist = people.filter((p) => data.shortlist.includes(p.id));
  const chosen = people.find((p) => p.id === detail.split('~')[0]);
  const keywords = normalize(query).split(' ').filter(Boolean);
  const pool = (shortOnly ? shortlist : people).filter((p) =>
    keywords.every((word) => terms.get(p.id)!.includes(word)),
  );
  const results = filterPeople(pool, facets);
  const active = activeFacets(facets);
  const score = (p: Candidate) => {
    const relation = records.get(p.id);
    if (relation?.id === data.current) return 10;
    if (relation?.stage === 'accepted') return 8;
    return (
      (p.skills.includes(request.role) ? 3 : 0) +
      (p.assigned ? 0 : 1) +
      (p.idCardStatus === 'Verified' ? 1 : 0) +
      (p.availability.some((a) => request.shifts.includes(a)) ? 1 : 0)
    );
  };
  results.sort((a, b) =>
    sort === 'name'
      ? named(a, ar).localeCompare(named(b, ar), ar ? 'ar' : 'en')
      : sort === 'recent'
        ? b.updatedAt.localeCompare(a.updatedAt)
        : score(b) - score(a),
  );
  const toggle = (id: string) => {
    const marked = data.shortlist.includes(id);
    save(
      marked
        ? ['Removed from shortlist', 'إزالة من القائمة المختصرة']
        : ['Added to shortlist', 'إضافة إلى القائمة المختصرة'],
      (d) => {
        d.shortlist = marked ? d.shortlist.filter((x) => x !== id) : [...d.shortlist, id];
      },
      records.get(id)?.id ?? id,
    );
  };
  const reset = () => {
    setQuery('');
    setShortOnly(false);
    setFacets({});
  };
  const shortcuts = [
    { field: skill, value: request.role, label: t(request.role, optionLabel(request.role, true)) },
    { field: available, value: 'false', label: t('Unassigned', 'بلا تعيين') },
    { field: identity, value: 'Verified', label: t('Verified ID', 'بطاقة موثّقة') },
  ];
  return (
    <Page
      title={t('People', 'المرشّحون')}
      actions={
        <Btn kind="line" icon="panel" onClick={() => compare(true)}>
          {t('Compare', 'مقارنة')} <bdi>{shortlist.length}</bdi>
        </Btn>
      }
    >
      <div className="pg-directory">
        <div className="pg-brief">
          <span className="pg-mark">
            <I name="briefcase-business" size={22} />
          </span>
          <div className="pg-title">
            <div className="pg-meta">
              <bdi>{request.id}</bdi>
              <span>{named(store, ar)}</span>
            </div>
            <h2>{t(request.titleEn, request.titleAr)}</h2>
          </div>
          <div className="pg-range">
            <I name="calendar-days" size={17} />
            <span>
              {when(request.startDate, ar)} – {when(request.endDate, ar)}
            </span>
          </div>
          <div className="pg-open">
            <span>
              <bdi>{remaining(data, request)}</bdi> {t('open', 'شاغر')}
            </span>
            <div aria-hidden="true">
              {Array.from({ length: request.headcount }, (_, idx) => (
                <i key={idx} data-filled={idx < request.headcount - remaining(data, request)} />
              ))}
            </div>
          </div>
        </div>

        <section className="pg-directory-card">
          <div className="pg-tools">
            <div className="pg-query">
              <label>
                <I name="search" />
                <input
                  type="search"
                  data-search=""
                  aria-label={t('Search candidates', 'بحث عن مرشح')}
                  placeholder={t('Name, skill or ID', 'اسم أو مهارة أو رمز')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) {
                      e.preventDefault();
                      open(results[0].id);
                    }
                  }}
                />
              </label>
              <Btn kind="line" icon="sliders-horizontal" data-filters="" onClick={() => setFilter(0)}>
                {t('Filters', 'تصفية')} <bdi>{active.length || staffSearchFilters.length}</bdi>
              </Btn>
            </div>
            <div className="pg-chips">
              <button type="button" aria-pressed={shortOnly} onClick={() => setShortOnly(!shortOnly)}>
                <I name="bookmark" size={15} />
                {t('Shortlist', 'المختصرة')} <bdi>{shortlist.length}</bdi>
              </button>
              {active.length === 0 &&
                shortcuts.map(({ field, value, label }) => (
                  <button
                    type="button"
                    className="pg-suggest"
                    key={field.position}
                    onClick={() => setFacets({ ...facets, [field.position]: [value] })}
                  >
                    <I name="plus" size={13} />
                    {label}
                  </button>
                ))}
              {active.map((field) => (
                <span key={field.position}>
                  <button type="button" onClick={() => setFilter(field.position)}>
                    {facetTitle(field, t)} · <bdi>{facetSummary(field, facets[field.position]!, ar)}</bdi>
                  </button>
                  <button
                    type="button"
                    aria-label={t('Remove', 'إزالة') + ' ' + facetTitle(field, t)}
                    onClick={() => setFacets({ ...facets, [field.position]: undefined })}
                  >
                    <I name="x" size={14} />
                  </button>
                </span>
              ))}
              {(active.length > 0 || shortOnly) && (
                <button type="button" onClick={reset}>
                  {t('Reset', 'مسح الكل')}
                </button>
              )}
            </div>
          </div>
          <div className="pg-result-head">
            <span role="status" aria-live="polite">
              <bdi>{results.length}</bdi> {t('of', 'من')} <bdi>{people.length}</bdi> {t('people', 'مرشّحًا')}
            </span>
            <select
              aria-label={t('Sort results', 'ترتيب النتائج')}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="match">{t('Request fit', 'الأقرب للطلب')}</option>
              <option value="recent">{t('Recently updated', 'الأحدث تحديثًا')}</option>
              <option value="name">{t('By name', 'حسب الاسم')}</option>
            </select>
          </div>
          {results.length ? (
            <div className="pg-list">
              {results.map((p) => {
                const included = data.shortlist.includes(p.id);
                const label = named(p, ar);
                return (
                  <div
                    className="pg-row"
                    key={p.id}
                    data-selected={included}
                    data-inspected={detail === p.id}
                  >
                    <button
                      type="button"
                      data-item={p.id}
                      onClick={() => open(p.id)}
                      className="pg-person"
                      aria-current={detail === p.id || undefined}
                    >
                      <Avatar size={41} candidate={p} />
                      <span className="pg-who">
                        <strong>{label}</strong>
                        <span>
                          {t(p.homeArea, p.homeAreaAr)} · <bdi>{p.id}</bdi>
                        </span>
                      </span>
                      <span className="pg-skills">
                        {p.skills.slice(0, 2).map((a) => (
                          <bdi key={a}>{optionLabel(a, ar)}</bdi>
                        ))}
                      </span>
                      <span className="pg-hours">
                        {p.availability.map((a) => optionLabel(a, ar)).join(' · ')}
                      </span>
                      <span className="pg-status">
                        <Status candidate={p} record={records.get(p.id)} />
                        <span>
                          {optionLabel(p.skills.includes(request.role) ? request.role : p.skills[0], ar)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="pg-star"
                      aria-pressed={included}
                      data-bookmark={p.id}
                      aria-label={t('Shortlist', 'ترشيح') + ' ' + label}
                      title={included ? t('Remove from shortlist', 'إزالة الترشيح') : t('Shortlist', 'ترشيح')}
                      onClick={() => toggle(p.id)}
                    >
                      <I name={included ? 'bookmark-check' : 'bookmark'} size={18} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pg-empty">
              <I name="search" size={26} />
              <strong>
                {shortOnly && !shortlist.length
                  ? t('No one shortlisted yet', 'القائمة المختصرة فارغة')
                  : t('No people match these filters', 'لا توجد نتائج مطابقة')}
              </strong>
              <Btn small kind="line" onClick={reset}>
                {t('Show everyone', 'عرض الجميع')}
              </Btn>
            </div>
          )}
        </section>
      </div>
      {visible !== false && filter !== null && !detail && (
        <Modal
          title={
            <>
              {t('Filters', 'عوامل التصفية')} · <bdi>{staffSearchFilters.length}</bdi>
            </>
          }
          close={() => setFilter(null)}
        >
          <FiltersBody
            people={pool}
            all={people}
            t={t}
            ar={ar}
            seed={facets}
            initial={filter}
            apply={(next) => {
              setFacets(next);
              setFilter(null);
            }}
          />
        </Modal>
      )}
      {visible !== false && comparing && !detail && (
        <Compare people={shortlist} close={() => compare(false)} remove={toggle} />
      )}
      {detail &&
        (chosen ? (
          <PeopleDetail key={chosen.id} person={chosen} toggle={() => toggle(chosen.id)} />
        ) : (
          <Modal title={t('Person unavailable', 'المرشح غير متاح')} close={close}>
            <Note>404</Note>
          </Modal>
        ))}
    </Page>
  );
}
