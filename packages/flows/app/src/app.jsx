import { useState, useRef, useEffect } from 'react';
import {
  Brand,
  CoLogo,
  Mark,
  C,
  Dots,
  Face,
  Ic,
  S,
  ar,
  area,
  closeToast,
  ctx,
  day,
  draw,
  go,
  morph,
  nm,
  span,
  t,
  up,
} from './ui';
import { BOARD, CO, GROUPS, NEWCO, P, REQS, ST, TODAY } from './data/data';
import { Bills, Coverage, Staffing, dayRows, mine } from './company/pages';
import { AsBar, Companies, Costs, Desk, MoneyIn, Payout, QUEUE } from './team/sheets';
import { Hours, People, Requests } from './team/pages';
import { toCheck } from './data/more';
import { EVERY, Every } from './every';
import { Company } from './company/sheets';
import { Lost, OffBar, Reports, Setup, Start } from './team/settings';
import { Find, Pay, Today } from './worker/pages';
import { Profile } from './worker/profile';
import { Hello } from './first/hello';
import { FIRST } from './first/pages';
import { flip } from './first/reset';
import { unread } from './worker/sheets';
import { Stack, open } from './kit';

export const SPACES = {
  me: {
    en: 'Noor Salem',
    ar: 'نور سالم',
    sub: 'Your shifts, pay and profile',
    first: 'Just joined',
    icon: () => <Face p={P[0]} s="46" />,
    tabs: [
      ['today', 'Today', 'sun'],
      ['find', 'Find work', 'search'],
      ['pay', 'Pay', 'coin'],
      ['profile', 'Profile', 'me'],
    ],
  },
  co: {
    get en() {
      return GROUPS.dg.en;
    },
    get ar() {
      return GROUPS.dg.ar;
    },
    sub: '5 stores, 2 companies',
    first: 'Registered today',
    icon: () => <CoLogo co={S.fresh ? null : 'dana'} name={nm(NEWCO)} s={46} />,
    tabs: [
      ['coverage', 'Coverage', 'board'],
      ['staffing', 'Get people', 'ask'],
      ['bills', 'Bills', 'bill'],
      ['company', 'Company', 'bag'],
    ],
  },
  sh: {
    en: 'StudentHub team',
    ar: 'فريق StudentHub',
    sub: 'Requests, people and hours',
    first: 'Before anything has come in',
    icon: () => <Mark s={46} />,
    tabs: [
      ['desk', 'Today', 'sun'],
      ['requests', 'Requests', 'inbox'],
      ['people', 'People', 'people'],
      ['companies', 'Companies', 'bag'],
      ['hours', 'Pay', 'coin'],
    ],
  },
};
/* the name on each side; on a first day the person and the company are new too */
const called = (k) => (k === 'me' ? nm(P[0]) : k === 'co' && S.fresh ? nm(NEWCO) : nm(SPACES[k]));
export const UNDER = {
  payout: 'hours',
  moneyin: 'hours',
  costs: 'hours',
};
export const tabsOf = () =>
  S.scope && ctx() === 'co'
    ? SPACES.co.tabs.slice(0, 1)
    : ctx() === 'me' && ['start', 'lost', 'every', 'hello'].includes(S.view)
      ? []
      : SPACES[ctx()].tabs;
export const Sq = ({ k }) => <span className={'sq' + (k === 'me' ? ' me' : '')}>{SPACES[k].icon()}</span>;
export const badge = (v) =>
  S.fresh && v !== 'today'
    ? 0
    : v === 'today'
      ? S.offers.length
      : v === 'coverage'
        ? dayRows(TODAY).filter((b) => b.status === 'open').length
        : v === 'desk'
          ? QUEUE().length
          : v === 'hours' && S.sheet === 'ready'
            ? toCheck()
            : v === 'staffing' && mine() && mine().shared && !mine().yes.length && !mine().asked.length
              ? 1
              : 0;
