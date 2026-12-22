import { lazy, Suspense, useState, useRef, useEffect, useLayoutEffect, type ReactNode } from 'react';
import { Context, seed, placed, useHub, roleLabels, type Role, type State, type Hub, type T } from './hub';
import { focusPerson, focusInvitation } from './period';
import { withDocumentStatus } from './documentStatus';
import { Btn, I, Modal, Note } from './ui';
import { SpaceContext, ns, read, keep, useSpace } from './space';
import { sections, canVisit, isBusiness, describe, catalog, destinations } from './routesNext';
import { Today, Run, Sign, Access, Profile, Jobs, PublicJob, Invitation, Personal } from './StartNext';
import { Extension } from './Extension';
import { Utilities, Assistance } from './ToolsNext';
import Work from './Work';
import { Operations } from './Operations';
import { Period } from './PeriodView';
import wordmark from './studenthub.svg';
import './next.css';

const CoverageView = lazy(() => import('./CoverageView'));
const People = lazy(() => import('./People'));
const Oversight = lazy(() => import('./Oversight'));
const Finance = lazy(() => import('./Finance'));
const key = ns + 'desk-v1';
const root = '#/gpt/next';
const first = () => location.hash.slice(root.length + 1) || 'welcome';
const stub = seed().placements.find((p) => p.id === focusInvitation.id)!;
const fresh = (): State => {
  const d = seed();
  d.placements = d.placements.filter((p) => p.candidateId !== focusPerson.id);
  d.current = d.placements[0].id;
  d.epoch = 'space-' + crypto.randomUUID();
  d.journey = {};
  return d;
};
function load() {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') || fresh();
  } catch {
    return fresh();
  }
}
type Tool = 'coverage' | 'search' | 'menu' | 'help' | 'reset' | 'workspaces' | '';
type Origin = { top: number; label?: string; node?: HTMLElement | null };
const textOf = (node: HTMLElement) => node.getAttribute('aria-label') || node.innerText?.trim().slice(0, 120);
export default function NextSpace({ lang }: { lang: 'ar' | 'en' }) {
  const [data, update] = useState<State>(load),
    ref = useRef(data);
  const [ar, arabic] = useState((read('lang') || lang) === 'ar'),
    [dark, theme] = useState(read('theme') === 'dark');
  const [path, setPath] = useState(first),
    [tool, open] = useState<Tool>(''),
    [panel, resize] = useState(0);
  const [failure, arm] = useState(false),
    [warning, warn] = useState(''),
    [toast, note] = useState(''),
    [invite, offer] = useState('');
  const [logged, setLogged] = useState(read('session') === data.epoch),
    [intent, intend] = useState(read('intent'));
  const setIntent = (target: string) => {
    intend(target);
    keep('intent', target);
  };
  const desk = useRef<HTMLElement>(null),
    origins = useRef(new Map<string, Origin>()),
    wrap = useRef<HTMLDivElement>(null);
  const [recents, recent] = useState<string[]>(() => read('recent').split('|').filter(Boolean));
  const remember = (p: string) => {
    const a = [p, ...recents.filter((v) => v !== p)].slice(0, 7);
    recent(a);
    keep('recent', a.join('|'));
  };
  const t: T = (a, b) => (ar ? b : a);
  const signed = !!data.journey?.created && logged;
  const [raw, part = '', id = '', extra] = path.split('/');
  const role: Role = Object.hasOwn(sections, raw) ? (raw as Role) : 'worker';
  const page = role === raw ? part : raw;
  const detail = raw === 'guest' ? part : id;
  const own = isBusiness(role, page);
  const pub =
    ['welcome', 'signup', 'login', 'recover', 'guest', 'run', 'expired', 'map'].includes(raw) ||
    path === 'worker/discover';
  const blocked = !pub && !signed;
  const valid = extra === undefined && (pub || (!blocked && role === raw && sections[role].includes(page)));
  const allowed = valid && (pub || canVisit(role, page, data));
  const roles = signed ? data.journey?.roles || [] : [];
  const mine = data.placements.filter((p) => p.candidateId === focusPerson.id);
  const primary =
    mine.find((p) => p.id === detail) ||
    mine.find((p) => placed(p)) ||
    mine.find((p) => p.id === data.current) ||
    mine[0] ||
    stub;
  const profile = signed ? data.journey?.profile : undefined;
  const person = withDocumentStatus(data, focusPerson),
    request = data.requests.find((r) => r.id === primary.requestId)!;
  const screen = page === 'history' ? 'history' : page;
  const level = role === 'worker' ? 'work' : own ? 'hire' : 'ops';
  const label = own ? data.business?.company || t('My business', 'شركتي') : describe(role, ar, t);
  const resetOverlays = () => {
    open('');
    offer('');
    warn('');
    note('');
  };
  const navigate = (next: string, replace = false) => {
    if (!next) next = 'welcome';
    resetOverlays();
    if (path === next) return;
    const node = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!detail || raw === 'guest' || !origins.current.has(path))
      origins.current.set(path, { top: desk.current?.scrollTop || 0, node, label: node ? textOf(node) : '' });
    const sibling = page === 'discover' && !!detail && next.startsWith(raw + '/' + part + '/') && !!part;
    const method = replace || sibling ? 'replaceState' : 'pushState';
    const from = method === 'replaceState' ? history.state?.nextFrom : path;
    history[method]({ nextFrom: from }, '', root + '/' + next);
    setPath(next);
  };
  const close = () => {
    const previous = history.state?.nextFrom as string | undefined;
    // Closing the record dismisses this scope. Browser Back can still retrace a handoff.
    if (
      previous &&
      (raw === 'guest' ||
        previous === role + '/' + page ||
        (previous === 'worker/home' && role === 'worker') ||
        previous === 'welcome' ||
        previous === 'map' ||
        previous === 'run')
    ) {
      history.back();
      return;
    }
    navigate(raw === 'guest' ? 'worker/discover' : role + '/' + page, true);
  };
  const login = () => {
    if (blocked) setIntent(path);
    else if (raw === 'guest' && detail) setIntent('worker/discover/' + detail);
    else if (raw !== 'recover' && raw !== 'signup' && raw !== 'login') setIntent('');
    navigate('login');
  };
  const auth = (target: string) => {
    setLogged(true);
    keep('session', ref.current.epoch!);
    setIntent('');
    navigate(target || 'worker/home', true);
  };
  const signout = () => {
    keep('session', '');
    setLogged(false);
    setIntent('');
    recent([]);
    keep('recent', '');
    arm(false);
    origins.current.clear();
    navigate('login', true);
  };
  function requestAccess(target: string) {
    if (!signed) {
      setIntent(target);
      navigate(data.journey?.created ? 'login' : 'signup');
      return;
    }
    open('');
    offer(target);
  }
  const persist = (d: State) => {
    try {
      const old = JSON.parse(localStorage.getItem(key) || 'null');
      if (old?.revision !== ref.current.revision) {
        warn('stale');
        return false;
      }
      d.revision = crypto.randomUUID();
      const json = JSON.stringify(d);
      localStorage.setItem(key, json);
      if (localStorage.getItem(key) !== json) {
        warn('stale');
        return false;
      }
      ref.current = d;
      update(d);
      return true;
    } catch {
      warn('storage');
      return false;
    }
  };
  function mutate(message: [string, string], recipe: (d: State) => void, subject: string, actor: Role) {
    if (failure) {
      arm(false);
      warn('test');
      return false;
    }
    const d = structuredClone(ref.current);
    recipe(d);
    if (JSON.stringify(d) === JSON.stringify(ref.current)) return false;
    for (const p of d.placements) {
      const prev = ref.current.placements.find((x) => x.id === p.id);
      if (actor === 'delegate' && JSON.stringify(prev) !== JSON.stringify(p)) return false;
      if (p.stage === 'assigned' && prev?.stage !== 'assigned') {
        const r = d.requests.find((x) => x.id === p.requestId);
        if (
          !r ||
          r.filled >= r.headcount ||
          r.status === 'Closed' ||
          ref.current.placements.some((x) => x.candidateId === p.candidateId && placed(x))
        ) {
          warn('capacity');
          return false;
        }
        r.filled++;
        r.status = r.filled === r.headcount ? 'Filled' : 'Partly filled';
      }
    }
    d.events.unshift({ id: 'E-' + (d.events.length + 1), role: actor, subject, message });
    return persist(d);
  }
  const save: Hub['save'] = (m, f, target = primary.id) => {
    if (!allowed || (!signed && page !== 'signup' && page !== 'recover') || ref.current !== data)
      return false;
    return mutate(m, f, target, role);
  };
  function enable(target: string) {
    const [r, s] = target.split('/') as [Role, string];
    if (
      !signed ||
      !Object.hasOwn(sections, r) ||
      !sections[r].includes(s) ||
      r === 'worker' ||
      isBusiness(r, s) ||
      (r === 'delegate' && !data.delegate)
    )
      return;
    if (
      !roles.includes(r) &&
      !mutate(
        ['Opened demo access · ' + roleLabels[r][0], 'فتح وصول تجريبي · ' + roleLabels[r][1]],
        (d) => {
          d.journey!.roles = [...roles, r];
        },
        r,
        'worker',
      )
    )
      return;
    navigate(target, !invite);
  }
  const jump: Hub['switchSeat'] = (r, s = sections[r][0], id) => {
    const target = r + '/' + s + (id ? '/' + id : '');
    if (r !== role && !canVisit(r, s, data)) {
      requestAccess(target);
      return;
    }
    navigate(target);
  };
  const h: Hub = {
    data: signed ? data : { ...data, placements: [], applications: [], jobWindows: undefined },
    role,
    screen,
    detail,
    ar,
    t,
    person,
    request,
    primary,
    save,
    next: true,
    go: (s, i) => jump(role, s, i),
    open: (i) => jump(role, page, i),
    close,
    switchSeat: jump,
    inspect: (p) =>
      jump(
        role,
        {
          worker: 'invites',
          staff: 'queue',
          employer: 'hours',
          group: 'company',
          finance: 'salary',
          delegate: 'hours',
          support: 'cases',
          admin: 'audit',
        }[role],
        p.id,
      ),
    focusCase: (pid) => {
      if (
        !signed ||
        !allowed ||
        !data.placements.some((p) => p.id === pid && p.candidateId === focusPerson.id) ||
        data.current === pid
      )
        return;
      persist({ ...ref.current, current: pid });
    },
    notify: note,
  };
  function create(target: string) {
    if (data.journey?.created || signed) return;
    if (
      mutate(
        ['Created a local account', 'إنشاء حساب محلي'],
        (d) => {
          d.journey = { created: true };
        },
        'account',
        'worker',
      )
    )
      auth(target);
  }
  const space = {
    create,
    profile,
    training: roles.length > 0,
    signed,
    path,
    roles,
    navigate,
    enable,
    help: () => open('help'),
    auth,
    signout,
    intent,
    request: requestAccess,
    setIntent,
  };
  useEffect(() => {
    const back = () => {
      setPath(first());
      resetOverlays();
    };
    const sync = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      const previous = ref.current;
      const live = load() as State;
      if (live.epoch !== previous.epoch) {
        keep('session', '');
        keep('recent', '');
        keep('intent', '');
        location.reload();
        return;
      }
      if (live.revision === previous.revision) return;
      const access = (s: State) =>
        JSON.stringify([
          s.delegate,
          s.journey?.roles,
          s.journey?.assistant,
          s.business?.grants,
          s.business?.membership,
          s.business?.files?.map((f) => f.versions.map((v) => v.visible)),
        ]);
      if (access(previous) !== access(live)) {
        location.reload();
        return;
      }
      warn('stale');
      open('');
      offer('');
    };
    window.addEventListener('hashchange', back);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('hashchange', back);
      window.removeEventListener('storage', sync);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => note(''), 2700);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open('search');
        return;
      }
      if ((e.target as HTMLElement)?.closest?.('input,select,textarea,[contenteditable=true]')) return;
      if (e.key === '/') {
        e.preventDefault();
        const box = desk.current?.querySelector<HTMLInputElement>('[data-search]');
        if (box) box.focus();
        else open('search');
      }
      if (e.key === 'Escape' && detail) {
        e.preventDefault();
        close();
      }
      if (e.key === 'j' || e.key === 'k') {
        const a = Array.from(desk.current?.querySelectorAll<HTMLElement>('[data-item]') || []).filter(
          (n) => n.getClientRects().length,
        );
        if (!a.length) return;
        e.preventDefault();
        const i = a.findIndex((n) => n === document.activeElement);
        a[Math.max(0, Math.min(a.length - 1, i + (e.key === 'j' ? 1 : -1)))].focus();
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });
  useLayoutEffect(() => {
    wrap.current
      ?.querySelector('.nx-context button[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const pane = desk.current,
      origin = origins.current.get(path);
    if (page === 'exceptions') return;
    if (!pane) return;
    if (!detail || raw === 'guest' || blocked) pane.scrollTop = origin?.top || 0;
    if (!origin || document.querySelector('dialog[open]')) return;
    const node = origin.node?.isConnected
      ? origin.node
      : Array.from(pane.querySelectorAll<HTMLElement>('button,a,input')).find(
          (b) => textOf(b) === origin.label,
        );
    (node || pane).focus({ preventScroll: true });
  }, [path, ar, panel, signed, allowed]);
  function render(): ReactNode {
    if (!signed && role === 'worker' && page === 'discover' && detail) return <PublicJob />;
    if (blocked) return <Sign target={path} />;
    if (!valid || !allowed) return <Access target={path} valid={valid} />;
    if (page === 'welcome' || page === 'map' || page === 'home') return <Today map={page === 'map'} />;
    if (page === 'run') return <Run />;
    if (['login', 'signup', 'recover', 'expired'].includes(page)) return <Sign />;
    if (page === 'guest') return <PublicJob />;
    if (page === 'discover') return <Jobs />;
    if (page === 'account' || page === 'profile') return <Profile />;
    if (page === 'history' || page === 'letters') return <Extension />;
    if (role === 'worker' && page === 'access') return <Invitation />;
    if (
      role === 'worker' &&
      (['files', 'clock', 'help'].includes(page) ||
        (!mine.length && ['pay', 'today', 'shifts'].includes(page)))
    )
      return <Personal />;
    if (own || ['intake', 'exceptions', 'transfers', 'reports'].includes(page)) return <Extension />;
    if (['inbox', 'permissions', 'contexts'].includes(page)) return <Utilities />;
    if (page === 'company') return <Operations />;
    if (page === 'period') return <Period />;
    if (page === 'people') return <People />;
    if (role === 'admin' || role === 'support') return <Oversight />;
    if (role === 'finance') return <Finance />;
    return <Work />;
  }
  const base = signed ? 'worker/home' : 'welcome';
  const nav = [
    ['welcome', t('First visit', 'البداية'), 'compass'],
    ['worker/home', t('My work', 'عملي'), 'home'],
    ['employer/hire', t('Hire', 'توظيف'), 'briefcase-business'],
    ['run', t('Run operations', 'العمليات'), 'layers'],
  ];
  const active = page === 'welcome' ? 0 : page === 'run' ? 3 : level === 'ops' ? 3 : level === 'hire' ? 2 : 1;
  const primaryNav = (
    <nav className="nx-nav" aria-label={t('Workspace', 'مساحة العمل')}>
      {nav.map(([p, title, icon], i) => (
        <button key={p} aria-current={active === i ? 'page' : undefined} onClick={() => navigate(p)}>
          <I name={icon} />
          <span>{title}</span>
        </button>
      ))}
    </nav>
  );
  const screens =
    role === 'worker'
      ? ['discover', 'invites', 'shifts', 'clock', 'pay', 'history', 'transfers', 'files', 'account', 'help']
      : sections[role].filter((s) => isBusiness(role, s) === own);
  const names = destinations(t);
  const backTo = history.state?.nextFrom;
  const local =
    allowed &&
    signed &&
    !['welcome', 'map', 'home', 'run', 'login', 'recover', 'expired', 'guest', 'signup'].includes(page);
  const recentItems = catalog(t, ar, data, signed)
    .filter((e) => recents.includes(e.path))
    .sort((a, b) => recents.indexOf(a.path) - recents.indexOf(b.path));
  return (
    <SpaceContext.Provider value={space}>
      <Context.Provider value={h}>
        <div
          className={'sg nx' + (panel ? ' sg-universe' : '')}
          lang={ar ? 'ar' : 'en'}
          dir={ar ? 'rtl' : 'ltr'}
          data-theme={dark ? 'dark' : 'light'}
          style={{ '--viewer': panel + 'px' } as React.CSSProperties}
          ref={wrap}
        >
          {panel > 0 && (
            <div className="sg-panel-head">
              <strong>Apps · StudentHub</strong>
              <span dir="ltr">CoWebsite · {panel}px</span>
              <Btn
                small
                kind="quiet"
                icon="x"
                aria-label={t('Back to web', 'الخروج')}
                onClick={() => resize(0)}
              />
            </div>
          )}
          <div className="sg-port">
            <div className="nx-frame">
              <button className="nx-skip" onClick={() => desk.current?.focus()}>
                {t('Skip to content', 'تخطّ إلى المحتوى')}
              </button>
              <header className="nx-head">
                <button className="sg-brand" aria-label="StudentHub" onClick={() => navigate(base)}>
                  <img src={wordmark} alt="StudentHub" />
                </button>
                {primaryNav}
                <div className="nx-actions">
                  <button className="nx-find" aria-label={t('Search', 'بحث')} onClick={() => open('search')}>
                    <I name="search" />
                    <span>{t('Search', 'بحث')}</span>
                    <kbd>⌘ K</kbd>
                  </button>
                  <button
                    className="nx-lang"
                    onClick={() => {
                      arabic(!ar);
                      keep('lang', ar ? 'en' : 'ar');
                    }}
                  >
                    {ar ? 'EN' : 'عربي'}
                  </button>
                  {!signed && (
                    <button className="nx-login" onClick={login}>
                      {t('Sign in', 'دخول')}
                    </button>
                  )}
                  <button
                    className="nx-user"
                    aria-label={t('Account and settings', 'الحساب والإعدادات')}
                    onClick={() => open('menu')}
                  >
                    {signed ? profile?.name?.slice(0, 1) || <I name="user" /> : <I name="menu" />}
                  </button>
                </div>
              </header>
              {failure && (
                <button className="sg-fault" onClick={() => arm(false)}>
                  {t('Next save will fail · Cancel', 'سيفشل الحفظ التالي · إلغاء')}
                </button>
              )}
              {local && (
                <div className="nx-context">
                  <button className="nx-which" onClick={() => open('workspaces')}>
                    <I name={role === 'worker' ? 'user' : 'building'} size={16} />
                    {label}
                    <I name="chevron-down" size={14} />
                  </button>
                  <div>
                    {screens.map((s) => (
                      <button
                        key={s}
                        aria-current={s === page ? 'page' : undefined}
                        onClick={() => jump(role, s)}
                      >
                        {names[s][0]}
                      </button>
                    ))}
                  </div>
                  <button
                    className="nx-assist"
                    onClick={space.help}
                    aria-label={t('Get help with this', 'مساعدة في هذه الصفحة')}
                  >
                    <I name="message" size={16} />
                    <span>{t('Get help', 'مساعدة')}</span>
                  </button>
                </div>
              )}
              <main id="nx-content" className="sg-desk" ref={desk} tabIndex={-1}>
                <div
                  className="nx-sheet"
                  key={(allowed && !blocked ? role + '/' + page : 'gate') + (signed ? 'in' : 'out')}
                >
                  <Suspense
                    fallback={
                      <div className="nx-wait" role="status">
                        {t('Opening records…', 'جارٍ فتح السجلات…')}
                      </div>
                    }
                  >
                    {render()}
                  </Suspense>
                  {signed &&
                    !blocked &&
                    valid &&
                    !detail &&
                    !['home', 'welcome', 'map', 'run'].includes(page) && (
                      <footer className="nx-footer">
                        {backTo && (
                          <button onClick={() => history.back()}>
                            <I name="arrow-left" size={15} />
                            {t('Back', 'رجوع')}
                          </button>
                        )}
                        <button onClick={space.help}>
                          {t('Get help with this', 'مساعدة في هذه الصفحة')}
                        </button>
                      </footer>
                    )}
                </div>
              </main>
              {primaryNav}
            </div>
          </div>
          {tool === 'search' && <Finder recent={recentItems} remember={remember} close={() => open('')} />}
          {tool === 'menu' && (
            <Modal
              title={
                signed
                  ? profile?.name || t('My account', 'حسابي')
                  : t('StudentHub preview', 'معاينة ستيودنت هب')
              }
              close={() => open('')}
            >
              <div className="nx-settings">
                {signed && (
                  <>
                    <Btn kind="line" icon="user" onClick={() => navigate('worker/account')}>
                      {t('Edit profile', 'تعديل الملف')}
                    </Btn>
                    <Btn kind="line" icon="shield" onClick={() => navigate('worker/access')}>
                      {t('Invitations & access', 'الدعوات والصلاحيات')}
                    </Btn>
                  </>
                )}
                <Btn
                  kind="line"
                  icon={dark ? 'sun' : 'moon'}
                  onClick={() => {
                    theme(!dark);
                    keep('theme', dark ? 'light' : 'dark');
                  }}
                >
                  {dark ? t('Light mode', 'الوضع الفاتح') : t('Dark mode', 'الوضع الداكن')}
                </Btn>
                <Btn kind="line" icon="message" onClick={space.help}>
                  {t('Get help with this', 'الحصول على مساعدة')}
                </Btn>
                <Btn kind="line" icon="layers" onClick={() => navigate('map')}>
                  {t('Connections', 'الروابط')}
                </Btn>
                <a href="#/gpt/home" className="sg-btn line">
                  {t('Compare baseline', 'التصميم السابق')}
                </a>
                <Btn kind="line" icon="list" onClick={() => open('coverage')}>
                  {t('Coverage & gaps', 'التغطية والنواقص')}
                </Btn>
              </div>
              <div className="tight">
                <small>
                  {t('Local simulation · fictional data only', 'محاكاة محلية · بيانات تجريبية فقط')}
                </small>
                <div className="row">
                  {[0, 420, 480, 600].map((w) => (
                    <Btn
                      key={w}
                      small
                      kind={w === panel ? 'main' : 'line'}
                      onClick={() => {
                        resize(w);
                        open('');
                      }}
                    >
                      {w ? 'CoWebsite ' + w : 'Standalone Web'}
                    </Btn>
                  ))}
                </div>
              </div>
              <div className="between">
                <Btn
                  kind="quiet"
                  onClick={() => {
                    arm(true);
                    open('');
                  }}
                >
                  {t('Fail next save', 'محاكاة فشل الحفظ')}
                </Btn>
                <Btn kind="quiet" onClick={() => open('reset')}>
                  {t('Reset demo', 'بدء من جديد')}
                </Btn>
                {signed ? (
                  <Btn kind="line" onClick={signout}>
                    {t('Sign out', 'خروج')}
                  </Btn>
                ) : (
                  <Btn onClick={login}>{t('Sign in', 'دخول')}</Btn>
                )}
              </div>
            </Modal>
          )}
          {tool === 'coverage' && (
            <Suspense fallback={<p role="status">{t('Loading…', 'جارٍ التحميل…')}</p>}>
              <CoverageView close={() => open('')} />
            </Suspense>
          )}
          {tool === 'reset' && (
            <Modal
              title={t('Remove local demo changes?', 'مسح التعديلات المحلية؟')}
              close={() => open('menu')}
            >
              <Note>
                {t(
                  'Only this experiment will reset. The other previews are separate.',
                  'ستُمسح هذه التجربة فقط دون المعاينات الأخرى.',
                )}
              </Note>
              <Btn
                kind="bad"
                onClick={() => {
                  const n = fresh();
                  if (persist(n)) {
                    signout();
                    navigate('welcome', true);
                    location.reload();
                  }
                }}
              >
                {t('Reset this workspace', 'إعادة ضبط مساحة العمل')}
              </Btn>
            </Modal>
          )}
          {tool === 'workspaces' && (
            <Modal title={t('Your workspaces', 'مساحاتك')} close={() => open('')}>
              <Btn kind="line" onClick={() => navigate('worker/home')}>
                {t('My work', 'عملي')}
              </Btn>
              <Btn kind="line" onClick={() => navigate('employer/hire')}>
                {data.business?.company || t('Hire', 'توظيف')}
              </Btn>
              {roles.map((r) => (
                <Btn
                  key={r}
                  kind="line"
                  onClick={() => navigate(r + '/' + (r === 'employer' ? 'requests' : sections[r][0]))}
                >
                  {describe(r, ar, t)}
                </Btn>
              ))}
              <Btn kind="line" onClick={() => navigate('run')}>
                {t('Run operations', 'إدارة العمليات')}
              </Btn>
            </Modal>
          )}
          {tool === 'help' && <Assistance close={() => open('')} />}
          {invite && (
            <Modal title={t('Review access', 'مراجعة الوصول')} close={() => offer('')}>
              <Access target={invite} valid leave={() => offer('')} />
            </Modal>
          )}
          {warning && (
            <Modal
              title={
                warning === 'stale'
                  ? t('A newer version exists', 'توجد نسخة أحدث')
                  : t('Couldn’t save', 'تعذّر الحفظ')
              }
              close={() => warn('')}
              footer={
                <>
                  <Btn kind="line" onClick={() => warn('')}>
                    {t('Return to edit', 'متابعة التعديل')}
                  </Btn>
                  {warning === 'stale' && (
                    <Btn onClick={() => location.reload()}>{t('Reload latest', 'تحميل الأحدث')}</Btn>
                  )}
                </>
              }
            >
              <Note tone="amber">
                {warning === 'stale'
                  ? t(
                      'Changes are blocked so nothing is overwritten. Copy edits before reloading.',
                      'الحفظ متوقف لحماية التعديلات. انسخ عملك قبل إعادة التحميل.',
                    )
                  : warning === 'capacity'
                    ? t(
                        'No available place or another active assignment. Check the request.',
                        'لا توجد شواغر أو يوجد تعيين آخر. راجع الطلب.',
                      )
                    : warning === 'storage'
                      ? t(
                          'Check browser storage. Your edits are still here.',
                          'تحقق من التخزين. ما زالت تعديلاتك هنا.',
                        )
                      : t(
                          'The change was not saved. Your entry is still here. Retry when ready.',
                          'لم يُحفظ التغيير. بياناتك موجودة، يمكنك المحاولة مجددًا.',
                        )}
              </Note>
            </Modal>
          )}
          {toast && (
            <div className="sg-toast" role="status">
              {toast}
            </div>
          )}
        </div>
      </Context.Provider>
    </SpaceContext.Provider>
  );
}
function Finder({
  recent,
  remember,
  close,
}: {
  recent: ReturnType<typeof catalog>;
  remember: (p: string) => void;
  close: () => void;
}) {
  const { navigate, signed } = useSpace(),
    { t, ar, data } = useHub();
  const [q, search] = useState(''),
    [i, select] = useState(0);
  const items = catalog(t, ar, data, signed);
  const options = (
    q.trim()
      ? items.filter((o) =>
          q
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .every((s) => (o.name + ' ' + o.path + ' ' + o.note).toLowerCase().includes(s)),
        )
      : [...recent, ...items.filter((o) => !recent.some((r) => r.path === o.path))]
  ).slice(0, 16);
  const run = (p: string) => {
    remember(p);
    navigate(p);
  };
  return (
    <Modal title={t('Search & actions', 'البحث والإجراءات')} close={close}>
      <input
        type="search"
        data-first=""
        aria-label={t('Search', 'بحث')}
        value={q}
        placeholder={t('Try “Hire” or “Fahaheel hours”', 'جرّب «توظيف» أو «ساعات الفحيحيل»')}
        onChange={(e) => {
          search(e.target.value);
          select(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && options[i]) {
            e.preventDefault();
            run(options[i].path);
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const n = Math.max(0, Math.min(i + (e.key === 'ArrowDown' ? 1 : -1), options.length - 1));
            select(n);
            document.getElementById('nx-opt' + n)?.scrollIntoView({ block: 'nearest' });
          }
        }}
      />
      <div className="sg-results nx-results">
        {options.map(({ path, name, note, icon }, j) => (
          <button key={path} id={'nx-opt' + j} aria-current={i === j} onClick={() => run(path)}>
            <I name={icon} />
            {name}
            <small>{!q && recent.some((o) => o.path === path) ? t('Recent', 'الأخيرة') : note}</small>
          </button>
        ))}
        {!options.length && t('No results in this scope.', 'لا توجد نتائج في هذا النطاق.')}
      </div>
    </Modal>
  );
}
