import { useState } from 'react';
import { candidateById, companies, companyById, stores, storeById } from '../../data/mockData';
import { labels, named, roleLabels, useHub, type Entry, type Placement, type State, type T } from './hub';
import { normalize, optionLabel } from './filters';
import { Avatar, Btn, Card, Chip, Field, I, KeyValue, Modal, Note, Page } from './ui';
import './oversight.css';

function has(query: string, ...fields: string[]) {
  const compact = (s: string) => normalize(s).replaceAll(' ', '');
  const key = compact(query);
  return !key || fields.some((f) => compact(f).includes(key));
}

function Search({ label, query, change }: { label: string; query: string; change: (q: string) => void }) {
  return (
    <label className="ov-find">
      <I name="search" />
      <input
        aria-label={label}
        placeholder={label}
        type="search"
        data-search=""
        value={query}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
function Missing() {
  const { t, close } = useHub();
  return (
    <Modal title={t('Record unavailable', 'السجل غير متاح')} close={close}>
      <Note tone="amber">
        {t('Close this view to return to your list.', 'أغلق النافذة للعودة إلى القائمة.')}
      </Note>
    </Modal>
  );
}

const delegateStore = stores[0];
const delegateCompany = companyById(delegateStore.companyId)!;
function Directory() {
  const { t, ar, data, open, go, detail } = useHub();
  const [query, change] = useState('');
  const [recent, remember] = useState<string[]>([]);
  const pick = (id: string) => {
    remember((previous) => [id, ...previous.filter((key) => key !== id)].slice(0, 3));
    open(id);
  };
  const groups = companies
    .map((company) => {
      const matches = has(query, company.id, company.nameEn, company.nameAr, company.sector);
      const children = stores.filter(
        (s) =>
          s.companyId === company.id &&
          (matches ||
            has(
              query,
              s.id,
              s.nameEn,
              s.nameAr,
              s.area,
              (
                {
                  Sharq: 'شرق',
                  'Al Rai': 'الري',
                  Salmiya: 'السالمية',
                  Fahaheel: 'الفحيحيل',
                  Jahra: 'الجهراء',
                  'Sabah Al-Salem': 'صباح السالم',
                } as Record<string, string>
              )[s.area] ?? '',
              s.governorate,
              optionLabel(s.governorate, true),
            )),
      );
      return { company, children, matches };
    })
    .filter((g) => g.matches || g.children.length);
  return (
    <Page
      title={t('Organizations', 'المؤسسات')}
      hint={t('Find a store, check its requests and review access.', 'ابحث عن فرع وراجع طلباته وصلاحياته.')}
      actions={
        <Btn kind="line" icon="history" onClick={() => go('audit')}>
          {t('Audit history', 'سجل التدقيق')}
        </Btn>
      }
    >
      <div className="ov-directory">
        <Card className="ov-tree">
          <Search
            label={t('Company, store, area or ID', 'شركة أو فرع أو منطقة أو رقم')}
            query={query}
            change={change}
          />
          <div className="ov-count between muted small" role="status">
            <span>
              {t('Companies', 'الشركات')} · <bdi>{groups.length}</bdi>
            </span>
            <span>
              {t('Stores', 'الفروع')} · <bdi>{groups.reduce((num, g) => num + g.children.length, 0)}</bdi>
            </span>
          </div>
          {!groups.length && (
            <Note>
              {t('No locations found.', 'لا توجد نتائج.')}{' '}
              <Btn kind="quiet" small onClick={() => change('')}>
                {t('Clear search', 'مسح البحث')}
              </Btn>
            </Note>
          )}
          {groups.map(({ company, children }) => (
            <div key={company.id} className="ov-branch">
              <button
                type="button"
                data-item={company.id}
                onClick={() => pick(company.id)}
                className="ov-entry"
              >
                <span className={'sg-mark paint' + companies.indexOf(company)}>
                  <I
                    name={
                      ['coffee', 'layers', 'star', 'wallet', 'sparkles'][companies.indexOf(company)] ||
                      'building'
                    }
                    size={22}
                  />
                </span>
                <span className="ov-text">
                  <strong>{named(company, ar)}</strong>
                  <bdi className="small muted">{company.id}</bdi>
                </span>
                <I name="chevron-right" size={16} />
              </button>
              {children.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  data-item={s.id}
                  className="ov-child"
                  onClick={() => pick(s.id)}
                >
                  <I name="map-pin" size={15} />
                  <span>{named(s, ar)}</span>
                  <bdi className="muted small">{s.id}</bdi>
                </button>
              ))}
            </div>
          ))}
        </Card>
        <div className="stack">
          <Card className="ov-profile">
            <div className="stack">
              <div className="between">
                <span className="ov-seal">
                  <I name="shield" size={22} />
                </span>
                <Chip tone={data.delegate ? 'green' : 'gray'}>
                  {data.delegate ? t('Active', 'فعّال') : t('Revoked', 'مسحوب')}
                </Chip>
              </div>
              <div>
                <div className="kicker">{t('Delegate access', 'صلاحية المندوب')}</div>
                <h2>{named(delegateStore, ar)}</h2>
                <p className="hint">
                  {t(
                    'Create requests and review staffing. Approvals and billing stay with the employer.',
                    'إنشاء الطلبات ومراجعة التوظيف. تبقى الموافقات والفوترة لدى صاحب العمل.',
                  )}
                </p>
              </div>
              <Btn icon="user-check" onClick={() => pick(delegateStore.id)}>
                {t('Review access', 'مراجعة الصلاحية')}
              </Btn>
            </div>
          </Card>
          {recent.length > 0 && (
            <Card title={t('Recently viewed', 'آخر الزيارات')}>
              {recent.map((id) => (
                <button type="button" className="ov-entry" data-item={id} key={id} onClick={() => pick(id)}>
                  <I name="history" size={16} />
                  <span className="ov-text">{named(companyById(id) ?? storeById(id)!, ar)}</span>
                </button>
              ))}
            </Card>
          )}
        </div>
      </div>
      {detail && <Organization key={detail} pick={pick} />}
    </Page>
  );
}