export const skip = (h) => {
  S.skew += h * 36e5;
  draw();
};
export const restart = () => {
  try {
    sessionStorage.removeItem('sh');
  } catch {
    /* storage can be refused; starting over still works */
  }
  location.hash = '';
  location.reload();
};
export const Palette = () => {
  const [q, setQ] = useState(''),
    [i, setI] = useState(0),
    el = useRef();
  useEffect(() => el.current.focus(), []);
  const lang = () =>
    up({
      lang: ar() ? 'en' : 'ar',
      palette: false,
    });
  const all = [
    ...Object.entries(SPACES).flatMap(([k, s]) =>
      s.tabs.map((x) => ({
        n: t(x[1]),
        s: nm(s),
        i: <Ic n={x[2]} />,
        f: () => go(x[0]),
      })),
    ),
    ...BOARD.filter((b) => b.status === 'open').map((b) => ({
      n: t('Fill {s}, {d}', {
        s: nm(ST[b.st]),
        d: day(b.d),
      }),
      s: span(b.s, b.e),
      i: <Dots n={1} />,
      f: () =>
        go('coverage', {
          day: b.d,
          gap: b.id,
        }),
    })),
    ...(q.length > 1 && !S.fresh
      ? EVERY.flatMap((g) =>
          g[1].map((f) => ({
            n: t(f[0]),
            k: f[0],
            s: t(g[0]),
            i: <Ic n="arrow" flip />,
            f: () => {
              S.palette = false;
              f[2]();
            },
          })),
        )
      : []),
    {
      n: ar() ? 'English' : 'العربية',
      s: t('Language'),
      i: <Ic n="ask" />,
      f: lang,
    },
    {
      n: t('Jump ahead one hour'),
      s: t('Preview'),
      i: <Ic n="next" flip />,
      f: () => {
        skip(1);
        up({
          palette: false,
        });
      },
    },
    {
      n: t('Start the preview over'),
      s: t('Preview'),
      i: <Ic n="undo" />,
      f: restart,
    },
    ...(q.length > 1 && !S.fresh
      ? P.map((p, n) => ({
          n: nm(p),
          k: p.en + p.ar + p.code,
          s: area(p.area),
          i: <Face p={p} s="36" />,
          f: () =>
            go('people', {
              q: p.en,
              sel: 0,
              fullt: false,
              fl: {},
              pane: innerWidth > 1180 ? false : 'p',
            }),
        }))
      : []),
  ];
  const res = all
      .filter((x) => (x.n + ' ' + x.s + ' ' + (x.k || '')).toLowerCase().includes(q.trim().toLowerCase()))
      .slice(0, 30),
    cur = Math.min(i, res.length - 1);
  const key = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setI(Math.max(0, Math.min(res.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1))));
    }
    if (e.key === 'Enter' && res[cur]) {
      e.preventDefault();
      res[cur].f();
    }
  };
  useEffect(() => {
    const o = document.querySelector('.pal li.on');
    o &&
      o.scrollIntoView({
        block: 'nearest',
      });
  }, [cur]);
  return (
    <div
      className="pal"
      onClick={(e) =>
        e.target.classList.contains('pal') &&
        up({
          palette: false,
        })
      }
    >
      <div role="dialog" aria-label={t('Search')}>
        <input
          id="palq"
          ref={el}
          placeholder={t('Go to a person, a shift or a page')}
          aria-label={t('Search')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setI(0);
          }}
          onKeyDown={key}
          autoComplete="off"
        />
        <ul role="listbox">
          {res.map((x, n) => (
            <li
              key={n}
              role="option"
              aria-selected={n === cur}
              className={n === cur ? 'on' : ''}
              onMouseMove={() => n !== cur && setI(n)}
              onClick={x.f}
            >
              <span
                style={{
                  width: '36px',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {x.i}
              </span>
              <b
                className="grow"
                style={{
                  fontWeight: '600',
                }}
              >
                {x.n}
              </b>
              <span className="sub sm">{x.s}</span>
            </li>
          ))}
          {!res.length && (
            <p
              className="sub"
              style={{
                padding: '16px',
              }}
            >
              {t('Nothing by that name')}
            </p>
          )}
        </ul>
      </div>
    </div>
  );
};
export const PAGES = {
  desk: Desk,
  companies: Companies,
  payout: Payout,
  moneyin: MoneyIn,
  costs: Costs,
  company: Company,
  setup: Setup,
  reports: Reports,
  start: Start,
  hello: Hello,
  lost: Lost,
  every: Every,
  today: Today,
  find: Find,
  pay: Pay,
  profile: Profile,
  coverage: Coverage,
  staffing: Staffing,
  bills: Bills,
  requests: Requests,
  people: People,
  hours: Hours,
};
export const Tabs = ({ cls, icons }) => (
  <nav className={cls} aria-label={t('Pages')}>
    {tabsOf().map(([v, l, ic]) => {
      const n = badge(v),
        on = (UNDER[S.view] || S.view) === v;
      return (
        <button key={v} className={on ? 'on' : ''} aria-current={on ? 'page' : null} onClick={() => go(v)}>
          {icons && <Ic n={ic} s="23" />}
          {icons ? <span>{t(l)}</span> : t(l)}
          {n > 0 && <span className="n">{n}</span>}
          {on && <i className="d" />}
        </button>
      );
    })}
  </nav>
);
/* a first-day page steps aside once there is something real to show */
const begun = (v) =>
  v === 'requests' ? REQS.length > 0 : v === 'desk' ? QUEUE().length > 0 : v === 'staffing' && !!mine();
