import { AREAS, CO, HOURS, ISSUES, MAHA, P, ROLES, SKILLS, ST, UNIS, rng } from './data';
import { S, ar, t } from '../ui';

/* More made-up records: the depth behind every person, company and payment. */
export const R2 = rng(7),
  pk = (a) => a[Math.floor(R2() * a.length)];
export const L10 = {
  // small word lists, English to Arabic, also what the Lists page shows
  Nationality: {
    Kuwaiti: 'كويتي',
    Egyptian: 'مصري',
    Lebanese: 'لبناني',
    Jordanian: 'أردني',
    Indian: 'هندي',
    Syrian: 'سوري',
  },
  Bank: {
    'Gulf Demo Bank': 'بنك الخليج التجريبي',
    'Kuwait Demo Bank': 'بنك الكويت التجريبي',
    'Burgan Demo Bank': 'بنك برقان التجريبي',
  },
  Degree: {
    Diploma: 'دبلوم',
    Bachelor: 'بكالوريوس',
    'High school': 'ثانوية',
  },
  Major: {
    Business: 'إدارة أعمال',
    Design: 'تصميم',
    Engineering: 'هندسة',
    Marketing: 'تسويق',
    Science: 'علوم',
  },
  Tag: {
    'Fast learner': 'سريع التعلم',
    'Good with customers': 'ممتاز مع العملاء',
    'Opens stores': 'يفتح الفروع',
    'Has a car': 'لديه سيارة',
  },
  Certificate: {
    'Food safety': 'سلامة الغذاء',
    'First aid': 'إسعافات أولية',
    'Experience letter': 'شهادة خبرة',
  },
  Currency: {
    KWD: 'د.ك.',
  },
  Mall: {
    'The Avenues': 'الأفنيوز',
    'Salmiya Souq': 'سوق السالمية',
    'Sharq Mall': 'سوق شرق',
  },
};
export const word = (w) => {
  if (ar()) {
    for (const k in L10) if (L10[k][w]) return L10[k][w];
    const named = Object.values(CO).find((c) => c.en === w);
    if (named) return named.ar;
    return AREAS[w] || SKILLS[w] || UNIS[w] || ROLES[w] || t(w);
  }
  return w;
};
/* the lists behind every form, edited on the Lists page */
export const CATS = () => [
  ['Areas', Object.keys(AREAS)],
  ['Banks', Object.keys(L10.Bank)],
  ['Nationalities', Object.keys(L10.Nationality)],
  ['Universities', Object.keys(UNIS)],
  ['Degrees', Object.keys(L10.Degree)],
  ['Subjects', Object.keys(L10.Major)],
  ['Skills', Object.keys(SKILLS)],
  ['Tags', Object.keys(L10.Tag)],
  ['Malls', Object.keys(L10.Mall)],
  ['Brands', Object.values(CO).flatMap((c) => (c.group ? [c.en] : []))],
  ['Currencies', ['KWD']],
];
/* the choices a form offers: added ones are in, hidden ones are out, and what the record already says stays */
export const opts = (n, held) =>
  [...CATS().find((c) => c[0] === n)[1], ...(S.f['ct_' + n] || [])].filter(
    (x) => !S.ok['hide' + n + x] || [].concat(held).includes(x),
  );
P.forEach((p, n) => {
  const y = R2();
  Object.assign(p, {
    gender: p.look.g === 'f' ? 'Woman' : 'Man',
    age: 18 + Math.floor(R2() * 9),
    nat: pk(Object.keys(L10.Nationality)),
    momK: R2() > 0.8,
    licence: R2() > 0.5,
    video: R2() > 0.6,
    cv: R2() > 0.25,
    committed: R2() > 0.7,
    bank: y > 0.06 ? pk(Object.keys(L10.Bank)) : null,
    acct: String(1000 + Math.floor(R2() * 8999)),
    cur: 'KWD',
    complete: R2() > 0.2,
    exp: pk(['None yet', 'Under a year', '1 to 2 years', '3 years or more']),
    studying: R2() > 0.2,
    grad: String(2025 + Math.floor(R2() * 5)),
    degree: pk(Object.keys(L10.Degree)),
    major: pk(Object.keys(L10.Major)),
    created: pk(['2024', '2025', '2026']),
    updated: pk(['This week', 'This month', 'Earlier']),
    since: pk(['2025', '2026']),
    idState: n % 23 === 4 ? 'Expired' : n % 17 === 3 ? 'Ends soon' : p.verified ? 'Valid' : 'Missing',
    certs: R2() > 0.7 ? [pk(['Food safety', 'First aid'])] : [],
    tags: R2() > 0.5 ? [pk(Object.keys(L10.Tag))] : [],
    full: n % 19 === 5,
    idle: !p.active && R2() > 0.5,
  });
});
Object.assign(P[0], {
  age: 20,
  nat: 'Kuwaiti',
  bank: 'Kuwait Demo Bank',
  acct: '4821',
  cv: true,
  video: false,
  licence: true,
  committed: true,
  complete: true,
  studying: true,
  grad: '2028',
  degree: 'Bachelor',
  major: 'Marketing',
  idState: 'Valid',
  certs: ['Food safety'],
  tags: ['Good with customers'],
  full: false,
  idle: false,
});