function Organization({ pick }: { pick: (id: string) => void }) {
  const { t, ar, data, detail, close, save, role } = useHub();
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState('');
  const store = storeById(detail);
  const company = companyById(store?.companyId ?? detail);
  if (!company) return <Missing />;
  const requests = data.requests.filter(
    (r) => r.companyId === company.id && (!store || r.storeId === store.id),
  );
  const active = data.delegate;
  const canReview = company.id === delegateCompany.id && (!store || store.id === delegateStore.id);
  const update = () => {
    if (!confirm || !reason.trim() || !canReview || role !== 'admin') return;
    const note = reason.trim();
    if (
      save(
        [
          (active ? 'Delegate access revoked' : 'Delegate access restored') + ' · ' + note,
          (active ? 'سُحبت صلاحية المندوب' : 'أُعيدت صلاحية المندوب') + ' · ' + note,
        ],
        (d) => {
          d.delegate = !active;
        },
        delegateStore.id,
      )
    ) {
      setConfirm(false);
      setReason('');
    }
  };
  return (
    <Modal
      title={named(store ?? company, ar)}
      close={close}
      footer={
        confirm ? (
          <>
            <Btn kind="line" onClick={() => setConfirm(false)}>
              {t('Cancel', 'إلغاء')}
            </Btn>
            <Btn kind={active ? 'bad' : 'main'} disabled={!reason.trim()} onClick={update}>
              {active
                ? t('Confirm revocation', 'تأكيد السحب')
                : t('Confirm restoration', 'تأكيد إعادة الصلاحية')}
            </Btn>
          </>
        ) : null
      }
    >
      <div className="row">
        <Chip>
          <I name={store ? 'map-pin' : 'building'} size={15} />
          <bdi>{detail}</bdi>
        </Chip>
        {store ? (
          <Btn kind="quiet" small onClick={() => pick(company.id)}>
            {named(company, ar)}
          </Btn>
        ) : (
          <span>{t('Company', 'شركة')}</span>
        )}
      </div>
      {canReview ? (
        <div className="ov-grant tight">
          <div className="between">
            <strong>{t('Employer delegate', 'مندوب صاحب العمل')}</strong>
            <Chip tone={active ? 'green' : 'red'}>
              {active ? t('Active', 'فعّال') : t('Revoked', 'مسحوب')}
            </Chip>
          </div>
          <KeyValue label={t('Store only', 'فرع واحد')} value={named(delegateStore, ar)} />
          <p>
            {t(
              'Create requests and review shortlists and hours. Only the employer can confirm a placement, approve hours or view invoices.',
              'يسمح بإنشاء الطلبات ومراجعة المرشحين والساعات. تأكيد التعيين واعتماد الساعات وعرض الفواتير لصاحب العمل فقط.',
            )}
          </p>
          {confirm ? (
            <>
              <Note tone={active ? 'amber' : 'blue'}>
                {active
                  ? t(
                      'The delegate will lose access. Existing work stays on file.',
                      'سيفقد المندوب صلاحية الدخول. ستبقى الأعمال السابقة محفوظة.',
                    )
                  : t(
                      'The delegate will regain access to this store only.',
                      'ستعود صلاحية المندوب لهذا الفرع فقط.',
                    )}
              </Note>
              <Field label={t('Reason for the audit log', 'سبب التغيير في سجل التدقيق')}>
                <textarea
                  aria-required="true"
                  rows={2}
                  dir="auto"
                  maxLength={160}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('Use fictional notes only', 'استخدم ملاحظات خيالية فقط')}
                />
              </Field>
            </>
          ) : (
            <div>
              <Btn kind="line" icon={active ? 'lock' : 'user-check'} onClick={() => setConfirm(true)}>
                {active ? t('Revoke access', 'سحب الصلاحية') : t('Restore access', 'إعادة الصلاحية')}
              </Btn>
            </div>
          )}
        </div>
      ) : (
        <Note>{t('No delegate access is recorded in this context.', 'لا توجد صلاحية مندوب مسجّلة هنا.')}</Note>
      )}
      {!store && !confirm && (
        <div className="tight">
          <h3>{t('Stores', 'الفروع')}</h3>
          {stores
            .filter((s) => s.companyId === company.id)
            .map((s) => (
              <button key={s.id} className="ov-entry" onClick={() => pick(s.id)}>
                <I name="map-pin" />
                <span className="ov-text">{named(s, ar)}</span>
                <I name="chevron-right" />
              </button>
            ))}
        </div>
      )}
      {!confirm && (
        <div className="tight">
          <h3>{t('Work requests', 'طلبات التوظيف')}</h3>
          {requests.length === 0 && (
            <p className="muted">{t('No requests at this location.', 'لا توجد طلبات في هذا الفرع.')}</p>
          )}
          {requests.map((r) => (
            <KeyValue key={r.id} label={<bdi>{r.id}</bdi>} value={ar ? r.titleAr : r.titleEn} />
          ))}
        </div>
      )}
    </Modal>
  );
}

