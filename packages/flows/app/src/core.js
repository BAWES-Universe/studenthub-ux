import { AREAS, DAYS, P, TODAY } from './data/data';
import { AR } from './words/ar';

/* ---------- state: one object, one synchronous draw ---------- */
export const S = {
  view: 'today',
  lang: 'en',
  /* true = someone's first day: no history, no sample records. Opened with ?state=new or from the name menu. */
  fresh: false,
  palette: false,
  toasts: [],
  skew: 0,
  clockIn: null,
  clockOut: null,
  offers: [
    {
      id: 'o1',
      job: 'j2',
    },
  ],
  mine: [],
  applied: [],
  job: '',
  fitOnly: false,
  sort: 'fit',
  looking: true,
  skills: [...P[0].skills],
  areas: ['Salmiya', 'Hawalli', 'Shuwaikh'],
  day: TODAY,
  gap: null,
  person: null,
  brief: '',
  req: 'r2',
  q: '',
  sel: 0,
  pane: false,
  jobPane: false,
  sheet: 'none',
  prepared: false,
  rowsQ: '',
  rowsStore: '',
  more: 40,
};
export const VIEWS = {
  today: 'me',
  find: 'me',
  pay: 'me',
  profile: 'me',
  start: 'me',
  hello: 'me',
  lost: 'me',
  every: 'me',
  coverage: 'co',
  staffing: 'co',
  bills: 'co',
  company: 'co',
  requests: 'sh',
  people: 'sh',
  hours: 'sh',
  desk: 'sh',
  companies: 'sh',
  payout: 'sh',
  moneyin: 'sh',
  costs: 'sh',
  setup: 'sh',
  reports: 'sh',
};
export const ctx = () => VIEWS[S.view];
/* main.jsx hands over the function that redraws the page */
let paint = () => {};
export const onDraw = (fn) => {
  paint = fn;
};
export const draw = () => paint();
/* something is open over the page, so keys and pastes are not meant for what is behind it */
export const covered = () => !!(S.palette || S.menu || S.stack.length);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const up = (patch) => {
  Object.assign(S, typeof patch === 'function' ? patch(S) : patch);
  draw();
};
/* change with a morph where the browser can do it */
export const morph = (fn) => {
  const run = () => {
    typeof fn === 'function' ? fn() : Object.assign(S, fn);
    draw();
  };
  if (!document.startViewTransition || calm.matches || document.hidden) return run();
  const v = document.startViewTransition(run);
  v.ready.catch(() => {});
  v.finished.catch(() => {});
};
export const go = (view, patch) =>
  morph(() => {
    Object.assign(
      S,
      {
        view,
        palette: false,
        pane: false,
        jobPane: false,
        gap: null,
        stack: [],
        menu: false,
      },
      VIEWS[view] !== 'co'
        ? {
            scope: null,
          }
        : {},
      patch,
    );
    if (location.hash.slice(1) !== view) history.pushState(null, '', '#' + view);
    scrollTo(0, 0);
  });
export let tid = 0;
export const toast = (msg, action, label) => {
  const id = ++tid;
  S.toasts = [
    {
      id,
      msg,
      action,
      label,
    },
  ];
  draw();
  setTimeout(() => {
    S.toasts = S.toasts.filter((x) => x.id !== id);
    draw();
  }, 6500);
};
export const closeToast = (id) =>
  up({
    toasts: S.toasts.filter((x) => x.id !== id),
  });

/* ---------- words, numbers, time ---------- */
export const ar = () => S.lang === 'ar';
/* the checks switch this on to list words that have no Arabic yet */
export const untranslated = { on: false, seen: new Set() };
export const t = (s, v) => {
  if (untranslated.on && ar() && typeof s === 'string' && /[A-Za-z]{2}/.test(s) && !AR[s]) untranslated.seen.add(s);
  let o = (ar() && ((v && v.n === 2 && AR[s + '|2']) || AR[s])) || s;
  if (v) for (const k in v) o = o.split('{' + k + '}').join(v[k]);
  return o;
};
/* the same words in English and in Arabic, for reading what someone else wrote */
export const inBoth = (s) => [s, AR[s]].filter(Boolean);
export const C = () => (ar() ? '، ' : ', ');
export const nm = (o) => (ar() ? o.ar : o.en);
export const first = (p) => (ar() ? p.fa || p.ar : p.fe || p.en);
export const area = (a) => (ar() ? AREAS[a] || t(a) : a);
export const kwd = (n) =>
  (+n).toLocaleString('en', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
export const num = (n) =>
  (+n).toLocaleString('en', {
    maximumFractionDigits: 2,
  });
export const boot = Date.now(),
  T0 = new Date(2026, 11, 22, 15, 56, 0).getTime();
export const now = () => T0 + (Date.now() - boot) + S.skew;
export const nowH = () => {
  const d = new Date(now());
  return d.getDate() > 22 ? 24 : d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
};
export const clock = (h, bare) => {
  const H = Math.floor(h + 1e-6),
    m = Math.round((h - H) * 60),
    a = H % 24 < 12 ? (ar() ? 'ص' : 'AM') : ar() ? 'م' : 'PM';
  const s = (H % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : bare === 2 ? ':00' : '');
  return bare ? s : s + ' ' + a;
};
export const span = (s, e) => (s % 24 < 12 === e % 24 < 12 ? clock(s, 1) : clock(s)) + ' – ' + clock(e);
export const day = (d) => t(DAYS[d]),
  dshort = (d) => (ar() ? t(DAYS[d]).replace('ال', '') : DAYS[d].slice(0, 3));
export const left = (h) => {
  const m = Math.max(0, Math.round(h * 60));
  return m < 60
    ? t('{n} min', {
        n: m,
      })
    : t('{h} h {m} min', {
        h: Math.floor(m / 60),
        m: m % 60,
      });
};
export const patHours = (p) => p.reduce((a, x) => a + x[2] - x[1], 0);
export const patText = (p) => p.map((x) => dshort(x[0])).join(ar() ? '، ' : ', ');
export const list = (a) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(ar() ? '، ' : ', ') + (ar() ? ' و' : ' and ') + a[a.length - 1];

export const MONTHS = {
  Jan: 'يناير',
  Feb: 'فبراير',
  Mar: 'مارس',
  Apr: 'أبريل',
  May: 'مايو',
  Jun: 'يونيو',
  Jul: 'يوليو',
  Aug: 'أغسطس',
  Sep: 'سبتمبر',
  Oct: 'أكتوبر',
  Nov: 'نوفمبر',
  Dec: 'ديسمبر',
};
export const dt = (s) => (ar() && typeof s === 'string' ? s.replace(/[A-Z][a-z]+/g, (m) => MONTHS[m] || m) : s);

export const innerPhone = () => innerWidth <= 940;