export const App = () => {
  const small = innerWidth <= 940,
    Page = (S.fresh && !begun(S.view) && FIRST[S.view]) || PAGES[S.view];
  /* light always, unless this person picked dark themselves */
  document.documentElement.dataset.theme = S.dark ? 'dark' : 'light';
  document.documentElement.lang = S.lang;
  document.documentElement.dir = ar() ? 'rtl' : 'ltr';
  try {
    sessionStorage.setItem(
      'sh',
      JSON.stringify({
        lang: S.lang,
        dark: S.dark,
      }),
    );
  } catch (e) {}
  return (
    <>
      <svg
        width="0"
        height="0"
        style={{
          position: 'absolute',
        }}
        aria-hidden="true"
      >
        <clipPath id="round">
          <circle cx="20" cy="20" r="20" />
        </clipPath>
      </svg>
      <header className="bar">
        <div
          className="row"
          style={{
            gap: '16px',
          }}
        >
          <Brand />
          <button
            className="who"
            aria-expanded={!!S.menu}
            onClick={() =>
              up({
                menu: !S.menu,
              })
            }
          >
            <Sq k={ctx()} />
            {S.scope && ctx() === 'co' ? nm(CO[ST[S.scope].co]) + C() + nm(ST[S.scope]) : called(ctx())}
            <Ic n="down" s="17" />
          </button>
        </div>
        {small ? <span /> : <Tabs cls="tabs" />}
        <div
          className="row push"
          style={{
            gap: '8px',
          }}
        >
          <button
            className="chip only-l"
            style={{
              background: 'none',
            }}
            lang={ar() ? 'en' : 'ar'}
            onClick={() =>
              morph({
                lang: ar() ? 'en' : 'ar',
                brief: '',
              })
            }
          >
            {ar() ? 'English' : 'العربية'}
          </button>
          <button
            className="round"
            aria-label={t('Search')}
            onClick={() =>
              up({
                palette: true,
              })
            }
          >
            <Ic n="search" />
          </button>
          <button
            className="round bell"
            aria-label={t('Updates') + (unread() ? ', ' + unread() : '')}
            onClick={() => open('news')}
          >
            <Ic n="bell" />
            {unread() > 0 && <i />}
          </button>
        </div>
      </header>
      <AsBar />
      <OffBar />
      {S.menu && (
        <div
          className="menu"
          onClick={() =>
            up({
              menu: false,
            })
          }
        >
          <div role="menu">
            {Object.entries(SPACES).map(([k, s], at_) => (
              <button
                key={at_}
                role="menuitem"
                className={ctx() === k ? 'on' : ''}
                onClick={() =>
                  go(s.tabs[0][0], {
                    menu: false,
                  })
                }
              >
                <Sq k={k} />
                <span className="grow">
                  <b>{called(k)}</b>
                  <br />
                  <span className="sub sm">{t(S.fresh ? s.first : s.sub)}</span>
                </span>
                {ctx() === k && <Ic n="check" />}
              </button>
            ))}
            <hr />
            <div className="mm">
              {[
                ['Settings', () => go('setup'), ctx() === 'sh'],
                ['Reports', () => go('reports'), ctx() === 'sh'],
                ['Your account', () => open('account'), 1],
                ['Get help', () => open('help'), 1],
                ['Front page', () => go('start'), 1],
                ['Every feature', () => go('every'), !S.fresh],
                [S.fresh ? 'See it in full swing' : 'See it brand new', () => flip(), 1],
                [S.dark ? 'Light look' : 'Dark look', () => up({ dark: !S.dark }), 1],
                [
                  ar() ? 'English' : 'العربية',
                  () =>
                    morph({
                      lang: ar() ? 'en' : 'ar',
                      brief: '',
                      menu: false,
                    }),
                  small,
                ],
              ]
                .filter((x) => x[2])
                .map((x, at_) => (
                  <button
                    key={at_}
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      S.menu = false;
                      x[1]();
                    }}
                  >
                    {t(x[0])}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
      <main>
        <Page key={S.view} />
        <p className="foot-note">{t('A design preview. Every person, company and amount is made up.')}</p>
      </main>
      {small && tabsOf().length > 1 && <Tabs cls="dock" icons />}
      <Stack />
      {S.palette && <Palette />}
      <div className="toasts" role="status" aria-live="polite">
        {S.toasts.map((x) => (
          <div key={x.id}>
            <span className="grow">{x.msg}</span>
            {x.action && (
              <button
                onClick={() => {
                  closeToast(x.id);
                  x.action();
                }}
              >
                {x.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
};
