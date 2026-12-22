import { Home, PersonShell } from './PersonShell';
import { StoreHours, NoAccess, storeTitle } from './StoreHours';
import { initialDay, teamHours, workHistory } from './day';
import { focusInvitation, focusPerson } from './period';
import { withDocumentStatus } from './documentStatus';
import { Operations } from './Operations';
import { Period } from './PeriodView';
import {
  lazy,
  Suspense,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type RefObject,
  type ReactNode,
} from 'react';
import type { LookProps } from '../registry';
import { candidateById, candidates, stores } from '../../data/mockData';
import {
  Context,
  seed,
  placed,
  named,
  labels,
  roleLabels,
  type Role,
  type State,
  type Hub,
  type Placement,
  useHub,
} from './hub';
import { Avatar, Btn, I, Modal, Note } from './ui';
import { Discover } from './Discover';
const People = lazy(() => import('./People'));
const Finance = lazy(() => import('./Finance'));
import Work, { Brick } from './Work';
const Oversight = lazy(() => import('./Oversight'));
import wordmark from './studenthub.svg';
import './foundation.css';
import './shell.css';
if (typeof location !== 'undefined' && location.hash.startsWith('#/gpt') && document.fonts) {
  void document.fonts.load('500 14px SGInter');
  void document.fonts.load('500 14px SGArabic');
}
const employer = ['requests', 'shortlist', 'hours', 'statements', 'company', 'period'];
const routes: Record<Role, string[]> = {
  worker: ['discover', 'today', 'invites', 'shifts', 'pay', 'profile'],
  employer,
  staff: ['people', 'queue', 'company', 'period'],
  group: ['company', 'period'],
  delegate: employer,
  admin: ['orgs', 'audit', 'company'],
  support: ['cases'],
  finance: ['salary', 'export', 'billing', 'period', 'company'],
};
const names: Record<string, [string, string, string]> = {
  company: ['Companies', 'الشركات', 'building'],
  period: ['Roster', 'الدوام', 'file-spreadsheet'],
  discover: ['Discover', 'اكتشف', 'compass'],
  today: ['Today', 'اليوم', 'home'],
  invites: ['Invitations', 'الدعوات', 'mail'],
  shifts: ['Shifts & hours', 'الورديات', 'calendar-days'],
  pay: ['My pay', 'الأجور', 'wallet'],
  profile: ['My profile', 'ملفي', 'user'],
  people: ['People', 'المرشحون', 'users'],
  queue: ['Assignments', 'التعيينات', 'clipboard-check'],
  requests: ['Requests', 'الطلبات', 'briefcase-business'],
  shortlist: ['Shortlist', 'المختارون', 'bookmark'],
  hours: ['Timesheets', 'الساعات', 'clock'],
  statements: ['Invoices', 'الفواتير', 'receipt-text'],
  orgs: ['Organizations', 'المؤسسات', 'building'],
  audit: ['Activity', 'السجل', 'history'],
  cases: ['Support cases', 'تذاكر الدعم', 'message'],
  salary: ['Salary inputs', 'الأجور', 'calculator'],
  export: ['Payroll export', 'تصدير الرواتب', 'download'],
  billing: ['Invoicing', 'الفوترة', 'receipt-text'],
};
const read = (key: string, comparison: boolean): State => {
  try {
    const s = localStorage.getItem(key);
    if (s) {
      const d = JSON.parse(s) as State;
      if (
        d.placements.some(
          (p) =>
            p.id === d.current &&
            candidateById(p.candidateId) &&
            d.requests.some((r) => r.id === p.requestId),
        )
      )
        return d;
    }
  } catch {
    /* Storage is optional in embedded views. */
  }
  return comparison ? initialDay() : seed();
};
type Variant = 'home' | 'classic' | '';
function route() {
  const parts = window.location.hash.slice(2).split('/').slice(1);
  const variant: Variant = parts[0] === 'home' || parts[0] === 'classic' ? (parts.shift() as Variant) : '';
  const demo = !!variant && parts[0] === 'demo';
  if (demo) parts.shift();
  const personalSeat = !!variant && !demo;
  const [r, s, id] = parts;
  const role = Object.hasOwn(routes, r) ? (r as Role) : 'worker';
  const landing = personalSeat && variant === 'home' && !r;
  const denied =
    personalSeat &&
    !!r &&
    (parts.length > 3 ||
      !Object.hasOwn(routes, r) ||
      (role !== 'worker' && role !== 'employer') ||
      (role === 'employer' && s !== 'hours') ||
      (role === 'worker' && !routes.worker.includes(s)));
  const screen = landing ? 'home' : denied ? 'denied' : routes[role].includes(s) ? s : routes[role][0];
  return { variant, personalSeat, role: denied ? ('worker' as const) : role, screen, detail: id || '' };
}
const en = (e: string) => e,
  arabic = (_: string, a: string) => a;
