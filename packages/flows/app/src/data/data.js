/* All people, companies, stores and amounts in this file are made up. */
export const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const R = rng(20261222),
  pick = (a) => a[Math.floor(R() * a.length)];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const TODAY = 2; // Tuesday 22 December 2026
export const WEEK = [20, 21, 22, 23, 24, 25, 26];
/* A company is a name and the logo it uploaded. No colour, no drawing: nothing here needs a designer when a new one joins. */
/* a group of companies that one person runs */
export const GROUPS = { dg: { en: 'Dana Group', ar: 'مجموعة دانة' } };
export const CO = {
  dana: {
    en: 'Dana Fashion',
    ar: 'أزياء دانة',
    legal: 'Dana Fashion Co.',
    legalAr: 'شركة أزياء دانة',
    logo: 'pearl',
    group: 'dg',
    wear: 'Black shirt and your name badge',
  },
  burgan: {
    en: 'Burgan Books',
    ar: 'كتب برقان',
    legal: 'Burgan Books Co.',
    legalAr: 'شركة كتب برقان',
    logo: 'books',
    group: 'dg',
  },
  seef: { en: 'Seef Events', ar: 'السيف للفعاليات' },
  failaka: { en: 'Failaka Fitness', ar: 'فيلكا للياقة' },
  marsa: { en: 'Marsa Market', ar: 'سوق المرسى', logo: 'wave' },
};
/* the company that has only just registered, for the first-day view */
/* a company waiting for the team to let it in */
export const NEXTCO = { en: 'Rawda Bakery', ar: 'مخبز الروضة' };
export const NEWCO = { en: 'Nahda Shoes', ar: 'أحذية النهضة' };
export const ST = {
  salmiya: {
    co: 'dana',
    en: 'Salmiya',
    ar: 'السالمية',
    area: 'Salmiya',
  },
  avenues: {
    co: 'dana',
    en: 'The Avenues',
    ar: 'الأفنيوز',
    area: 'Al Rai',
  },
  sharq: {
    co: 'dana',
    en: 'Sharq',
    ar: 'شرق',
    area: 'Sharq',
  },
  city: {
    co: 'burgan',
    en: 'Kuwait City',
    ar: 'مدينة الكويت',
    area: 'Sharq',
  },
  shuwaikh: {
    co: 'burgan',
    en: 'Shuwaikh',
    ar: 'الشويخ',
    area: 'Shuwaikh',
  },
};
export const AREAS = {
  Salmiya: 'السالمية',
  Hawalli: 'حولي',
  'Al Rai': 'الري',
  Sharq: 'شرق',
  Shuwaikh: 'الشويخ',
  Farwaniya: 'الفروانية',
  Fahaheel: 'الفحيحيل',
  Jahra: 'الجهراء',
  Rumaithiya: 'الرميثية',
  Bayan: 'بيان',
};
export const NEAR = {
  Salmiya: ['Hawalli', 'Rumaithiya', 'Bayan'],
  'Al Rai': ['Farwaniya', 'Shuwaikh'],
  Sharq: ['Shuwaikh', 'Hawalli'],
  Shuwaikh: ['Sharq', 'Al Rai'],
};
export const SKILLS = {
  Sales: 'مبيعات',
  Cashier: 'كاشير',
  'Window display': 'تنسيق واجهات',
  Stock: 'مخزون',
  Events: 'فعاليات',
  'Customer service': 'خدمة العملاء',
  'Team lead': 'قيادة فريق',
  English: 'إنجليزي',
};
export const UNIS = {
  'Kuwait University': 'جامعة الكويت',
  AUK: 'الجامعة الأمريكية',
  GUST: 'جامعة الخليج',
  PAAET: 'التطبيقي',
};
export const ROLES = {
  'Sales assistant': 'مساعد مبيعات',
  Cashier: 'كاشير',
  Bookseller: 'بائع كتب',
  'Event host': 'مضيف فعاليات',
  'Front desk': 'استقبال',
  Stocker: 'منسّق مخزون',
  Supervisor: 'مشرف',
};
/* which picture a job gets. A role that is not listed gets the plain bag, so a new industry works on day one. */
export const ROLE_ICON = {
  'Sales assistant': 'sales',
  Bookseller: 'sales',
  Cashier: 'till',
  Stocker: 'stock',
  'Fitting rooms': 'fitting',
  'Window display': 'display',
  Barista: 'coffee',
  Kitchen: 'kitchen',
  'Front desk': 'desk',
  'Event host': 'events',
  Promoter: 'promo',
  Delivery: 'delivery',
  Office: 'office',
  Supervisor: 'lead',
};