/* the 28 ways the team can filter people today, all of them working */
export const FILTERS = [
  [
    'About them',
    [
      ['Tags', (p) => p.tags],
      ['Gender', (p) => p.gender],
      ['Age', (p) => (p.age < 21 ? '18 to 20' : p.age < 24 ? '21 to 23' : '24 or older')],
      ['Nationality', (p) => p.nat],
      ['Kuwaiti mother', (p) => p.momK],
      ['Lives in', (p) => p.area],
      ['Driving licence', (p) => p.licence],
      ['Bank', (p) => p.bank || 'None yet'],
      ['Paid in', (p) => p.cur],
    ],
  ],
  [
    'Their profile',
    [
      ['Intro video', (p) => p.video],
      ['CV', (p) => p.cv],
      ['Profile finished', (p) => p.complete],
      ['Committed', (p) => p.committed],
      ['Joined in', (p) => p.created],
      ['Last updated', (p) => p.updated],
    ],
  ],
  [
    'Skills and studies',
    [
      ['Good at', (p) => p.skills],
      ['Experience', (p) => p.exp],
      ['Studies at', (p) => p.uni],
      ['Studying now', (p) => p.studying],
      ['Finishes in', (p) => p.grad],
      ['Degree', (p) => p.degree],
      ['Subject', (p) => p.major],
      ['Certificates', (p) => p.certs],
    ],
  ],
  [
    'Work now',
    [
      ['Working now', (p) => p.active],
      ['Company', (p) => (p.active ? CO[ST[p.store].co].en : [])],
      ['Store', (p) => (p.active ? ST[p.store].en : [])],
      ['Started in', (p) => (p.active ? p.since : [])],
      ['Civil ID is', (p) => p.idState],
    ],
  ],
];
export const fval = (f, p) => {
  const v = f(p);
  return v === true ? ['Yes'] : v === false ? ['No'] : Array.isArray(v) ? v : [v];
};

/* companies: what the team keeps on each one */
export const MGR = [
  {
    en: 'Dana Al-Sabti',
    ar: 'دانة السبتي',
    job: 'Owner',
    can: ['cover', 'hire', 'hours', 'bills', 'team'],
    stores: 'all',
    look: {
      g: 'f',
      skin: '#e6b58c',
      top: '#5b1031',
      bg: '#ffd3e0',
      hair: '#111118',
      style: 'long',
    },
  },
  {
    en: 'Hassan Taleb',
    ar: 'حسن طالب',
    job: 'Store manager',
    can: ['cover', 'hours'],
    stores: ['salmiya'],
    look: {
      g: 'm',
      skin: '#d39c70',
      top: '#23233f',
      bg: '#c9ecf6',
      hair: '#23150e',
      style: 'beard',
    },
  },
  {
    en: 'Mona Fares',
    ar: 'منى فارس',
    job: 'Accounts',
    can: ['bills'],
    stores: 'all',
    look: {
      g: 'f',
      skin: '#f3cfae',
      top: '#0b5f4a',
      bg: '#ffe49a',
      hair: '#3b2417',
      style: 'curly',
    },
  },
];
/* who runs a store: its own manager, or the owner when it has none */
export const boss = (k) => MGR.find((m) => Array.isArray(m.stores) && m.stores.includes(k)) || MGR[0];
export const CANS = [
  ['cover', 'Fill shifts and move people'],
  ['hire', 'Ask for new people'],
  ['hours', 'Approve hours'],
  ['bills', 'See bills and contracts'],
  ['team', 'Invite and remove managers'],
];
export const CORE = {
  dana: {
    city: 'Salmiya',
    since: '2023',
    owner: 'Maha',
    next: '28 Dec',
    every: 'Every 30 days',
    contract: ['By the hour', '1 Jan 2026', '31 Dec 2026'],
    people: 118,
    state: 'Working with us',
  },
  burgan: {
    city: 'Shuwaikh',
    since: '2024',
    owner: 'Maha',
    next: '4 Jan',
    every: 'Every 30 days',
    contract: ['By the hour', '1 Mar 2026', '28 Feb 2027'],
    people: 74,
    state: 'Working with us',
  },
  seef: {
    city: 'Salmiya',
    since: '2025',
    owner: 'Tariq',
    next: '22 Dec',
    every: 'Every 14 days',
    contract: ['Fixed price', '1 Nov 2026', '31 Mar 2027'],
    price: 2480,
    people: 31,
    state: 'Working with us',
  },
  failaka: {
    city: 'Bayan',
    since: '2026',
    owner: 'Maha',
    next: '23 Dec',
    every: 'Every 14 days',
    contract: ['By the month', '1 Jun 2026', '31 May 2027'],
    each: 152.125,
    people: 6,
    state: 'Working with us',
  },
  marsa: {
    city: 'Fahaheel',
    since: '2026',
    owner: 'Tariq',
    next: '30 Dec',
    every: 'Every 30 days',
    contract: ['By the hour', '1 Sep 2026', '31 Aug 2027'],
    people: 22,
    state: 'Working with us',
  },
};
CORE.dana.people = P.filter((p) => p.active && ST[p.store].co === 'dana').length;
CORE.burgan.people = P.filter((p) => p.active && ST[p.store].co === 'burgan').length;
export const TEAM = [
  {
    ...MAHA,
    job: 'Recruiter',
    filled: 38,
    days: 4,
  },
  {
    en: 'Tariq',
    ar: 'طارق',
    job: 'Recruiter',
    filled: 29,
    days: 6,
    look: {
      g: 'm',
      skin: '#e6b58c',
      top: '#0c6b86',
      bg: '#d5ddff',
      hair: '#23150e',
      style: 'short',
    },
  },
  {
    en: 'Rana',
    ar: 'رنا',
    job: 'Finance',
    filled: 0,
    days: 0,
    look: {
      g: 'f',
      skin: '#f3cfae',
      top: '#23233f',
      bg: '#c5ecdc',
      hair: '#111118',
      style: 'bun',
    },
  },
];
export const INV = [
  {
    id: 'i1',
    co: 'dana',
    m: 'November',
    sum: 14210.5,
    got: 14210.5,
    no: 'DEMO-1107',
  },
  {
    id: 'i2',
    co: 'burgan',
    m: 'November',
    sum: 8930.25,
    got: 5000,
    no: 'DEMO-1108',
  },
  {
    id: 'i3',
    co: 'seef',
    m: 'November',
    sum: 2480,
    got: 0,
    no: 'DEMO-1109',
  },
  {
    id: 'i4',
    co: 'failaka',
    m: 'November',
    sum: 912.75,
    got: 912.75,
    no: 'DEMO-1110',
  },
  {
    id: 'i5',
    co: 'marsa',
    m: 'November',
    sum: 3365.4,
    got: 0,
    no: 'DEMO-1111',
  },
];

