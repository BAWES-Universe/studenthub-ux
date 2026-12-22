import { useEffect, useState } from 'react';
import type { LookProps } from '../registry';
import { BrickPanel } from './BrickPanel';
import { CommandPalette } from './CommandPalette';
import { Discover } from './Discover';
import { AdminPages, CaseView, EmployerPages, FinancePages, StaffPages, WorkerPages } from './RoleViews';
import { StaffSearch } from './StaffSearch';
import './grok.css';
import { t } from './i18n';
import { go, parseRoute, roleHome } from './route';
import { StoreProvider, useStore } from './store';
import type { Role, Route } from './types';
import { MockBar } from './ui';

const WORKER_NAV = ['today', 'discover', 'invitations', 'profile', 'applications', 'shifts', 'hours', 'pay'] as const;
const EMPLOYER_NAV = ['requests', 'shortlist', 'placements', 'hours', 'salary', 'invoices'] as const;
const STAFF_NAV = ['search', 'queues', 'contacts', 'documents', 'exceptions', 'handoffs'] as const;
const ADMIN_NAV = ['orgs', 'grants', 'audit', 'oversight'] as const;
const FINANCE_NAV = ['hours', 'import', 'adjustments', 'export', 'invoices'] as const;

function navHref(role: Role, page: string) {
  if (role === 'worker' && page === 'discover') return '#/grok-bot/discover';
  if (role === 'worker') return `#/grok-bot/worker/${page}`;
  if (role === 'employer') return `#/grok-bot/employer/${page}`;
  if (role === 'staff') return `#/grok-bot/staff/${page}`;
  if (role === 'admin') return `#/grok-bot/admin/${page}`;
  return `#/grok-bot/finance/${page}`;
}

function navItems(role: Role): readonly string[] {
  if (role === 'worker') return WORKER_NAV;
  if (role === 'employer') return EMPLOYER_NAV;
  if (role === 'staff') return STAFF_NAV;
  if (role === 'admin') return ADMIN_NAV;
  return FINANCE_NAV;
}

function currentPage(route: Route, role: Role): string {
  if (route.name === 'discover' || route.name === 'invite') return 'discover';
  if (route.name === 'worker' || route.name === 'employer' || route.name === 'staff' || route.name === 'admin' || route.name === 'finance') {
    return route.page;
  }
  if (route.name === 'case') return role === 'staff' ? 'queues' : 'hours';
  return 'discover';
}

function GrokApp() {
  const { state, patch, reset } = useStore();
  const [route, setRoute] = useState<Route>(() => parseRoute());

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const t0 = performance.now();
        patch({ paletteOpen: true });
        const ms = performance.now() - t0;
        (window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ = {
          ...((window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ ?? {}),
          paletteOpenMs: ms,
        };
      }
      if (e.key === '/' && !typing) {
        e.preventDefault();
        const focus = (window as unknown as { __GB_FOCUS_SEARCH__?: () => void }).__GB_FOCUS_SEARCH__;
        if (focus) focus();
        else {
          const el = document.querySelector<HTMLInputElement>('[data-gb-search="1"]');
          el?.focus();
        }
      }
      if (e.key === 'Escape') patch({ paletteOpen: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [patch]);

  useEffect(() => {
    if (route.name === 'staff') patch({ role: 'staff' });
    if (route.name === 'employer') patch({ role: 'employer' });
    if (route.name === 'admin') patch({ role: 'admin' });
    if (route.name === 'finance') patch({ role: 'finance' });
    if (route.name === 'worker' || route.name === 'discover' || route.name === 'invite') patch({ role: 'worker' });
  }, [route, patch]);

  const { lang } = state;
  const page = currentPage(route, state.role);
  const items = navItems(state.role);

  return (
    <div className="gb" data-theme={state.theme} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className={`gb-shell ${state.panel ? 'is-panel' : ''}`}>
        <header className="gb-top">
          <div className="gb-brand">
            <strong>{t(lang, 'brand')}</strong>
            <span className="gb-kicker">
              {t(lang, 'look')} · {t(lang, 'keyboard')}
            </span>
          </div>
          <MockBar lang={lang} />
          <a className="gb-btn ghost" href="#/">
            {t(lang, 'backLooks')}
          </a>
          <div className="gb-roles">
            {(['worker', 'employer', 'staff', 'admin', 'finance'] as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                className={state.role === role ? 'is-on' : ''}
                onClick={() => {
                  patch({ role });
                  go(roleHome(role));
                }}
              >
                {t(lang, role)}
              </button>
            ))}
          </div>
          <button type="button" className="gb-btn" onClick={() => patch({ paletteOpen: true })}>
            ⌘K
          </button>
          <button type="button" className="gb-btn" onClick={() => patch({ lang: lang === 'en' ? 'ar' : 'en' })}>
            {lang === 'en' ? t(lang, 'arabic') : t(lang, 'english')}
          </button>
          <button type="button" className="gb-btn" onClick={() => patch({ theme: state.theme === 'light' ? 'dark' : 'light' })}>
            {state.theme === 'light' ? t(lang, 'dark') : t(lang, 'light')}
          </button>
          <button type="button" className={`gb-btn ${state.panel ? 'primary' : ''}`} onClick={() => patch({ panel: !state.panel })}>
            {t(lang, 'panel')}
          </button>
          <button type="button" className="gb-btn" onClick={() => patch({ brickOpen: !state.brickOpen })}>
            {t(lang, 'brick')}
          </button>
          <button type="button" className="gb-btn ghost" onClick={reset}>
            {t(lang, 'reset')}
          </button>
        </header>

        <nav className="gb-nav">
          {items.map((item) => (
            <a key={item} href={navHref(state.role, item)} className={page === item ? 'is-on' : ''}>
              {t(lang, item as Parameters<typeof t>[1])}
            </a>
          ))}
        </nav>

        <main className="gb-main">
          {route.name === 'discover' && <Discover inviteId={route.inviteId} />}
          {route.name === 'invite' && <Discover inviteId={route.inviteId} expiredPage />}
          {route.name === 'home' && <Discover />}
          {route.name === 'worker' && <WorkerPages page={route.page} />}
          {route.name === 'employer' && <EmployerPages page={route.page} />}
          {route.name === 'staff' && route.page === 'search' && <StaffSearch candidateId={route.candidateId} />}
          {route.name === 'staff' && route.page !== 'search' && <StaffPages page={route.page} />}
          {route.name === 'admin' && <AdminPages page={route.page} />}
          {route.name === 'finance' && <FinancePages page={route.page} />}
          {route.name === 'case' && <CaseView caseId={route.caseId} />}
          {route.name === 'brick' && <Discover />}
        </main>

        <footer className="gb-foot">
          {t(lang, 'mock')} · {t(lang, 'demoLoop')}: invitation → hours → dispute → correct once.
        </footer>
      </div>
      {state.paletteOpen && <CommandPalette />}
      <BrickPanel />
    </div>
  );
}

export function GrokBotLook({ lang }: LookProps) {
  return (
    <StoreProvider lang={lang}>
      <GrokApp />
    </StoreProvider>
  );
}
