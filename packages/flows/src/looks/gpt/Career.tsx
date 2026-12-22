import { useState } from 'react';
import { useSpace, useScratch, type Profile as Fields } from './space';
import { named, seed, useHub, when } from './hub';
import { Btn, Field, KeyValue, Chip, Note, Card, I } from './ui';
import { SupportForm } from './ToolsNext';
import { JobRoute, Company } from './Job';
import { jobInfo, Mark, shiftName } from './JobModel';
import { focusPerson as me, focusInvitation } from './period';
import { DocumentReview } from './DocumentReview';
import { OwnHours } from './PeriodView';
import { workRequests, stores, type Availability, type WorkRequest } from '../../data/mockData';
import { normalize, optionLabel } from './filters';
import { describe } from './routesNext';

export function Sign({ target }: { target?: string }) {
  const { t, screen, data } = useHub(),
    { navigate, auth, create, intent, setIntent, signed } = useSpace();
  const has = !!data.journey?.created,
    expired = screen === 'expired',
    recover = screen === 'recover';
  const [ready, link] = useState(false);
  const to = target || intent || 'worker/home';
  const login = has || screen === 'login';
  const next = to.startsWith('employer/')
    ? t('Continue to Hire', 'متابعة التوظيف')
    : to.startsWith('worker/discover')
      ? t('Return to job', 'العودة للوظيفة')
      : t('Return to your workspace', 'العودة إلى مساحتك');
  const go = (p: string) => {
    setIntent(to);
    navigate(p);
  };
  if (signed && !expired)
    return (
      <div className="nx-focus stack">
        <h1>{t('Signed in', 'تم تسجيل الدخول')}</h1>
        <Btn onClick={() => navigate(to)}>{next}</Btn>
      </div>
    );
  return (
    <div className="nx-focus stack">
      <div className="nx-over">
        <I name="shield" />
        {t('Local demo · one account', 'تجربة محلية · حساب واحد')}
      </div>
      <h1>
        {expired
          ? t('This link expired', 'انتهت صلاحية الرابط')
          : recover
            ? t('Recover access', 'استعادة الوصول')
            : login
              ? t('Sign in', 'تسجيل الدخول')
              : t('Create your account', 'أنشئ حسابك')}
      </h1>
      {expired ? (
        <>
          <Note tone="amber">
            {t(
              'This link grants no access. Use the account menu to reopen a valid invitation.',
              'لا يمنح الرابط أي صلاحيات. افتح دعوة صالحة من قائمة الحساب.',
            )}
          </Note>
          <Btn onClick={() => go(signed ? 'worker/access' : has ? 'login' : 'signup')}>
            {t('Continue safely', 'متابعة آمنة')}
          </Btn>
        </>
      ) : recover ? (
        <>
          <p>
            {t(
              'This browser simulates a recovery link. No message leaves the preview.',
              'يحاكي المتصفح رابط الاستعادة دون إرسال رسائل.',
            )}
          </p>
          {!has ? (
            <Note>{t('No local account found.', 'لا يوجد حساب محلي.')}</Note>
          ) : !ready ? (
            <Btn onClick={() => link(true)}>{t('Prepare demo link', 'إعداد رابط تجريبي')}</Btn>
          ) : (
            <Btn onClick={() => auth(to)}>{t('Use recovery link', 'استخدام رابط الاستعادة')}</Btn>
          )}
          <button className="nx-link" onClick={() => go('expired')}>
            {t('Try expired link', 'تجربة رابط منتهي')}
          </button>
        </>
      ) : (
        <>
          <p>
            {login
              ? t(
                  'Use the fictional account saved on this browser. No password or contact details.',
                  'استخدم الحساب التجريبي المحفوظ هنا. لا حاجة لكلمة مرور أو بيانات اتصال.',
                )
              : t(
                  'Start with a blank profile. Use this account for your own work, hiring or both.',
                  'ابدأ بملف فارغ. يمكنك العمل والتوظيف من الحساب نفسه.',
                )}
          </p>
          {has ? (
            <Btn onClick={() => auth(to)}>
              {t('Sign in to demo', 'دخول الحساب التجريبي')}
              <I name="arrow-right" />
            </Btn>
          ) : screen === 'login' ? (
            <>
              <Note>{t('No saved account on this browser.', 'لا يوجد حساب محفوظ في هذا المتصفح.')}</Note>
              <Btn onClick={() => go('signup')}>{t('Create account', 'إنشاء حساب')}</Btn>
            </>
          ) : (
            <Btn onClick={() => create(to)}>
              {t('Create demo account', 'إنشاء حساب تجريبي')}
              <I name="arrow-right" />
            </Btn>
          )}
          {(target || intent) && <small>{next}</small>}
          {login ? (
            <button className="nx-link" onClick={() => go('recover')}>
              {t('Recover access', 'استعادة الوصول')}
            </button>
          ) : (
            <button className="nx-link" onClick={() => go('login')}>
              {t('Already have an account? Sign in', 'لديك حساب؟ تسجيل الدخول')}
            </button>
          )}
        </>
      )}
      <button
        className="nx-text"
        onClick={() => {
          setIntent('');
          navigate('worker/discover');
        }}
      >
        {t('Continue as guest', 'المتابعة كزائر')}
      </button>
    </div>
  );
}