/* ---------- people ---------- */
export const F = [
  ['Noor', 'نور'],
  ['Reem', 'ريم'],
  ['Dalal', 'دلال'],
  ['Shaikha', 'شيخة'],
  ['Maryam', 'مريم'],
  ['Lulwa', 'لولوة'],
  ['Hessa', 'حصة'],
  ['Fatma', 'فاطمة'],
  ['Anoud', 'العنود'],
  ['Sara', 'سارة'],
  ['Ghalia', 'غالية'],
  ['Aisha', 'عائشة'],
];
export const M = [
  ['Faisal', 'فيصل'],
  ['Yousef', 'يوسف'],
  ['Ali', 'علي'],
  ['Bader', 'بدر'],
  ['Hamad', 'حمد'],
  ['Omar', 'عمر'],
  ['Khaled', 'خالد'],
  ['Talal', 'طلال'],
  ['Salem', 'سالم'],
  ['Abdullah', 'عبدالله'],
  ['Mishal', 'مشعل'],
  ['Nasser', 'ناصر'],
];
export const L = [
  ['Salem', 'سالم'],
  ['Al-Fadhli', 'الفضلي'],
  ['Karimi', 'كريمي'],
  ['Al-Shammari', 'الشمري'],
  ['Al-Enezi', 'العنزي'],
  ['Haddad', 'حداد'],
  ['Al-Mutairi', 'المطيري'],
  ['Mansour', 'منصور'],
  ['Al-Rashidi', 'الرشيدي'],
  ['Dashti', 'دشتي'],
  ['Al-Azmi', 'العازمي'],
  ['Qasim', 'قاسم'],
];
export const SKIN = ['#f3cfae', '#e6b58c', '#d39c70', '#b87f55'],
  TOPS = ['#1d3fe0', '#5b1031', '#0b5f4a', '#ff5a3c', '#23233f', '#8b5cd6', '#0c6b86'],
  BGS = ['#ffd3e0', '#d5ddff', '#ffe49a', '#c5ecdc', '#c9ecf6', '#ffd2c4', '#e4daf8'];
