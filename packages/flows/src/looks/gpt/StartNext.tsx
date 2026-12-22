import { jobInfo, Mark } from './JobModel';
import { Bay } from './Bay';
import { labels, named, roleLabels, useHub, type Role } from './hub';
import { Btn, I, Chip, Note } from './ui';
import { workRequests } from '../../data/mockData';
import { describe, offices, canVisit } from './routesNext';
import { useSpace, useScratch } from './space';
import { focusPerson, allocations } from './period';
import { JobList } from './Career';
export { Sign, Personal, Profile, PublicJob, Jobs, Invitation } from './Career';

export function Jump({
  to,
  icon,
  title,
  desc,
  badge,
  tone = '',
  action,
}: {
  to: string;
  icon: string;
  title: string;
  desc?: string;
  badge?: string;
  tone?: string;
  action?: () => void;
}) {
  const { navigate } = useSpace();
  return (
    <button
      type="button"
      className={'nx-jump ' + tone}
      data-item={to}
      onClick={action || (() => navigate(to))}
    >
      <span className="nx-symbol">
        <I name={icon} size={20} />
      </span>
      <span>
        <strong>{title}</strong>
        {desc && <small>{desc}</small>}
      </span>
      {badge && <bdi>{badge}</bdi>}
      <I name="chevron-right" size={16} />
    </button>
  );
}
export function Today({ map }: { map: boolean }) {
  const h = useHub(),
    { data, t, ar, screen } = h,
    { signed, profile, navigate, roles } = useSpace();
  const guest = !signed;
  const awaiting = roles.includes('employer')
    ? data.placements.filter(
        (p) =>
          ['submitted', 'corrected'].includes(p.stage) &&
          data.requests.some((r) => r.id === p.requestId && r.companyId === workRequests[0].companyId),
      )
    : [];
  const currentIssue = data.resolution?.disputes?.['A-001'];
  const ownMoves = data.resolution?.moves?.filter(
    (m) =>
      m.status === 'accepted' &&
      allocations.some((a) => a.id === m.assignment && a.personId === focusPerson.id),
  );
  const start = screen === 'welcome';
  const p =
      data.placements.find((v) => v.candidateId === focusPerson.id && v.id === data.current) ||
      data.placements.find((v) => v.candidateId === focusPerson.id),
    r = p && data.requests.find((q) => q.id === p.requestId);
  const count = data.applications.filter((q) => q.candidateId === focusPerson.id).length;
  const offer = r && jobInfo(r, h);
  const [branch, choose] = useScratch(data, 'branch', 0);
  const routes = [
    {
      title: t('My work', 'عملي'),
      icon: 'user',
      ways: [
        ['worker/account', t('Profile & verification', 'الملف والتحقق')],
        ['worker/discover', t('Open jobs', 'وظائف متاحة')],
        ['worker/invites', t('Applications & interviews', 'الطلبات والمقابلات')],
        ['worker/shifts', t('Shift record', 'سجل الوردية')],
        ['worker/pay', t('My pay', 'أجري')],
        ['worker/history', t('Certificates', 'الشهادات')],
      ],
    },
    {
      title: t('Hire', 'توظيف'),
      icon: 'building',
      ways: [
        ['employer/setup', t('Company & stores', 'الشركة والفروع')],
        ['employer/team', t('Team access', 'صلاحيات الفريق')],
        ['employer/hire/new', t('Hiring request', 'طلب توظيف')],
        ['staff/intake', t('Recruiter review', 'مراجعة التوظيف')],
        ['employer/shortlist', t('Shortlist', 'القائمة المختصرة')],
        ['employer/hours', t('Review hours', 'مراجعة الدوام')],
      ],
    },
    {
      title: t('Run operations', 'إدارة العمليات'),
      icon: 'layers',
      ways: [
        ['staff/people/' + focusPerson.id, named(focusPerson, ar)],
        ['group/company/ST-01', t('Salmiya store', 'فرع السالمية')],
        ['staff/period/A-001', t('Assignment A-001', 'التعيين A-001')],
        ['staff/exceptions/A-001', t('Review dispute', 'مراجعة الاعتراض')],
        ['worker/pay', t('Worker pay', 'أجر العامل')],
        ['finance/period', t('Company bill', 'فاتورة الشركة')],
      ],
    },
  ];
  const chooser = (
    <div className="nx-choices" aria-label={t('Organize work', 'تنظيم العمل')}>
      <button aria-pressed={!map} onClick={() => navigate(guest ? 'welcome' : 'worker/home')}>
        <I name="list" size={15} />
        {t('Today', 'اليوم')}
      </button>
      <button aria-pressed={map} onClick={() => navigate('map')}>
        <I name="layers" size={15} />
        {t('Connections', 'الروابط')}
      </button>
    </div>
  );
  if (map)
    return (
      <div className="nx-flow">
        <div className="between">
          <h1>{t('Connections', 'الروابط')}</h1>
          {chooser}
        </div>
        <p className="muted">
          {t(
            'Pick a starting point and follow the records it connects to. A lock means you need access.',
            'اختر نقطة بداية لتتبّع السجلات المرتبطة بها. القفل يعني أن الوصول مطلوب.',
          )}
        </p>
        <div className="nx-map">
          <div className="nx-root">
            <I name="user" size={26} />
            {profile?.name || t('You', 'أنت')}
          </div>
          <div className="nx-stems">
            {routes.map((route, i) => (
              <button key={i} aria-pressed={branch === i} onClick={() => choose(i)}>
                <I name={route.icon} />
                {route.title}
              </button>
            ))}
          </div>
          <div className="nx-edges">
            {routes[branch].ways.map(([path, title], i) => {
              const [a, b] = path.split('/');
              const locked = path !== 'worker/discover' && (!signed || !canVisit(a as Role, b, data));
              return (
                <button key={path} data-item={path} onClick={() => navigate(path)}>
                  <bdi>0{i + 1}</bdi>
                  {title}
                  <I name={locked ? 'lock' : 'arrow-up-right'} />
                </button>
              );
            })}
          </div>
        </div>
        <div className="between">
          <button className="nx-link" onClick={() => navigate(guest ? 'welcome' : 'worker/home')}>
            {t('Back to Today', 'العودة إلى اليوم')}
          </button>
          <a className="nx-link" href="#/gpt/home">
            {t('Compare previous design', 'مقارنة التصميم السابق')}
          </a>
        </div>
      </div>
    );
  if (start || guest)
    return (
      <div className="nx-flow">
        <div className="nx-scene">
          <Bay />
          <div className="nx-scene-copy">
            <div className="nx-over">
              <span />
              {t('Kuwait · Local preview', 'الكويت · معاينة محلية')}
            </div>
            <h1>
              {t('Welcome to StudentHub', 'أهلًا بك في ستيودنت هب')}
              <em>.</em>
            </h1>
            <p>{t('One account for your work and the people you hire.', 'حساب واحد لعملك ولفريقك.')}</p>
            <div className="row">
              <Btn
                onClick={() => navigate(signed ? 'worker/home' : data.journey?.created ? 'login' : 'signup')}
              >
                {signed
                  ? t('Go to my work', 'الانتقال إلى عملي')
                  : data.journey?.created
                    ? t('Sign in', 'تسجيل الدخول')
                    : t('Create account', 'إنشاء حساب')}
                <I name="arrow-right" />
              </Btn>
              <button className="nx-text" onClick={() => navigate('worker/discover')}>
                {t('Browse jobs', 'تصفّح الوظائف')}
              </button>
            </div>
          </div>
        </div>
        <div className="between nx-intro">
          <h2>{t('Where would you like to start?', 'من أين تودّ البدء؟')}</h2>
          {chooser}
        </div>
        <div className="nx-split">
          <div className="nx-list">
            <Jump
              to="worker/home"
              icon="user"
              title={t('My work', 'عملي')}
              desc={t('Build a profile, apply and track your pay', 'ملفك وطلباتك وأجرك')}
            />
            <Jump
              to="employer/hire"
              icon="briefcase-business"
              tone="sea"
              title={t('Hire', 'توظيف')}
              desc={t('Set up a company or join an existing team', 'أنشئ شركة أو انضم إلى فريق')}
            />
            <Jump
              to="run"
              icon="layers"
              tone="apricot"
              title={t('Run operations', 'إدارة العمليات')}
              desc={t('Recruit, review hours and prepare payroll', 'التوظيف ومراجعة الدوام وإعداد الرواتب')}
            />
          </div>
          <div className="nx-list nx-board">
            <div className="between">
              <h3>{t('Open jobs', 'وظائف متاحة')}</h3>
              <button className="nx-link" onClick={() => navigate('worker/discover')}>
                {t('View all', 'عرض الكل')} <I name="arrow-right" size={15} />
              </button>
            </div>
            <JobList
              jobs={workRequests.filter((q) => q.status !== 'Closed' && q.filled < q.headcount).slice(0, 3)}
              compact
            />
          </div>
        </div>
        <div className="nx-fine">
          <span>
            {t('Fictional data only · Saved in this browser', 'بيانات تجريبية فقط · محفوظة في هذا المتصفح')}
          </span>
          <a href="#/gpt/home">{t('Compare previous design', 'مقارنة التصميم السابق')}</a>
        </div>
      </div>
    );
  return (
    <div className="nx-flow">
      <div className="between">
        <h1>
          {profile ? t('Hello, ', 'أهلًا، ') + profile.name.split(' ')[0] : t('My work', 'عملي')}
          <em>.</em>
        </h1>
        {chooser}
      </div>
      <div className="nx-split personal">
        <div className="nx-list">
          <div className="between">
            <h2>{t('Up next', 'الخطوة التالية')}</h2>
            <Chip tone="blue">{t('Personal', 'شخصي')}</Chip>
          </div>
          {!profile && (
            <Jump
              to="worker/account"
              icon="user"
              title={t('Set up my profile', 'إعداد ملفي')}
              desc={t('Add your skills, education and availability', 'أضف مهاراتك ودراستك وأوقاتك المتاحة')}
            />
          )}
          {p && r && offer ? (
            <div className="nx-offer">
              <div className="row">
                <Mark r={r} />
                <div>
                  <b>{offer.label}</b>
                  <p className="muted">{offer.store}</p>
                </div>
              </div>
              <div>
                <Chip tone="blue">{t(...labels[p.stage])}</Chip>
                <h2>{offer.title}</h2>
                <bdi>{offer.pay}</bdi>
              </div>
              <p>{offer.next}</p>
              <div className="row">
                <Btn
                  onClick={() =>
                    navigate(p.stage === 'invited' ? 'worker/discover/' + r.id : 'worker/invites/' + p.id)
                  }
                >
                  {p.stage === 'invited'
                    ? t('Review invitation', 'مراجعة الدعوة')
                    : t('Open placement', 'عرض التعيين')}
                  <I name="arrow-right" />
                </Btn>
                <Btn kind="line" onClick={() => navigate('worker/discover/' + r.id)}>
                  {t('Job details', 'تفاصيل الوظيفة')}
                </Btn>
              </div>
            </div>
          ) : (
            <>
              <Jump
                to="worker/discover"
                icon="compass"
                title={t('Find jobs', 'البحث عن وظائف')}
                desc={t('Compare pay, location and shifts', 'قارن الأجر والموقع والورديات')}
              />
              <Jump
                to="worker/access"
                icon="mail"
                tone="apricot"
                title={t('Open a sample invitation', 'فتح دعوة تجريبية')}
                desc={t('Follow a placement at Dana Coffee', 'تتبّع تعيينًا لدى قهوة دانة')}
              />
            </>
          )}
          <Jump
            to="worker/invites"
            icon="mail"
            title={t('Applications & interviews', 'طلبات التوظيف والمقابلات')}
            badge={String(count)}
          />
          <Jump
            to="worker/pay"
            icon="wallet"
            tone="sea"
            title={t('Hours & pay', 'الساعات والأجر')}
            desc={
              data.ledger?.cells['A-001']
                ? t('January · assignment A-001', 'يناير · تعيين A-001')
                : t('Pay status and corrections', 'حالة الأجر والتصحيحات')
            }
          />
          {!!ownMoves?.length && (
            <Jump
              to="worker/transfers"
              icon="arrow-right"
              title={t('My scheduled transfers', 'تنقلاتي المجدولة')}
              badge={String(ownMoves.length)}
            />
          )}
          <Jump
            to="worker/history"
            icon="file-check"
            title={t('Work history & certificates', 'سجل العمل والشهادات')}
          />
        </div>
        <div className="tight">
          <div className="nx-list">
            <div className="between">
              <h3>{t('Profile & files', 'الملف والمستندات')}</h3>
              <button className="nx-link" onClick={() => navigate('worker/account')}>
                {t('Edit profile', 'تعديل الملف')}
              </button>
            </div>
            <Jump
              to="worker/files"
              icon="shield"
              title={t('Verification', 'التحقق')}
              desc={
                h.person.idCardStatus === 'Verified'
                  ? t('Civil ID verified', 'تم التحقق من البطاقة المدنية')
                  : h.person.idCardStatus === 'Pending review'
                    ? t('Civil ID under review', 'البطاقة المدنية قيد المراجعة')
                    : data.journey?.samples
                      ? t('Review documents and identity', 'مراجعة المستندات والهوية')
                      : t('Add a demo document', 'إضافة مستند تجريبي')
              }
            />
            <Jump
              to="worker/access"
              icon="user-check"
              title={t('Invitations & access', 'الدعوات والصلاحيات')}
            />
          </div>
          <div className="nx-list">
            <h3>{t('Team work', 'عمل الفريق')}</h3>
            <Jump
              to="employer/hire"
              icon="building"
              tone="sea"
              title={data.business?.company || t('Start hiring', 'ابدأ التوظيف')}
              desc={t('Company setup, team and drafts', 'إعداد الشركة والفريق والمسودات')}
            />
            {awaiting.map((p) => {
              const r = data.requests.find((r) => r.id === p.requestId)!;
              const job = jobInfo(r, h);
              return (
                <Jump
                  key={p.id}
                  to={'employer/hours/' + p.id}
                  icon="clock"
                  title={t('Approve or dispute hours', 'اعتماد الساعات أو الاعتراض')}
                  desc={job.label + ' · ' + job.store + ' · ' + p.id}
                  badge={p.hours + ' ' + t('h', 'س')}
                />
              );
            })}
            {roles.includes('staff') && (
              <Jump
                to="staff/exceptions/A-001"
                icon="triangle-alert"
                tone="apricot"
                title={
                  currentIssue?.outcome
                    ? t('Review resolved hours', 'عرض التسوية')
                    : currentIssue
                      ? t('Review disputed hours', 'مراجعة الساعات المتنازع عليها')
                      : t('January hours review', 'مراجعة ساعات يناير')
                }
                desc={t('Staff · Dana Coffee · Salmiya', 'الموظفون · قهوة دانة · السالمية')}
              />
            )}
            <Jump to="run" icon="layers" title={t('Run operations', 'إدارة العمليات')} />
          </div>
          <button className="nx-link" onClick={() => navigate('worker/help')}>
            {t('Need help? Contact support', 'تحتاج مساعدة؟ تواصل مع الدعم')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Access({ target, valid, leave }: { target: string; valid: boolean; leave?: () => void }) {
  const { data, ar, t } = useHub(),
    { enable, navigate } = useSpace();
  const [r] = target.split('/') as [Role];
  const inactive = r === 'delegate' && !data.delegate;
  if (!valid || inactive || r === 'worker')
    return (
      <div className="nx-focus stack">
        <h2>{inactive ? t('Store access revoked', 'أُلغيت صلاحية الفرع') : t('Unavailable', 'غير متاح')}</h2>
        <Note tone="red">
          {t(
            'This link is outside your access. No record changed.',
            'الرابط خارج نطاق صلاحيتك. لم يتغير أي سجل.',
          )}
        </Note>
        <Btn onClick={() => navigate('worker/home')}>{t('Back to my work', 'العودة إلى عملي')}</Btn>
      </div>
    );
  return (
    <div className="nx-focus stack">
      <div className="nx-over">
        <I name="lock" />
        {t('No access · demo invitation', 'لا توجد صلاحية · دعوة تجريبية')}
      </div>
      <h2>{describe(r, ar, t)}</h2>
      <p>
        {t(
          'Your own company and profile grant no access here. You can open a separate fictional team invitation to explore this work.',
          'حسابك وشركتك لا يمنحانك هذه الصلاحية. يمكنك فتح دعوة فريق تجريبي لتجربة هذا العمل.',
        )}
      </p>
      <Note>
        {r === 'delegate'
          ? t(
              'Salmiya only. No company billing or salary changes.',
              'السالمية فقط. لا فواتير أو تعديلات رواتب.',
            )
          : t('Training workspace · ', 'مساحة تدريب · ') + t(...roleLabels[r])}
      </Note>
      <Btn onClick={() => enable(target)}>
        {t('Accept demo invite', 'قبول الدعوة التجريبية')} · {t(...roleLabels[r])}
      </Btn>
      <Btn
        kind="quiet"
        onClick={leave || (() => (history.state?.nextFrom ? history.back() : navigate('worker/home')))}
      >
        {t('Leave without joining', 'العودة دون الانضمام')}
      </Btn>
    </div>
  );
}
export function Run() {
  const { data, ar, t } = useHub(),
    { navigate, signed, roles } = useSpace();
  const stack: [string, string, string, string][] = [
    [
      'staff/exceptions/A-001',
      t('Resolve disputed hours', 'تسوية ساعات متنازع عليها'),
      t('Salmiya · compare pay and invoice effects', 'السالمية · قارن أثر التصحيح على الأجر والفاتورة'),
      'triangle-alert',
    ],
    [
      'staff/period',
      t('Enter January hours', 'إدخال ساعات يناير'),
      t('225 assignments · 224 workers', '225 تعيينًا · 224 عاملًا'),
      'file-spreadsheet',
    ],
    [
      'group/company',
      t('Explore the employer group', 'استكشاف مجموعة الشركات'),
      t('Subsidiaries, rates, stores and files', 'الشركات والأسعار والفروع والملفات'),
      'building',
    ],
    [
      'staff/people',
      t('Find and assign people', 'البحث عن المرشحين وتعيينهم'),
      t('Recruiting · 28 filters', 'التوظيف · 28 عامل تصفية'),
      'users',
    ],
    [
      'finance/salary',
      t('Prepare payroll', 'إعداد الرواتب'),
      t('Review salary inputs and holds', 'مراجعة المدخلات والمبالغ المعلقة'),
      'wallet',
    ],
    [
      'staff/letters',
      t('Issue a certificate', 'إصدار شهادة'),
      t('Review source work and editions', 'مراجعة سجل العمل والنسخ'),
      'file-check',
    ],
  ];
  return (
    <div className="nx-flow">
      <div className="between">
        <h1>{t('Run operations', 'إدارة العمليات')}</h1>
        <button className="nx-link" onClick={() => navigate('map')}>
          <I name="layers" />
          {t('Connections', 'الروابط')}
        </button>
      </div>
      <p className="muted">
        {t(
          'Open the work you need. Protected records require an explicit demo invitation.',
          'اختر المهمة. تتطلب السجلات المحمية دعوة تجريبية صريحة.',
        )}
      </p>
      <div className="nx-split">
        <div className="nx-list">
          <h2>{t('Tasks', 'المهام')}</h2>
          {stack.map(([to, title, desc, icon], i) => (
            <Jump
              key={to}
              to={to}
              title={title}
              desc={desc}
              icon={icon}
              tone={i === 0 ? 'apricot' : i % 2 ? 'sea' : ''}
            />
          ))}
        </div>
        <div className="nx-list">
          <h2>{t('Workspaces', 'مساحات العمل')}</h2>
          {offices.map((r, i) => (
            <Jump
              key={r}
              to={r + '/' + ['queue', 'company', 'requests', 'period', 'billing', 'contexts', 'inbox'][i]}
              title={t(...roleLabels[r])}
              icon={['users', 'layers', 'building', 'lock', 'receipt-text', 'shield', 'message'][i]}
              desc={
                r === 'delegate' && !data.delegate ? t('Access revoked', 'وصول ملغى') : describe(r, ar, t)
              }
              badge={signed && roles.includes(r) ? t('Open', 'فتح') : t('Demo', 'تجربة')}
            />
          ))}{' '}
        </div>
      </div>
    </div>
  );
}