const empty: Fields = { name: '', area: '', education: '', skill: '', experience: '', availability: [] };
const shifts: Availability[] = ['Mornings', 'Afternoons', 'Evenings', 'Weekends', 'Full time'];
export function Profile() {
  const { data, t, ar, save, notify, detail } = useHub(),
    { profile, navigate } = useSpace();
  const [v, set, clear] = useScratch(data, 'profile', profile || empty);
  const changed = JSON.stringify(v) !== JSON.stringify(profile || empty);
  const valid = !!v.name.trim() && !!v.area.trim() && !!v.availability.length;
  const sample = () =>
    set({
      name: named(me, ar),
      area: ar ? me.homeAreaAr : me.homeArea,
      education: ar ? 'الكلية الأسترالية في الكويت' : me.university,
      skill: me.skills.map((s) => optionLabel(s, ar)).join(ar ? '، ' : ', '),
      experience: me.experience.map((s) => optionLabel(s, ar)).join(ar ? '، ' : ', '),
      availability: me.availability,
    });
  const fields = [
    ['name', t('Display name', 'الاسم المعروض')],
    ['area', t('Home area', 'منطقة السكن')],
    ['education', t('Education', 'الدراسة')],
    ['skill', t('Skills', 'المهارات')],
    ['experience', t('Experience', 'الخبرات')],
  ] as const;
  return (
    <div className="nx-flow">
      <div className="between">
        <h1>{t('My profile', 'ملفي')}</h1>
        <Chip tone={changed ? 'amber' : profile ? 'green' : 'gray'}>
          {changed
            ? t('Unsaved · draft kept', 'مسودة غير محفوظة')
            : profile
              ? t('Saved', 'محفوظ')
              : t('New account', 'حساب جديد')}
        </Chip>
      </div>
      <div className="nx-split personal">
        <form
          className="nx-list stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              valid &&
              changed &&
              save(
                ['Profile updated', 'تحديث الملف'],
                (d) => {
                  d.journey!.profile = v;
                },
                me.id,
              )
            ) {
              clear();
              notify(t('Profile saved', 'حُفظ الملف'));
              if (detail && data.requests.some((r) => r.id === detail)) {
                if (history.state?.nextFrom?.startsWith('worker/discover/' + detail)) history.back();
                else navigate('worker/discover/' + detail, true);
              }
            }
          }}
        >
          <div className="between">
            <b>{t('Fictional details only', 'بيانات تجريبية فقط')}</b>
            <Btn small kind="line" onClick={sample}>
              {t('Use sample', 'بيانات تجريبية')}
            </Btn>
          </div>
          <div className="grid2">
            {fields.map(([k, label], i) => (
              <Field key={k} label={label + (i < 2 ? ' *' : '')}>
                <input
                  autoComplete="off"
                  placeholder={i === 0 ? t('Sample name', 'اسم تجريبي') : undefined}
                  maxLength={100}
                  value={v[k]}
                  onChange={(e) => set({ ...v, [k]: e.target.value })}
                  required={i < 2}
                />
              </Field>
            ))}
          </div>
          <b>{t('Availability', 'التفرغ')} *</b>
          <div className="row">
            {shifts.map((s) => (
              <button
                key={s}
                type="button"
                className="nx-flag"
                aria-pressed={v.availability.includes(s)}
                onClick={() =>
                  set({
                    ...v,
                    availability: v.availability.includes(s)
                      ? v.availability.filter((x) => x !== s)
                      : [...v.availability, s],
                  })
                }
              >
                {shiftName(s, t)}
              </button>
            ))}
          </div>
          {!valid && (
            <small className="muted">
              {t('Add a name, area and at least one time.', 'أضف الاسم والمنطقة ووقتًا واحدًا على الأقل.')}
            </small>
          )}
          <div className="row">
            <Btn type="submit" disabled={!valid || !changed}>
              {detail ? t('Save and return to job', 'حفظ والعودة للوظيفة') : t('Save profile', 'حفظ الملف')}
            </Btn>
            {changed && (
              <Btn
                kind="quiet"
                onClick={() => {
                  set(profile || empty);
                  clear();
                }}
              >
                {t('Discard edits', 'تجاهل التعديلات')}
              </Btn>
            )}
          </div>
        </form>
        <div className="stack">
          <div className="nx-list">
            <h3>{t('Saved profile', 'الملف المحفوظ')}</h3>
            {profile ? (
              <>
                <h2>{profile.name}</h2>
                <p>
                  {profile.area} · {profile.availability.map((s) => shiftName(s, t)).join(' · ')}
                </p>
                <p className="muted">
                  {[profile.education, profile.skill, profile.experience].filter(Boolean).join(' · ')}
                </p>
              </>
            ) : (
              <p className="muted">{t('No details saved yet.', 'لا توجد بيانات محفوظة بعد.')}</p>
            )}
          </div>
          <div className="nx-list">
            <h3>{t('Payroll readiness', 'جاهزية الراتب')}</h3>
            <p>
              {(data.journey?.samples || data.placements.some((p) => p.candidateId === me.id)) && me.bankName
                ? t(
                    'Demo bank on file. Account validation unverified.',
                    'بنك تجريبي مسجل. لم يتم التحقق من الحساب.',
                  )
                : t(
                    'Bank status unknown. Never enter banking details in this demo.',
                    'حالة البنك غير معروفة. لا تدخل بيانات مصرفية في هذه التجربة.',
                  )}
            </p>
          </div>
          <Btn icon="file-check" kind="line" onClick={() => navigate('worker/files')}>
            {t('Documents & verification', 'الوثائق والتحقق')}
          </Btn>
          <Btn icon="compass" kind="line" onClick={() => navigate('worker/discover')}>
            {t('Find jobs', 'البحث عن وظائف')}
          </Btn>
          <Btn icon="mail" kind="line" onClick={() => navigate('worker/access')}>
            {t('Open a sample invitation', 'فتح دعوة تجريبية')}
          </Btn>
        </div>
      </div>
    </div>
  );
}
export function Invitation() {
  const { t, data, ar, save } = useHub(),
    { roles, navigate } = useSpace();
  const existing = data.placements.find(
    (p) => p.requestId === focusInvitation.requestId && p.candidateId === me.id,
  );
  const open = () => {
    if (
      existing ||
      save(
        ['Received demo invitation', 'استلام دعوة تجريبية'],
        (d) => {
          const p = seed().placements.find((x) => x.id === focusInvitation.id)!;
          d.placements.push(p);
          d.current = p.id;
          d.journey!.samples = true;
        },
        focusInvitation.id,
      )
    )
      navigate('worker/discover/' + focusInvitation.requestId);
  };
  return (
    <div className="nx-focus stack">
      <h1>{t('Invitations & access', 'الدعوات والصلاحيات')}</h1>
      <Chip tone="blue">{t('Personal', 'شخصي')}</Chip>
      <h2>{named(stores[0], ar)}</h2>
      <p>
        {t('Try the employee journey as ', 'جرّب مسار العامل باسم ')}
        {named(me, ar)} · <bdi>{me.id}</bdi>
      </p>
      <Note>
        {t(
          'This links an existing fictional work record and its identity status to this local profile. Your display name stays separate from the name on work documents.',
          'يربط هذا ملف عمل تجريبيًا وحالة التحقق بحسابك. الاسم المعروض مستقل عن الاسم في مستندات العمل.',
        )}
      </Note>
      <Btn onClick={open}>
        {existing && existing.stage !== 'invited'
          ? t('View job status', 'عرض حالة الوظيفة')
          : existing
            ? t('Review invitation', 'مراجعة الدعوة')
            : t('Load work invitation', 'تحميل دعوة العمل')}
      </Btn>
      <button className="nx-link" onClick={() => navigate('expired')}>
        {t('Test expired link', 'تجربة رابط منتهي')}
      </button>
      <h3>{t('Demo team access', 'صلاحيات فرق التجربة')}</h3>
      {roles.map((r) => (
        <div className="between" key={r}>
          <span>{describe(r, ar, t)}</span>
          <Btn
            small
            kind="line"
            onClick={() =>
              save(
                ['Left demo workspace', 'مغادرة مساحة تجريبية'],
                (d) => {
                  d.journey!.roles = roles.filter((x) => x !== r);
                  if (d.journey?.assistant?.scope.startsWith(r + '/')) delete d.journey.assistant;
                },
                r,
              )
            }
          >
            {t('Leave', 'مغادرة')}
          </Btn>
        </div>
      ))}
      <Btn kind="line" onClick={() => navigate('employer/setup/join')}>
        {t('Request company access', 'طلب الانضمام لشركة')}
      </Btn>
      <Btn kind="line" onClick={() => navigate('run')}>
        {t('Run operations', 'إدارة العمليات')}
      </Btn>
    </div>
  );
}