/* the days on someone's sheet, newest first, each with its share of the hours */
const sheetDays = (h) =>
  Array.from({ length: Math.max(3, Math.min(11, Math.round(h / 6))) }, (_, i) => [Math.max(1, 21 - i * 2), 1]);
const sum = (xs) => xs.reduce((a, x) => a + x, 0);
/* A month of someone's hours, day by day, newest first. The days stay the days they worked: when the total changes,
   each keeps its share. Hours added for a day (plus) stay on that day. */
export const byDay = (id) => {
  const r = HOURS[id],
    plus = Object.entries(r.plus || {}),
    sheet = Math.max(0, r.h - sum(plus.map((x) => x[1])));
  if (!r.on && sheet > 0) r.on = sheetDays(sheet);
  const on = r.on || [],
    all = sum(on.map((x) => x[1])),
    days = {};
  let left = sheet;
  on.forEach(([d, w], i) => {
    /* never more than what is left, so a very short month does not grow by rounding */
    days[d] = i === on.length - 1 ? left : Math.min(left, +((sheet * w) / all).toFixed(2));
    left -= days[d];
  });
  plus.forEach(([d, h]) => (days[d] = (days[d] || 0) + h));
  return Object.entries(days)
    .map(([d, h]) => [+d, +h.toFixed(2)])
    .filter((x) => x[1] > 0)
    .sort((a, b) => b[0] - a[0]);
};
/* the hours before a day of the month, and from it on */
export const around = (id, day) => {
  const from = byDay(id).reduce((a, [d, h]) => a + (d >= day ? h : 0), 0);
  return [+(HOURS[id].h - from).toFixed(2), +from.toFixed(2)];
};
/* a rate that changed during the month: each day counts at its own rate. Returns what an hour comes to over the month. */
export const blend = (id, old, now, day) => {
  const [a, b] = around(id, day);
  return a + b ? (a * old + b * now) / (a + b) : now;
};
/* Every payment the team knows of: from the bank, or written down by a person. Each is used once: S.ok[payment] is the bill
   it went to, or 'none' when it was not for a bill. */
export const CAME = [
  { id: 'b1', ref: 'DEMO-IN-1', co: 'seef', sum: 2480 },
  { id: 'b2', ref: 'DEMO-IN-2', co: 'marsa', sum: 3365.4 },
];
export const cameIn = () => [...CAME.map((x) => ({ ...x, from: CO[x.co].en })), ...(S.came || [])];
export const openIssues = () => ISSUES.filter((x) => !x.fixed);
/* everything someone has to answer before the month can go to finance: questions about a row, and rows nobody could read */
export const toCheck = () => openIssues().length + (S.unread?.length || 0);
/* every change of hours goes through here, so the pay follows. day: the day of the month the change is about, when it is known. */
export const setHours = (id, h, day) => {
  const r = HOURS[id],
    plus = r.plus || {};
  byDay(id); /* the days are settled before the total moves */
  if (day) r.plus = { ...plus, [day]: +((plus[day] || 0) + h - r.h).toFixed(2) };
  else if (h < sum(Object.values(plus))) r.plus = {};
  Object.assign(r, { h, fixed: true });
  if (r.paySplit) r.pay = blend(id, ...r.paySplit);
  if (r.billSplit) r.bill = blend(id, ...r.billSplit);
};
