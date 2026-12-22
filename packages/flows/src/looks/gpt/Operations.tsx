import { useState } from 'react';
import { candidateById, companyById, storeById, payTerms, type Store } from '../../data/mockData';
import { useHub, named, labels, placed, money, roleLabels, when, type T } from './hub';
import { Btn, Chip, Card, Modal, Page, I, Note, Field, KeyValue } from './ui';
import { normalize } from './filters';
import { inScope, forStores, brand, groupName, summary, stateOf, rate, csv } from './period';
import { Rates } from './PeriodView';
import { bills } from './FinanceBook';
import { branchArea } from './JobModel';
import './operations.css';

const lookup = (s: string, q: string) => normalize(s).includes(normalize(q));
const records = (t: T) => ({
  site: t('Store record', 'سجل الفرع'),
  rates: t('Rate sheet', 'جدول الأسعار'),
  contract: t('Contracts', 'العقود'),
  team: t('People & access', 'الفريق والصلاحيات'),
  roster: t('Assignments', 'التعيينات'),
  hours: t('Timesheets', 'الساعات'),
  invoice: t('Invoices', 'الفواتير'),
  mail: t('Correspondence', 'المراسلات'),
  license: t('Licence & renewal', 'الترخيص والتجديد'),
});
type Kind = keyof ReturnType<typeof records>;
const rep = (s: Store, t: T) => t('Store lead', 'مسؤول الفرع') + ' · ' + s.id;
function ids(s: Store) {
  return { rep: 'REP-' + s.id, staff: 'OPS-' + s.companyId, brick: 'BRK-' + s.id, agent: 'DEL-' + s.id };
}
export function Onboarding() {
  const { role, person, data, t, ar, go } = useHub();
  if (role !== 'worker') return null;
  const own = data.placements.filter(
    (p) => p.candidateId === person.id && placed(p) && p.stage !== 'assigned',
  );
  return (
    <Card title={t('Onboarding & contacts', 'مستندات المباشرة والتواصل')}>
      {!own.length && (
        <Note>
          {t(
            'Your assignment letter and store contact appear after confirmation.',
            'يظهر خطاب التعيين ومسؤول التواصل بعد التأكيد.',
          )}
        </Note>
      )}
      {own.map((p) => {
        const r = data.requests.find((x) => x.id === p.requestId)!,
          s = storeById(r.storeId)!;
        const employer = named(companyById(r.companyId)!, ar);
        return (
          <div className="stack sg-logrow" key={p.id}>
            <div className="between">
              <b>
                {employer} · {named(s, ar)}
              </b>
              <Chip tone="green">{t('Confirmed', 'مؤكد')}</Chip>
            </div>
            <KeyValue label={t('Approved contact · demo', 'مسؤول التواصل · تجريبي')} value={rep(s, t)} />
            <KeyValue label={t('Assignment letter', 'خطاب التعيين')} value={<bdi>{p.id} · v1</bdi>} />
            <div className="row">
              <Btn
                small
                kind="line"
                icon="download"
                onClick={() => {
                  const blob = new Blob(
                    [
                      [
                        'DEMO · 2026-12-22',
                        named(person, ar),
                        p.id,
                        employer,
                        named(s, ar),
                        ar ? r.titleAr : r.titleEn,
                        r.startDate + ' – ' + r.endDate,
                        money(p.rate),
                        rep(s, t),
                      ].join('\n'),
                    ],
                    { type: 'text/plain;charset=UTF-8' },
                  );
                  const a = document.createElement('a');
                  a.download = p.id + '-DEMO.txt';
                  a.href = URL.createObjectURL(blob);
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1800);
                }}
              >
                {t('Download letter', 'تحميل الخطاب')}
              </Btn>
              <Btn kind="line" small onClick={() => go('discover', r.id)}>
                {t('Job details', 'تفاصيل الوظيفة')}
              </Btn>
            </div>
          </div>
        );
      })}
    </Card>
  );
}
function Team({ s }: { s: Store }) {
  const { ar, t, data, role, go } = useHub(),
    key = ids(s);
  const active = s.id === data.requests[0].storeId && data.delegate;
  const lead = rep(s, t);
  const office = named(companyById(s.companyId)!, ar);
  return (
    <div className="stack">
      <div className="op-entry tight">
        <div className="between">
          <b>{t('Employer representative', 'ممثل جهة العمل')}</b>
          <Chip>{key.rep}</Chip>
        </div>
        <p>
          {lead} · {office}
        </p>
        <p className="small muted">
          {t(
            'Contact for placement and handoff. Employer demo combines hiring, approval and billing grants.',
            'للتعيين والمتابعة. يجمع حساب صاحب العمل التجريبي بين التوظيف والاعتماد والفوترة.',
          )}
        </p>
      </div>
      <div className="op-entry tight">
        <div className="between">
          <b>{t('StudentHub staff', 'فريق ستيودنت هب')}</b>
          <Chip>{key.staff}</Chip>
        </div>
        <p>
          {t('Recruitment & payroll liaison', 'تنسيق التوظيف والرواتب')} · {office}
        </p>
      </div>
      <div className="op-entry tight">
        <div className="between">
          <b>{t('Store delegate', 'مندوب الفرع')}</b>
          <Chip tone={active ? 'green' : 'gray'}>
            {active ? t('Active', 'نشط') : t('No active grant', 'لا تفويض نشط')}
          </Chip>
        </div>
        <KeyValue label={t('Owner', 'المالك')} value={key.rep} />
        <KeyValue label={t('Scope', 'النطاق')} value={s.id} />
        {active && (
          <>
            <bdi>{key.agent}</bdi>
            <p>
              {t(
                'Prepare requests and read this store’s timesheets. Cannot approve or see billing.',
                'تجهيز الطلبات وعرض دوام الفرع دون اعتماد أو فوترة.',
              )}
            </p>
          </>
        )}
        {s.id === data.requests[0].storeId && (
          <>
            <span className="small muted">
              {t('History · initial demo grant', 'السجل · تفويض تجريبي أولي')}
            </span>
            {data.events
              .filter(
                (e) =>
                  (e.role === 'admin' && e.subject === s.id) ||
                  (e.role === 'delegate' &&
                    data.requests.some((r) => r.id === e.subject && r.storeId === s.id)),
              )
              .map((e) => (
                <div key={e.id} className="small">
                  <bdi>{e.id}</bdi> · {t(...roleLabels[e.role])} ·{' '}
                  {e.role === 'admin'
                    ? t(e.message[0].split(' · ')[0], e.message[1].split(' · ')[0])
                    : t('Request prepared', 'تم إعداد الطلب')}
                </div>
              ))}
          </>
        )}
        {role === 'admin' && (
          <Btn kind="line" onClick={() => go('orgs', s.id)}>
            {t('Review access', 'مراجعة الصلاحيات')}
          </Btn>
        )}
      </div>
      <div className="op-entry tight">
        <div className="between">
          <b>{t('Delegated Brick', 'بريك المفوّض')}</b>
          <Chip tone="blue">{key.brick}</Chip>
        </div>
        <KeyValue label={t('Owner', 'المالك')} value={key.rep} />
        <KeyValue label={t('Scope', 'النطاق')} value={s.id} />
        <p>
          {t(
            'Explain exceptions and prepare a note for review. Cannot grant access, approve work, change billing or release documents.',
            'تفسير الاستثناءات وتجهيز ملاحظة للمراجعة فقط. لا صلاحية للتفويض أو الاعتماد أو الفوترة أو إصدار المستندات.',
          )}
        </p>
        <span className="small muted">
          {t('Simulated delegation · no autonomous actions', 'تفويض تجريبي · لا إجراءات تلقائية')}
        </span>
        {data.correspondence?.[s.id]
          ?.filter(
            (e) =>
              e.assisted &&
              role !== 'delegate' &&
              ['admin', 'staff', 'finance'].includes(role) === ['admin', 'staff', 'finance'].includes(e.role),
          )
          .map((e, i) => (
            <div key={i}>
              {t('Draft reviewed by', 'راجع المسودة')} {t(...roleLabels[e.role])}
            </div>
          ))}
      </div>
    </div>
  );
}

