import { useState, type ReactNode } from 'react';
import { stores, candidates, companyById, storeById, workRequests, payTerms } from '../../data/mockData';
import { useHub, named, money, digits, when, type Pair, type T } from './hub';
import { useSpace } from './space';
import { Btn, Chip, Field, I, Note, KeyValue, Modal } from './ui';
import { groupName, branches, brand } from './period';
import './business.css';

// All owner records come from local forms. An organization name never confers access
// to an existing group, even if it is identical to one of the fixture names.
type Site = { id: string; owner: string; brand: string; store: string; billTo: string };
type Brief = {
  title: string;
  seats: string;
  site: string;
  pay: string;
  start: string;
  end: string;
  shift: string;
};
type Request = Brief & {
  id: string;
  status: 'draft' | 'submitted' | 'returned' | 'accepted';
  feedback: string;
  version: number;
};
type Grant = { id: string; site: string; person: string; state: 'pending' | 'active' | 'revoked' };
type Edition = { text: string; visible: boolean };
type RecordFile = { id: string; site: string; title: string; versions: Edition[] };
export type BusinessState = {
  company?: string;
  sites: Site[];
  pending?: string;
  membership?: { site: string; status: 'approved' | 'revoked' | 'declined' };
  requests: Request[];
  grants: Grant[];
  files: RecordFile[];
};
const initial: BusinessState = { sites: [], requests: [], grants: [], files: [] };
const pair = (en: string, ar: string): Pair => [en, ar];
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');
const demoTitle = (ar: boolean) => (ar ? workRequests[0].titleAr : workRequests[0].titleEn);
const where = (s: Site) => [s.owner, s.store].join(' · ');
const byStore = (id: string, ar: boolean) => {
  const s = storeById(id);
  return s ? named(companyById(s.companyId)!, ar) + ' · ' + named(s, ar) : '';
};

function useBusiness() {
  const h = useHub(),
    w = useSpace();
  const b = h.data.business ?? initial;
  const own = w.signed && h.role === 'employer';
  const staff = w.signed && h.role === 'staff' && w.roles.includes('staff') && h.screen === 'intake';
  const owner = w.profile?.name || h.data.journey?.nameAtSignup || h.t('My account', 'حسابي');
  function change(id: string, label: Pair, edit: (draft: BusinessState) => void) {
    if (!own && !(staff && b.requests.some((r) => r.id === id && r.status === 'submitted'))) return false;
    const actor = staff ? pair('Recruiting', 'التوظيف') : [owner, owner];
    return h.save(
      [actor[0] + ' · ' + label[0], actor[1] + ' · ' + label[1]],
      (draft) => edit((draft.business ??= structuredClone(initial))),
      id,
    );
  }
  return { ...h, ...w, b, own, staff, owner, change };
}