type Contact = State['contacts'][number];
function issue(p: Placement, t: T) {
  if (p.stage === 'disputed') return t('Hours disputed', 'اعتراض على الساعات');
  if (p.stage === 'expired') return t('Invitation expired', 'انتهت الدعوة');
  if (p.stage === 'declined') return '';
  if (candidateById(p.candidateId)?.idCardStatus !== 'Verified')
    return t('Civil ID check', 'مراجعة البطاقة المدنية');
  return '';
}
function exceptionRows(data: State, t: T) {
  return data.placements
    .filter((p) => issue(p, t))
    .sort((a, b) => Number(b.stage === 'disputed') - Number(a.stage === 'disputed'));
}
function Audit() {
  const { data, t, detail, open, close, go } = useHub();
  const [q, change] = useState('');
  const exceptions = exceptionRows(data, t);
  const matches = (entry: Entry) =>
    has(q, entry.id, entry.subject, ...entry.message, ...roleLabels[entry.role]);
  const list = data.events.filter(matches);
  const record = data.placements.find((p) => p.id === detail);
  const event = data.events.find((e) => e.id === detail);
  const history = record ? data.events.filter((e) => e.subject === detail) : event ? [event] : [];
  return (
    <Page
      title={t('Audit history', 'سجل التدقيق')}
      hint={t(
        'Review changes by role and record. Newest first.',
        'راجع التعديلات حسب الدور والسجل، من الأحدث إلى الأقدم.',
      )}
      actions={
        <Btn kind="line" icon="building" onClick={() => go('orgs')}>
          {t('Organizations', 'المؤسسات')}
        </Btn>
      }
    >
      <div className="ov-directory">
        <Card title={t('Activity', 'النشاط')} actions={<Chip>{list.length}</Chip>}>
          <Search
            label={t('Role, action or record ID', 'دور أو إجراء أو رقم سجل')}
            query={q}
            change={change}
          />
          {list.length ? (
            <div className="ov-history">
              {list.map((e) => (
                <button
                  type="button"
                  key={e.id}
                  data-item={e.id}
                  className="ov-entry"
                  onClick={() => open(e.id)}
                >
                  <span className="ov-round">
                    <I name={e.role === 'admin' ? 'shield' : 'history'} size={17} />
                  </span>
                  <span className="ov-text">
                    <strong dir="auto">{t(...e.message)}</strong>
                    <span className="small muted">
                      {t(...roleLabels[e.role])} · <bdi>{e.subject}</bdi>
                    </span>
                  </span>
                  <bdi className="muted small">{e.id}</bdi>
                  <I name="chevron-right" size={16} />
                </button>
              ))}
            </div>
          ) : (
            <div className="ov-empty tight">
              <I name="history" size={25} />
              <strong>
                {q
                  ? t('No changes match', 'لا توجد تعديلات مطابقة')
                  : t('No changes yet', 'لا توجد تعديلات بعد')}
              </strong>
              {q ? (
                <Btn kind="line" small onClick={() => change('')}>
                  {t('Clear search', 'مسح البحث')}
                </Btn>
              ) : (
                <Btn kind="line" onClick={() => go('orgs')}>
                  {t('Review access', 'مراجعة الصلاحية')}
                </Btn>
              )}
            </div>
          )}
        </Card>
        <Card title={t('Exceptions', 'استثناءات')} actions={<Chip tone="amber">{exceptions.length}</Chip>}>
          {!exceptions.length && (
            <p className="muted">{t('No open exceptions.', 'لا توجد استثناءات حالية.')}</p>
          )}
          {exceptions.map((p) => (
            <button className="ov-entry" data-item={p.id} key={p.id} onClick={() => open(p.id)}>
              <I name="triangle-alert" size={17} />
              <span className="ov-text">
                <strong>{issue(p, t)}</strong>
                <span className="small muted">
                  <bdi>{p.id}</bdi> · <bdi>{p.requestId}</bdi>
                </span>
              </span>
              <I name="chevron-right" size={16} />
            </button>
          ))}
        </Card>
      </div>
      {detail &&
        (record || event ? (
          <Modal title={record ? t(...labels[record.stage]) : t('Audit entry', 'قيد التدقيق')} close={close}>
            {record && (
              <>
                <KeyValue label={t('Invitation', 'الدعوة')} value={<bdi>{record.id}</bdi>} />
                <KeyValue label={t('Work request', 'طلب التوظيف')} value={<bdi>{record.requestId}</bdi>} />
                <Note>
                  {t(
                    'Contact staff to review this record. Access administration cannot edit placements.',
                    'يتولى فريق التوظيف مراجعة السجل. لا تتيح إدارة الصلاحيات تعديل التعيين.',
                  )}
                </Note>
              </>
            )}
            {!history.length && (
              <p className="muted">{t('No changes recorded yet.', 'لم تُسجّل تعديلات بعد.')}</p>
            )}
            {history.map((e) => (
              <div className="ov-grant tight" key={e.id}>
                <div className="between">
                  <Chip tone="blue">{t(...roleLabels[e.role])}</Chip>
                  <bdi>{e.id}</bdi>
                </div>
                <strong dir="auto">{t(...e.message)}</strong>
                <bdi>{e.subject}</bdi>
              </div>
            ))}
            {event && (companyById(event.subject) || storeById(event.subject)) && (
              <Btn kind="line" onClick={() => go('orgs', event.subject)}>
                {t('Review access', 'مراجعة الصلاحية')}
              </Btn>
            )}
          </Modal>
        ) : (
          <Missing />
        ))}
    </Page>
  );
}