export function JobList({ jobs, compact = false }: { jobs: WorkRequest[]; compact?: boolean }) {
  const h = useHub(),
    { t, ar } = h,
    { signed, navigate } = useSpace();
  return (
    <div className="nx-jobs">
      {jobs.map((r) => {
        const j = jobInfo(r, h);
        return (
          <div key={r.id} className="nx-job">
            <button
              data-item={r.id}
              onClick={() => navigate((signed ? 'worker/discover/' : 'guest/') + r.id)}
            >
              <Mark r={r} />
              <span>
                <strong>{j.title}</strong>
                <small>
                  {j.store}
                  {!compact && ' · ' + when(r.startDate, ar) + ' · ' + j.window}
                </small>
              </span>
              <span>
                <bdi>{j.pay}</bdi>
                {!compact && (
                  <small>{signed ? j.status : j.closed ? t('Closed', 'مغلقة') : t('Open', 'مفتوحة')}</small>
                )}
              </span>
              <I name="chevron-right" size={15} />
            </button>
            {!compact && signed && (
              <button
                aria-pressed={j.marked}
                onClick={j.toggle}
                aria-label={t('Save job ', 'حفظ الوظيفة ') + r.id}
              >
                <I name={j.marked ? 'bookmark-check' : 'bookmark'} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Jobs() {
  const h = useHub(),
    { data, t, detail } = h,
    { signed, navigate } = useSpace();
  const [{ q, filter }, update] = useScratch(data, signed ? 'my-jobs' : 'open-jobs', {
    filter: 'open',
    q: '',
  });
  const set = (v: string) => update({ filter: v, q }),
    query = (v: string) => update({ filter, q: v });
  const jobs = (signed ? data.requests : workRequests).filter((r) => {
    const j = jobInfo(r, h);
    return (
      (filter === 'saved'
        ? j.marked
        : filter === 'closed'
          ? j.closed
          : filter === 'mine'
            ? j.invited || j.applied
            : !j.closed) && j.search.includes(normalize(q))
    );
  });
  jobs.sort((a, b) => Number(jobInfo(b, h).invited) - Number(jobInfo(a, h).invited));
  const first = jobs.slice(0, 2).map((j) => j.id);
  return (
    <div className="nx-flow">
      <div className="between">
        <h1>{t('Find jobs', 'البحث عن وظائف')}</h1>
        {signed ? (
          <Btn
            kind="line"
            icon="columns-2"
            disabled={jobs.length < 2}
            onClick={() => h.open('compare~' + first.join('~'))}
          >
            {t('Compare jobs', 'مقارنة الوظائف')}
          </Btn>
        ) : (
          <Btn onClick={() => navigate('signup')}>{t('Create account', 'إنشاء حساب')}</Btn>
        )}
      </div>
      <div className="nx-list stack">
        <input
          type="search"
          data-search=""
          aria-label={t('Search jobs', 'بحث عن وظيفة')}
          placeholder={t('Role, location or company', 'وظيفة أو منطقة أو شركة')}
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <div className="row">
          {[
            ['open', t('Open', 'مفتوحة')],
            ['closed', t('Closed', 'مغلقة')],
            ...(signed
              ? [
                  ['mine', t('My applications & invites', 'طلباتي ودعواتي')],
                  ['saved', t('Saved', 'محفوظة')],
                ]
              : []),
          ].map(([k, label]) => (
            <button key={k} className="nx-flag" aria-pressed={filter === k} onClick={() => set(k)}>
              {label}
            </button>
          ))}
        </div>
        {jobs.length ? (
          <JobList jobs={jobs} />
        ) : (
          <Note>{t('No jobs match this view.', 'لا توجد وظائف مطابقة.')}</Note>
        )}
      </div>
      {signed && (
        <button className="nx-link" onClick={() => navigate('worker/access')}>
          {t('Open a sample invitation', 'فتح دعوة تجريبية')}
        </button>
      )}
      {signed && detail && <JobRoute />}
    </div>
  );
}

export function PublicJob() {
  const h = useHub(),
    { t, ar, detail } = h,
    { signed, navigate, setIntent } = useSpace();
  const [company, show] = useState(false);
  const r = workRequests.find((j) => j.id === detail);
  if (!r)
    return (
      <div className="nx-focus">
        <Note>{t('Job unavailable', 'الوظيفة غير متاحة')}</Note>
        <Btn onClick={() => navigate('worker/discover')}>{t('Find jobs', 'البحث عن وظائف')}</Btn>
      </div>
    );
  const j = jobInfo(r, {
      ...h,
      data: { ...h.data, placements: [], applications: [], jobWindows: undefined },
    }),
    path = 'worker/discover/' + r.id;
  return (
    <div className="nx-focus stack">
      <div className="between">
        <Mark r={r} />
        <Chip>
          {t('Public job', 'وظيفة عامة')} · {r.id}
        </Chip>
      </div>
      <h1>{j.title}</h1>
      <button className="nx-link" onClick={() => show(true)}>
        {t('Company & stores', 'الشركة والفروع')}
      </button>
      {company && (
        <Company
          r={r}
          info={j}
          back={() => show(false)}
          guestOpen={(id) => {
            show(false);
            navigate('guest/' + id);
          }}
        />
      )}
      <div>
        <h3>{j.label}</h3>
        <p>
          {j.store} · {j.location}
        </p>
      </div>
      <h2>{j.pay}</h2>
      <KeyValue label={t('Dates', 'الفترة')} value={when(r.startDate, ar) + ' – ' + when(r.endDate, ar)} />
      <KeyValue label={j.shifts} value={j.window} />
      {j.example && <small>{t('Example shift', 'وردية توضيحية')}</small>}
      <p>{j.deadline}</p>
      <h3>{t('Duties', 'المهام')}</h3>
      <p>{j.duty}</p>
      <h3>{t('Requirements', 'المتطلبات')}</h3>
      <p>{j.skill}</p>
      {!j.closed ? (
        <Btn
          onClick={() => {
            if (signed) navigate(path);
            else {
              setIntent(path);
              navigate(h.data.journey?.created ? 'login' : 'signup');
            }
          }}
        >
          {signed ? t('Open job', 'عرض الوظيفة') : t('Continue to apply', 'المتابعة للتقديم')}
        </Btn>
      ) : (
        <Chip>{t('Closed', 'مغلقة')}</Chip>
      )}
      <Btn kind="quiet" onClick={h.close}>
        {t('Back', 'رجوع')}
      </Btn>
    </div>
  );
}
export function Personal() {
  const { ar, t, data, screen, person, primary, go, save, request } = useHub();
  const { navigate } = useSpace();
  const clock = data.journey?.clock;
  if (screen === 'files')
    return (
      <div className="nx-flow">
        <div className="between">
          <h1>{t('My documents', 'مستنداتي')}</h1>
          <Btn kind="line" onClick={() => go('history')}>
            {t('Certificates', 'الشهادات')}
          </Btn>
        </div>
        <div className="nx-split">
          <Card title={t('Personal verification', 'التحقق الشخصي')}>
            <Note>
              {t('Simulation only. Never enter real documents.', 'تجربة فقط. لا ترفع أي مستندات حقيقية.')}
            </Note>
            <DocumentReview candidateId={person.id} />
          </Card>
          <div className="stack">
            <Card title={t('Private files', 'ملفات خاصة')} className="stack">
              {(['resume', 'record'] as const).map((k, i) => (
                <div key={k} className="between">
                  <strong>{i ? t('Education record', 'شهادة دراسية') : t('Résumé', 'السيرة الذاتية')}</strong>
                  {data.journey?.[k] ? (
                    <Chip tone="green">{t('On file', 'محفوظ')}</Chip>
                  ) : (
                    <Btn
                      small
                      kind="line"
                      onClick={() =>
                        save(
                          ['Demo document added', 'إضافة مستند تجريبي'],
                          (d) => {
                            d.journey![k] = true;
                          },
                          person.id,
                        )
                      }
                    >
                      {t('Add sample', 'إضافة نموذج')}
                    </Btn>
                  )}
                </div>
              ))}
            </Card>
            <Btn kind="line" onClick={() => go('help')}>
              {t('Ask for review', 'طلب مراجعة')}
            </Btn>
          </div>
        </div>
      </div>
    );
  if (screen === 'help') return <SupportForm />;
  if (screen === 'clock') {
    const ready = primary.stage === 'confirmed' && data.placements.some((p) => p.id === primary.id);
    return (
      <div className="nx-focus stack">
        <h1>{t('Time clock', 'الحضور')}</h1>
        {!ready ? (
          <Note>
            {t('You need a confirmed placement to start a shift.', 'يلزم تعيين مؤكد لبدء الوردية.')}
          </Note>
        ) : (
          <>
            <h2>
              {named(
                stores.find((s) => s.id === request.storeId)!,
                ar,
              )}
            </h2>
            <p>
              {t(
                'Demo shift · synthetic location and times. No device location is used.',
                'وردية تجريبية بوقت وموقع تجريبيين. لا يتم الوصول إلى موقع الجهاز.',
              )}
            </p>
            <strong>
              {when(request.startDate, ar)} ·{' '}
              {clock?.id === primary.id
                ? clock.start + ' – ' + (clock.end || t('Working', 'جارٍ العمل'))
                : '16:00'}
            </strong>
            {clock?.id !== primary.id ? (
              <Btn
                onClick={() =>
                  save(
                    ['Started a demo shift', 'بدء وردية تجريبية'],
                    (d) => {
                      d.journey!.clock = { id: primary.id, start: '16:00' };
                    },
                    primary.id,
                  )
                }
              >
                {t('Clock in', 'تسجيل الحضور')}
              </Btn>
            ) : (
              <>
                {!clock.end ? (
                  <Btn
                    onClick={() =>
                      save(
                        ['Stopped a demo shift', 'إنهاء وردية تجريبية'],
                        (d) => {
                          d.journey!.clock!.end = '22:00';
                        },
                        primary.id,
                      )
                    }
                  >
                    {t('Clock out at 22:00', 'تسجيل الخروج 22:00')}
                  </Btn>
                ) : (
                  <Btn
                    onClick={() => {
                      if (
                        save(
                          ['Submitted 6 h from clock', 'تقديم 6 ساعات من الحضور'],
                          (d) => {
                            const p = d.placements.find((x) => x.id === primary.id)!;
                            p.hours = p.firstHours = 6;
                            p.stage = 'submitted';
                            p.shiftDate = request.startDate;
                            delete d.journey!.clock;
                          },
                          primary.id,
                        )
                      )
                        go('shifts', primary.id);
                    }}
                  >
                    {t('Submit 6 hours', 'تقديم 6 ساعات')}
                  </Btn>
                )}
                <Btn
                  kind="line"
                  onClick={() =>
                    save(
                      ['Discarded clock entry', 'تجاهل سجل الحضور'],
                      (d) => {
                        delete d.journey!.clock;
                      },
                      primary.id,
                    )
                  }
                >
                  {t('Discard entry', 'تجاهل السجل')}
                </Btn>
              </>
            )}
          </>
        )}
        <Btn kind="line" onClick={() => navigate('worker/shifts')}>
          {t('Open shifts', 'فتح الورديات')}
        </Btn>
      </div>
    );
  }
  return (
    <div className="nx-flow">
      <h1>{screen === 'pay' ? t('My pay', 'أجري') : t('Shifts', 'الورديات')}</h1>
      <OwnHours />
      {!data.ledger?.cells['A-001'] && (
        <Note>
          {t(
            'No confirmed work yet. Start with a job or open a sample invitation.',
            'لا يوجد عمل مؤكد بعد. ابدأ بوظيفة أو افتح دعوة تجريبية.',
          )}
        </Note>
      )}
      <div className="row">
        <Btn onClick={() => go('discover')}>{t('Find jobs', 'البحث عن وظائف')}</Btn>
        <Btn kind="line" onClick={() => go('access')}>
          {t('Invitations', 'الدعوات')}
        </Btn>
      </div>
    </div>
  );
}