// Keep unfinished input local to the tab. Only an explicit successful commit clears it.
// Key by document revision so a restored stale form cannot replace a newer save.
function useForm<T extends object>(key: string, source: T) {
  const { data } = useHub();
  const storage = 'sh-next:business:' + data.epoch + ':' + key;
  const [original] = useState<T | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storage) ?? 'null');
    } catch {
      return null;
    }
  });
  const [value, write] = useState(original ?? source);
  const [dirty, setDirty] = useState(!!original);
  const [offline, setOffline] = useState(false);
  function patch(partial: Partial<T>) {
    const merged = { ...value, ...partial };
    write(merged);
    setDirty(true);
    try {
      sessionStorage.setItem(storage, JSON.stringify(merged));
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }
  function clear() {
    setDirty(false);
    try {
      sessionStorage.removeItem(storage);
    } catch {
      setOffline(true);
    }
  }
  return { value, patch, dirty, offline, clear };
}
function DraftHint({ form }: { form: { dirty: boolean; offline: boolean } }) {
  const { t } = useHub();
  return form.dirty ? (
    <span className="biz-hint" role="status">
      <I name={form.offline ? 'triangle-alert' : 'history'} size={14} />
      {form.offline
        ? t('Only in this view until you save', 'هنا فقط حتى الحفظ')
        : t('Unsubmitted edits kept in this tab', 'التعديلات محفوظة في علامة التبويب هذه فقط')}
    </span>
  ) : null;
}
function Scope({ site }: { site: Site }) {
  const { owner, b, t, staff } = useBusiness();
  return (
    <div className="biz-scope">
      <I name={staff ? 'clipboard-check' : 'building'} size={19} />
      <div>
        <small>
          {staff
            ? t('Recruiting · reviewing for', 'التوظيف · مراجعة لصالح')
            : owner + ' · ' + t('Acting for', 'بالنيابة عن')}
        </small>
        <strong>{where(site)}</strong>
        {site.owner !== b.company && <small>{b.company}</small>}
      </div>
    </div>
  );
}
function Sites({ value, select }: { value: string; select: (id: string) => void }) {
  const { t, b } = useBusiness();
  return (
    <Field label={t('Company and store', 'الشركة والفرع')}>
      <select value={value} onChange={(e) => select(e.target.value)}>
        {b.sites.map((s) => (
          <option key={s.id} value={s.id}>
            {where(s)}
          </option>
        ))}
      </select>
    </Field>
  );
}
function Intro({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="biz-intro">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
    </div>
  );
}
function LinkRow({
  icon,
  title,
  caption,
  click,
  active,
  end,
}: {
  icon: string;
  title: string;
  caption: string;
  click: () => void;
  active?: boolean;
  end?: ReactNode;
}) {
  return (
    <button className="biz-link" aria-current={active ? 'page' : undefined} onClick={click}>
      <I name={icon} />
      <span>
        <strong>{title}</strong>
        <small>{caption}</small>
      </span>
      {end}
      <I name="chevron-right" size={16} />
    </button>
  );
}
function Examples() {
  const { roles, request, navigate, t, ar } = useBusiness();
  return (
    <div className="biz-example">
      <div className="row">
        <I name="layers" size={19} />
        <strong>{groupName(ar)}</strong>
      </div>
      <p>
        {t(
          'Separate training records with existing teams, rate sheets and timesheets.',
          'سجلات تدريب مستقلة تضمّ فرقاً وجداول أسعار وساعات عمل.',
        )}
      </p>
      {roles.includes('group') ? (
        <div className="biz-mini">
          <button onClick={() => navigate('group/company')}>{t('Group records', 'سجلات المجموعة')}</button>
          <button
            onClick={() =>
              roles.includes('employer') ? navigate('employer/requests') : request('employer/requests')
            }
          >
            {t('Hiring and placements', 'التوظيف والتعيينات')}
          </button>
          <button onClick={() => navigate('group/period')}>{t('Group roster', 'كشف المجموعة')}</button>
        </div>
      ) : (
        <Btn small kind="line" icon="mail" onClick={() => request('group/company')}>
          {t('Review training invite', 'مراجعة دعوة التدريب')}
        </Btn>
      )}
    </div>
  );
}
function Pending() {
  const { b, t, ar, change, navigate, owner } = useBusiness();
  if (!b.pending) {
    const member = b.membership;
    if (!member) return null;
    return (
      <div className="stack">
        <strong>{byStore(member.site, ar)}</strong>
        <Note>
          {member.status === 'approved'
            ? t('Joined · store schedule only', 'انضممت · جدول الفرع فقط')
            : member.status === 'declined'
              ? t('Request declined · no access', 'رُفض الطلب · لا صلاحية')
              : t('Access revoked', 'أُلغيت الصلاحية')}
        </Note>
        {member.status === 'approved' && (
          <>
            <div>
              {owner} · <bdi>{member.site}</bdi>
            </div>
            <p>
              {t(
                'Demo proposal · No staff details, files, billing or approvals.',
                'اقتراح تجريبي · دون بيانات العاملين أو الملفات أو الفواتير أو الموافقات.',
              )}
            </p>
            <details className="nx-appeal">
              <summary>{t('Store schedule', 'جدول الفرع')}</summary>
              {workRequests.filter((q) => q.storeId === member.site).length === 0 && (
                <p>{t('No scheduled work.', 'لا يوجد عمل مجدول.')}</p>
              )}
              {workRequests
                .filter((q) => q.storeId === member.site)
                .map((q) => (
                  <p key={q.id}>
                    {t(q.titleEn, q.titleAr)} · {when(q.startDate, ar)} – {when(q.endDate, ar)}
                  </p>
                ))}
            </details>
            <Btn
              kind="line"
              onClick={() =>
                change(member.site, pair('Left store team', 'مغادرة فريق الفرع'), (d) => {
                  delete d.membership;
                })
              }
            >
              {t('Leave team', 'مغادرة الفريق')}
            </Btn>
          </>
        )}
      </div>
    );
  }
  return (
    <Note tone="amber">
      <strong>{byStore(b.pending, ar)}</strong>
      <p>{t('Request pending. No access to this store.', 'الطلب قيد المراجعة. لا صلاحية على هذا الفرع.')}</p>
      <Btn small kind="line" onClick={() => navigate('admin/permissions')}>
        {t('Review as admin', 'مراجعة كمسؤول')}
      </Btn>
      <button
        className="biz-text"
        onClick={() =>
          change(b.pending!, pair('Cancelled access request', 'ألغى طلب الانضمام'), (d) => {
            delete d.pending;
          })
        }
      >
        {t('Cancel request', 'إلغاء الطلب')}
      </button>
    </Note>
  );
}
function Join() {
  const { t, ar, b, owner, change, go } = useBusiness();
  const form = useForm('join', { site: '' });
  const id = form.value.site;
  const [error, report] = useState(false);
  return (
    <div className="stack">
      <h2>{t('Join an existing team', 'الانضمام إلى فريق')}</h2>
      {b.membership?.status === 'approved' ? (
        <Pending />
      ) : b.pending ? (
        <>
          <Pending />
          <Btn kind="line" onClick={() => go('setup')}>
            {t('Company setup', 'إعداد الشركة')}
          </Btn>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!storeById(id)) {
              report(true);
              return;
            }
            if (
              change(
                id,
                pair('Requested access · ' + byStore(id, false), 'طلب الانضمام · ' + byStore(id, true)),
                (d) => {
                  delete d.membership;
                  d.pending = id;
                },
              )
            )
              form.clear();
          }}
        >
          {b.membership && <Pending />}
          <Field label={t('Find a company and store', 'اختر شركة وفرعاً')}>
            <select
              value={id}
              onChange={(e) => {
                form.patch({ site: e.target.value });
                report(false);
              }}
            >
              <option value="">{t('Choose a team', 'اختر فريقاً')}</option>
              {stores.map((s) => (
                <option value={s.id} key={s.id}>
                  {byStore(s.id, ar)}
                </option>
              ))}
            </select>
          </Field>
          {error && <Note tone="red">{t('Choose a team first.', 'اختر فريقاً أولاً.')}</Note>}
          <p>
            {t(
              'An administrator would review this request. Nothing leaves the preview.',
              'يراجع المسؤول طلب الانضمام. لا يُرسَل أي شيء خارج المعاينة.',
            )}
          </p>
          <div className="biz-scope">
            <I name="lock" />
            <div>
              <small>{owner}</small>
              <strong>{byStore(id, ar) || t('Access required', 'صلاحية مطلوبة')}</strong>
            </div>
          </div>
          <Btn type="submit">{t('Request team access', 'طلب صلاحية الفريق')}</Btn>
        </form>
      )}
    </div>
  );
}
type SetupForm = { company: string; store: string; owner: string; brand: string; billParent: boolean };
function CreateSite() {
  const { b, owner, t, ar, change, go } = useBusiness();
  const add = !!b.company;
  const form = useForm<SetupForm>(add ? 'new-site-' + b.sites.length : 'company', {
    company: b.company ?? '',
    owner: '',
    brand: '',
    store: '',
    billParent: false,
  });
  const { value: v, patch } = form;
  const [error, report] = useState('');
  const root = b.company || clean(v.company);
  const hiring = clean(v.owner) || root;
  const bill = v.billParent ? root : hiring;
  const sample = branches.find((s) => !b.sites.some((x) => x.store === named(s, ar)));
  function save() {
    const store = clean(v.store);
    if (!root || !store) {
      report(t('Enter a company and a store to continue.', 'أدخل اسم الشركة والفرع للمتابعة.'));
      return;
    }
    if (
      b.sites.some(
        (s) =>
          s.owner.toLowerCase() === hiring.toLowerCase() && s.store.toLowerCase() === store.toLowerCase(),
      )
    ) {
      report(t('This company already has that store.', 'هذا الفرع مسجّل بالفعل لدى الشركة.'));
      return;
    }
    const site = {
      id: 'S-' + (b.sites.length + 1),
      store,
      owner: hiring,
      brand: clean(v.brand) || hiring,
      billTo: bill,
    };
    const label = where(site);
    if (
      change(site.id, pair('Created site · ' + label, 'أنشأ الفرع · ' + label), (d) => {
        d.company = root;
        d.sites.push(site);
      })
    ) {
      form.clear();
      go('hire', 'new-' + site.id);
    }
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="between">
        <h2>{add ? t('Add a store', 'إضافة فرع') : t('Create company', 'إنشاء شركة')}</h2>
        {sample && (
          <Btn
            small
            kind="quiet"
            icon="plus"
            onClick={() => {
              const parent = add ? b.company! : groupName(ar) + t(' · My copy', ' · نسختي');
              patch({
                company: parent,
                owner: named(companyById(sample.companyId)!, ar).split(' (')[0],
                brand: brand(sample, ar),
                store: named(sample, ar),
                billParent: false,
              });
              report('');
            }}
          >
            {t('Use example', 'استخدم المثال')}
          </Btn>
        )}
      </div>
      {!add && (
        <Field label={t('Company or group name', 'اسم الشركة أو المجموعة')}>
          <input
            value={v.company}
            maxLength={80}
            autoComplete="off"
            onChange={(e) => patch({ company: e.target.value })}
          />
        </Field>
      )}
      <Field
        label={
          add
            ? t('Store or work site', 'الفرع أو موقع العمل')
            : t('First store or work site', 'الفرع الأول أو موقع العمل')
        }
      >
        <input maxLength={80} value={v.store} onChange={(e) => patch({ store: e.target.value })} />
      </Field>
      <div className="biz-grid">
        <Field label={t('Subsidiary hiring workers', 'الشركة التابعة المُوظِّفة')}>
          <input
            list="biz-company-names"
            value={v.owner}
            placeholder={root || t('Same as parent', 'الشركة الأم')}
            maxLength={80}
            onChange={(e) => patch({ owner: e.target.value })}
          />
        </Field>
        <datalist id="biz-company-names">
          {[...new Set(b.sites.map((s) => s.owner))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
        <Field label={t('Store brand', 'العلامة التجارية')}>
          <input
            value={v.brand}
            maxLength={80}
            placeholder={hiring || t('Company name', 'اسم الشركة')}
            onChange={(e) => patch({ brand: e.target.value })}
          />
        </Field>
      </div>
      {root && hiring !== root && (
        <label className="biz-check">
          <input
            type="checkbox"
            checked={v.billParent}
            onChange={(e) => patch({ billParent: e.target.checked })}
          />
          {t('Bill the parent group', 'الفوترة للمجموعة الأم')} · {root}
        </label>
      )}
      <p className="muted small">
        {t(
          'Use fictional details. This local example includes owner and hiring grants.',
          'استخدم تفاصيل خيالية. يشمل المثال المحلي صلاحيتي الملكية والتوظيف.',
        )}
      </p>
      {root && v.store.trim() && (
        <div className="biz-scope">
          <I name="building" />
          <div>
            <small>
              {owner} · {root}
            </small>
            <strong>
              {hiring} · {v.store}
            </strong>
            <small>
              {t('Bill to', 'جهة الفوترة')} · {bill}
            </small>
          </div>
        </div>
      )}
      {error && <Note tone="red">{error}</Note>}
      <div className="between">
        <DraftHint form={form} />
        <Btn type="submit" icon="arrow-right">
          {add
            ? t('Add store and hire', 'إضافة الفرع والتوظيف')
            : t('Create company and hire', 'إنشاء الشركة والتوظيف')}
        </Btn>
      </div>
    </form>
  );
}
function Setup() {
  const { b, t, go, screen, detail } = useBusiness();
  const join = detail === 'join';
  const adding = detail === 'add' || !b.company;
  return (
    <div className="biz-grid biz-split">
      <section className="biz-paper stack">
        {!b.company && (
          <div className="biz-tabs">
            <button aria-pressed={!join} onClick={() => go('setup')}>
              {t('Create company', 'إنشاء شركة')}
            </button>
            <button aria-pressed={join} onClick={() => go('setup', 'join')}>
              {t('Join a team', 'انضم إلى فريق')}
            </button>
          </div>
        )}
        {join ? (
          <Join />
        ) : adding ? (
          <CreateSite />
        ) : (
          <>
            <div className="between">
              <h2>{t('Companies and stores', 'الشركات والفروع')}</h2>
              <Btn icon="plus" small onClick={() => go('setup', 'add')}>
                {t('Add subsidiary or store', 'أضف شركة تابعة أو فرعاً')}
              </Btn>
            </div>
            {b.sites.map((s) => (
              <article className="biz-branch" key={s.id}>
                <div className="between">
                  <h3>{s.store}</h3>
                  <Btn small kind="line" onClick={() => go('hire', 'new-' + s.id)}>
                    {t('Hire here', 'وظّف هنا')}
                  </Btn>
                </div>
                <KeyValue label={t('Parent', 'المجموعة الأم')} value={b.company} />
                <KeyValue label={t('Employer', 'جهة التوظيف')} value={s.owner} />
                <KeyValue label={t('Brand', 'العلامة التجارية')} value={s.brand} />
                <KeyValue label={t('Bill to', 'جهة الفوترة')} value={s.billTo} />
              </article>
            ))}
            <Btn kind="line" onClick={() => go('setup', 'join')}>
              {t('Join another team', 'انضم إلى فريق آخر')}
            </Btn>
          </>
        )}
      </section>
      <section className="stack">
        {!join && <Pending />}
        {!b.company && (
          <div className="biz-path">
            <h2>{t('Your first hire', 'أول عملية توظيف')}</h2>
            {[
              pair('Set up your company', 'أنشئ شركتك'),
              pair('Draft a staffing request', 'اكتب طلب التوظيف'),
              pair('Review with recruiting', 'راجع الطلب مع فريق التوظيف'),
            ].map(([en, ar], i) => (
              <div key={en}>
                <span>{i + 1}</span>
                {t(en, ar)}
              </div>
            ))}
            {screen !== 'setup' && (
              <p>
                {t(
                  'Store access is needed before drafting for a company.',
                  'تحتاج إلى صلاحية الفرع قبل إعداد طلب التوظيف.',
                )}
              </p>
            )}
          </div>
        )}
        <Examples />
      </section>
    </div>
  );
}

function status(s: Request['status'], t: T) {
  return s === 'accepted'
    ? t('Ready to match', 'جاهز للترشيح')
    : s === 'returned'
      ? t('Changes requested', 'طُلب تعديل')
      : s === 'submitted'
        ? t('With recruiting', 'لدى فريق التوظيف')
        : t('Draft', 'مسودة');
}
function RequestFacts({ row, site }: { row: Brief; site: Site }) {
  const { t, ar } = useBusiness();
  return (
    <div className="biz-facts tight">
      <h2>{row.title}</h2>
      <KeyValue label={t('Brand', 'العلامة')} value={site.brand} />
      <KeyValue label={t('Employer', 'جهة التوظيف')} value={site.owner} />
      <KeyValue label={t('Bill to', 'جهة الفوترة')} value={site.billTo} />
      <KeyValue label={t('Workers', 'العاملون')} value={row.seats} />
      <KeyValue
        label={t('Proposed hourly pay', 'الأجر المقترح للساعة')}
        value={<bdi>{money(Math.round(Number(row.pay) * 1000))}</bdi>}
      />
      <KeyValue label={t('Period', 'الفترة')} value={when(row.start, ar) + ' – ' + when(row.end, ar)} />
      <KeyValue label={t('Shift', 'الوردية')} value={row.shift} />
    </div>
  );
}
function Denied() {
  const { t, help } = useBusiness();
  return (
    <div className="biz-paper tight">
      <h2>{t('Record unavailable', 'السجل غير متاح')}</h2>
      <p>{t('Check your organization and permissions.', 'تأكد من الشركة والصلاحيات.')}</p>
      <Btn kind="line" onClick={help}>
        {t('Get help with this', 'اطلب المساعدة')}
      </Btn>
    </div>
  );
}
function Editor({ row, siteId }: { row?: Request; siteId: string }) {
  const { b, ar, t, change, go } = useBusiness();
  const key = row ? row.id + '-' + row.version : 'new-' + siteId;
  const sample = workRequests[0],
    wage = payTerms.find((p) => p.requestId === sample.id)!;
  const form = useForm<Brief>(
    key,
    row ?? {
      site: siteId,
      title: '',
      seats: '',
      pay: '',
      start: sample.startDate,
      end: sample.endDate,
      shift: '',
    },
  );
  const { value: v, patch } = form;
  const [error, report] = useState('');
  const site = b.sites.find((s) => s.id === v.site);
  if (!site) return <Denied />;
  const rate = digits(v.pay),
    seats = digits(v.seats);
  function commit() {
    const term = clean(v.title);
    const warning = !term
      ? t('Add a job title.', 'أدخل المسمى الوظيفي.')
      : !/^\d+$/.test(seats) || !Number.isSafeInteger(+seats) || +seats < 1
        ? t('Enter a positive whole worker count.', 'أدخل عدداً صحيحاً موجباً للعاملين.')
        : !/^\d+(\.\d{1,3})?$/.test(rate) || !Number.isSafeInteger(Math.round(+rate * 1000)) || +rate <= 0
          ? t(
              'Enter positive KWD pay with up to three decimals.',
              'أدخل أجراً موجباً بالدينار حتى ثلاث خانات عشرية.',
            )
          : !v.start || !v.end || v.start > v.end || !clean(v.shift)
            ? t('Check the dates and describe the shift.', 'راجع التواريخ واكتب تفاصيل الوردية.')
            : '';
    if (warning) {
      report(warning);
      return;
    }
    const id = row?.id ?? 'H-' + (b.requests.length + 1);
    const next: Request = {
      ...v,
      title: term,
      seats: String(+seats),
      pay: (+rate).toFixed(3),
      shift: clean(v.shift),
      id,
      version: (row?.version ?? 0) + 1,
      status: 'draft',
      feedback: row?.feedback ?? '',
    };
    if (
      change(
        id,
        pair(
          'Staffing draft · ' + term + ' · ' + where(site!),
          'مسودة توظيف · ' + term + ' · ' + where(site!),
        ),
        (d) => {
          if (row) d.requests[d.requests.findIndex((r) => r.id === id)] = next;
          else d.requests.unshift(next);
        },
      )
    ) {
      form.clear();
      go('hire', id);
    }
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <div className="between">
        <h2>{row ? t('Edit draft', 'تعديل المسودة') : t('New staffing request', 'طلب توظيف جديد')}</h2>
        <Btn
          small
          kind="quiet"
          icon="plus"
          onClick={() => {
            patch({
              title: demoTitle(ar),
              seats: String(sample.headcount),
              pay: wage.candidateRateKwd,
              start: sample.startDate,
              end: sample.endDate,
              shift: t('Evenings · Weekends', 'مساءً · نهاية الأسبوع'),
            });
            report('');
          }}
        >
          {t('Use example', 'استخدم المثال')}
        </Btn>
      </div>
      {row?.feedback && <Note tone="amber">{row.feedback}</Note>}
      <Sites value={v.site} select={(id) => patch({ site: id })} />
      <Field label={t('Job title', 'المسمى الوظيفي')}>
        <input value={v.title} maxLength={90} onChange={(e) => patch({ title: e.target.value })} />
      </Field>
      <div className="biz-grid">
        <Field label={t('Workers needed', 'عدد العاملين')}>
          <input inputMode="numeric" value={v.seats} onChange={(e) => patch({ seats: e.target.value })} />
        </Field>
        <Field label={t('Hourly pay · KWD', 'أجر الساعة · د.ك.')}>
          <input inputMode="decimal" value={v.pay} onChange={(e) => patch({ pay: e.target.value })} />
        </Field>
        <Field label={t('Start date', 'البداية')}>
          <input type="date" value={v.start} onChange={(e) => patch({ start: e.target.value })} />
        </Field>
        <Field label={t('End date', 'النهاية')}>
          <input type="date" value={v.end} onChange={(e) => patch({ end: e.target.value })} />
        </Field>
      </div>
      <Field label={t('Shift and requirements', 'الوردية والمتطلبات')}>
        <input maxLength={250} value={v.shift} onChange={(e) => patch({ shift: e.target.value })} />
      </Field>
      <Scope site={site} />
      {error && <Note tone="red">{error}</Note>}
      <div className="between">
        <DraftHint form={form} />
        <Btn icon="file-check" type="submit">
          {t('Save staffing draft', 'حفظ مسودة التوظيف')}
        </Btn>
      </div>
    </form>
  );
}
function RequestDetail({ row }: { row: Request }) {
  const { b, t, ar, change, staff, navigate, roles, request, data, go } = useBusiness();
  const note = useForm('intake-' + row.id + '-' + row.version, { reason: '' });
  const [error, report] = useState(false);
  const site = b.sites.find((s) => s.id === row.site)!;
  const label = where(site);
  function move(status: Request['status']) {
    if (
      staff
        ? row.status !== 'submitted' || status === 'submitted'
        : row.status !== 'draft' || status !== 'submitted'
    )
      return;
    const feedback = clean(note.value.reason);
    if (status === 'returned' && !feedback) {
      report(true);
      return;
    }
    const action =
      status === 'returned'
        ? pair('Asked for changes', 'طلب تعديلات')
        : status === 'accepted'
          ? pair('Ready to match', 'جاهز للترشيح')
          : pair('Submitted for review', 'أرسل للمراجعة');
    const detail = ' · ' + row.id + ' · ' + label;
    if (
      change(row.id, pair(action[0] + detail, action[1] + detail), (d) => {
        const r = d.requests.find((x) => x.id === row.id)!;
        r.status = status;
        r.feedback = status === 'returned' ? feedback : '';
      })
    ) {
      note.clear();
      report(false);
    }
  }
  return (
    <div className="stack">
      <div className="between">
        <strong>
          <bdi>
            {row.id} · v{row.version}
          </bdi>
        </strong>
        <Chip tone={row.status === 'accepted' ? 'green' : row.status === 'returned' ? 'amber' : 'blue'}>
          {status(row.status, t)}
        </Chip>
      </div>
      {row.feedback && <Note tone="amber">{row.feedback}</Note>}
      <RequestFacts row={row} site={site} />
      <Scope site={site} />
      {staff && row.status === 'submitted' ? (
        <>
          <Field label={t('If returning, what needs to change?', 'عند الإرجاع، ما التعديل المطلوب؟')}>
            <input
              value={note.value.reason}
              maxLength={180}
              onChange={(e) => {
                note.patch({ reason: e.target.value });
                report(false);
              }}
            />
          </Field>
          {error && <Note tone="red">{t('Explain what needs to change.', 'وضح التعديل المطلوب.')}</Note>}
          <div className="row">
            <Btn kind="line" onClick={() => move('returned')}>
              {t('Return for changes', 'إعادة للتعديل')}
            </Btn>
            <Btn onClick={() => move('accepted')}>{t('Mark ready for matching', 'جاهز للترشيح')}</Btn>
          </div>
        </>
      ) : !staff && (row.status === 'draft' || row.status === 'returned') ? (
        <div className="row">
          <Btn kind="line" onClick={() => go('hire', 'edit-' + row.id)}>
            {t('Edit draft', 'تعديل المسودة')}
          </Btn>
          {row.status === 'draft' && (
            <Btn icon="arrow-right" onClick={() => move('submitted')}>
              {t('Submit to recruiting', 'إرسال لفريق التوظيف')}
            </Btn>
          )}
        </div>
      ) : staff ? (
        <Btn kind="line" onClick={() => navigate('employer/hire/' + row.id)}>
          {t('See employer record', 'عرض سجل صاحب العمل')}
        </Btn>
      ) : (
        <Btn
          kind="line"
          onClick={() =>
            roles.includes('staff') ? navigate('staff/intake/' + row.id) : request('staff/intake/' + row.id)
          }
        >
          {t('Open recruiting review', 'فتح مراجعة التوظيف')}
        </Btn>
      )}
      {staff && row.status === 'accepted' && (
        <Note tone="amber">
          {t(
            'Matching is on hold. The People queue belongs to a separate demo company.',
            'الترشيح معلّق. قائمة الأشخاص تخص شركة تجريبية منفصلة.',
          )}
        </Note>
      )}
      <p className="muted small">
        {t(
          'Local review only. No public listing or message. Matching to a custom company still needs approved terms.',
          'مراجعة محلية فقط. لا إعلان عام ولا رسالة. الترشيح لشركة جديدة يحتاج إلى شروط معتمدة.',
        )}
      </p>
      <details className="biz-audit">
        <summary>{t('Request history', 'سجل الطلب')}</summary>
        {data.events
          .filter((e) => e.subject === row.id)
          .map((e) => (
            <p key={e.id}>
              <bdi>{e.id}</bdi> · {e.message[ar ? 1 : 0]}
            </p>
          ))}
      </details>
    </div>
  );
}
function Hiring() {
  const { t, b, staff, detail, go } = useBusiness();
  const [q, setQ] = useState('');
  const rows = b.requests.filter((r) => !staff || r.status !== 'draft');
  const edit = !staff && detail.startsWith('edit-');
  const id = edit ? detail.slice(5) : detail;
  const r = rows.find((x) => x.id === id);
  const selected = detail.startsWith('new-') ? detail.slice(4) : b.sites.at(-1)?.id;
  const fresh = !staff && (!detail || detail === 'new' || detail.startsWith('new-'));
  const filtered = rows.filter((x) =>
    [x.id, x.title, where(b.sites.find((s) => s.id === x.site)!)]
      .join(' ')
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const current = detail ? r : staff ? filtered[0] : undefined;
  return (
    <div className={'biz-grid biz-split biz-hiring ' + (detail ? 'biz-detail' : '')}>
      <section className="biz-paper stack">
        {detail && (
          <button className="biz-text biz-close" onClick={() => go(staff ? 'intake' : 'hire')}>
            <I name="arrow-left" size={15} />
            {t('All requests', 'جميع الطلبات')}
          </button>
        )}
        {fresh && selected && b.sites.some((s) => s.id === selected) ? (
          <Editor key={'new-' + selected} siteId={selected} />
        ) : current ? (
          edit ? (
            current.status === 'draft' || current.status === 'returned' ? (
              <Editor key={current.id + '-' + current.version} row={current} siteId={current.site} />
            ) : (
              <Denied />
            )
          ) : (
            <RequestDetail key={current.id} row={current} />
          )
        ) : detail ? (
          <Denied />
        ) : (
          <div className="tight">
            <h2>{t('No submissions here', 'لا طلبات هنا')}</h2>
            <p>
              {t('Only requests submitted for review appear here.', 'تظهر هنا الطلبات المرسلة للمراجعة فقط.')}
            </p>
          </div>
        )}
      </section>
      <div className="stack">
        <div className="biz-paper">
          <div className="between">
            <h2>{staff ? t('Intake', 'الوارد') : t('Staffing requests', 'طلبات التوظيف')}</h2>
            {staff ? (
              <Chip>{rows.length}</Chip>
            ) : (
              <Btn small kind="line" icon="plus" onClick={() => go('hire', 'new')}>
                {t('New request', 'طلب جديد')}
              </Btn>
            )}
          </div>
          {rows.length > 0 && (
            <input
              className="biz-search"
              type="search"
              aria-label={t('Search requests', 'بحث في الطلبات')}
              placeholder={t('Search title or store', 'ابحث بالمسمى أو الفرع')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          )}
          {!rows.length && !staff && (
            <p className="biz-empty">
              {t(
                'Saved drafts appear here. You choose when to share them with recruiting.',
                'تظهر المسودات المحفوظة هنا. أنت تحدد متى تشاركها مع فريق التوظيف.',
              )}
            </p>
          )}
          {filtered.map((row) => (
            <LinkRow
              title={row.title}
              active={current?.id === row.id}
              key={row.id}
              icon="briefcase-business"
              caption={
                row.id + ' · ' + status(row.status, t) + ' · ' + b.sites.find((s) => s.id === row.site)!.store
              }
              click={() => go(staff ? 'intake' : 'hire', row.id)}
            />
          ))}
          {!filtered.length && rows.length > 0 && (
            <p className="biz-empty">{t('No matches', 'لا توجد نتائج')}</p>
          )}
        </div>
        {!staff && <Examples />}
      </div>
    </div>
  );
}

function GrantView({ g }: { g: Grant }) {
  const { b, t, ar, owner, data, change, close } = useBusiness();
  const home = b.sites.find((s) => s.id === g.site)!;
  const [site, set] = useState(g.site);
  const granted = g.state === 'active' && site === g.site;
  const files = b.files.filter((f) => f.site === site && f.versions.at(-1)?.visible);
  const label = g.person + ' · ' + where(home);
  const changeState = (state: Grant['state']) => {
    const approve = state === 'active';
    if (approve ? g.state !== 'pending' : g.state === 'revoked') return;
    change(
      g.id,
      approve
        ? pair('Granted store file access · ' + label, 'منح صلاحية ملفات الفرع · ' + label)
        : pair('Revoked store access · ' + label, 'ألغى وصول الفرع · ' + label),
      (d) => {
        d.grants.find((x) => x.id === g.id)!.state = state;
      },
    );
  };
  return (
    <Modal title={g.person} close={close}>
      <Scope site={home} />
      <KeyValue label={t('Invitation from', 'بدعوة من')} value={owner} />
      <KeyValue
        label={t('Permission', 'الصلاحية')}
        value={t('Read shared store files', 'قراءة ملفات الفرع المشتركة')}
      />
      <p>
        {t(
          'Local simulation. No hours, pay, hiring or private records.',
          'محاكاة محلية. لا تشمل الدوام أو الأجور أو التوظيف أو السجلات الخاصة.',
        )}
      </p>
      {g.state === 'pending' && (
        <Btn onClick={() => changeState('active')}>
          {t('Simulate team member accepting', 'محاكاة قبول العضو للدعوة')}
        </Btn>
      )}
      {g.state !== 'revoked' ? (
        <Btn kind="line" icon="lock" onClick={() => changeState('revoked')}>
          {g.state === 'active' ? t('Revoke access', 'سحب الصلاحية') : t('Cancel invitation', 'إلغاء الدعوة')}
        </Btn>
      ) : (
        <Note tone="amber">{t('Access revoked', 'سُحبت الصلاحية')}</Note>
      )}
      <h3>{t('Check member access', 'تحقق من صلاحية العضو')}</h3>
      <Sites value={site} select={set} />
      {!granted ? (
        <Note tone="amber">
          {t(
            'Access denied. No files are available in this scope.',
            'رُفض الوصول. لا ملفات متاحة ضمن هذه الصلاحية.',
          )}
        </Note>
      ) : files.length ? (
        files.map((f) => (
          <article className="biz-file" key={f.id}>
            <h3>
              {f.title} · v{f.versions.length}
            </h3>
            <p>{f.versions.at(-1)?.text}</p>
          </article>
        ))
      ) : (
        <Note>
          {t('Store access active. No shared files here yet.', 'الصلاحية سارية. لم تتم مشاركة أي ملف بعد.')}
        </Note>
      )}
      <div className="tight">
        <h3>{t('Access history', 'سجل الصلاحيات')}</h3>
        {data.events
          .filter((e) => e.subject === g.id)
          .map((e) => (
            <small key={e.id}>{e.message[ar ? 1 : 0]}</small>
          ))}
      </div>
    </Modal>
  );
}
function Team() {
  const { t, ar, b, owner, change, go, detail } = useBusiness();
  const { value: v, patch, clear } = useForm('grant', { site: b.sites[0].id, person: '' });
  const [error, report] = useState('');
  const target = b.sites.find((s) => s.id === v.site);
  const grant = b.grants.find((g) => g.id === detail);
  function invite() {
    const person = clean(v.person);
    const warn =
      !person || !target
        ? t('Choose a store and enter a fictional name.', 'اختر الفرع وأدخل اسماً خيالياً.')
        : b.grants.some(
              (g) =>
                g.state !== 'revoked' && g.person.toLowerCase() === person.toLowerCase() && g.site === v.site,
            )
          ? t('This invitation is already on file.', 'الدعوة مسجّلة بالفعل.')
          : '';
    report(warn);
    if (warn || !target) return;
    const id = 'G-' + (b.grants.length + 1);
    const label = person + ' · ' + where(target);
    if (
      change(id, pair('Prepared store invitation · ' + label, 'أعدّ دعوة للفرع · ' + label), (d) => {
        d.grants.push({ id, site: v.site, person, state: 'pending' });
      })
    ) {
      patch({ person: '' });
      clear();
      go('team', id);
    }
  }
  return (
    <div className="biz-grid biz-split">
      <section className="biz-paper">
        <h2>{t('People and access', 'الفريق والصلاحيات')}</h2>
        <div className="biz-owner">
          <I name="shield" />
          <div>
            <strong>{owner}</strong>
            <small>{t('Workspace owner · Hiring access', 'مالك المساحة · صلاحية التوظيف')}</small>
          </div>
        </div>
        {b.grants.map((g) => (
          <LinkRow
            key={g.id}
            icon="user"
            title={g.person}
            caption={b.sites.find((s) => s.id === g.site)!.store}
            click={() => go('team', g.id)}
            end={
              <Chip tone={g.state === 'active' ? 'green' : g.state === 'pending' ? 'amber' : 'gray'}>
                {g.state === 'active'
                  ? t('Active', 'نشط')
                  : g.state === 'pending'
                    ? t('Invited', 'مدعو')
                    : t('Revoked', 'ملغى')}
              </Chip>
            }
          />
        ))}
      </section>
      <form
        className="biz-paper stack"
        onSubmit={(e) => {
          e.preventDefault();
          invite();
        }}
      >
        <div className="between">
          <h2>{t('Invite a teammate', 'دعوة عضو')}</h2>
          <Btn
            kind="quiet"
            small
            onClick={() =>
              patch({
                person: named(
                  candidates.find(
                    (c) => named(c, ar) !== owner && !b.grants.some((g) => g.person === named(c, ar)),
                  ) ?? candidates[0],
                  ar,
                ),
              })
            }
          >
            {t('Use example', 'استخدم المثال')}
          </Btn>
        </div>
        <Field label={t('Fictional name', 'اسم خيالي')}>
          <input maxLength={64} value={v.person} onChange={(e) => patch({ person: e.target.value })} />
        </Field>
        <Sites value={v.site} select={(site) => patch({ site })} />
        <p>
          {t(
            'They can read files explicitly shared with this store once they accept. Nothing is sent.',
            'يمكن للعضو قراءة الملفات المشتركة مع هذا الفرع بعد قبول الدعوة. لا تُرسل رسائل فعلية.',
          )}
        </p>
        {target && <Scope site={target} />}
        {error && <Note tone="red">{error}</Note>}
        <Btn icon="user-check" type="submit">
          {t('Create local invitation', 'إنشاء دعوة محلية')}
        </Btn>
      </form>
      {grant ? <GrantView g={grant} /> : detail ? <Denied /> : null}
    </div>
  );
}
function WriteFile({ file }: { file?: RecordFile }) {
  const { b, go, change, t, close } = useBusiness();
  const latest = file?.versions.at(-1);
  const form = useForm(file ? file.id + '-' + file.versions.length : 'new-file', {
    site: file?.site ?? b.sites[0].id,
    title: file?.title ?? '',
    text: latest?.text ?? '',
    visible: !!latest?.visible,
  });
  const { value: v, patch } = form;
  const [error, report] = useState('');
  const target = b.sites.find((s) => s.id === v.site);
  const num = (file?.versions.length ?? 0) + 1;
  function save() {
    const title = clean(v.title);
    const text = v.text.trim();
    if (!title || !text || !target) {
      report(t('Enter a title and a note.', 'أدخل عنواناً وملاحظة.'));
      return;
    }
    if (latest && text === latest.text && v.visible === latest.visible) {
      report(t('Change the note or visibility first.', 'عدّل الملاحظة أو صلاحية رؤيتها أولاً.'));
      return;
    }
    const id = file?.id ?? 'F-' + (b.files.length + 1);
    const desc = title + ' · v' + num + ' · ' + where(target);
    if (
      change(id, pair('Saved file · ' + desc, 'حفظ الملف · ' + desc), (d) => {
        const version = { text, visible: v.visible };
        if (file) d.files.find((x) => x.id === id)!.versions.push(version);
        else d.files.unshift({ id, title, site: v.site, versions: [version] });
      })
    ) {
      form.clear();
      go('files', id);
    }
  }
  return (
    <Modal title={file ? t('New version', 'إصدار جديد') : t('Add a file', 'إضافة ملف')} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {!file && <Sites value={v.site} select={(site) => patch({ site })} />}
        <Field label={t('Title', 'العنوان')}>
          <input
            maxLength={90}
            value={v.title}
            readOnly={!!file}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Field>
        <Field label={t('Fictional text only · no uploads', 'نص خيالي فقط · دون تحميل ملفات')}>
          <textarea maxLength={1800} value={v.text} onChange={(e) => patch({ text: e.target.value })} />
        </Field>
        <label className="biz-check">
          <input type="checkbox" checked={v.visible} onChange={(e) => patch({ visible: e.target.checked })} />
          {t('Share this version with active store members', 'شارك هذا الإصدار مع أعضاء الفرع النشطين')}
        </label>
        {target && <Scope site={target} />}
        {error && <Note tone="red">{error}</Note>}
        <div className="between">
          <DraftHint form={form} />
          <Btn type="submit">
            {t('Save version', 'حفظ الإصدار')} · {num}
          </Btn>
        </div>
      </form>
    </Modal>
  );
}
function Files() {
  const { b, t, go, detail, close } = useBusiness();
  const [q, set] = useState('');
  const edit = detail.startsWith('edit-');
  const file = b.files.find((f) => f.id === (edit ? detail.slice(5) : detail));
  const filtered = b.files.filter((f) =>
    [f.title, ...f.versions.map((x) => x.text), where(b.sites.find((s) => s.id === f.site)!)]
      .join(' ')
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const visibility = (v: Edition) =>
    v.visible ? t('Store team', 'فريق الفرع') : t('Owner only', 'المالك فقط');
  return (
    <section className="biz-paper stack">
      <div className="between">
        <div>
          <h2>{t('Store files', 'ملفات الفرع')}</h2>
          <p className="muted">
            {t(
              'Only the latest shared version is visible to active members.',
              'يرى الأعضاء النشطون أحدث إصدار فقط إذا تمت مشاركته.',
            )}
          </p>
        </div>
        <Btn icon="plus" onClick={() => go('files', 'new')}>
          {t('Add a file', 'إضافة ملف')}
        </Btn>
      </div>
      <input
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
        aria-label={t('Search files', 'ابحث في الملفات')}
        placeholder={t('Find a file, store or phrase', 'ابحث عن ملف أو فرع أو عبارة')}
      />
      {!filtered.length && (
        <p className="muted">
          {q
            ? t('No matches', 'لا نتائج')
            : t(
                'Add store notes or handover instructions. Previous versions stay available here.',
                'أضف ملاحظات الفرع أو إرشادات تسليم العمل. تبقى الإصدارات السابقة متاحة هنا.',
              )}
        </p>
      )}
      <div>
        {filtered.map((f) => (
          <LinkRow
            icon="file-check"
            key={f.id}
            title={f.title}
            caption={where(b.sites.find((s) => s.id === f.site)!) + ' · v' + f.versions.length}
            end={<Chip>{visibility(f.versions.at(-1)!)}</Chip>}
            click={() => go('files', f.id)}
          />
        ))}
      </div>
      {detail === 'new' || (file && edit) ? (
        <WriteFile key={detail} file={file} />
      ) : file ? (
        <Modal title={file.title} close={close}>
          <Scope site={b.sites.find((s) => s.id === file.site)!} />
          <Btn kind="line" icon="pen-line" onClick={() => go('files', 'edit-' + file.id)}>
            {t('New version', 'إصدار جديد')}
          </Btn>
          {file.versions
            .slice()
            .reverse()
            .map((v, i) => (
              <article className="biz-file" key={i}>
                <div className="between">
                  <strong>v{file.versions.length - i}</strong>
                  <Chip>{i ? t('Archived · owner only', 'مؤرشف · للمالك فقط') : visibility(v)}</Chip>
                </div>
                <p>{v.text}</p>
              </article>
            ))}
        </Modal>
      ) : detail ? (
        <Denied />
      ) : null}
    </section>
  );
}
export function Business() {
  const { t, b, staff, own, screen, detail } = useBusiness();
  if (!own && !staff) return <Denied />;
  return (
    <div className="biz-root stack">
      <Intro
        title={
          staff ? t('Recruiting inbox', 'طلبات التوظيف') : (b.company ?? t('Start hiring', 'ابدأ التوظيف'))
        }
        desc={
          staff
            ? t(
                'Review submitted requests and return missing details to the store.',
                'راجع الطلبات المرسلة وأعدها إلى الفرع لاستكمال التفاصيل.',
              )
            : b.company
              ? t('Local workspace · Owner and recruiting access', 'مساحة محلية · صلاحية المالك والتوظيف')
              : screen === 'team' || screen === 'files'
                ? t(
                    'Create a company to manage its team and files. Joining another team requires a separate grant.',
                    'أنشئ شركة لإدارة فريقها وملفاتها. الانضمام إلى فريق آخر يتطلب صلاحية منفصلة.',
                  )
                : t(
                    'Create a workspace or request access to an existing team.',
                    'أنشئ مساحة عمل أو اطلب الانضمام إلى فريق.',
                  )
        }
      />
      {staff ? (
        <Hiring />
      ) : screen === 'setup' || !b.company ? (
        <Setup key={detail} />
      ) : screen === 'team' ? (
        <Team />
      ) : screen === 'files' ? (
        <Files />
      ) : (
        <Hiring />
      )}
    </div>
  );
}