function supportStatus(data: State, p: Placement) {
  const notes = data.contacts.filter((log) => log.placementId === p.id && log.stage === p.stage);
  // The staff queue keeps the handoff until the placement changes stage.
  return notes.some((log) => log.action === 'handoff') ? 'handoff' : notes[0]?.action;
}

function Support() {
  const { data, t, ar, detail, open } = useHub();
  const [q, change] = useState('');
  const [filter, setFilter] = useState<'all' | 'needs' | 'staff'>('all');
  const selected = data.placements.find((p) => p.id === detail);
  const review = exceptionRows(data, t);
  const staff = data.placements.filter((p) => supportStatus(data, p) === 'handoff');
  const all = [...new Set([...review, ...staff, ...data.placements])];
  const options = [
    ['all', t('All records', 'كل السجلات'), all],
    ['needs', t('Exceptions', 'استثناءات'), review],
    ['staff', t('With staff', 'لدى التوظيف'), staff],
  ] as const;
  const items = options
    .find(([key]) => key === filter)![2]
    .filter((p) => {
      const c = candidateById(p.candidateId)!;
      const r = data.requests.find((x) => x.id === p.requestId)!;
      return has(q, p.id, c.id, c.nameEn, c.nameAr, r.id, r.titleAr, r.titleEn, issue(p, t));
    });
  return (
    <Page
      title={t('Support inbox', 'صندوق الدعم')}
      hint={t(
        'Check a work record, log a follow-up or pass it to recruitment.',
        'راجع سجل العمل ودوّن المتابعة أو أحِل الحالة إلى فريق التوظيف.',
      )}
    >
      <Card>
        <div className="ov-tools">
          <div className="row">
            {options.map(([key, label, rows]) => (
              <button
                key={key}
                type="button"
                className="ov-filter"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label} <bdi>{rows.length}</bdi>
              </button>
            ))}
          </div>
          <Search label={t('Name, job or reference', 'اسم أو وظيفة أو رقم')} query={q} change={change} />
        </div>
        {!items.length && (
          <div className="ov-empty tight">
            <I name="search" size={28} />
            <strong>{t('No records in this view', 'لا توجد سجلات في هذه القائمة')}</strong>
            <Btn
              kind="line"
              small
              onClick={() => {
                change('');
                setFilter('all');
              }}
            >
              {t('Show all', 'عرض الكل')}
            </Btn>
          </div>
        )}
        {items.map((p) => {
          const c = candidateById(p.candidateId)!;
          const status = supportStatus(data, p);
          const problem = issue(p, t);
          return (
            <button
              key={p.id}
              type="button"
              className="ov-entry ov-case"
              data-item={p.id}
              onClick={() => open(p.id)}
            >
              <Avatar candidate={c} />
              <span className="ov-text">
                <strong>{named(c, ar)}</strong>
                <span className="muted small">
                  <bdi>{p.requestId}</bdi> · <bdi>{p.id}</bdi>
                </span>
              </span>
              <span className="ov-progress">
                <Chip tone={problem ? 'amber' : p.stage === 'approved' ? 'green' : 'gray'}>
                  {problem || t(...labels[p.stage])}
                </Chip>
                {status && (
                  <span className="small muted">
                    {status === 'handoff'
                      ? t('With staff', 'لدى التوظيف')
                      : t('Follow-up logged', 'سُجّلت المتابعة')}
                  </span>
                )}
              </span>
              <I name="chevron-right" size={16} />
            </button>
          );
        })}
      </Card>
      {detail && (selected ? <SupportCase key={detail} p={selected} /> : <Missing />)}
    </Page>
  );
}