export const stKeys = Object.keys(ST);
export const P = [];
(() => {
  const combos = [];
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 12; i++) {
      combos.push(['f', i, (i * 5 + j) % 12]);
      combos.push(['m', i, (i * 7 + j + 3) % 12]);
    }
  combos.slice(0, 225).forEach(([g, i, l], n) => {
    const first = n && g === 'f' && !i ? ['Zainab', 'زينب'] : (g === 'f' ? F : M)[i],
      last = n ? L[l] : L[0],
      store = n ? stKeys[Math.floor((n * 5) / 225 + R() * 5) % 5] : 'salmiya';
    const sk = new Set([ST[store].co === 'dana' ? 'Sales' : 'Cashier']);
    while (sk.size < 3) sk.add(pick(Object.keys(SKILLS)));
    P.push({
      id: n,
      code: 'C-' + (1001 + n),
      photo: n % 9 !== 5,
      en: first[0] + ' ' + last[0],
      ar: first[1] + ' ' + last[1],
      fe: first[0],
      fa: first[1],
      store,
      area: pick(Object.keys(AREAS)),
      skills: [...sk],
      uni: pick(Object.keys(UNIS)),
      verified: R() > 0.16,
      free: ['Mornings', 'Evenings', 'Weekends'].filter(() => R() > 0.38),
      done: 3 + Math.floor(R() * 90),
      ontime: 86 + Math.floor(R() * 14),
      active: n < 26 || R() > 0.35,
      rate: 0,
      look: {
        g,
        skin: pick(SKIN),
        top: pick(TOPS),
        bg: BGS[n % 7],
        hair: pick(['#23150e', '#3b2417', '#111118']),
        style:
          g === 'f'
            ? pick(['hijab', 'hijab', 'long', 'curly', 'bun'])
            : pick(['short', 'short', 'ghutra', 'beard', 'curls']),
        cloth: pick(['#23233f', '#f7f1ea', '#c9a58f', '#5b1031', '#8fa8d8']),
      },
    });
  });
  P.forEach((p) => {
    if (!p.free.length) p.free = ['Evenings'];
    p.rate = ST[p.store].co === 'dana' ? pick([2.75, 3, 3.25]) : pick([2.5, 2.75]);
  });
  Object.assign(P[0], {
    area: 'Salmiya',
    skills: ['Sales', 'Window display', 'English'],
    uni: 'Kuwait University',
    verified: true,
    free: ['Evenings', 'Weekends'],
    done: 41,
    ontime: 98,
    rate: 3.25,
    active: true,
    look: {
      g: 'f',
      skin: '#e6b58c',
      top: '#1d3fe0',
      bg: '#ffd3e0',
      hair: '#3b2417',
      style: 'hijab',
      cloth: '#f7f1ea',
    },
  });
})();
export const ME = 0;
export const MAHA = {
  en: 'Maha',
  ar: 'مها',
  look: {
    g: 'f',
    skin: '#d39c70',
    top: '#ff5a3c',
    bg: '#ffe49a',
    hair: '#111118',
    style: 'long',
  },
};

/* ---------- Noor's week ---------- */
export const CLASSES = [
  [0, 9, 11],
  [0, 12, 13.5],
  [1, 10, 12.5],
  [2, 9, 11],
  [2, 12, 13.5],
  [3, 10, 12.5],
  [4, 9, 11],
];
export const MYSHIFTS = [
  {
    id: 'n0',
    d: 0,
    s: 16,
    e: 21,
    co: 'dana',
    st: 'salmiya',
    role: 'Sales assistant',
    rate: 3.25,
    done: 1,
  },
  {
    id: 'n2',
    d: 2,
    s: 16,
    e: 22,
    co: 'dana',
    st: 'salmiya',
    role: 'Sales assistant',
    rate: 3.25,
  },
  {
    id: 'n4',
    d: 4,
    s: 16,
    e: 22,
    co: 'dana',
    st: 'salmiya',
    role: 'Sales assistant',
    rate: 3.25,
  },
  {
    id: 'n6',
    d: 6,
    s: 12,
    e: 18,
    co: 'dana',
    st: 'salmiya',
    role: 'Sales assistant',
    rate: 3.25,
  },
];
export const AVAIL = new Set();
for (let d = 0; d < 7; d++) for (let h = d > 4 ? 11 : 15; h < 23; h++) if (!(d === 1 && h > 19)) AVAIL.add(d + '-' + h);
export const JOBS = [
  {
    id: 'j1',
    co: 'seef',
    role: 'Event host',
    area: 'Salmiya',
    rate: 4,
    pat: [
      [4, 22, 24],
      [5, 17, 23],
      [6, 19, 23],
    ],
    from: '1 Jan',
    to: '28 Feb',
    n: 8,
    about: 'Welcome guests at the winter concerts, check tickets and point people to their seats. Two shows a week.',
    aboutAr: 'استقبال ضيوف حفلات الشتاء والتحقق من التذاكر وإرشادهم إلى مقاعدهم. حفلتان في الأسبوع.',
  },
  {
    id: 'j2',
    co: 'burgan',
    role: 'Bookseller',
    area: 'Shuwaikh',
    rate: 2.75,
    pat: [
      [1, 16, 20],
      [3, 16, 21],
      [5, 14, 20],
    ],
    from: '3 Jan',
    to: '31 Mar',
    n: 2,
    about: 'Help readers find what they came for, run the till, and keep the student tables tidy.',
    aboutAr: 'مساعدة القرّاء في إيجاد كتبهم والعمل على الصندوق وترتيب طاولات الطلبة.',
  },
  {
    id: 'j3',
    co: 'failaka',
    role: 'Front desk',
    area: 'Bayan',
    rate: 3.1,
    pat: [
      [1, 16, 20],
      [3, 17, 22],
    ],
    from: '4 Jan',
    to: '30 Jun',
    n: 1,
    about: 'Greet members, book classes and answer the phone in the evening rush.',
    aboutAr: 'استقبال الأعضاء وحجز الحصص والرد على الهاتف في ساعات المساء.',
  },
  {
    id: 'j4',
    co: 'marsa',
    role: 'Cashier',
    area: 'Fahaheel',
    rate: 2.5,
    pat: [
      [0, 8, 14],
      [2, 8, 14],
      [4, 8, 14],
    ],
    from: '5 Jan',
    to: '5 Apr',
    n: 4,
    about: 'Morning till shifts. Training on the first day, uniform included.',
    aboutAr: 'دوام صباحي على الصندوق. التدريب في اليوم الأول والزي متوفر.',
  },
  {
    id: 'j5',
    co: 'dana',
    role: 'Sales assistant',
    area: 'Sharq',
    rate: 3.25,
    pat: [
      [5, 15, 21],
      [6, 19, 23],
    ],
    from: '8 Jan',
    to: '31 Mar',
    n: 2,
    about: 'Weekends on the shop floor by the water. Window display experience is a plus.',
    aboutAr: 'عطلة نهاية الأسبوع في المعرض على البحر. خبرة تنسيق الواجهات ميزة.',
  },
  {
    id: 'j6',
    co: 'marsa',
    role: 'Stocker',
    area: 'Jahra',
    rate: 2.6,
    pat: [
      [0, 21, 24],
      [1, 21, 24],
      [3, 21, 24],
    ],
    from: '3 Jan',
    to: '31 Mar',
    n: 3,
    about: 'Late evening shelf filling with a small team.',
    aboutAr: 'تعبئة الأرفف في المساء مع فريق صغير.',
  },
];