export function Operations() {
  const h = useHub(),
    { role, data, t, ar, detail, open, go, close, save } = h;
  const all = inScope(role, data);
  const [selected, select] = useState(''),
    [query, setQuery] = useState(''),
    [section, tab] = useState('overview'),
    [worker, find] = useState(''),
    [note, type] = useState(''),
    [assisted, assist] = useState(false);
  const [date, due] = useState('');
  const [target, k = 'site'] = detail.split('~'),
    site = all.find((s) => s.id === target);
  const paid = role !== 'delegate',
    internal = ['staff', 'finance', 'admin'].includes(role);
  const kinds = records(t);
  const mail = (s: Store) =>
    (data.correspondence?.[s.id] ?? []).filter(
      (x) => internal === ['admin', 'staff', 'finance'].includes(x.role),
    );
  const follow = scopedDates();
  function scopedDates() {
    return paid
      ? all
          .flatMap((s) =>
            mail(s)
              .filter((x) => x.date)
              .map((x) => ({ s, x })),
          )
          .sort((a, b) => a.x.date.localeCompare(b.x.date))
      : [];
  }
  function permitted(key: string) {
    return (
      Object.hasOwn(kinds, key) &&
      (paid || !['contract', 'rates', 'invoice', 'mail', 'license'].includes(key)) &&
      (key !== 'license' || internal || role === 'employer')
    );
  }
  const valid = site && permitted(k);
  const companies = [...new Set(all.map((s) => s.companyId))];
  const scoped = all.filter((s) => !selected || s.companyId === selected || s.id === selected);
  const allocations = forStores(scoped),
    l = stateOf(data);
  const name = (s: Store) => named(companyById(s.companyId)!, ar);
  const matches = (s: Store, extra = '') =>
    !query ||
    lookup(
      [
        s.id,
        s.companyId,
        s.nameEn,
        s.nameAr,
        name(s),
        s.area,
        branchArea(s, true),
        Object.values(ids(s)).join(' '),
        extra,
      ].join(' '),
      query,
    );
  const visible = scoped.filter((s) => matches(s));
  const logs = (s: Store) =>
    data.placements.filter(
      (p) => placed(p) && data.requests.find((r) => r.id === p.requestId)?.storeId === s.id,
    );
  const version = (s: Store, kind: string) =>
    kind === 'rates' && rate(s, 'late').revision
      ? 2
      : kind === 'mail'
        ? mail(s).length
        : ['hours', 'roster'].includes(kind)
          ? Math.max(1, ...forStores([s]).map((a) => l.cells[a.id]?.version || 0))
          : 1;
  const kindKeys = (Object.keys(kinds) as Kind[]).filter(permitted);
  const files = scoped
    .flatMap((s) => kindKeys.map((kind) => ({ s, kind })))
    .filter(({ s, kind }) =>
      matches(
        s,
        kinds[kind] +
          ' ' +
          kind +
          ' ' +
          s.id +
          '-' +
          kind +
          ' ' +
          (kind === 'mail'
            ? mail(s)
                .map((x) => x.text)
                .join(' ')
            : ''),
      ),
    );
  const visibleWorkers = allocations.filter((a) =>
    matches(a.site, [a.id, a.nameEn, a.nameAr, a.personId].join(' ')),
  );
  const roster = site
    ? forStores([site]).filter((a) => lookup([a.id, a.nameAr, a.nameEn, a.personId].join(' '), worker))
    : [];
  const view = (s: Store, kind: Kind) => {
    find('');
    type('');
    due('');
    assist(false);
    open(s.id + '~' + kind);
  };
  const scopeName = selected
    ? named(storeById(selected) ?? companyById(selected)!, ar)
    : companies.length > 1
      ? groupName(ar)
      : role === 'delegate'
        ? named(all[0], ar)
        : name(all[0]);
  const action = (s: Store, kind: Kind) => (
    <Btn key={kind} small kind="line" data-record={s.id + '-' + kind} onClick={() => view(s, kind)}>
      {kinds[kind]}
    </Btn>
  );
  const bucket = (kind: Kind) =>
    kind === 'invoice' || kind === 'rates' || kind === 'contract'
      ? t('Billing access', 'صلاحية الفوترة')
      : kind === 'license' || kind === 'mail'
        ? t('Private', 'خاص')
        : t('Store team', 'فريق الفرع');
  const meta = (s: Store, kind: Kind) =>
    kind === 'mail'
      ? mail(s).length
        ? t('Filed', 'مؤرشف')
        : t('No messages', 'لا مراسلات')
      : kind === 'license'
        ? t('Not provided', 'غير متوفر')
        : kind === 'invoice'
          ? l.bills[s.companyId]?.paid
            ? t('Reconciled', 'مطابقة')
            : l.bills[s.companyId]
              ? t('Issued', 'صادرة')
              : t('Draft', 'مسودة')
          : kind === 'contract' && !payTerms.some((x) => x.storeId === s.id)
            ? t('Not provided', 'غير متوفر')
            : t('Demo', 'تجريبي');
  return (
    <Page
      eyebrow={companies.length > 1 ? t('Group operations', 'عمليات المجموعة') : t('Organization', 'المؤسسة')}
      title={scopeName}
      actions={
        <Btn
          icon="file-spreadsheet"
          kind="line"
          onClick={() => (role === 'admin' ? go('orgs') : go('period'))}
        >
          {role === 'admin' ? t('Directory', 'الدليل') : t('Hours roster', 'سجل الدوام')}
        </Btn>
      }
    >
      <section className="op-header">
        <div className="op-totals">
          {[
            [
              companies.length > 1 ? t('Subsidiaries', 'الشركات التابعة') : t('Company', 'الشركة'),
              new Set(scoped.map((s) => s.companyId)).size,
            ],
            [t('Brands', 'العلامات'), new Set(scoped.map((s) => brand(s, false))).size],
            [t('Stores', 'الفروع'), scoped.length],
            [t('Workers', 'العاملون'), new Set(allocations.map((a) => a.personId)).size],
          ].map(([label, value]) => (
            <div key={label}>
              <b>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="small">
          {t(
            'Illustrative group and grants · January 2027 · numbered workers are load-test copies',
            'هيكل وصلاحيات تجريبية · يناير 2027 · العاملون المرقّمون نسخ لاختبار الحجم',
          )}
        </div>
      </section>
      <div className="op-layout">
        <aside>
          {companies.length > 1 && (
            <button onClick={() => select('')} aria-current={!selected}>
              <I name="layers" />
              {groupName(ar)}
            </button>
          )}
          {companies.map((id) => (
            <div className="op-group" key={id}>
              <button onClick={() => select(id)} aria-current={selected === id}>
                <I name="building" size={16} />
                {named(companyById(id)!, ar).split(' (')[0]}
              </button>
              {all
                .filter((s) => s.companyId === id)
                .map((s) => (
                  <button key={s.id} aria-current={selected === s.id} onClick={() => select(s.id)}>
                    <span />
                    <bdi>{s.id}</bdi> {branchArea(s, ar)}
                  </button>
                ))}
            </div>
          ))}
        </aside>
        <div className="stack">
          <div className="op-mobile">
            <select
              aria-label={t('Location', 'الموقع')}
              value={selected}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">{t('All in scope', 'كل المواقع المتاحة')}</option>
              {companies.map((id) => (
                <optgroup key={id} label={named(companyById(id)!, ar)}>
                  {companies.length > 1 && <option value={id}>{named(companyById(id)!, ar)}</option>}
                  {all
                    .filter((s) => s.companyId === id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {named(s, ar)} · {s.id}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
          <input
            type="search"
            data-search=""
            placeholder={t(
              'Search by store, brand, file or reference',
              'ابحث بالفرع أو العلامة أو الملف أو المرجع',
            )}
            aria-label={t('Company search', 'بحث الشركات')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="row op-tabs">
            {[
              ['overview', t('Locations', 'المواقع')],
              ['records', t('Files & records', 'الملفات والسجلات')],
              ['people', t('Workers', 'العاملون')],
              ...(paid ? [['follow', t('Follow-ups', 'المتابعة')]] : []),
            ].map(([value, label]) => (
              <Btn key={value} small kind={section === value ? 'main' : 'quiet'} onClick={() => tab(value)}>
                {label}
              </Btn>
            ))}
          </div>
          {section === 'follow' && (
            <Card title={t('Follow-up dates', 'تواريخ المتابعة')}>
              {follow
                .filter(({ s, x }) => scoped.includes(s) && matches(s, x.text))
                .map(({ s, x }, i) => (
                  <button key={i} className="op-file" onClick={() => view(s, 'mail')}>
                    <I name="clipboard-check" />
                    <span>
                      <b>{named(s, ar)}</b>
                      <small>{x.text}</small>
                    </span>
                    <Chip tone={x.date < '2026-12-22' ? 'amber' : 'gray'}>
                      {x.date < '2026-12-22' && t('Past due · ', 'تأخر · ')}
                      {when(x.date, ar)}
                    </Chip>
                    <I name="chevron-right" size={16} />
                  </button>
                ))}
              {!follow.some(({ s, x }) => scoped.includes(s) && matches(s, x.text)) && (
                <Note>
                  {t(
                    'Add a follow-up date to a correspondence note to see it here.',
                    'حدّد موعد المتابعة في المراسلات لعرضه هنا.',
                  )}
                </Note>
              )}
            </Card>
          )}
          {section === 'overview' &&
            visible.map((s) => (
              <Card key={s.id} className="tight op-site">
                <div className="between">
                  <div>
                    <div className="kicker">{brand(s, ar)}</div>
                    <h2>{named(s, ar)}</h2>
                  </div>
                  <Chip>{s.id}</Chip>
                </div>
                <KeyValue label={t('Employer of record', 'جهة التوظيف')} value={name(s)} />
                {paid && (
                  <KeyValue label={t('Bill to', 'جهة الفوترة')} value={name(s) + ' · ' + s.companyId} />
                )}
                <KeyValue label={t('StudentHub staff', 'فريق ستيودنت هب')} value={ids(s).staff} />
                <div className="row op-actions">
                  {(['site', 'team', 'rates', 'roster'] as Kind[])
                    .filter(permitted)
                    .map((key) => action(s, key))}
                </div>
              </Card>
            ))}
          {section === 'records' && (
            <Card>
              {files.map(({ s, kind }) => (
                <button
                  key={s.id + kind}
                  className="op-file"
                  data-record={s.id + '-' + kind}
                  onClick={() => view(s, kind)}
                >
                  <I name={kind === 'team' ? 'users' : 'file-check'} />
                  <span>
                    <b>{kinds[kind]}</b>
                    <small>
                      {named(s, ar)} · {bucket(kind)}
                    </small>
                  </span>
                  <Chip>
                    {meta(s, kind)} · v{version(s, kind)}
                  </Chip>
                  <I name="chevron-right" size={16} />
                </button>
              ))}
            </Card>
          )}
          {section === 'people' && (
            <Card>
              {visibleWorkers.map((a) => (
                <button
                  key={a.id}
                  className="op-file"
                  onClick={() => (role === 'admin' ? view(a.site, 'roster') : go('period', a.id))}
                >
                  <I name="user" />
                  <span>
                    <b>{named(a, ar)}</b>
                    <small>
                      {named(a.site, ar)} · {a.personId}
                    </small>
                  </span>
                  <bdi>{a.id}</bdi>
                  <I name="chevron-right" size={16} />
                </button>
              ))}
            </Card>
          )}
          {section !== 'follow' &&
            !(section === 'overview' ? visible : section === 'people' ? visibleWorkers : files).length && (
              <Note>{t('No matches within your scope.', 'لا توجد نتائج ضمن صلاحيتك.')}</Note>
            )}
        </div>
      </div>
      {detail &&
        (!valid ? (
          <Modal title={t('Unavailable', 'غير متاح')} close={close}>
            <Note tone="red">{t('File unavailable for this role.', 'الملف غير متاح لهذا الدور.')}</Note>
          </Modal>
        ) : (
          <Modal title={kinds[k as Kind] + ' · ' + site.id} close={close}>
            <div className="between">
              <strong>{named(site, ar)}</strong>
              <Chip>
                {bucket(k as Kind)} · v{version(site, k)}
              </Chip>
            </div>
            <div className="row op-tabs">
              {kindKeys.map((x) => (
                <Btn key={x} small kind={x === k ? 'main' : 'quiet'} onClick={() => view(site, x)}>
                  {kinds[x]}
                </Btn>
              ))}
            </div>
            {k === 'site' && (
              <>
                <KeyValue label={t('Brand', 'العلامة')} value={brand(site, ar)} />
                <KeyValue label={t('Employer of record', 'جهة التوظيف')} value={name(site)} />
                {paid && (
                  <KeyValue
                    label={t('Invoice customer', 'العميل المفوتر')}
                    value={name(site) + ' · ' + site.companyId}
                  />
                )}
                <KeyValue label={t('Location', 'الموقع')} value={branchArea(site, ar)} />
                <KeyValue label={t('Contact', 'التواصل')} value={rep(site, t)} />
                <KeyValue label={t('Allocated workers', 'العاملون المسندون')} value={roster.length} />
                <div className="row">
                  {data.requests
                    .filter((r) => r.storeId === site.id)
                    .map((r) => (
                      <Chip tone="blue" key={r.id}>
                        {r.id} · {ar ? r.titleAr : r.titleEn}
                      </Chip>
                    ))}
                </div>
              </>
            )}
            {k === 'team' && <Team s={site} />}
            {k === 'rates' && (
              <>
                <Rates site={site} internal={internal} />
                <Note>
                  {t(
                    'The January exercise uses explicit example assignments to rate periods. One transfer fee per positive line. Check the agreed schedule before live use.',
                    'يربط المثال تعيينات يناير بفترات محددة للتسعير. رسم واحد للسطر الموجب. راجع الاتفاق قبل الاستخدام الفعلي.',
                  )}
                </Note>
              </>
            )}
            {k === 'contract' && (
              <>
                {payTerms
                  .filter((x) => x.storeId === site.id)
                  .map((x) => (
                    <div className="op-entry tight" key={x.id}>
                      <div className="between">
                        <bdi>{x.id}</bdi>
                        <Chip>{x.status === 'Active' ? t('Active', 'نشط') : t('Draft', 'مسودة')}</Chip>
                      </div>
                      <KeyValue label={t('From', 'من')} value={when(x.startDate, ar)} />
                      <KeyValue
                        label={t('Until', 'إلى')}
                        value={x.endDate ? when(x.endDate, ar) : t('Open', 'مفتوح')}
                      />
                      <KeyValue
                        label={t('Bill rate', 'سعر الفوترة')}
                        value={
                          <bdi>
                            {x.companyRateKwd} KWD / {x.unit}
                          </bdi>
                        }
                      />
                      {internal && (
                        <KeyValue
                          label={t('Pay rate', 'أجر العامل')}
                          value={
                            <bdi>
                              {x.candidateRateKwd} KWD / {x.unit}
                            </bdi>
                          }
                        />
                      )}
                    </div>
                  ))}
                {!payTerms.some((x) => x.storeId === site.id) && (
                  <Note>
                    {t('No signed agreement in the fixture.', 'لا اتفاقية موقعة ضمن بيانات المثال.')}
                  </Note>
                )}
              </>
            )}
            {k === 'license' && (
              <Note>
                {t('Licence and renewal date have not been supplied.', 'لم يُرفق الترخيص وتاريخ التجديد.')}
              </Note>
            )}
            {(k === 'roster' || k === 'hours') && (
              <>
                <div className="between">
                  <h3>{t('Live placements', 'التعيينات الحالية')}</h3>
                  <Chip>{logs(site).length}</Chip>
                </div>
                {logs(site).map((p) => (
                  <div className="between" key={p.id}>
                    <b>{named(candidateById(p.candidateId)!, ar)}</b>
                    <Chip>{t(...labels[p.stage])}</Chip>
                    {(role === 'staff' || role === 'employer' || role === 'delegate') && (
                      <Btn small kind="line" onClick={() => h.inspect(p)}>
                        {t('Open', 'فتح')}
                      </Btn>
                    )}
                  </div>
                ))}
                <h3>{t('January allocation exercise', 'تجربة تعيينات يناير')}</h3>
                <input
                  type="search"
                  placeholder={t('Worker or assignment', 'العامل أو التعيين')}
                  aria-label={t('Allocated workers', 'العمالة المسندة')}
                  value={worker}
                  onChange={(e) => find(e.target.value)}
                />
                <div className="op-scroll">
                  {roster.map((a) => (
                    <button
                      className="op-file"
                      disabled={role === 'admin'}
                      key={a.id}
                      onClick={() => go('period', a.id)}
                    >
                      <I name="user" />
                      <span>
                        {named(a, ar)}
                        <small>
                          {a.id} · {a.personId}
                        </small>
                      </span>
                      <Chip>
                        {l.cells[a.id]
                          ? l.cells[a.id].approved
                            ? t('Approved', 'معتمد')
                            : t('Submitted', 'مُرسل')
                          : t('Missing', 'ناقص')}
                      </Chip>
                      <I name="chevron-right" />
                    </button>
                  ))}
                </div>
                {role !== 'delegate' && (
                  <Btn
                    kind="line"
                    icon="download"
                    onClick={() =>
                      csv(site.id + '-assignments', [
                        ['Assignment', 'Store', 'Worker', 'Hours'],
                        ...roster.map((a) => [
                          a.id,
                          site.id,
                          a.personId,
                          l.cells[a.id] ? summary([a], l).seconds / 3600 : '',
                        ]),
                      ])
                    }
                  >
                    {t('Export assignments', 'تصدير التعيينات')}
                  </Btn>
                )}
              </>
            )}
            {k === 'invoice' && (
              <>
                <KeyValue
                  label={t('January · entire subsidiary', 'يناير · الشركة التابعة كاملة')}
                  value={
                    <bdi>
                      {money(summary(forStores(all.filter((s) => s.companyId === site.companyId)), l).total)}
                    </bdi>
                  }
                />
                {bills(data)
                  .filter((b) => b.org.id === site.companyId)
                  .map((b) => (
                    <div className="between op-entry" key={b.id}>
                      <bdi>
                        {b.id} · {b.stage}
                      </bdi>
                      <bdi>{money(b.amount)}</bdi>
                      {role === 'finance' && (
                        <Btn small kind="line" onClick={() => go('billing', b.id)}>
                          {t('Review', 'مراجعة')}
                        </Btn>
                      )}
                    </div>
                  ))}
              </>
            )}
            {k === 'mail' && (
              <>
                <Chip>
                  {internal
                    ? t('StudentHub team only', 'فريق ستيودنت هب فقط')
                    : t('Company and group only', 'الشركة والمجموعة فقط')}
                </Chip>
                <Field
                  label={t(
                    'Internal follow-up · fictional details only',
                    'متابعة داخلية · بيانات تجريبية فقط',
                  )}
                >
                  <textarea
                    maxLength={300}
                    value={note}
                    onChange={(e) => {
                      type(e.target.value);
                      assist(false);
                    }}
                  />
                </Field>
                <Field label={t('Follow up on', 'تاريخ المتابعة')}>
                  <input type="date" value={date} onChange={(e) => due(e.target.value)} />
                </Field>
                <div className="row">
                  <Btn
                    small
                    icon="sparkles"
                    kind="line"
                    disabled={!!note}
                    onClick={() => {
                      type(
                        t('Review missing hours at ', 'راجع الساعات الناقصة في ') +
                          site.id +
                          ' · ' +
                          (roster.length - summary(roster, l).count),
                      );
                      assist(true);
                    }}
                  >
                    {t('Draft with Brick', 'مسودة مع بريك')}
                  </Btn>
                  <Btn
                    small
                    disabled={!note.trim()}
                    onClick={() => {
                      if (
                        save(
                          ['Follow-up filed', 'حُفظت المتابعة'],
                          (d) => {
                            ((d.correspondence ??= {})[site.id] ??= []).unshift({
                              text: note,
                              date,
                              assisted,
                              role,
                            });
                          },
                          site.id,
                        )
                      ) {
                        type('');
                        due('');
                        assist(false);
                      }
                    }}
                  >
                    {t('File note', 'حفظ الملاحظة')}
                  </Btn>
                </div>
                {mail(site).map((e, i) => (
                  <div key={i} className="op-entry tight">
                    <b>
                      {t(...roleLabels[e.role])} · {e.date}
                    </b>
                    <p>{e.text}</p>
                  </div>
                ))}
              </>
            )}
          </Modal>
        ))}
    </Page>
  );
}