function SupportCase({ p }: { p: Placement }) {
  const { data, t, ar, close, role, save } = useHub();
  const c = candidateById(p.candidateId)!;
  const r = data.requests.find((x) => x.id === p.requestId)!;
  const status = supportStatus(data, p);
  const [note, setNote] = useState('');
  const logs = data.contacts.filter(
    (log) => log.candidateId === c.id && (!log.placementId || log.placementId === p.id),
  );
  const withStaff = status === 'handoff';
  const saveNote = (handoff: boolean) => {
    if (!note.trim() || role !== 'support' || (handoff && withStaff)) return;
    const action = handoff
      ? t('Support → Staff', 'من الدعم إلى التوظيف')
      : t('Support follow-up', 'متابعة الدعم');
    const log: Contact = {
      placementId: p.id,
      candidateId: c.id,
      action: handoff ? 'handoff' : 'follow',
      stage: p.stage,
      note: action + ' · ' + p.requestId + ' · ' + note.trim(),
    };
    const success = save(
      handoff
        ? ['Handed to recruitment', 'أُحيلت الحالة إلى التوظيف']
        : ['Recorded support follow-up', 'سُجّلت متابعة الدعم'],
      (draft) => draft.contacts.unshift(log),
      p.id,
    );
    if (success) setNote('');
  };
  return (
    <Modal
      title={t('Support case', 'حالة الدعم')}
      close={close}
      footer={
        <>
          <Btn kind="line" disabled={!note.trim()} onClick={() => saveNote(false)}>
            {t('Log follow-up', 'تسجيل المتابعة')}
          </Btn>
          {!withStaff && (
            <Btn disabled={!note.trim()} icon="arrow-right" onClick={() => saveNote(true)}>
              {t('Hand to staff', 'إحالة إلى التوظيف')}
            </Btn>
          )}
        </>
      }
    >
      <div className="ov-entry">
        <Avatar candidate={c} />
        <div className="ov-text">
          <strong>{named(c, ar)}</strong>
          <span className="small muted">
            <bdi>{p.id}</bdi> · <bdi>{r.id}</bdi>
          </span>
        </div>
        <Chip tone={issue(p, t) ? 'amber' : 'blue'}>{t(...labels[p.stage])}</Chip>
      </div>
      <div className="tight">
        <KeyValue label={t('Work request', 'طلب التوظيف')} value={ar ? r.titleAr : r.titleEn} />
        <KeyValue label={t('Store', 'الفرع')} value={named(storeById(r.storeId)!, ar)} />
        <KeyValue label={t('Civil ID', 'البطاقة المدنية')} value={optionLabel(c.idCardStatus, ar)} />
        <KeyValue
          label={t('Document review', 'مراجعة المستندات')}
          value={
            data.reviewed.includes(c.id)
              ? t('Recorded', 'مسجّلة')
              : t('No review logged', 'لا توجد مراجعة مسجّلة')
          }
        />
        {p.hours > 0 && <KeyValue label={t('Hours', 'الساعات')} value={<bdi>{p.hours}</bdi>} />}
        {p.reason && <KeyValue label={t('Reason', 'السبب')} value={<bdi>{p.reason}</bdi>} />}
      </div>
      {withStaff ? (
        <Note tone="green">
          {t(
            'Recruitment has the handoff in the contact log. This stays in their queue until the placement changes stage.',
            'الإحالة ظاهرة لفريق التوظيف في سجل التواصل. تظل الحالة محالة حتى تتغير مرحلة التعيين.',
          )}
        </Note>
      ) : (
        <Note tone={issue(p, t) ? 'amber' : status ? 'green' : 'blue'}>
          <strong>{status ? t('Follow-up logged', 'سُجّلت المتابعة') : t('Support', 'الدعم')}</strong> ·{' '}
          {p.stage === 'disputed'
            ? t(
                'Ask recruitment to check the disputed hours.',
                'اطلب من التوظيف مراجعة الساعات محل الاعتراض.',
              )
            : p.stage === 'expired'
              ? t(
                  'This link expired. Ask recruitment to review the opening before a new invitation.',
                  'انتهت صلاحية الرابط. اطلب من التوظيف مراجعة الشاغر قبل إصدار دعوة جديدة.',
                )
              : c.idCardStatus !== 'Verified'
                ? t('Refer the ID check to recruitment.', 'أحِل مراجعة البطاقة إلى التوظيف.')
                : t('Review the record and agree on the next step.', 'راجع السجل واتفق على الخطوة التالية.')}
        </Note>
      )}
      <Field label={t('Follow-up and next step', 'المتابعة والخطوة التالية')}>
        <textarea
          dir="auto"
          maxLength={320}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('Fictional details only', 'تفاصيل خيالية فقط')}
        />
      </Field>
      <div className="tight">
        <h3>{t('Contact history', 'سجل التواصل')}</h3>
        <p className="muted small">
          {t('Shared with recruitment. No outbound messages.', 'يظهر لفريق التوظيف. لا تُرسل رسائل خارجية.')}
        </p>
        {!logs.length ? (
          <span className="muted">{t('No contact notes yet.', 'لا توجد ملاحظات تواصل بعد.')}</span>
        ) : (
          logs.map((log, i) => (
            <div className="ov-grant" key={logs.length - i}>
              <p dir="auto">{log.note}</p>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}
export default function Oversight() {
  const { role, screen } = useHub();
  return role === 'support' ? (
    <Support />
  ) : role === 'admin' ? (
    screen === 'audit' ? (
      <Audit />
    ) : (
      <Directory />
    )
  ) : null;
}