/* ---------- the group's coverage board: one row per shift ---------- */
export const BOARD = [];
(() => {
  const byStore = {};
  stKeys.forEach((k) => (byStore[k] = P.filter((p) => p.store === k && p.active && p.id !== ME)));
  const shapes = [
    [7, 13],
    [8, 15],
    [12, 18],
    [15, 21],
    [17, 23],
  ];
  const gaps = {
    2: {
      avenues: [17, 23],
      city: [16, 21],
    },
    3: {
      salmiya: [17, 22],
    },
    4: {
      sharq: [15, 21],
      shuwaikh: [12, 18],
    },
    5: {
      avenues: [15, 21],
      salmiya: [8, 15],
      city: [15, 21],
    },
    6: {
      sharq: [17, 23],
    },
  };
  let n = 0;
  const names = {};
  for (let d = 0; d < 7; d++)
    stKeys.forEach((st, si) => {
      const g = gaps[d] && gaps[d][st],
        count = [4, 4, 3, 3, 2][si];
      let used = shapes
        .slice(0, count === 2 ? 5 : 5)
        .filter((_, i) => (count === 4 ? i !== 2 : count === 3 ? ((i + d) % 5) % 2 === 0 : i === 1 || i === 4));
      used.forEach(([s, e], i) => {
        if (g && s === g[0]) return;
        if (st === 'salmiya' && s === 15 && [0, 2, 4].includes(d)) return;
        const pool = byStore[st],
          used_ = (names[d] = names[d] || new Set());
        let k = (d * 5 + i * 3 + si) % pool.length,
          p = pool[k];
        for (let j = 0; j < pool.length && used_.has(p.fe); j++) p = pool[(k = (k + 1) % pool.length)];
        used_.add(p.fe);
        BOARD.push({
          id: 'b' + n++,
          d,
          st,
          p: p.id,
          s,
          e,
          status: 'ok',
        });
      });
      if (g)
        BOARD.push({
          id: 'b' + n++,
          d,
          st,
          p: null,
          s: g[0],
          e: g[1],
          status: 'open',
          asked: [],
        });
    });
  MYSHIFTS.forEach((m) =>
    BOARD.push({
      id: 'b' + m.id,
      my: m.id,
      d: m.d,
      st: m.st,
      p: ME,
      s: m.s,
      e: m.e,
      status: 'ok',
    }),
  );
  const late = BOARD.find((b) => b.d === TODAY && b.st === 'sharq' && b.p !== null && b.s === 15);
  if (late) late.status = 'late';
})();