type Tool = 'more' | 'accounts' | 'switch' | 'find' | 'preview' | 'brick' | 'error' | 'reset' | '';
const FirstRun = lazy(() => import('./FirstRun').then((m) => ({ default: m.FirstRun })));
const NextSpace = lazy(() => import('./NextSpace'));
export function GptLook({ lang }: LookProps) {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const refresh = () => setHash(window.location.hash);
    window.addEventListener('hashchange', refresh);
    return () => window.removeEventListener('hashchange', refresh);
  }, []);
  if (/^#\/gpt\/next(?:\/|$)/.test(hash))
    return (
      <Suspense
        fallback={
          <div role="status" className="sg">
            StudentHub…
          </div>
        }
      >
        <NextSpace lang={lang} />
      </Suspense>
    );
  if (/^#\/gpt\/start(?:\/|$)/.test(hash))
    return (
      <Suspense
        fallback={
          <div role="status" className="sg">
            StudentHub…
          </div>
        }
      >
        <FirstRun lang={lang} />
      </Suspense>
    );
  const comparison = !!route().variant;
  return <Workspace key={String(comparison)} comparison={comparison} lang={lang} />;
}
function Workspace({ lang, comparison }: { lang: LookProps['lang']; comparison: boolean }) {
  const key = 'studenthub-ux:look-gpt:3' + (comparison ? ':navigation' : '');
  const readState = () => read(key, comparison);
  const [path, setPath] = useState(route),
    { role, screen, detail, variant, personalSeat } = path;
  const challenge = variant === 'home';
  const seatRoutes = personalSeat && role === 'employer' ? ['hours'] : routes[role];
  const [ar, arab] = useState(lang === 'ar'),
    [dark, night] = useState(false),
    [panel, width] = useState(0),
    [tool, setTool] = useState<Tool>('');
  const [data, setData] = useState(readState),
    state = useRef(data),
    [armed, arm] = useState(false),
    [failed, fail] = useState(false),
    [toast, notify] = useState('');
  const [dbError, db] = useState('');
  const [keepPeople, keep] = useState(screen === 'people');
  const root = useRef<HTMLDivElement>(null),
    position = useRef<{ node: HTMLElement | null; top: number; from: string } | null>(null);
  const t = ar ? arabic : en;
  const currentId = personalSeat ? focusInvitation.id : data.current;
  const primary = data.placements.find((p) => p.id === currentId)!,
    person = withDocumentStatus(data, candidateById(primary.candidateId)!),
    request = data.requests.find((r) => r.id === primary.requestId)!;
  const show = role + '/' + screen;
  const focus = () => (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  const canvas = () => root.current?.querySelector<HTMLElement>('.sg-desk:not([hidden])');
  const capture = () => ({ node: focus(), top: canvas()?.scrollTop ?? 0, from: show });
  const origin = useRef<ReturnType<typeof capture> | null>(null);
  const palette = useRef<((v: boolean) => void) | null>(null);
  function menu(kind: Tool) {
    if (!tool) origin.current = capture();
    if (kind === 'find') palette.current?.(true);
    else setTool(kind);
  }
  const [handoff, handoffTo] = useState<{ r: Role; s: string; id: string }>();
  function navigate(
    r: Role,
    s = routes[r][0],
    id = '',
    replace = false,
    asPerson = personalSeat,
    layout = variant,
  ) {
    const landing = asPerson && s === 'home';
    if (!landing && !routes[r].includes(s)) return;
    if (
      asPerson &&
      !landing &&
      r !== 'worker' &&
      (r !== 'employer' || s !== 'hours' || (id && !id.startsWith('A-')))
    ) {
      handoffTo({ r, s, id });
      return;
    }
    if (r !== role) position.current = null;
    if (screen === 'home' && id) position.current = capture();
    if (r === role && id && !detail && !position.current)
      position.current =
        (tool || focus()?.closest('.sg-modal:has(.sg-results)')) && origin.current
          ? origin.current
          : capture();
    if (!id && !replace) position.current = null;
    setTool('');
    palette.current?.(false);
    const root = '#/gpt' + (layout ? '/' + layout + (asPerson ? '' : '/demo') : '');
    const url = landing ? root : root + '/' + r + '/' + s + (id ? '/' + id : '');
    const method = replace || (detail && id && asPerson === personalSeat) ? 'replaceState' : 'pushState';
    const back = method === 'replaceState' ? history.state?.dayBack : location.hash;
    if (location.hash !== url) history[method](comparison && id && back ? { dayBack: back } : {}, '', url);
    setPath(route());
    handoffTo(undefined);
  }
  function compare() {
    const layout = challenge ? 'classic' : 'home';
    const landing = personalSeat && !detail && (!challenge || screen === 'home');
    navigate(landing ? 'worker' : role, landing ? 'home' : screen, detail, false, personalSeat, layout);
  }
  function go(s: string, id?: string) {
    navigate(role, s, id);
  }
  function close() {
    if (comparison && detail && history.state?.dayBack?.startsWith('#/gpt/' + variant)) {
      history.back();
      return;
    }
    if (screen === 'denied') {
      navigate('worker', 'home', '', true);
      return;
    }
    const from = position.current?.from.split('/');
    navigate((from?.[0] as Role) || role, from?.[1] || screen, '', true);
  }
  // Refuse stale writes, including focus changes and resets. Publish to React only after read-back.
  function persist(next: State): boolean {
    try {
      const raw = localStorage.getItem(key);
      const prev = raw ? (JSON.parse(raw) as State) : null;
      if ((prev?.revision ?? '') !== (state.current.revision ?? '')) {
        db('conflict');
        return false;
      }
      next.revision = crypto.randomUUID();
      const value = JSON.stringify(next);
      localStorage.setItem(key, value);
      if (localStorage.getItem(key) !== value) {
        db('conflict');
        return false;
      }
    } catch {
      db('failed');
      return false;
    }
    state.current = next;
    setData(next);
    return true;
  }
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
      const fresh = readState();
      if (fresh.revision === state.current.revision) return;
      if (role === 'delegate' && !fresh.delegate) {
        state.current = fresh;
        setData(fresh);
        setTool('');
        palette.current?.(false);
        return;
      }
      // Apply revocation even if a different seat has an unsaved form. A regrant still requires a reload.
      if (!fresh.delegate && state.current.delegate) {
        const limited = { ...state.current, delegate: false };
        state.current = limited;
        setData(limited);
      }
      db('conflict');
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [role]);
  function focusCase(id: string) {
    if (personalSeat && id !== focusInvitation.id) return;
    if (data.placements.some((x) => x.id === id)) persist({ ...state.current, current: id });
  }
  const save: Hub['save'] = (message, recipe, subject = data.current) => {
    if (armed) {
      arm(false);
      fail(true);
      return false;
    }
    if (role === 'delegate' && !data.delegate) return false;
    const current = state.current;
    if (current !== data) return false;
    if (
      personalSeat &&
      role === 'employer' &&
      (screen !== 'hours' || subject !== detail || !teamHours(current).some((a) => a.id === subject))
    )
      return false;
    if (screen === 'denied' || (personalSeat && role !== 'employer' && role !== 'worker')) return false;
    const next = structuredClone(current);
    recipe(next);
    if (personalSeat && role === 'worker' && JSON.stringify(current.ledger) !== JSON.stringify(next.ledger))
      return false;
    for (const p of next.placements) {
      const prev = current.placements.find((y) => y.id === p.id);
      if (p.stage === 'assigned' && prev?.stage !== 'assigned') {
        const req = next.requests.find((x) => x.id === p.requestId)!;
        if (
          req.filled >= req.headcount ||
          req.status === 'Closed' ||
          current.placements.some((o) => o.candidateId === p.candidateId && placed(o))
        )
          return false;
        req.filled++;
        req.status = req.headcount === req.filled ? 'Filled' : 'Partly filled';
      }
      if (role === 'delegate' && prev && JSON.stringify(p) !== JSON.stringify(prev)) return false;
    }
    if (JSON.stringify(current) === JSON.stringify(next)) return false;
    next.events.unshift({ id: 'E-' + (next.events.length + 1), role, subject, message });
    return persist(next);
  };
  const inspect = (p: Placement) =>
    go(
      {
        worker: 'invites',
        employer: 'hours',
        delegate: 'hours',
        staff: 'queue',
        finance: 'salary',
        group: 'company',
        support: 'cases',
        admin: 'audit',
      }[role],
      p.id,
    );
  const h: Hub = {
    personalSeat,
    role,
    screen,
    detail,
    data,
    t,
    ar,
    save,
    go,
    open: (id) => go(screen, id),
    close,
    inspect,
    person,
    primary,
    request,
    switchSeat: navigate,
    focusCase,
    notify,
  };
  useLayoutEffect(() => {
    if (screen === 'people') keep(true);
    if (!detail && position.current) {
      const { node: previous, top } = position.current;
      const item = previous?.dataset.returnTo;
      const node =
        previous?.isConnected || !item
          ? previous
          : canvas()?.querySelector<HTMLElement>('[data-return-to="' + item + '"]');
      position.current = null;
      const pane = canvas();
      if (pane) pane.scrollTop = top;
      if (node?.isConnected) {
        node.focus({ preventScroll: true });
        const r = node.getBoundingClientRect(),
          frame = pane?.getBoundingClientRect();
        if (frame && (r.top < frame.top || r.bottom > frame.bottom))
          node.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [show, detail]);
  useEffect(() => {
    const back = () => {
      const next = route();
      if (comparison !== !!next.variant) return;
      handoffTo(undefined);
      if (next.detail && next.role !== role) position.current = null;
      setPath(next);
      setTool('');
      palette.current?.(false);
    };
    window.addEventListener('hashchange', back);
    return () => window.removeEventListener('hashchange', back);
  }, [role]);
  useEffect(() => {
    if (!toast) return;
    const n = setTimeout(() => notify(''), 2450);
    return () => clearTimeout(n);
  }, [toast]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || e.defaultPrevented) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        menu('find');
        return;
      }
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]')
      )
        return;
      if (e.key === '/') {
        e.preventDefault();
        const input = canvas()?.querySelector<HTMLInputElement>('[data-search]');
        if (input) input.focus();
        else menu('find');
      }
      if (['j', 'k'].includes(e.key)) {
        const all = Array.from(canvas()?.querySelectorAll<HTMLElement>('button[data-item]') || []).filter(
          (x) => x.getClientRects().length && !x.hasAttribute('disabled'),
        );
        const i = all.findIndex((x) => x === document.activeElement);
        if (all.length) {
          e.preventDefault();
          all[Math.max(0, Math.min(i + (e.key === 'j' ? 1 : -1), all.length - 1))].focus();
        }
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  });
  const [rn, ra] = personalSeat && role === 'employer' ? ['Store manager', 'مسؤول الفرع'] : roleLabels[role],
    who = role === 'worker' ? named(person, ar) : t(rn, ra);
  const switcher = (
    <button
      data-switch=""
      className="sg-switch"
      onClick={() => menu('switch')}
      aria-label={t('Switch role', 'تغيير الدور')}
    >
      {role === 'worker' ? (
        <Avatar candidate={person} size={34} />
      ) : (
        <span className="sg-role-icon">
          <I name={names[routes[role][0]][2]} />
        </span>
      )}
      <span>
        {who}
        <small>{t('Switch role', 'تغيير الدور')}</small>
      </span>
      <I name="chevrons-up-down" size={16} />
    </button>
  );
  const nav = seatRoutes.map((k) => {
    const [n, a, icon] = names[k];
    return (
      <button
        key={k}
        data-nav={k}
        onClick={() => go(k)}
        aria-label={t(n, a)}
        aria-current={k === screen ? 'page' : undefined}
      >
        <I name={icon} size={19} />
        <span>{k === 'shifts' ? t('Shifts', 'الورديات') : t(n, a)}</span>
        {k === 'invites' && primary.stage === 'invited' && <i />}
      </button>
    );
  });
  const logo = (
    <a href="#/" className="sg-brand" aria-label={t('All looks', 'جميع التصاميم')}>
      <img src={wordmark} alt="StudentHub" />
    </a>
  );
  const arabBtn = (
    <button className="sg-lang" onClick={() => arab(!ar)}>
      {ar ? 'EN' : 'عربي'}
    </button>
  );
  const themeBtn = (
    <Btn
      kind="quiet"
      icon={dark ? 'sun' : 'moon'}
      aria-label={t('Toggle theme', 'تبديل المظهر')}
      onClick={() => night(!dark)}
    />
  );
  function content(pathKey: string) {
    const [activeRole, s] = pathKey.split('/');
    const live = show === pathKey;
    let child: ReactNode;
    if (s === 'denied') child = <NoAccess />;
    else if (personalSeat && s === 'home') child = <Home />;
    else if (personalSeat && activeRole === 'employer') child = <StoreHours />;
    else if (activeRole === 'delegate' && !data.delegate)
      child = (
        <Note tone="red">
          {t(
            'Store access revoked. Ask an administrator to review your grant.',
            'أُلغيت صلاحية الفرع. تواصل مع الإدارة لمراجعتها.',
          )}
        </Note>
      );
    else if (s === 'company') child = <Operations />;
    else if (s === 'period') child = <Period />;
    else if (s === 'discover') child = <Discover />;
    else if (s === 'people')
      child = (
        <Suspense fallback={<div role="status">{t('Opening candidates…', 'جارٍ فتح المرشحين…')}</div>}>
          <People />
        </Suspense>
      );
    else if (activeRole === 'finance')
      child = (
        <Suspense fallback={<div role="status">{t('Opening Finance…', 'جارٍ فتح المالية…')}</div>}>
          <Finance />
        </Suspense>
      );
    else if (activeRole === 'support' || activeRole === 'admin')
      child = (
        <Suspense fallback={<div role="status">{t('Opening records…', 'جارٍ فتح السجلات…')}</div>}>
          <Oversight />
        </Suspense>
      );
    else child = <Work />;
    return (
      <main className="sg-desk" key={pathKey} hidden={!live} tabIndex={-1}>
        <Context.Provider
          value={live ? h : { ...h, role: activeRole as Role, screen: s, detail: '', active: false }}
        >
          <div className="sg-limit">{child}</div>
        </Context.Provider>
      </main>
    );
  }
  const compareBtn = comparison ? (
    <button type="button" className="day-compare" onClick={compare}>
      <I name="columns-2" size={16} />
      {challenge ? t('View baseline', 'عرض الأساسي') : t('New home', 'الرئيسية الجديدة')}
    </button>
  ) : null;
  const sections = (keepPeople && screen !== 'people' && !personalSeat ? ['staff/people', show] : [show]).map(
    content,
  );
  const failBanner = armed && (
    <button className="sg-fault" onClick={() => arm(false)}>
      {t('Next save will fail · cancel', 'سيفشل الحفظ التالي · إلغاء')}
    </button>
  );
  const shell = challenge ? (
    <PersonShell
      compare={
        <>
          {compareBtn}
          <a className="day-compare" href="#/gpt/start">
            {t('New account preview', 'معاينة حساب جديد')}
          </a>
        </>
      }
      tools={menu}
      language={arabBtn}
      theme={themeBtn}
      extraNav={nav}
    >
      {failBanner}
      {sections}
    </PersonShell>
  ) : (
    <div className="sg-shell">
      <aside className="sg-rail">
        {logo}
        <div>{switcher}</div>
        <div className="sg-menu-title">{t(rn, ra)}</div>
        <nav>{nav}</nav>
        <div className="sg-rail-bottom">
          {compareBtn}
          <button onClick={() => menu('preview')}>
            <I name="sliders-horizontal" />
            {t('Preview options', 'خيارات المعاينة')}
          </button>
          <a href="#/">
            <I name="arrow-left" />
            {t('All looks', 'جميع التصاميم')}
          </a>
        </div>
      </aside>
      <div className="sg-column">
        <header className="sg-bar">
          {logo}
          <button className="sg-jump" onClick={() => menu('find')} aria-label={t('Search', 'البحث')}>
            <I name="search" size={18} />
            <span>{t('Search or jump to…', 'ابحث أو انتقل إلى…')}</span>
            <kbd>⌘ / Ctrl K</kbd>
          </button>
          <div className="sg-tools">
            {arabBtn}
            {themeBtn}
            <button className="sg-web" data-preview="" onClick={() => menu('preview')}>
              <I name="panel" />
              <span>{panel ? 'CoWebsite' : 'Standalone Web'}</span>
              <I name="chevron-down" size={14} />
            </button>
            <Btn className="sg-brick" icon="sparkles" kind="line" onClick={() => menu('brick')}>
              {t('Brick', 'بريك')}
            </Btn>
            {switcher}
          </div>
        </header>
        <div className="sg-subbar">
          {compareBtn}
          <button onClick={() => menu('switch')}>
            {t(rn, ra)} <I name="chevron-down" size={14} />
          </button>
          <button onClick={() => menu('preview')}>
            <I name="panel" size={15} />
            {panel ? 'CoWebsite' : 'Standalone Web'}
          </button>
          <button onClick={() => menu('brick')}>
            <I name="sparkles" size={15} />
            {t('Brick', 'بريك')}
          </button>
        </div>
        {failBanner}
        {sections}
        <nav className="sg-bottom">{nav}</nav>
      </div>
    </div>
  );
  return (
    <Context.Provider value={h}>
      <div
        className={'sg' + (panel ? ' sg-universe' : '')}
        dir={ar ? 'rtl' : 'ltr'}
        lang={ar ? 'ar' : 'en'}
        ref={root}
        data-theme={dark ? 'dark' : 'light'}
        style={{ '--viewer': panel + 'px' } as React.CSSProperties}
      >
        {panel > 0 && (
          <div className="sg-panel-head">
            <strong>Apps · StudentHub</strong>
            <span dir="ltr">CoWebsite · {panel}px</span>
            <Btn
              small
              kind="quiet"
              icon="x"
              aria-label={t('Back to web', 'العودة إلى الويب')}
              onClick={() => width(0)}
            />
          </div>
        )}
        <div className="sg-port">{shell}</div>
        <SearchLayer controller={palette} />
        {handoff && (
          <Modal
            close={() => handoffTo(undefined)}
            title={t('Change demo account?', 'تغيير الحساب التجريبي؟')}
          >
            <Note>
              {t(
                'Leave your personal and store access to preview a different account.',
                'مغادرة حسابك الشخصي وصلاحية الفرع لمعاينة حساب آخر.',
              )}
            </Note>
            <Btn onClick={() => navigate(handoff.r, handoff.s, handoff.id, false, false)}>
              {t('Preview as', 'معاينة بصفة')} · {t(...roleLabels[handoff.r])}
            </Btn>
          </Modal>
        )}
        {tool === 'more' && (
          <Modal title={personalSeat ? named(person, ar) : t(...roleLabels[role])} close={() => setTool('')}>
            {personalSeat && (
              <div className="day-scope">
                <I name="building" />
                <div>
                  <small>{t('Store manager', 'مسؤول الفرع')}</small>
                  <strong>{storeTitle(ar)}</strong>
                </div>
              </div>
            )}
            {personalSeat && (
              <div className="day-menu">
                {routes.worker.map((k) => (
                  <Btn kind="quiet" icon={names[k][2]} key={k} onClick={() => navigate('worker', k)}>
                    {t(names[k][0], names[k][1])}
                  </Btn>
                ))}
              </div>
            )}
            <div className="row">
              {themeBtn}
              <Btn kind="line" icon="sparkles" onClick={() => menu('brick')}>
                {t('Brick', 'بريك')}
              </Btn>
              <Btn kind="line" icon="panel" onClick={() => menu('preview')}>
                {t('Preview options', 'خيارات المعاينة')}
              </Btn>
              <Btn kind="line" icon="layers" onClick={() => menu('accounts')}>
                {t('Other demo accounts', 'حسابات تجريبية أخرى')}
              </Btn>
              {compareBtn}
            </div>
          </Modal>
        )}
        {(tool === 'switch' || tool === 'accounts') && (
          <Modal
            title={
              tool === 'accounts'
                ? t('Other demo accounts', 'حسابات تجريبية أخرى')
                : t('Switch role', 'تغيير الدور')
            }
            close={() => setTool('')}
          >
            {personalSeat && tool === 'switch' ? (
              <>
                <strong>{named(person, ar)}</strong>
                <div className="sg-personas">
                  <button
                    data-role="worker"
                    aria-pressed={role === 'worker'}
                    onClick={() => navigate('worker', 'discover')}
                  >
                    <I name="user" />
                    {t(...roleLabels.worker)}
                  </button>
                  <button
                    data-role="employer"
                    aria-pressed={role === 'employer'}
                    onClick={() => navigate('employer', 'hours')}
                  >
                    <I name="building" />
                    <span>
                      {t('Store manager', 'مسؤول الفرع')}
                      <br />
                      <small>{storeTitle(ar)}</small>
                    </span>
                  </button>
                </div>
                <Btn kind="quiet" onClick={() => menu('accounts')}>
                  {t('Other demo accounts', 'حسابات تجريبية أخرى')}
                </Btn>
              </>
            ) : (
              <>
                {comparison && (
                  <>
                    <Note>
                      {t('Each demo account has separate permissions.', 'لكل حساب تجريبي صلاحياته المستقلة.')}
                    </Note>
                    <Btn kind="line" onClick={() => navigate('worker', 'home', '', false, true)}>
                      {t('Return to', 'عودة إلى')} {named(focusPerson, ar)}
                    </Btn>
                  </>
                )}
                <div className="sg-personas">
                  {(Object.keys(routes) as Role[]).map((r) => (
                    <button
                      data-role={r}
                      key={r}
                      aria-pressed={r === role}
                      onClick={() => navigate(r, routes[r][0], '', false, false)}
                    >
                      <I name={names[routes[r][0]][2]} />
                      {t(...roleLabels[r])}
                      {role === r && <I name="check" size={16} />}
                    </button>
                  ))}
                </div>
                <Note>
                  {t(
                    'Switching roles keeps your progress in this browser.',
                    'يُحفظ تقدّمك في هذا المتصفح عند تغيير الدور.',
                  )}{' '}
                  {(role !== 'delegate' ||
                    (data.delegate && request.storeId === data.requests[0].storeId)) && (
                    <>
                      <bdi>{primary.requestId}</bdi> · {t(...labels[primary.stage])}
                    </>
                  )}
                </Note>
              </>
            )}
            {challenge && (
              <div className="row">
                {themeBtn}
                <Btn kind="line" icon="sparkles" onClick={() => menu('brick')}>
                  {t('Brick', 'بريك')}
                </Btn>
              </div>
            )}
            <Btn kind="line" icon="sliders-horizontal" onClick={() => setTool('preview')}>
              {t('Preview options', 'خيارات المعاينة')}
            </Btn>
          </Modal>
        )}
        {tool === 'preview' && (
          <Modal title={t('Preview options', 'خيارات المعاينة')} close={() => setTool('')}>
            <div className="between">
              <b>MOCK · 2026-12-22</b>
              <div className="row">
                {arabBtn}
                {themeBtn}
              </div>
            </div>
            <div className="tight">
              <h3>{t('Same screen, different width', 'نفس الشاشة بعرض مختلف')}</h3>
              <div className="row">
                {[0, 420, 480, 600].map((n) => (
                  <Btn
                    key={n}
                    small
                    kind={panel === n ? 'main' : 'line'}
                    data-panel={n}
                    onClick={() => {
                      width(n);
                      setTool('');
                    }}
                  >
                    {n ? 'CoWebsite ' + n : 'Standalone Web'}
                  </Btn>
                ))}
              </div>
            </div>
            {!comparison && (
              <a className="day-compare" href="#/gpt/home">
                <I name="columns-2" />
                {t('Compare navigation', 'مقارنة التنقّل')}
              </a>
            )}
            {personalSeat ? (
              <>
                <Btn kind="line" icon="layers" onClick={() => menu('accounts')}>
                  {t('Other demo accounts', 'حسابات تجريبية أخرى')}
                </Btn>
                <Note>
                  {t(
                    'Both layouts share this local January example. Its roster uses the sample range. Reset clears edits in both layouts.',
                    'يتشارك التصميمان مثال يناير المحلي وساعات النطاق التجريبي. تمسح إعادة الضبط تغييرات التصميمين.',
                  )}
                </Note>
              </>
            ) : (
              <>
                <h3>{t('Follow an invitation', 'تتبّع دعوة')}</h3>
                <div className="tight">
                  {data.placements.map((p) => (
                    <button
                      className="sg-choice between"
                      key={p.id}
                      data-fixture={p.id}
                      onClick={() => {
                        focusCase(p.id);
                        navigate('worker', 'discover');
                      }}
                    >
                      <span>
                        {named(candidateById(p.candidateId)!, ar)} <bdi className="muted small">{p.id}</bdi>
                      </span>
                      <strong>
                        {p.stage === 'invited' &&
                        (!p.rate || candidateById(p.candidateId)?.idCardStatus !== 'Verified')
                          ? t('Ineligible', 'غير مؤهّل')
                          : t(...labels[p.stage])}
                      </strong>
                    </button>
                  ))}
                </div>
              </>
            )}
            <Btn
              kind="line"
              onClick={() => {
                arm(true);
                setTool('');
              }}
            >
              {t('Fail next save', 'محاكاة فشل الحفظ التالي')}
            </Btn>
            <Btn kind="quiet" onClick={() => setTool('reset')}>
              {t('Reset preview', 'إعادة ضبط المعاينة')}
            </Btn>
          </Modal>
        )}
        {tool === 'reset' && (
          <Modal title={t('Clear local changes?', 'مسح التغييرات المحلية؟')} close={() => setTool('')}>
            <Btn
              kind="bad"
              onClick={() => {
                if (!persist({ ...(comparison ? initialDay() : seed()), epoch: crypto.randomUUID() })) return;
                location.hash = '/gpt' + (variant ? '/' + variant : '');
                location.reload();
              }}
            >
              {t('Reset and start over', 'مسح والبدء من جديد')}
            </Btn>
          </Modal>
        )}
        {tool === 'brick' &&
          (personalSeat && role === 'employer' ? (
            <Modal title="Brick · Reply Card" close={() => setTool('')}>
              <Note>
                {storeTitle(ar)} ·{' '}
                {t(
                  'Review the hours yourself. Brick cannot approve.',
                  'راجع ساعات الدوام بنفسك. بريك لا يستطيع اعتمادها.',
                )}
              </Note>
            </Modal>
          ) : (
            <Brick dismiss={() => setTool('')} />
          ))}
        {dbError && (
          <Modal
            title={
              dbError === 'conflict'
                ? t('Another tab changed this workspace', 'تغيّر السجل في نافذة أخرى')
                : t('Save failed', 'فشل الحفظ')
            }
            close={() => db('')}
            footer={
              <>
                <Btn kind="line" onClick={() => db('')}>
                  {t('Return to edit', 'متابعة التعديل')}
                </Btn>
                {dbError === 'conflict' && (
                  <Btn onClick={() => location.reload()}>{t('Reload latest', 'تحديث البيانات')}</Btn>
                )}
              </>
            }
          >
            <Note tone="red">
              {dbError === 'conflict'
                ? t(
                    'Saving is blocked to protect newer changes. Copy unsaved text before reloading. The roster keeps a separate draft for conflict review.',
                    'توقّف الحفظ لحماية التعديلات الأحدث. انسخ النص غير المحفوظ قبل التحديث. تُحفظ مسودة الدوام بشكل مستقل للمراجعة.',
                  )
                : t(
                    'Browser storage is unavailable. Nothing was confirmed. Keep this tab open, restore storage and retry.',
                    'التخزين غير متاح. لم يتم تأكيد العملية. أبقِ النافذة مفتوحة وأعد المحاولة بعد إتاحة التخزين.',
                  )}
            </Note>
          </Modal>
        )}
        {failed && (
          <Modal
            title={t('Couldn’t save', 'تعذّر الحفظ')}
            close={() => fail(false)}
            footer={<Btn onClick={() => fail(false)}>{t('Return to edit', 'متابعة التعديل')}</Btn>}
          >
            <Note tone="amber">
              {t(
                'Your entry is still here. Check it, then save again. No changes were applied.',
                'ما أدخلته ما زال هنا. راجعه ثم احفظ مجددًا. لم يُطبّق أي تغيير.',
              )}
            </Note>
          </Modal>
        )}
        {toast && (
          <div role="status" className="sg-toast">
            {toast}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
// Opening a warm palette should not render the candidate list again.
function SearchLayer({ controller }: { controller: RefObject<((v: boolean) => void) | null> }) {
  const [shown, show] = useState(false);
  useLayoutEffect(() => {
    controller.current = show;
    return () => {
      controller.current = null;
    };
  }, [controller]);
  return shown ? <Palette dismiss={() => show(false)} /> : null;
}
function Palette({ dismiss }: { dismiss: () => void }) {
  const { t, ar, role, go, switchSeat, data, personalSeat, person } = useHub();
  const [q, setQ] = useState(''),
    [idx, setIdx] = useState(0);
  const entries = personalSeat
    ? [
        ...routes.worker.map((s) => ({
          text: t(names[s][0], names[s][1]) + ' · ' + t('Personal', 'شخصي'),
          icon: names[s][2],
          action: () => switchSeat('worker', s),
        })),
        {
          text: t('Work history PDF', 'ملف سجل العمل') + ' · ' + named(person, ar),
          icon: 'file-check',
          action: () => switchSeat('worker', 'profile', workHistory.id),
        },
        {
          text: t('Timesheets', 'سجلات الدوام') + ' · ' + storeTitle(ar),
          icon: 'clock',
          action: () => switchSeat('employer', 'hours'),
        },
        ...teamHours(data).map((a) => ({
          text: a.id + ' · ' + named(a, ar) + ' · ' + storeTitle(ar),
          icon: 'building',
          action: () => switchSeat('employer', 'hours', a.id),
        })),
        ...data.requests.map((r) => ({
          text: r.id + ' · ' + t(r.titleEn, r.titleAr),
          icon: 'briefcase-business',
          action: () => switchSeat('worker', 'discover', r.id),
        })),
      ]
    : [
        ...routes[role].map((s) => ({
          text: t(names[s][0], names[s][1]),
          icon: names[s][2],
          action: () => go(s),
        })),
        ...(Object.keys(routes) as Role[]).map((r) => ({
          text: t(...roleLabels[r]),
          icon: 'layers',
          action: () => switchSeat(r),
        })),
      ];
  if (role === 'staff')
    entries.push(
      ...candidates.map((c) => ({
        text: named(c, ar) + ' · ' + c.id,
        icon: 'user',
        action: () => go('people', c.id),
      })),
    );
  if (role === 'admin')
    entries.push(
      ...stores.map((s) => ({
        text: named(s, ar) + ' · ' + s.id,
        icon: 'building',
        action: () => go('orgs', s.id),
      })),
    );
  if (!personalSeat && role !== 'admin' && role !== 'group' && (role !== 'delegate' || data.delegate))
    entries.unshift(
      ...data.placements
        .filter((p) =>
          role === 'worker'
            ? p.id === data.current
            : role === 'delegate' || role === 'employer'
              ? data.requests.some(
                  (r) =>
                    r.id === p.requestId &&
                    r.companyId === data.requests[0].companyId &&
                    (role !== 'delegate' || r.storeId === data.requests[0].storeId) &&
                    placed(p),
                )
              : role === 'finance'
                ? p.hours > 0
                : true,
        )
        .map((p) => ({
          text: p.requestId + ' · ' + named(candidateById(p.candidateId)!, ar) + ' · ' + p.id,
          icon: 'briefcase-business',
          action: () =>
            go(
              role === 'worker'
                ? 'invites'
                : role === 'staff'
                  ? 'queue'
                  : role === 'support'
                    ? 'cases'
                    : role === 'finance'
                      ? 'salary'
                      : 'hours',
              p.id,
            ),
        })),
    );
  const found = entries.filter((e) => e.text.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 16);
  return (
    <Modal title={t('Search or jump to…', 'ابحث أو انتقل إلى…')} close={dismiss}>
      <input
        data-first=""
        type="search"
        value={q}
        placeholder={t('Name, request, role…', 'الاسم، الطلب، الدور…')}
        aria-label={t('Search', 'البحث')}
        onChange={(e) => {
          setQ(e.target.value);
          setIdx(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            found[idx]?.action();
          }
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            const n = Math.max(0, Math.min(found.length - 1, idx + (e.key === 'ArrowDown' ? 1 : -1)));
            setIdx(n);
            document.getElementById('sg-result-' + n)?.scrollIntoView({ block: 'nearest' });
          }
        }}
      />
      <div className="sg-results">
        {found.map((x, i) => (
          <button id={'sg-result-' + i} key={x.text + i} onClick={x.action} aria-current={idx === i}>
            <I name={x.icon} />
            {x.text}
          </button>
        ))}
        {!found.length && t('No matches', 'لا توجد نتائج')}
      </div>
    </Modal>
  );
}