/* ---------- December attendance sheet: 225 assignments ---------- */
export const HOURS = P.map((p) => ({
  id: p.id,
  h: p.id === ME ? 44.67 : 20 + Math.floor(R() * 60) + pick([0, 0.5, 0.25, 0.75]),
  pay: p.rate,
  bill: +(p.rate * 1.18 + 0.15).toFixed(3),
  state: 'none',
}));
/* Noor's own days, as she sees them. The store counted 4.67 hours on the 15th, and she can disagree. */
Object.assign(HOURS[0], {
  h: 44.67,
  on: [
    [20, 5],
    [17, 5],
    [15, 4.67],
    [12, 6],
    [10, 6],
    [8, 6],
    [5, 6],
    [3, 6],
  ],
});
export const byStoreP = (st, k) => P.filter((p) => p.store === st && p.id > 5)[k].id;
export const ISSUES = [
  {
    row: byStoreP('salmiya', 4),
    kind: 'name',
  },
  {
    row: byStoreP('avenues', 7),
    kind: 'high',
  },
  {
    row: byStoreP('city', 5),
    kind: 'dup',
  },
  {
    row: byStoreP('sharq', 9),
    kind: 'high',
  },
  {
    row: byStoreP('shuwaikh', 3),
    kind: 'zero',
  },
  {
    row: byStoreP('avenues', 15),
    kind: 'rate',
  },
];
ISSUES.forEach((x) => {
  const r = HOURS[x.row],
    p = P[x.row];
  r.issue = x.kind;
  if (x.kind === 'high') {
    x.sheet = [212, 196.5][x.row % 2];
    x.log = r.h;
  }
  if (x.kind === 'dup') {
    x.a = r.h;
    x.b = 18.5;
  }
  if (x.kind === 'zero') {
    x.log = r.h;
  }
  if (x.kind === 'rate') {
    x.old = p.rate;
    x.now = +(p.rate + 0.25).toFixed(3);
  }
  if (x.kind === 'name') {
    x.sheet = p.fe + ' ' + p.en.split(' ')[1].replace('Al-', '');
    x.sheetAr = p.fa + ' ' + p.ar.split(' ')[1].replace(/^ال/, '');
  }
});

/* ---------- open requests on the StudentHub desk ---------- */
export const REQS = [
  {
    id: 'r2',
    co: 'marsa',
    role: 'Cashier',
    area: 'Fahaheel',
    n: 4,
    rate: 2.5,
    pat: [
      [0, 8, 14],
      [2, 8, 14],
      [4, 8, 14],
    ],
    from: '5 Jan',
    list: [],
    shared: false,
    yes: [11],
  },
  {
    id: 'r1',
    co: 'seef',
    role: 'Event host',
    area: 'Salmiya',
    n: 8,
    rate: 4,
    pat: [
      [5, 17, 23],
      [6, 19, 23],
    ],
    from: '1 Jan',
    list: [12, 17, 21],
    shared: true,
    yes: [3, 6, 8, 14, 19],
  },
  {
    id: 'r3',
    co: 'failaka',
    role: 'Front desk',
    area: 'Bayan',
    n: 1,
    rate: 3.1,
    pat: [
      [1, 16, 20],
      [3, 17, 22],
    ],
    from: '4 Jan',
    list: [24, 30],
    shared: true,
    yes: [],
  },
];
