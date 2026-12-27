import { useState } from 'react';
import {
  Back,
  CoLogo,
  Cover,
  C,
  Chip,
  Dots,
  Face,
  Ic,
  Roll,
  S,
  ar,
  inBoth,
  area,
  clock,
  ctx,
  first,
  go,
  kwd,
  morph,
  nm,
  num,
  span,
  t,
  toast,
  up,
} from '../ui';
import {
  Bars,
  Empty,
  Facts,
  Form,
  Go,
  H,
  Li,
  Note,
  Pic,
  SHEETS,
  Sec,
  back,
  doit,
  iso,
  mark,
  nextId,
  open,
  reads,
  said,
  shut,
  val,
} from '../kit';
import {
  AVAIL,
  BOARD,
  CO,
  GROUPS,
  HOURS,
  MAHA,
  MYSHIFTS,
  NEWCO,
  NEXTCO,
  P,
  REQS,
  ROLES,
  SKILLS,
  ST,
  stKeys,
} from '../data/data';
import { MEET, dec, hourOf } from '../worker/sheets';
import {
  CAME,
  CORE,
  FILTERS,
  INV,
  L10,
  MGR,
  TEAM,
  around,
  blend,
  cameIn,
  fval,
  opts,
  setHours,
  word,
} from '../data/more';
import { PASTD, dayName } from '../worker/pages';
import { PersonMore, search } from './pages';
import { HEAD, readReply, toAccount } from './reply';
import { amount, close, plain, readSheet, same, words } from '../sheet';
import { reqCo, sendBrief, side } from '../company/pages';
import {
  RATES,
  SheetHelp,
  allBills,
  billedOn,
  fromSheet,
  hoursSeen,
  storeOn,
  storeDue,
  basisOf,
  unlike,
  unbilled,
  NoBill,
  hoursWait,
  invState,
  lastBill,
  newStores,
  onBill,
  mayBe,
  sameLine,
  storeNames,
  owes,
  save_,
  storeOf,
  team,
  until,
} from '../company/sheets';

/* ---------- the StudentHub team: Today, Companies, Pay, and everything about a person ---------- */
export const act = (id, v, msg, more) => {
  const o = S.ok[id];
  doit(
    () => {
      S.ok = {
        ...S.ok,
        [id]: v,
      };
      S.q1 = null;
      S.stack = [];
      more && more(true);
    },
    () => {
      S.ok = {
        ...S.ok,
        [id]: o,
      };
      more && more(false);
    },
    msg,
  );
};
export const noCiv = P.filter((p) => p.id > 0 && !p.verified && p.active)[0],
  expd = P.filter((p) => p.active && p.idState === 'Expired'),
  late1 = P[31];
/* hours between two times on one day; midnight counts as its end */
const between = (a, b) => Math.round(((hourOf(b) || 24) - hourOf(a)) * 100) / 100;
/* one place decides that an ID is good: search, matching, cards and pay all read it from the person */
const idChecked = (p) => {
  const was = { verified: p.verified, idState: p.idState };
  return (on) => Object.assign(p, on ? { verified: true, idState: 'Valid' } : was);
};
/* hours added by a decision go on the month's sheet, on the day they were worked, with the reason */
const addHours = (id, h, why, day) => {
  const r = HOURS[id],
    was = { ...r };
  setHours(id, +(r.h + h).toFixed(2), day);
  r.why = [...(was.why || []), [h, why]];
  S.prepared = false;
  return () => {
    Object.keys(r).forEach((k) => delete r[k]);
    Object.assign(r, was);
    S.prepared = false;
  };
};
let takeBack = () => {},
  takeBack15 = () => {};
/* what someone sent from this preview; on a first day there is nothing else to decide */
export const QUEUE = () =>
  (S.fresh ? [...sentNow(), !S.f.me && !S.approved && newCo()] : everyday()).filter((x) => x && S.ok[x.id] !== 'done');
const sentNow = () => [
  ...(S.f.missed || []).map((m, i) => {
    const s = hourOf(m.From),
      e = hourOf(m.To),
      h = Math.round((e > s ? e - s : e + 24 - s) * 100) / 100,
      [y, mo, d] = m['Which day?'].split('-').map(Number),
      row = [d, h, m.From, m.To];
    let undo = () => {};
    return {
      id: 'ms' + i,
      kind: 'Hours',
      p: P[0],
      a: t('{n} forgot to clock in', { n: first(P[0]) }),
      b: nm(CO.dana) + C() + m['Which day?'],
      facts: [
        [t('Says'), m.From + ' – ' + m.To],
        [t('Hours'), num(h)],
      ],
      say: m['Why was it missed?'],
      acts: [
        [
          t('Add the hours'),
          'done',
          t('Hours added'),
          (on) => {
            S.ok = { ...S.ok, ['ms' + i + 'a']: on ? 'yes' : undefined };
            /* on their own page and on the sheet they are paid from, together */
            const at = PASTD.findIndex((x) => x.missed === i);
            if (!on && at >= 0) {
              PASTD.splice(at, 1);
              undo();
            }
            if (on && y === 2026 && mo === 12 && d < 22 && !PASTD.some((x) => x[0] === d)) {
              row.missed = i;
              PASTD.push(row);
              PASTD.sort((a, b) => a[0] - b[0]);
              undo = addHours(P[0].id, h, m['Why was it missed?'], d);
            }
          },
        ],
        [
          t('Refuse'),
          'done',
          t('Refused. They are told.'),
          (on) => {
            S.ok = { ...S.ok, ['ms' + i + 'a']: on ? 'no' : undefined };
          },
        ],
      ],
    };
  }),
  ...(S.f.joined || []).map((c) => ({
    id: c.id,
    kind: 'Companies',
    nu: c['Company name'],
    a: t('{n} wants to join', {
      n: c['Company name'],
    }),
    b: joinState(c.id),
    facts: [
      [t('Contact'), c['Your name']],
      [t('Licence'), c['Licence number']],
      [t('File'), c['Licence file'] || t('Missing')],
    ],
    say: wrote(c.id).waiting || '',
    talk: talkOf(c.id),
    acts: joinActs(c.id, c['Company name']),
  })),
];
/* What the team asked a company for while checking it, and what the company answered. One record, read by both sides. */
export const talkOf = (id) => S.f.talk?.[id] || [];
const joinState = (id) =>
  t({ asked: 'Waiting for their answer', answered: 'They answered. Check it.' }[S.ok[id]] || 'Registered just now');
/* the last question and its answer change together with whose turn it is */
const keepTalk = (id, talk, turn, msg) => {
  const was = { f: S.f.talk, ok: S.ok[id] };
  S.f = { ...S.f, talk: { ...S.f.talk, [id]: talk } };
  S.ok = { ...S.ok, [id]: turn };
  said(msg, () => {
    S.f = { ...S.f, talk: was.f };
    S.ok = { ...S.ok, [id]: was.ok };
  });
};
SHEETS.askmore = ({ a: id }) => (
  <>
    <H a={t('Ask for more')} b={t('They see your question on their page, and you see the answer here.')} />
    <Form
      id="askmore"
      save={t('Send')}
      done=""
      fields={[['What do you need from them?', '', 'area', 'must']]}
      then={(v) => {
        S.f.askmore = undefined;
        S.q1 = null;
        S.stack = [];
        keepTalk(id, [...talkOf(id), { ask: v['What do you need from them?'] }], 'asked', t('Asked'));
      }}
    />
  </>
);
/* the company's side of the same question */
SHEETS.answermore = ({ a: id }) => {
  const last = talkOf(id).at(-1);
  return (
    <>
      <H a={t('Answer Maha')} b={<bdi>{last?.ask}</bdi>} pic={<Face p={MAHA} s="56" />} />
      {S.ok[id] === 'asked' ? (
        <Form
          id="answermore"
          save={t('Send')}
          done=""
          fields={[
            ['Your answer', '', 'area', 'must'],
            ['A file, if it helps', '', 'file'],
          ]}
          then={(v) => {
            S.f.answermore = undefined;
            const whole = { ...last, answer: v['Your answer'], file: v['A file, if it helps'] };
            keepTalk(id, [...talkOf(id).slice(0, -1), whole], 'answered', t('Sent. Maha checks it now.'));
          }}
        />
      ) : (
        <p className="state">
          <Ic n="check" />
          {t('Maha has your answer')}
        </p>
      )}
    </>
  );
};
/* what a company wrote while it waits, also when another company's side is the one open */
const wrote = (id) => (id === side() ? S.f : S.f.sides?.[id]) || {};
/* Approving is one decision, and what they wrote goes out with it. Asking for more leaves the company waiting for it. */
const joinActs = (id, name) => [
  [
    t('Approve'),
    'done',
    wrote(id).waiting ? t('Approved. What they wrote is now a request.') : t('Approved. They can ask for people now.'),
    (on) => {
      if (id === side()) S.approved = on;
      const at = REQS.findIndex((r) => r.owner === id);
      if (on && wrote(id).waiting) sendBrief(wrote(id).kept, id, { en: name, ar: name });
      if (!on && at >= 0) REQS.splice(at, 1);
    },
  ],
  S.ok[id] !== 'asked' && [t('Ask for more'), () => open('askmore', id)],
];
/* the company of a first day, while it is being checked */
const newCo = () => ({
  id: 'jnew',
  kind: 'Companies',
  nu: nm(NEWCO),
  a: t('{n} wants to join', { n: nm(NEWCO) }),
  b: joinState('jnew'),
  facts: [
    [t('Licence'), 'DEMO-7790'],
    [t('Stores'), newStores('dana').length],
  ],
  say: S.f.waiting || '',
  talk: talkOf('jnew'),
  acts: joinActs('jnew', nm(NEWCO)),
});
const everyday = () =>
  [
    ...sentNow(),
    S.ok.d15 === 'asked' && {
      id: 'q9',
      kind: 'Hours',
      p: P[0],
      a: t('Noor says she worked until 10'),
      b: t('{c} counted until 8:40', { c: nm(CO.dana) }),
      facts: [
        [t('Store says'), '4.67 ' + t('h')],
        [t('Noor says'), '6 ' + t('h')],
        [t('Phone was there'), clock(21.9)],
      ],
      say: val('dispute', 'What happened?', ''),
      acts: [
        [
          t('Pay 6 hours'),
          'done',
          t('Noor gets 6 hours. The store is told.'),
          (on) => {
            S.ok = {
              ...S.ok,
              d15: on ? 'yes' : 'asked',
            };
            if (on) takeBack15 = addHours(P[0].id, 1.33, t('Worked until 10'), 15);
            else takeBack15();
            S.news = on ? [['nx', t('Your 6 hours were approved'), dec(15), 'dana', () => open('day', [15, 6])]] : [];
          },
        ],
        [
          t('Keep 4.67 hours'),
          'done',
          t('Kept. Noor is told why.'),
          (on) => {
            S.ok = {
              ...S.ok,
              d15: on ? 'kept' : 'asked',
            };
          },
        ],
      ],
    },
    ...(S.f.moves || []).map((m, i) => ({
      id: 'mv_' + m.id + i,
      kind: 'Moves',
      p: P[m.id],
      a: t('Move {n} to {s}', {
        n: first(P[m.id]),
        s: nm(ST[m.to]),
      }),
      b: t('{c} asked', { c: nm(GROUPS.dg) }),
      facts: [
        [t('Now'), nm(ST[P[m.id].store])],
        [t('To'), nm(ST[m.to])],
        [t('From'), m.from],
      ],
      acts: [
        [
          t('Approve'),
          'done',
          t('Moved'),
          (on) => {
            S.ok = {
              ...S.ok,
              ['mv' + m.id]: on ? m.to : undefined,
            };
          },
        ],
        [t('Refuse'), 'done', t('Refused. They are told.')],
      ],
    })),
    {
      id: 'q1',
      kind: 'Companies',
      nu: nm(NEXTCO),
      a: t('{n} wants to join', {
        n: nm(NEXTCO),
      }),
      b: S.ok.q1 ? joinState('q1') : t('Registered yesterday'),
      facts: [
        [t('Contact'), 'Laila Omar'],
        [t('Licence'), 'DEMO-7781'],
        [t('Stores'), 3],
      ],
      say: 'We open three bakeries in February and need morning staff.',
      talk: talkOf('q1'),
      acts: [...joinActs('q1'), [t('Decline'), 'done', t('Declined')]],
    },
    {
      id: 'q2',
      kind: 'People',
      p: noCiv,
      a: t('Check {n}', {
        n: nm(noCiv),
      }),
      b: t('New ID and photo to look at'),
      facts: [
        [t('Age'), noCiv.age],
        [t('Lives in'), area(noCiv.area)],
        [t('Nationality'), word(noCiv.nat)],
      ],
      doc: 1,
      acts: [
        [
          t('It matches'),
          'done',
          t('{n} can work now', {
            n: first(noCiv),
          }),
          idChecked(noCiv),
        ],
        [t('Ask for a new photo'), 'done', t('Asked')],
      ],
    },
    {
      id: 'q3',
      kind: 'Hours',
      d: 19,
      p: late1,
      a: t('{n} forgot to clock in', {
        n: first(late1),
      }),
      b: nm(CO[ST[late1.store].co]) + C() + dec(19),
      facts: [
        [t('Says'), span(16, 21)],
        [t('Store says'), t('Was there')],
        [t('Hours'), 5],
      ],
      acts: [
        [
          t('Add 5 hours'),
          'done',
          t('5 hours added'),
          (on) => {
            if (on) takeBack = addHours(late1.id, 5, t('Forgot to clock in'), 19);
            else takeBack();
          },
        ],
        [t('Different hours'), 'open'],
        [t('Refuse'), 'done', t('Refused. They are told.')],
      ],
    },
    {
      id: 'q4',
      kind: 'IDs',
      p: expd[0],
      a: t('{n} working people have an expired ID', {
        n: expd.length,
      }),
      b: expd.slice(0, 3).map(first).join(C()),
      facts: [
        [t('Expired'), expd.length],
        [t('Ends soon'), P.filter((p) => p.active && p.idState === 'Ends soon').length],
        [t('Missing'), P.filter((p) => p.active && p.idState === 'Missing').length],
      ],
      acts: [
        [
          t('Ask them all for a new one'),
          'done',
          t('Sent to {n} people', {
            n: expd.length,
          }),
        ],
        [
          t('See who'),
          () =>
            go('people', {
              q: '',
              sel: 0,
              fl: {
                'Civil ID is': ['Expired'],
                'Working now': ['Yes'],
              },
            }),
        ],
      ],
    },
    {
      id: 'q5',
      kind: 'Companies',
      co: 'seef',
      a: t('Call {n} today', {
        n: nm(CO.seef),
      }),
      b: t('Every 14 days') + C() + t('last time on 8 December'),
      facts: [
        [t('Who'), 'Fahad'],
        [t('Bill'), t('Waiting')],
        [t('Open request'), '8'],
      ],
      acts: [
        [t('I called'), () => open('notes', 'seef')],
        [t('Remind me tomorrow'), 'done', t('Moved to tomorrow')],
      ],
    },
    {
      id: 'q6',
      kind: 'Team',
      team: 1,
      a: t('{n} asks for 2 days off', {
        n: nm(TEAM[1]),
      }),
      b: t('Sunday 27 and Monday 28 December'),
      facts: [
        [t('Left this year'), 9],
        [t('Days'), 2],
        [t('Covers'), nm(TEAM[0])],
      ],
      acts: [
        [t('Approve'), 'done', t('Approved')],
        [t('Refuse'), 'done', t('Refused. They are told.')],
      ],
    },
    {
      id: 'q7',
      kind: 'Team',
      team: 2,
      a: t('{n} spent 18.500 KWD', {
        n: nm(TEAM[2]),
      }),
      b: t('Taxi to two store visits, receipt added'),
      facts: [
        [t('Amount'), '18.500'],
        [t('Day'), dec(20)],
        [t('Receipt'), t('Added')],
      ],
      acts: [
        [t('Pay it back'), 'done', t('Goes with the next salary')],
        [t('Refuse'), 'done', t('Refused. They are told.')],
      ],
    },
    {
      id: 'q8',
      kind: 'People',
      p: P.filter((p) => p.idle && p.verified)[0],
      a: t('{n} good people have had no shift for 3 weeks', {
        n: P.filter((p) => p.idle && p.verified).length,
      }),
      b: t('Checked and free now'),
      facts: [
        [t('In Salmiya'), P.filter((p) => p.idle && p.area === 'Salmiya').length],
        [t('Committed'), P.filter((p) => p.idle && p.committed).length],
        [t('Sales people'), P.filter((p) => p.idle && p.skills.includes('Sales')).length],
      ],
      acts: [
        [
          t('See who'),
          () =>
            go('people', {
              q: 'verified not working',
              sel: 0,
              fl: {},
            }),
        ],
        [t('Not now'), 'done', t('Hidden for a week')],
      ],
    },
  ].filter((q) => q && S.ok[q.id] !== 'done');
export const QPic = ({ q, s = 48 }) =>
  q.nu ? <CoLogo name={q.nu} s={s} /> : q.co ? <Pic co={q.co} s={s} /> : <Face p={q.p || TEAM[q.team]} s={s} />;
export const QBody = ({ q }) => (
  <section className="ask1" key={q.id}>
    <div
      className="row"
      style={{
        gap: '16px',
      }}
    >
      <QPic q={q} s={66} />
      <div className="stackv grow">
        <h2>{q.a}</h2>
        <p className="sub">{q.b}</p>
      </div>
    </div>
    {q.doc && (
      <svg
        viewBox="0 0 320 130"
        direction="ltr"
        style={{
          direction: 'ltr',
          borderRadius: '20px',
          background: '#d3ecf7',
          width: '100%',
        }}
        aria-label={t('ID card, demo')}
        role="img"
      >
        <rect x="18" y="20" width="74" height="90" rx="12" fill="#fff" />
        <circle cx="55" cy="54" r="17" fill="#4354a5" />
        <path d="M26 110c2-24 16-32 29-32s27 8 29 32z" fill="#4354a5" />
        <g fill="#34427f">
          <rect x="112" y="28" width="150" height="13" rx="6" />
          <rect x="112" y="54" width="106" height="10" rx="5" opacity=".5" />
          <rect x="112" y="76" width="180" height="10" rx="5" opacity=".5" />
        </g>
        <text x="112" y="110" fontSize="15" fontWeight="700" fill="#34427f">
          DEMO
        </text>
      </svg>
    )}
    <Facts x={q.facts} />
    {q.say && <p>“{t(q.say)}”</p>}
    {q.talk?.map((x, i) => (
      <div key={i} className="stackv">
        <b>
          <bdi>{x.ask}</bdi>
        </b>
        <p>{x.answer ? <bdi>“{x.answer}”</bdi> : t('Waiting for their answer')}</p>
        {x.file && <span className="sub sm">{x.file}</span>}
      </div>
    ))}
    <div
      className="row wrap"
      style={{
        gap: '9px',
      }}
    >
      {q.acts.filter(Boolean).map(([l, how, msg, more], i) => (
        <button
          key={i}
          className={'btn ' + (i ? 'pale' : 'hot')}
          style={{
            flex: '1 1 auto',
          }}
          onClick={() => (how === 'done' ? act(q.id, how, msg, more) : how === 'open' ? open('fixhours', q) : how())}
        >
          {l}
        </button>
      ))}
    </div>
    {(q.p || q.co) && (
      <button className="link" onClick={() => (q.p ? open('person', q.p.id) : open('company', q.co))}>
        {q.p ? t('Open their page') : t('Open the company')}
      </button>
    )}
  </section>
);
SHEETS.q = ({ a: id }) => {
  const q = QUEUE().find((x) => x.id === id);
  return q ? (
    <QBody q={q} />
  ) : (
    <p className="state">
      <Ic n="check" />
      {t('Done')}
    </p>
  );
};
SHEETS.fixhours = ({ a: q }) => (
  <>
    <H a={t('Set the right hours')} b={nm(q.p)} />
    <Form
      id={'fx' + q.id}
      save={t('Save and tell them')}
      done=""
      fields={[
        ['From', '16:00', 'time', 'must'],
        ['To', '20:00', 'time', 'must'],
        ['Why?', '', 'area', 'must'],
      ]}
      check={(v) => !(between(v.From, v.To) > 0) && t('The end must be after the start')}
      then={(v) => {
        const h = between(v.From, v.To),
          undo = addHours(q.p.id, h, v['Why?'], q.d);
        S.ok = { ...S.ok, [q.id]: 'done' };
        said(t('{n}: {h} hours added', { n: nm(q.p), h: num(h) }), () => {
          undo();
          S.ok = { ...S.ok, [q.id]: undefined };
        });
      }}
    />
  </>
);
export const Desk = () => {
  const all = QUEUE(),
    kinds = [...new Set(all.map((q) => q.kind))],
    xs = all.filter((q) => !S.qk || q.kind === S.qk),
    cur = xs.find((q) => q.id === S.q1) || xs[0],
    phone = innerWidth <= 940,
    on = S.ok.day === 'on';
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>
            {all.length > 1
              ? t('{n} things need a decision', {
                  n: all.length,
                })
              : all.length
                ? t('One thing needs a decision')
                : t('Nothing is waiting')}
          </h1>
          <p className="sub">{on ? t('Your day started at 8:55.') : t('Good afternoon, Maha.')}</p>
        </div>
        <button className="btn pale" onClick={() => open('mywork')}>
          {on ? t('Your day') : t('Start your day')}
        </button>
      </div>
      <div className="chips subnav">
        <Chip
          on={!S.qk}
          onClick={() =>
            up({
              qk: '',
              q1: null,
            })
          }
        >
          {t('Everything')}
        </Chip>
        {kinds.map((k, at_) => (
          <Chip
            key={at_}
            on={S.qk === k}
            onClick={() =>
              up({
                qk: k,
                q1: null,
              })
            }
          >
            {t(k)}
          </Chip>
        ))}
      </div>
      <div className="reqs">
        <div>
          {xs.map((q) => (
            <button
              key={q.id}
              className={'rq' + (q === cur && !phone ? ' on' : '')}
              onClick={() =>
                phone
                  ? open('q', q.id)
                  : morph({
                      q1: q.id,
                    })
              }
            >
              <QPic q={q} s={60} />
              <span className="stackv">
                <b
                  className="big"
                  style={{
                    fontSize: '20px',
                  }}
                >
                  {q.a}
                </b>
                <span className="sub sm">{q.b}</span>
              </span>
            </button>
          ))}
        </div>
        {!phone && cur && (
          <div className="sticky">
            <QBody q={cur} />
          </div>
        )}
      </div>
      {!S.fresh && (
        <div
          className="two"
          style={{
            marginTop: '48px',
          }}
        >
          <Sec h={t('Interviews')}>
            <Li
              pic={<Face p={P[0]} s="44" />}
              a={nm(P[0])}
              b={nm(CO.failaka) + C() + MEET().when}
              f={() => open('meet', 'co')}
            />
            <Li a={t('All interviews')} f={() => open('meets')} />
          </Sec>
          <Sec h={t('Who is doing what')}>
            {TEAM.map((m, i) => (
              <Li
                key={i}
                pic={<Face p={m} s="44" />}
                a={nm(m)}
                b={
                  m.filled
                    ? t('{n} places filled this month', {
                        n: m.filled,
                      })
                    : t(m.job)
                }
                f={() => open('staffer', i)}
              />
            ))}
          </Sec>
        </div>
      )}
    </>
  );
};
/* my own work */
SHEETS.mywork = () => {
  const on = S.ok.day === 'on';
  return (
    <>
      <H a={on ? t('Your day') : t('Start your day')} pic={<Face p={MAHA} s="64" />} />
      {on ? (
        <>
          <Facts
            x={[
              [t('Started'), clock(8 + 55 / 60)],
              [t('This week'), '16 ' + t('h')],
              [t('Days off left'), 12],
            ]}
          />
          <p>{val('stand', 'What will you finish today?')}</p>
          <Go x={[[t('End my day'), () => mark('day', 'off', t('See you tomorrow'))]]} />
        </>
      ) : (
        <Form
          id="stand"
          stay
          save={t('Start')}
          done={t('Have a good day')}
          fields={(S.f.sq2 || ['What will you finish today?', 'Is anything in your way?']).map((q, i) => [
            q,
            '',
            'area',
            i ? '' : 'must',
          ])}
          then={() => {
            S.ok = {
              ...S.ok,
              day: 'on',
            };
          }}
        />
      )}
      <Sec h={t('Yours')}>
        <Li a={t('Ask for time off')} f={() => open('leave')} />
        <Li a={t('Claim an expense')} f={() => open('expense', 1)} />
        <Li a={t('Your hours')} b={t('By day, this month')} f={() => open('myhours')} />
        <Li
          a={t('Your companies')}
          b={t('{n} companies', {
            n: 3,
          })}
          f={() => go('companies')}
        />
        <Li a={t('Your account')} f={() => open('account')} />
      </Sec>
      {[...(S.f.leaves || []), ...(S.f.exps || [])].map((x, at_) => (
        <p
          key={at_}
          className="state"
          style={{
            marginTop: '10px',
          }}
        >
          <i className="pulse" />
          {x}
        </p>
      ))}
    </>
  );
};
SHEETS.leave = () => (
  <>
    <H a={t('Ask for time off')} />
    <Form
      id="leave"
      save={t('Ask')}
      done={t('Asked')}
      fields={[
        ['First day', '2027-01-03', 'date', 'must'],
        ['Last day', '2027-01-04', 'date', 'must'],
        ['Kind', 'Holiday', ['Holiday', 'Sick', 'Other']],
        ['A note', '', 'area'],
      ]}
      then={(v) => {
        S.f.leaves = [
          ...(S.f.leaves || []),
          t('Time off from {a} to {b}, waiting', {
            a: v['First day'],
            b: v['Last day'],
          }),
        ];
      }}
    />
  </>
);
SHEETS.expense = ({ a: me }) => (
  <>
    <H a={me ? t('Claim an expense') : t('Add an expense')} />
    <Form
      id={'exp' + (me || 0)}
      save={t('Send')}
      done={t('Sent to finance')}
      fields={[
        ['What for?', '', 'text', 'must'],
        ['Amount, KWD', '', 'num', 'must'],
        ['Day', '2026-12-22', 'date'],
        ['Receipt', '', 'file'],
      ]}
      then={(v) => {
        S.f.exps = [
          ...(S.f.exps || []),
          v['What for?'] + ', ' + v['Amount, KWD'] + ' KWD, ' + t('Waiting').toLowerCase(),
        ];
        S.f['exp' + (me || 0)] = undefined;
      }}
    />
  </>
);
SHEETS.myhours = () => (
  <>
    <H a={t('Your hours')} />
    <div className="lines">
      {[21, 20, 17, 16, 15].map((d, i) => (
        <Li key={i} a={dayName(d) + C() + dec(d)} b={span(9, 17 + (i % 2))} end={8 + (i % 2) + ' ' + t('h')} />
      ))}
    </div>
  </>
);
SHEETS.staffer = ({ a: i }) => {
  const m = TEAM[i];
  return (
    <>
      <H a={nm(m)} b={t(m.job)} pic={<Face p={m} s="80" />} />
      {m.filled > 0 && (
        <Facts
          x={[
            [t('Places filled'), m.filled],
            [t('Days to fill'), m.days],
            [t('Companies'), Object.values(CORE).filter((c) => c.owner === m.en).length],
          ]}
        />
      )}
      <Sec h={t('Companies')}>
        {Object.keys(CORE)
          .filter((c) => (S.ok['ow' + c] || CORE[c].owner) === m.en)
          .map((c, at_) => (
            <Li key={at_} pic={<Pic co={c} s="40" />} a={nm(CO[c])} f={() => open('company', c)} />
          ))}
      </Sec>
      <Sec h={t('Their work')}>
        <Li a={t('Hours')} b={t('By day, this month')} f={() => open('myhours')} />
        <Li a={t('What they may do')} f={() => open('grant', i)} />
        <Li a={t('Salary and expenses')} f={() => go('costs')} />
      </Sec>
    </>
  );
};

/* a person, all of it */
SHEETS.person = ({ a: id }) => {
  const p = P[id],
    off = S.ok['off' + id];
  return (
    <>
      <PersonMore p={p} />
      {off && (
        <p className="state">
          <i className="pulse" />
          {t('Paused, they cannot work or sign in')}
        </p>
      )}
    </>
  );
};
export const PersonLinks = ({ p }) => {
  const id = p.id,
    warn = S.f['wn' + id] || [];
  return (
    <Sec h={t('Everything else')}>
      <Li
        a={t('Details and studies')}
        b={[p.age, word(p.nat), word(p.major)].filter(Boolean).join(C()) || t('Not added yet')}
        f={() => open('pedit', id)}
      />
      <Li
        a={t('Papers and ID')}
        b={t('ID') + ' ' + word(p.idState) + C() + (p.cv ? 'CV' : t('no CV'))}
        hot
        f={() => open('papersof', id)}
      />
      <Li a={t('Work and rates')} b={t('Where, when and what they earn')} f={() => open('jobsof', id)} />
      <Li a={t('Hours by day')} f={() => open('hoursof', id)} />
      <Li
        a={t('Pay')}
        b={p.bank ? word(p.bank) + ' •••• ' + p.acct : t('No bank account yet')}
        f={() => open('payof', id)}
      />
      <Li
        a={t('Tags')}
        b={(val('tg' + id, 'Tags') || p.tags).map(word).join(C()) || t('None yet')}
        f={() => open('tags', id)}
      />
      <Li
        a={t('Notes')}
        b={t('{n} so far', {
          n: 1 + (S.f['ntp' + id] || []).length,
        })}
        f={() => open('notes', 'p' + id)}
      />
      <Li
        a={t('Warnings')}
        b={
          warn.length
            ? t('{n} so far', {
                n: warn.length,
              })
            : t('None yet')
        }
        f={() => open('warn', id)}
      />
      <Li a={t('Interviews and scores')} f={() => open('evals', id)} />
      <Li a={t('Actions')} b={t('See as them, pause, merge, delete')} f={() => open('pacts', id)} />
    </Sec>
  );
};
/* the form and the record are one thing: what is saved here is what lists, search and matching use */
const PERSON = {
  'Name in English': 'en',
  'Name in Arabic': 'ar',
  'Home area': 'area',
  Nationality: 'nat',
  'Kuwaiti mother': 'momK',
  'Driving licence': 'licence',
  'Studies at': 'uni',
  Degree: 'degree',
  Subject: 'major',
  'Good at': 'skills',
  Committed: 'committed',
  'Works full time': 'full',
};
const keepPerson = (p) => {
  p.was = p.was || { ...p };
  Object.entries(PERSON).forEach(([k, f]) => (p[f] = val('pe' + p.id, k, p.was[f])));
  if (p.en !== p.was.en) p.fe = p.en.split(' ')[0];
  else p.fe = p.was.fe;
  if (p.ar !== p.was.ar) p.fa = p.ar.split(' ')[0];
  else p.fa = p.was.fa;
};
SHEETS.pedit = ({ a: id }) => {
  const p = P[id];
  return (
    <>
      <H a={nm(p)} pic={<Face p={p} s="60" />} />
      <Form
        rec
        id={'pe' + id}
        sync={() => keepPerson(p)}
        fields={[
          ['Name in English', p.en, 'text', 'must'],
          ['Name in Arabic', p.ar, 'text', 'must'],
          ['Email', p.mail || p.code.toLowerCase() + '@example.com', 'email', 'must'],
          ['Phone', p.tel || '+965 5000 ' + (1000 + id), 'tel'],
          ['Home area', p.area, opts('Areas', p.area)],
          ['Nationality', p.nat, opts('Nationalities', p.nat)],
          ['Kuwaiti mother', p.momK, 'yes'],
          ['Driving licence', p.licence, 'yes'],
          ['Studies at', p.uni, opts('Universities', p.uni)],
          ['Degree', p.degree, opts('Degrees', p.degree)],
          ['Subject', p.major, opts('Subjects', p.major)],
          ['Good at', p.skills, opts('Skills', p.skills)],
          ['Looking for work', !p.active, 'yes'],
          ['Committed', p.committed, 'yes'],
          ['Works full time', p.full, 'yes'],
        ]}
      />
    </>
  );
};
SHEETS.papersof = ({ a: id }) => {
  const p = P[id],
    st = p.idState,
    check = idChecked(p);
  return (
    <>
      <H a={t('Papers and ID')} b={nm(p)} pic={<Face p={p} s="60" />} />
      <div className="lines">
        <Li a={t('Civil ID')} b={t('Opening it is written in the history')} end={word(st)} hot={st !== 'Valid'} />
        <Li a={t('Photo')} end={t('Added')} />
        <Li a="CV" end={p.cv ? t('Added') : t('None yet')} />
        <Li a={t('Intro video')} end={p.video ? t('Added') : t('None yet')} />
        {p.certs.map((c, at_) => (
          <Li key={at_} a={word(c)} end={t('Added')} />
        ))}
      </div>
      <Go
        x={[
          st !== 'Valid' && [
            t('Mark ID as checked'),
            () =>
              doit(
                () => check(true),
                () => check(false),
                t('Checked'),
              ),
            'hot',
          ],
          [t('Ask for a new ID'), () => toast(t('Asked'))],
          [t('StudentHub card'), () => open('card', id)],
          [
            t('Work certificate'),
            () =>
              open('cert', [
                p,
                [ST[p.store].co, ST[p.store].co === 'dana' ? 'Sales assistant' : 'Cashier', '1 Sep 2026', null, p.done],
              ]),
          ],
          [t('Print the CV'), () => print()],
        ]}
      />
    </>
  );
};
SHEETS.card = ({ a: id }) => {
  const p = P[id],
    gone = S.ok['cd' + id];
  return (
    <>
      <div
        className="cert"
        style={{
          minHeight: '250px',
          boxShadow: 'inset 0 0 0 2px var(--line)',
        }}
      >
        <Back />
        <Face p={p} s="92" />
        <h2>{nm(p)}</h2>
        <p>{p.code}</p>
        <p className="sm">{gone ? t('Cancelled') : t('Works until 31 Dec 2027')}</p>
      </div>
      <Go
        x={[
          [t('Print'), () => print(), 'hot'],
          gone
            ? [t('Make a new card'), () => mark('cd' + id, 0, t('New card made'))]
            : [t('Cancel this card'), () => mark('cd' + id, 1, t('Card cancelled'))],
        ]}
      />
      <button className="link" onClick={() => open('cards')}>
        {t('Cards for many people')}
      </button>
    </>
  );
};
SHEETS.cards = () => {
  const xs = P.filter((p) => p.active && p.verified);
  return (
    <>
      <H
        a={t('{n} cards to print', {
          n: xs.length,
        })}
        b={t('Checked people who work now')}
      />
      <div
        className="trayf"
        style={{
          flexWrap: 'wrap',
          gap: '12px 0',
        }}
      >
        {xs.slice(0, 24).map((p, at_) => (
          <Face key={at_} p={p} s="44" />
        ))}
      </div>
      <Go x={[[t('Print them all'), () => print(), 'hot']]} />
    </>
  );
};
SHEETS.jobsof = ({ a: id }) => {
  const p = P[id],
    st = storeOf(p);
  return (
    <>
      <H a={t('Work and rates')} b={nm(p)} />
      {p.active || S.ok['mv' + id] ? (
        <Sec h={t('Now')}>
          <Li
            pic={<Pic co={ST[st].co} />}
            a={nm(CO[ST[st].co]) + C() + nm(ST[st])}
            b={t('Since {d}', {
              d: p.since,
            })}
            end={kwd(val('as' + id, 'Pay an hour, KWD', p.rate))}
            f={() => open('assign', id)}
          />
        </Sec>
      ) : (
        <p className="sub">{t('Not working now')}</p>
      )}
      <Sec h={t('Before')}>
        <Li pic={<Pic co="marsa" />} a={nm(CO.marsa)} b="2025" end={kwd(2.5)} />
      </Sec>
      <Go
        x={[
          [p.active ? t('Change rate or dates') : t('Give them work'), () => open('assign', id), 'hot'],
          p.active && [t('Move to another store'), () => open('move', id)],
          p.active && [t('End their work here'), () => open('endwork', id)],
        ]}
      />
    </>
  );
};
/* a new rate or a new place: the month's pay, the bill and the person's page all follow, from the day it starts */
const keepWork = (p) => {
  const f = 'as' + p.id,
    r = HOURS[p.id],
    w = (p.job = p.job || { rate: p.rate, active: p.active, mv: S.ok['mv' + p.id], r: r && { ...r } }),
    saved = !!S.f[f],
    from = val(f, 'Starts on', ''),
    day = from < '2026-12' ? 0 : from > '2026-12-31' ? 99 : +from.slice(8),
    at = stKeys.find((k) => ST[k].en === val(f, 'Store'));
  p.active = saved || w.active;
  p.rate = saved ? +val(f, 'Pay an hour, KWD') : w.rate;
  S.ok = { ...S.ok, ['mv' + p.id]: saved && at !== p.store ? at : w.mv };
  if (r) {
    r.paySplit = saved ? [w.r.pay, p.rate, day] : w.r.paySplit;
    r.billSplit = saved ? [w.r.bill, +val(f, 'Bill an hour, KWD'), day] : w.r.billSplit;
    r.pay = r.paySplit ? blend(p.id, ...r.paySplit) : w.r.pay;
    r.bill = r.billSplit ? blend(p.id, ...r.billSplit) : w.r.bill;
    S.prepared = false;
  }
  if (!saved) p.job = undefined;
};
SHEETS.assign = ({ a: id }) => {
  const p = P[id];
  return (
    <>
      <H a={p.active ? t('Change rate or dates') : t('Give them work')} b={nm(p)} />
      {p.idState !== 'Valid' && (
        <p
          className="state"
          style={{
            marginBottom: '16px',
          }}
        >
          <i className="pulse" />
          {t('Their ID is not valid. They can start once it is.')}
        </p>
      )}
      <Form
        id={'as' + id}
        sync={() => keepWork(p)}
        check={(v) =>
          !(+v['Pay an hour, KWD'] > 0 && +v['Bill an hour, KWD'] > 0) && t('Pay and bill are amounts in KWD')
        }
        fields={[
          ['Store', ST[storeOf(p)].en, stKeys.map((k) => ST[k].en)],
          ['Contract', 'Contract 2026', ['Contract 2026', 'Another contract']],
          ['Pay an hour, KWD', p.rate, 'num', 'must'],
          ['Bill an hour, KWD', hoursFor(id).bill || '', 'num', 'must'],
          ['Starts on', '2026-12-27', 'date', 'must'],
          ['Ends on', '2026-12-31', 'date'],
        ]}
      />
      {HOURS[id] && <Note>{t('A new rate starts on the date you pick. Hours before it keep the old one.')}</Note>}
    </>
  );
};
SHEETS.payof = ({ a: id }) => {
  const p = P[id],
    h = hoursFor(id);
  return (
    <>
      <H a={t('Pay')} b={nm(p)} pic={<Face p={p} s="60" />} />
      <div className="lines">
        <Li a={t('December')} b={num(h.h) + ' ' + t('hours')} end={kwd(h.h * h.pay)} f={() => open('pay1', id)} />
        {(h.h
          ? [
              ['November', 0.9],
              ['October', 0.8],
            ]
          : []
        ).map(([m, k], at_) => (
          <Li key={at_} a={t(m)} b={t('Paid')} end={kwd(h.h * k * h.pay)} />
        ))}
      </div>
      <Sec h={t('Bank')}>
        <Li
          a={p.bank ? word(p.bank) : t('No bank account yet')}
          b={p.bank ? '•••• ' + p.acct : ''}
          f={() => open('bankof', id)}
        />
      </Sec>
      <Go
        x={[
          !p.bank && [t('Ask for their bank details'), () => toast(t('Asked')), 'hot'],
          [
            t('Download as Excel'),
            () =>
              save_('pay-' + p.code, [
                ['Month', 'Hours', 'KWD'],
                ['December', h.h, kwd(h.h * h.pay)],
              ]),
          ],
        ]}
      />
    </>
  );
};
const last4 = (iban) => iban.replace(/\s/g, '').slice(-4);
SHEETS.bankof = ({ a: id }) => (
  <>
    <H a={t('Bank account')} b={nm(P[id])} />
    <Form
      rec
      id={'bk' + id}
      fields={[
        ['Bank', P[id].bank || 'Gulf Demo Bank', opts('Banks', P[id].bank)],
        ['Name on the account', P[id].en, 'text', 'must'],
        ['IBAN', 'KW00 DEMO 0000 0000 0000 ' + P[id].acct, 'text', 'must'],
      ]}
      then={(v) => {
        P[id].bank = v.Bank;
        P[id].acct = last4(v.IBAN);
      }}
    />
  </>
);
SHEETS.tags = ({ a: id }) => (
  <>
    <H a={t('Tags')} b={nm(P[id])} />
    <Form
      rec
      id={'tg' + id}
      fields={[['Tags', P[id].tags, opts('Tags', val('tg' + id, 'Tags', P[id].tags))]]}
      then={(v) => {
        P[id].tags = v.Tags;
      }}
    />
  </>
);
SHEETS.warn = ({ a: id }) => {
  const xs = S.f['wn' + id] || [];
  return (
    <>
      <H a={t('Warnings')} b={nm(P[id])} />
      <Form
        id={'wf' + id}
        stay
        key={xs.length}
        save={t('Give a warning')}
        done={t('Saved. {n} is told.', {
          n: first(P[id]),
        })}
        fields={[
          ['Reason', 'Late many times', ['Late many times', 'Did not come', 'A complaint', 'Something else']],
          ['What happened?', '', 'area', 'must'],
        ]}
        then={(v) => {
          S.f['wn' + id] = [v, ...xs];
          S.f['wf' + id] = undefined;
        }}
      />
      <div
        className="lines"
        style={{
          marginTop: '16px',
        }}
      >
        {xs.map((x, at_) => (
          <Li key={at_} a={t(x.Reason)} b={x['What happened?']} end={t('Today')} />
        ))}
      </div>
    </>
  );
};
SHEETS.evals = ({ a: id }) => (
  <>
    <H a={t('Interviews and scores')} b={nm(P[id])} />
    <div className="lines">
      {val('score' + id, 'Overall') ? (
        <Li
          a={t('Scored today')}
          b={val('score' + id, 'Next step')}
          end={t('{a} of {b}', {
            a: val('score' + id, 'Overall'),
            b: 5,
          })}
          f={() => open('score', id)}
        />
      ) : (
        ''
      )}
      <Li
        a={t('First check')}
        b={
          t('By {n}', {
            n: nm(MAHA),
          }) +
          C() +
          t('September')
        }
        end={t('{a} of {b}', {
          a: 4,
          b: 5,
        })}
      />
    </div>
    <Go
      x={[
        [t('Score them now'), () => open('score', id), 'hot'],
        [t('Plan an interview'), () => open('meetnew', id)],
      ]}
    />
  </>
);
SHEETS.pacts = ({ a: id }) => {
  const p = P[id],
    off = S.ok['off' + id],
    gone = S.ok['del' + id];
  return (
    <>
      <H a={t('Actions')} b={nm(p)} pic={<Face p={p} s="60" />} />
      <div className="lines">
        <Li a={t('See what they see')} b={t('You look, you cannot change anything')} f={() => open('actas', id)} />
        <Li a={t('Send a sign-in link')} f={() => toast(t('Sent'))} />
        <Li
          a={off ? t('Let them work again') : t('Pause this person')}
          f={() => mark('off' + id, off ? 0 : 1, off ? t('They can work again') : t('Paused'))}
        />
        <Li a={t('Same person twice? Merge')} f={() => open('merge', id)} />
        <Li
          a={gone ? t('Bring back') : t('Delete')}
          b={t('Kept for 30 days in case you change your mind')}
          f={() => mark('del' + id, gone ? 0 : 1, gone ? t('Back again') : t('Deleted'))}
        />
      </div>
    </>
  );
};
SHEETS.merge = ({ a: id }) => {
  const p = P[id],
    q = P.find((x) => x.id !== id && x.fe === p.fe) || P[id + 1];
  return (
    <>
      <H a={t('Are these the same person?')} />
      <div className="lines">
        {[p, q].map((x, at_) => (
          <Li
            key={at_}
            pic={<Face p={x} s="60" />}
            a={nm(x)}
            b={
              x.code +
              C() +
              area(x.area) +
              C() +
              t('{n} shifts', {
                n: x.done,
              })
            }
          />
        ))}
      </div>
      <Go
        x={[
          [
            t('Yes, keep {c}', {
              c: p.code,
            }),
            () => {
              back();
              mark('mg' + id, 1, t('Merged. Hours and pay moved over.'));
            },
            'hot',
          ],
          [t('No, two people'), back],
        ]}
      />
    </>
  );
};
/* Looking as someone else changes nothing: everything is remembered on the way in and put back on the way out. */
const copy = (x) => {
  const c = Object.assign(Array.isArray(x) ? [] : {}, x);
  for (const k in c) if (Array.isArray(c[k])) c[k] = [...c[k]];
  return c;
};
const putAll = (x, was) => {
  Object.keys(x).forEach((k) => k in was || delete x[k]);
  Object.assign(x, was);
};
const keepAll = () => {
  const lists = [BOARD, MYSHIFTS, PASTD, REQS, P, HOURS].map((l) => [l, l.map((x) => [x, copy(x)])]),
    free = [...AVAIL],
    was = { ...S, f: { ...S.f }, ok: { ...S.ok } };
  return () => {
    lists.forEach(([l, xs]) => {
      xs.forEach(([x, c]) => putAll(x, c));
      l.splice(0, l.length, ...xs.map(([x]) => x));
    });
    AVAIL.clear();
    free.forEach((k) => AVAIL.add(k));
    putAll(S, { ...was, lang: S.lang, dark: S.dark, skew: S.skew, toasts: [] });
  };
};
let stopLooking = () => {};
SHEETS.actas = ({ a: id }) => (
  <>
    <H
      a={t('See what {n} sees', {
        n: first(P[id]),
      })}
      b={t('{n} is told, and it is written in the history.', {
        n: first(P[id]),
      })}
    />
    <Form
      id="actas"
      save={t('Open their view')}
      done=""
      fields={[['Why?', '', 'area', 'must']]}
      then={() => {
        S.stack = [];
        stopLooking = keepAll();
        S.as = id;
        S.view = 'today';
        history.pushState(null, '', '#today');
        scrollTo(0, 0);
      }}
    />
  </>
);
export const AsBar = () =>
  S.as !== null && (
    <div className="asbar" role="status">
      <span>
        {t('You are looking as {n}. Nothing you do here counts.', {
          n: nm(P[S.as]),
        })}
      </span>
      <button
        onClick={() => {
          const id = S.as;
          stopLooking();
          go('people', {
            as: null,
            q: P[id].en,
            sel: 0,
          });
        }}
      >
        {t('Stop')}
      </button>
    </div>
  );

/* all 28 filters */
export const flOn = () => Object.values(S.fl).filter((v) => v && v.length).length;
export const FOK = (p) =>
  (!S.fullt || p.full) &&
  FILTERS.every((g) =>
    g[1].every(([k, f]) => !S.fl[k] || !S.fl[k].length || fval(f, p).some((v) => S.fl[k].includes(v))),
  );
SHEETS.filters = () => {
  const n = search(S.q).res.length;
  return (
    <>
      <H
        a={t('Filter people')}
        b={t('{n} people match', {
          n,
        })}
      />
      {FILTERS.map(([g, fs], at_) => (
        <section key={at_} className="secs">
          <h3
            style={{
              marginBottom: '14px',
            }}
          >
            {t(g)}
          </h3>
          {fs.map(([k, f], at_) => {
            const opts = [...new Set(P.flatMap((p) => fval(f, p)))].sort((a, b) =>
                a === 'Yes' ? -1 : b === 'Yes' ? 1 : a < b ? -1 : 1,
              ),
              on = S.fl[k] || [];
            return (
              <details key={at_} className="fd" open={on.length > 0}>
                <summary>
                  <span className="grow">{t(k)}</span>
                  <span className="sub sm">{on.map(word).join(C())}</span>
                </summary>
                <div className="chips">
                  {opts.map((o, at_) => (
                    <Chip
                      key={at_}
                      on={on.includes(o)}
                      onClick={() =>
                        up({
                          fl: {
                            ...S.fl,
                            [k]: on.includes(o) ? on.filter((x) => x !== o) : [...on, o],
                          },
                          sel: 0,
                        })
                      }
                    >
                      {word(o)}
                    </Chip>
                  ))}
                </div>
              </details>
            );
          })}
        </section>
      ))}
      <Go
        x={[
          [
            t('Show {n} people', {
              n,
            }),
            () => shut(),
            'hot',
          ],
          flOn() > 0 && [
            t('Clear all'),
            () =>
              up({
                fl: {},
              }),
          ],
        ]}
      />
    </>
  );
};
/* someone the team adds: a page of their own at once, and everything they have not said yet reads as not added */
const addPerson = (v) => {
  const id = P.length,
    [fe] = v.Name.trim().split(' '),
    p = {
      id,
      code: 'C-' + (1001 + id),
      en: v.Name.trim(),
      ar: v.Name.trim(),
      fe,
      fa: fe,
      mail: v.Email,
      tel: v.Phone,
      full: v['Works full time'],
      added: true,
      photo: false,
      store: 'salmiya',
      area: '',
      uni: '',
      nat: '',
      degree: '',
      major: '',
      exp: 'None yet',
      grad: '',
      cur: 'KWD',
      since: '2026',
      created: '2026',
      updated: 'This week',
      idState: 'Missing',
      skills: [],
      free: [],
      certs: [],
      tags: [],
      done: 0,
      ontime: 0,
      rate: 0,
      bank: null,
      acct: '',
      active: false,
      verified: false,
    };
  P.push(p);
  return p;
};
SHEETS.addperson = () => (
  <>
    <H a={t('Add a person')} b={t('They get a link to finish the rest themselves.')} />
    <Form
      id="addp"
      save={t('Add and send the link')}
      done=""
      fields={[
        ['Name', '', 'text', 'must'],
        ['Email', '', 'email', 'must'],
        ['Phone', '', 'tel', 'must'],
        ['Works full time', false, 'yes'],
      ]}
      then={(v) => {
        const p = addPerson(v);
        S.f.addp = undefined;
        S.q = p.en;
        S.sel = 0;
        said(t('Added, link sent'), () => {
          P.splice(P.indexOf(p), 1);
          S.q = '';
          S.stack = [];
        });
      }}
    />
  </>
);

/* one request, all of it */
SHEETS.reqmore = ({ a: id }) => {
  const r = REQS.find((x) => x.id === id);
  if (!r) return <p>{t('Cancelled')}</p>;
  const team_ = ctx() === 'sh',
    inv = [
      ...r.yes.map((i) => [i, 'Said yes']),
      ...(r.asked || []).map((i) => [i, 'Invited']),
      ...(r.shared
        ? r.list.filter((i) => !r.yes.includes(i) && !(r.asked || []).includes(i)).map((i) => [i, 'With the company'])
        : []),
    ];
  return (
    <>
      <H a={r.n + ' × ' + word(r.role)} b={reqCo(r) + C() + area(r.area)} pic={<Pic co={r.co} s="60" />} />
      <Sec h={t('People and answers')}>
        {inv.slice(0, 8).map(([i, s], at_) => (
          <Li
            key={at_}
            pic={<Face p={P[i]} s="42" />}
            a={nm(P[i])}
            b={t(s)}
            end={team_ && s === 'Invited' ? t('Send again') : ''}
            f={() => open('answer', [id, i])}
          />
        ))}
        {!inv.length && <p className="sub">{t('Nobody yet')}</p>}
      </Sec>
      {team_ && (
        <Sec h={t('Work on it')}>
          <Li
            a={t('Who looks after it')}
            end={t(val('rq' + id, 'Recruiter', CORE[r.co].owner))}
            f={() => open('reqwho', id)}
          />
          <Li
            a={t('Show it in Find work')}
            b={S.ok['jb' + id] ? t('People can apply now') : t('Only people you pick can see it')}
            f={() => open('jobpost', id)}
          />
          <Li a={t('Interviews')} f={() => open('meets')} />
          <Li a={t('Notes')} f={() => open('notes', r.co)} />
        </Sec>
      )}
      <Sec h={t('What happened')}>
        <Li
          a={t('Asked by {n}', {
            n: r.mine && !r.by ? nm(MGR[0]) : t('the company'),
          })}
          end={dec(r.mine ? 22 : 18)}
        />
        {r.yes.length > 0 && (
          <Li
            a={t('{n} confirmed', {
              n: r.yes.length,
            })}
            end={dec(22)}
          />
        )}
      </Sec>
      <Go
        x={[
          [t('Change it'), () => open('reqedit', id)],
          [
            t('Cancel the request'),
            () => {
              const i = REQS.indexOf(r);
              doit(
                () => {
                  REQS.splice(i, 1);
                  S.stack = [];
                },
                () => {
                  REQS.splice(i, 0, r);
                },
                t('Request cancelled'),
              );
            },
          ],
        ]}
      />
    </>
  );
};
SHEETS.answer = ({ a: [rid, i] }) => {
  const p = P[i],
    r = REQS.find((x) => x.id === rid);
  return (
    <>
      <H a={nm(p)} b={word(r.role) + C() + reqCo(r)} pic={<Face p={p} s="64" />} />
      <p>
        {t('Picked because: {x}', {
          x: [
            p.skills.map(word).join(C()),
            t('{n}% on time', {
              n: p.ontime,
            }),
          ].join(C()),
        })}
      </p>
      {ctx() === 'sh' ? (
        <Go
          x={[
            [t('Send the invite again'), () => toast(t('Sent again'))],
            [t('Plan an interview'), () => open('meetnew', i)],
            [t('Open their page'), () => open('person', i)],
          ]}
        />
      ) : (
        <>
          <Form
            id={'an' + rid + i}
            save={t('Send')}
            done={t('Maha has your answer')}
            fields={[
              ['Your answer', 'Yes, invite them', ['Yes, invite them', 'Interview first', 'Not a match']],
              ['Why?', '', 'area'],
            ]}
          />
          <Go x={[[t('Plan an interview'), () => open('meetnew', i)]]} />
        </>
      )}
    </>
  );
};
SHEETS.reqwho = ({ a: id }) => (
  <>
    <H a={t('Who looks after it')} />
    <Form
      rec
      id={'rq' + id}
      fields={[
        ['Recruiter', CORE[REQS.find((r) => r.id === id).co].owner, ['Maha', 'Tariq']],
        ['Remind me every', '3 days', ['Day', '3 days', 'Week']],
      ]}
    />
  </>
);
SHEETS.jobpost = ({ a: id }) => {
  const r = REQS.find((x) => x.id === id);
  return (
    <>
      <H a={t('Show it in Find work')} />
      <Form
        id={'jb' + id}
        save={t('Show it')}
        done={t('People can apply now')}
        fields={[
          ['Job name', word(r.role), 'text', 'must'],
          ['What they will do', '', 'area', 'must'],
          ['Age from', '18', 'num'],
          ['Age to', '26', 'num'],
          ['Show pay', true, 'yes'],
        ]}
        then={() => {
          S.ok = {
            ...S.ok,
            ['jb' + id]: 1,
          };
        }}
      />
      <Sec h={t('People who applied')}>
        {[41, 58].map((i, at_) => (
          <Li
            key={at_}
            pic={<Face p={P[i]} s="42" />}
            a={nm(P[i])}
            b={t('{n}% on time', {
              n: P[i].ontime,
            })}
            end={S.ok['ap' + id + i] ? t('Added') : t('Add')}
            f={() => {
              const key = 'ap' + id + i,
                had = r.list;
              if (S.ok[key]) return;
              doit(
                () => {
                  S.ok = { ...S.ok, [key]: 1 };
                  r.list = had.includes(i) || r.yes.includes(i) ? had : [...had, i];
                },
                () => {
                  S.ok = { ...S.ok, [key]: undefined };
                  if (!had.includes(i)) r.list = r.list.filter((x) => x !== i);
                },
                t('{n} is on the shortlist', { n: first(P[i]) }),
              );
            }}
          />
        ))}
      </Sec>
    </>
  );
};
const starts = (v) => (v['Starts on'] ? reads(v['Starts on'], 'date') : '');
SHEETS.reqedit = ({ a: id }) => {
  const r = id && REQS.find((x) => x.id === id);
  return (
    <>
      <H a={r ? t('Change it') : t('A request for a company')} />
      <Form
        id={'re' + (id || 'new')}
        save={r ? null : t('Add')}
        done={r ? '' : t('Added')}
        fields={[
          !r && ['Company', CO.marsa.en, Object.values(CO).map((c) => c.en)],
          ['Job', r ? r.role : 'Cashier', Object.keys(ROLES)],
          ['How many people?', r ? r.n : 2, 'num', 'must'],
          ['Pay an hour, KWD', r ? r.rate : 2.5, 'num', 'must'],
          ['Starts on', r ? iso(r.from) : '2027-01-05', 'date', r && !iso(r.from) ? '' : 'must'],
          ['Anything else', '', 'area'],
        ].filter(Boolean)}
        then={(v) => {
          const c = r ? r.co : Object.keys(CO).find((k) => CO[k].en === v.Company);
          if (r) {
            Object.assign(r, {
              role: v.Job,
              n: Math.max(r.yes.length, +v['How many people?'] || r.n),
              rate: +v['Pay an hour, KWD'] || r.rate,
              from: starts(v) || r.from,
            });
            toast(t('Saved'));
          } else {
            const x = {
              id: 'rn' + nextId(),
              co: c,
              role: v.Job,
              area: CORE[c].city,
              n: +v['How many people?'] || 1,
              rate: +v['Pay an hour, KWD'] || 2.5,
              pat: [
                [0, 16, 21],
                [2, 16, 21],
              ],
              from: starts(v),
              list: [],
              shared: false,
              yes: [],
            };
            REQS.unshift(x);
            S.req = x.id;
            S.f.renew = undefined;
          }
        }}
      />
    </>
  );
};

/* companies */
export const CoBody = ({ c }) => {
  const k = CORE[c],
    reqs = REQS.filter((r) => r.co === c),
    last = lastBill(c),
    own = S.ok['ow' + c] || k.owner,
    pau = S.ok['pz' + c];
  return (
    <>
      <div className="banner">
        <Cover co={c} />
        <h2>{val('org' + c, 'Name in English') && !ar() ? val('org' + c, 'Name in English') : nm(CO[c])}</h2>
        <p>
          {pau ? t('Paused') : t(k.state)}
          {C()}
          {t('since {d}', {
            d: k.since,
          })}
        </p>
      </div>
      <Facts
        x={[
          [t('People'), k.people],
          [t('Open requests'), reqs.length],
          [t('Next call'), S.ok['cl' + c] || k.next],
        ]}
      />
      <div className="lines">
        {CO[c].group && (
          <Li
            a={t('Stores')}
            b={stKeys
              .filter((s) => ST[s].co === c)
              .map((s) => nm(ST[s]))
              .join(C())}
            f={() => open('stores', c)}
          />
        )}
        <Li
          a={t('People to talk to')}
          b={CO[c].group ? team().map(nm).join(C()) : 'Fahad, ' + t('manager')}
          f={() => open(CO[c].group ? 'team' : 'contacts', c)}
        />
        <Li a={t('Who works there')} f={() => open('staffof', c)} />
        <Li
          a={t('Contract and rates')}
          b={
            t(k.contract[0]) +
            C() +
            t('until {d}', {
              d: until(c),
            })
          }
          f={() => open('contract', c)}
        />
        <Li a={t('Bills and payments')} b={t(invState(last.id))} f={() => open('bills', c)} />
        {reqs.map((r, at_) => (
          <Li
            key={at_}
            a={t('Request') + C() + word(r.role)}
            end={<Dots n={r.n} on={r.yes.length} />}
            f={() =>
              go('requests', {
                req: r.id,
              })
            }
          />
        ))}
        <Li a={t('Notes and calls')} b={t(k.every)} f={() => open('calls', c)} />
        <Li a={t('Details, licence and files')} f={() => open('orgedit', c)} />
        <Li a={t('The year in numbers')} f={() => open('year', c)} />
        <Li
          a={t('Looked after by')}
          end={t(own)}
          f={() =>
            mark(
              'ow' + c,
              own === 'Maha' ? 'Tariq' : 'Maha',
              t('Now with {n}', {
                n: t(own === 'Maha' ? 'Tariq' : 'Maha'),
              }),
            )
          }
        />
      </div>
      <Go
        x={[
          [t('Write a request for them'), () => open('reqedit', null)],
          [
            pau ? t('Start again') : t('Pause this company'),
            () =>
              mark(
                'pz' + c,
                pau ? 0 : 1,
                pau ? t('Working with us') : t('Paused. No new requests until you start again.'),
              ),
          ],
        ]}
      />
    </>
  );
};
SHEETS.company = ({ a: c }) => <CoBody c={c} />;
SHEETS.stores = ({ a: c }) => (
  <>
    <H a={t('Stores')} b={nm(CO[c])} />
    <div className="lines">
      {stKeys
        .filter((k) => ST[k].co === c)
        .map((k, at_) => (
          <Li key={at_} a={nm(ST[k])} b={area(ST[k].area)} f={() => open('store', k)} />
        ))}
    </div>
    <Go x={[[t('Add a store'), () => open('storeedit', 'new:' + c)]]} />
  </>
);
SHEETS.contacts = ({ a: c }) => (
  <>
    <H a={t('People to talk to')} b={nm(CO[c])} />
    <div className="lines">
      <Li
        a={val('cn' + c, 'Name', 'Fahad')}
        b={val('cn' + c, 'Phone', '+965 2200 0001')}
        f={() => open('contactedit', c)}
      />
    </div>
    <Go x={[[t('Invite someone'), () => open('invite')]]} />
  </>
);
SHEETS.contactedit = ({ a: c }) => (
  <>
    <H a={t('People to talk to')} />
    <Form
      rec
      id={'cn' + c}
      fields={[
        ['Name', 'Fahad', 'text', 'must'],
        ['Phone', '+965 2200 0001', 'tel'],
        ['Email', 'fahad@example.com', 'email'],
        ['Gets the bills', true, 'yes'],
      ]}
    />
  </>
);
SHEETS.calls = ({ a: c }) => (
  <>
    <H a={t('Notes and calls')} b={t('Next call') + ' ' + (S.ok['cl' + c] || CORE[c].next)} />
    <Go
      x={[
        [
          t('I called'),
          () => {
            mark('cl' + c, '21 Jan', t('Next call on 21 Jan'));
            open('notes', c);
          },
          'hot',
        ],
        [t('How often'), () => open('often', c)],
      ]}
    />
    <Sec>
      <Li a={t('All notes')} f={() => open('notes', c)} />
      <Li a={t("Email about this month's hours")} b={t('A draft you can send')} f={() => open('mail', c)} />
    </Sec>
  </>
);
SHEETS.often = ({ a: c }) => (
  <>
    <H a={t('How often')} />
    <Form
      rec
      id={'of' + c}
      fields={[['Call them', CORE[c].every, ['Every 14 days', 'Every 30 days', 'Every 60 days']]]}
      then={(v) => {
        CORE[c].every = v['Call them'];
      }}
    />
  </>
);
SHEETS.mail = ({ a: c }) => (
  <>
    <H
      a={t('Email to {n}', {
        n: nm(CO[c]),
      })}
    />
    <Form
      id={'ml' + c}
      save={t('Send')}
      done={t('Sent in this preview only')}
      fields={[
        ['To', 'accounts@example.com', 'email', 'must'],
        ['Subject', ar() ? 'ساعات ديسمبر جاهزة للمراجعة' : 'December hours are ready to check', 'text', 'must'],
        [
          'Message',
          ar()
            ? 'مرحبا، ساعات ديسمبر جاهزة. يرجى الموافقة عليها قبل 2 يناير.'
            : 'Hello, the December hours are ready. Please approve them before 2 January.',
          'area',
          'must',
        ],
      ]}
    />
  </>
);
export const Companies = () => {
  const q = (S.cq || '').toLowerCase(),
    xs = Object.keys(CO).filter((c) => (CO[c].en + CO[c].ar).toLowerCase().includes(q)),
    c = xs.includes(S.co1) ? S.co1 : xs[0],
    phone = innerWidth <= 940,
    due = Object.keys(CORE).filter((k) => CORE[k].next === '22 Dec' && !S.ok['cl' + k]).length;
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>
            {t('{n} companies work with us', {
              n: Object.keys(CO).length,
            })}
          </h1>
          <p className="sub">{due ? t('One call is due today.') : t('No calls are due today.')}</p>
        </div>
        <button className="btn pale" onClick={() => open('register', 1)}>
          <Ic n="plus" />
          {t('Add a company')}
        </button>
      </div>
      <div className="reqs">
        <div>
          <label
            className="find"
            style={{
              minHeight: '52px',
              marginBottom: '14px',
            }}
          >
            <Ic n="search" />
            <input
              id="cq"
              style={{
                height: '52px',
                fontSize: '17px',
              }}
              aria-label={t('Company name')}
              placeholder={t('Company name')}
              value={S.cq || ''}
              onChange={(e) =>
                up({
                  cq: e.target.value,
                })
              }
            />
          </label>
          {xs.map((k) => (
            <button
              key={k}
              className={'rq' + (k === c && !phone ? ' on' : '')}
              onClick={() =>
                phone
                  ? open('company', k)
                  : morph({
                      co1: k,
                    })
              }
            >
              <CoLogo co={k} s={56} />
              <span className="stackv">
                <b className="big">{nm(CO[k])}</b>
                <span className="sub sm">
                  {t('{n} people', {
                    n: CORE[k].people,
                  })}
                  {C()}
                  {t(invState(lastBill(k).id))}
                </span>
              </span>
            </button>
          ))}
          {!xs.length && <p className="sub">{t('Nothing by that name')}</p>}
        </div>
        {!phone && c && (
          <div key={c}>
            <CoBody c={c} />
          </div>
        )}
      </div>
    </>
  );
};

/* pay people */
export const HOLD = [
  {
    id: 'h1',
    p: 34,
    why: 'Rate is higher than the contract',
    a: 3.75,
    b: 3.25,
  },
  {
    id: 'h2',
    p: 77,
    why: 'No bank account yet',
  },
  {
    id: 'h3',
    p: 120,
    why: 'Paid twice in November',
    extra: 40,
  },
  {
    id: 'h4',
    p: 52,
    why: 'The bank sent it back',
    back: 1,
  },
];
/* the hold is about this rate, so it is the one on the sheet until someone decides */
HOURS[34].pay = 3.75;
export const SUBN = [
  ['hours', 'Check hours'],
  ['payout', 'Pay people'],
  ['moneyin', 'Money in'],
  ['costs', 'Team costs'],
];
export const PayNav = () => (
  <nav className="chips subnav" aria-label={t('Pay')}>
    {SUBN.map(([v, l], at_) => (
      <Chip key={at_} on={S.view === v} onClick={() => go(v)}>
        {t(l)}
      </Chip>
    ))}
  </nav>
);
export const holds = () => HOLD.filter((h) => S.ok[h.id] !== 'done');
/* someone added this month has no hours yet */
const hoursFor = (id) => HOURS[id] || { h: 0, pay: 0, bill: 0 };
/* what someone gets this month: hours at their rate, less anything taken off */
export const amt = (i) => Math.max(0, hoursFor(i).h * hoursFor(i).pay - (hoursFor(i).less || 0));
/* the same in whole fils, because that is what a bank can send */
const owed = (id) => Math.round(amt(id) * 1000) / 1000;
/* what an amount was worked out from, and the account it goes to. A file keeps both with each payment. */
const basis = (id) => {
  const h = hoursFor(id);
  return { ...h, split: h.paySplit && around(id, h.paySplit[2]).map((x, i) => [x, h.paySplit[i]]) };
};
const payTo = (id) => {
  const h = HOLD.find((x) => x.p === id && S.ok[x.id] === 'done' && S.ok[x.id + 'to']),
    other = h && S.f['py' + h.id];
  return other
    ? { name: other['Name on the account'], acct: last4(other.IBAN), other: true }
    : { name: P[id].en, acct: P[id].acct };
};
/* Who is paid by the next file, and what they get. Not someone on hold, nor someone already paid by hand.
   Once a file is made it is what it is: later changes to hours do not rewrite it. */
export const inFile = () => {
  const out = new Set(holds().map((h) => h.p));
  return HOURS.filter((r) => !out.has(r.id) && S.ok['pd' + r.id] !== true).map((r) => ({
    id: r.id,
    sum: owed(r.id),
  }));
};
/* After the bank answered: whoever still needs a new payment. That is someone who was not in a file, or was sent back.
   Someone the bank is holding, or has not answered for, is not sent twice. */
const rest = () =>
  S.ok.file === 'read'
    ? inFile().filter((r) => !isPaid(r.id) && (!S.file.some((x) => x.id === r.id) || S.reply?.back[r.id]))
    : [];
/* paid means the bank said so for this payment, or someone marked it by hand with a reference */
const isPaid = (id) => S.ok['pd' + id] === true || (!!S.ok.file && !!S.reply?.paid.includes(id));
/* what someone was paid, and what it was worked out from: the line in the bank file, or what was owed when it was marked by hand */
const payment = (id) => (S.ok['pd' + id] === true && S.f.byHand?.[id]) || (theFile() || []).find((r) => r.id === id);
/* paid, and what they are owed changed since: the difference is owed too until someone says where it goes */
const settled = (r) => S.ok['cf' + r.id] === r.sum + '>' + owed(r.id);
const changed = (r) => isPaid(r.id) && r.sum !== owed(r.id) && !settled(r);
/* what a reply says is added to what the bank said before: only the payments it names change */
/* who the bank gave an answer for */
const toldOf = (now) => [...now.paid, ...now.held, ...Object.keys(now.back).map(Number)];
const answered = (old, now) => {
  const told = new Set(toldOf(now)),
    { paid, held, back } = old || { paid: [], held: [], back: {} };
  return {
    paid: [...paid.filter((x) => !told.has(x)), ...now.paid],
    held: [...held.filter((x) => !told.has(x)), ...now.held],
    back: { ...Object.fromEntries(Object.entries(back).filter(([x]) => !told.has(+x))), ...now.back },
    odd: now.odd,
  };
};
export const theFile = () => (S.ok.file ? S.file : null);
/* Every file made remembers its payments and what they took the place of, so each one can be taken back on its own
   until the bank answers for a payment in it. The newest of those: */
const openFile = () =>
  (S.batches || []).findLast((b) =>
    b.pays.every((pay) => {
      const r = S.file?.find((x) => x.pay === pay);
      return r && !S.reply?.paid.includes(r.id) && !S.reply?.held.includes(r.id) && !S.reply?.back[r.id];
    }),
  );
const cancelFile = () => {
  const b = openFile(),
    now = { file: S.file, reply: S.reply, ok: S.ok, batches: S.batches },
    file = [...S.file.filter((r) => !b.pays.includes(r.pay)), ...b.old];
  doit(
    () =>
      Object.assign(S, {
        file: file.length ? file : null,
        reply: file.length && S.reply ? { ...S.reply, back: { ...S.reply.back, ...b.back } } : null,
        ok: { ...S.ok, file: file.length ? S.ok.file : undefined },
        batches: S.batches.filter((x) => x !== b),
      }),
    () => Object.assign(S, now),
    t('File cancelled'),
  );
};
const plusMinus = (x) => (x < 0 ? '−' : '+') + kwd(Math.abs(x));
const total = (rows) => rows.reduce((a, r) => a + r.sum, 0);
export const Payout = () => {
  const hs = holds(),
    rows = theFile() || inFile(),
    sum = total(rows),
    unpaid = rows.filter((r) => !isPaid(r.id)),
    more = rest(),
    fresh = openFile(),
    left = [...unpaid, ...more.filter((r) => !rows.some((x) => x.id === r.id))],
    diff = HOURS.map((r) => payment(r.id)).filter((r) => r && changed(r)),
    st = S.ok.file === 'read' ? (left.length || hs.length || diff.length ? 'part' : 'paid') : S.ok.file,
    odd = (st && S.reply?.odd) || [],
    moved = st === 'made' && Math.abs(total(inFile()) - sum) > 0.0005,
    banks = [...new Set(P.map((p) => p.bank).filter(Boolean))].map((b) => [b, rows.filter((r) => P[r.id].bank === b)]);
  return (
    <>
      <PayNav />
      <div className="head">
        <div className="grow stackv">
          <h1>
            {st === 'paid'
              ? t('December is paid')
              : st === 'part'
                ? t('{a} of {b} are paid', { a: HOURS.filter((r) => isPaid(r.id)).length, b: HOURS.length })
                : st === 'made'
                  ? t('Waiting for the bank')
                  : !S.prepared
                    ? t('December is still being checked')
                    : t('Ready to pay {n} people', {
                        n: rows.length,
                      })}
          </h1>
          <p className="sub">
            {st === 'made'
              ? t('Upload the file on the bank website, then bring back its reply.')
              : st === 'part'
                ? fresh
                  ? t('Upload the new file on the bank website, then bring back its reply.')
                  : left.length || hs.length
                    ? t('Nobody else shows as paid until the bank says so.')
                    : t('Settle what changed and December is done.')
                : t('StudentHub makes the file. The bank sends the money.')}
          </p>
        </div>
      </div>
      <p
        className="paytop"
        style={{
          fontSize: 'clamp(54px,9vw,120px)',
        }}
      >
        <Roll v={sum} />
        <small>{t('KWD')}</small>
      </p>
      <div
        className="split"
        style={{
          marginTop: '34px',
        }}
      >
        <section>
          {st === 'part' && left.length > 0 && (
            <>
              <h2>{t('{n} not paid yet', { n: left.length })}</h2>
              <div className="lines" style={{ margin: '8px 0 28px' }}>
                {[...left]
                  .sort((a, b) => !!S.reply.back[b.id] - !!S.reply.back[a.id])
                  .slice(0, 12)
                  .map((r) => (
                    <Li
                      key={r.id}
                      pic={<Face p={P[r.id]} s="46" />}
                      a={nm(P[r.id])}
                      b={bankSaid(r.id)}
                      end={kwd(r.sum)}
                      hot={!!S.reply.back[r.id]}
                      f={() => open('pay1', r.id)}
                    />
                  ))}
              </div>
              {left.length > 12 && (
                <Note>{t('And {n} more. Find any payment shows them all.', { n: left.length - 12 })}</Note>
              )}
            </>
          )}
          {diff.length > 0 && (
            <>
              <h2>
                {diff.length === 1
                  ? t('1 amount changed after it was paid')
                  : t('{n} amounts changed after they were paid', { n: diff.length })}
              </h2>
              <div className="lines" style={{ margin: '8px 0 28px' }}>
                {diff.map((r) => (
                  <Li
                    key={r.id}
                    pic={<Face p={P[r.id]} s="46" />}
                    a={nm(P[r.id])}
                    b={t('Paid {a}, now {b}', { a: kwd(r.sum), b: kwd(owed(r.id)) })}
                    end={plusMinus(owed(r.id) - r.sum)}
                    f={() => open('pay1', r.id)}
                  />
                ))}
              </div>
            </>
          )}
          {odd.length > 0 && (
            <>
              <h2>{odd.length === 1 ? t('1 line did not match') : t('{n} lines did not match', { n: odd.length })}</h2>
              <div className="lines" style={{ margin: '8px 0 28px' }}>
                {odd.map(([pay, why], i) => (
                  <Li key={i} a={<bdi dir="ltr">{pay}</bdi>} b={t(why)} />
                ))}
              </div>
            </>
          )}
          <h2>
            {hs.length === 1
              ? t('1 payment is on hold')
              : hs.length
                ? t('{n} payments are on hold', {
                    n: hs.length,
                  })
                : t('Nothing is on hold')}
          </h2>
          <div
            className="lines"
            style={{
              marginTop: '8px',
            }}
          >
            {hs.map((h, at_) => (
              <Li
                key={at_}
                pic={<Face p={P[h.p]} s="46" />}
                a={nm(P[h.p])}
                b={S.f['py' + h.id] ? t('Someone else is paid. Check it first.') : t(h.why)}
                end={kwd(amt(h.p))}
                f={() => open('hold', h.id)}
              />
            ))}
          </div>
          <div className="jumps">
            <button className="link" onClick={() => open('findpay')}>
              {t('Find any payment')}
            </button>
            <button className="link" onClick={() => open('files_')}>
              {t('Earlier bank files')}
            </button>
          </div>
        </section>
        <section className="plan sticky">
          <h3>{t('By bank')}</h3>
          <Bars label={t('By bank')} x={banks.map(([b, r]) => [word(b), r.length])} />
          <Go
            x={[
              !st && [t('Make the bank file'), () => (S.prepared ? open('mkfile') : go('hours')), 'hot'],
              st === 'made' && [t("Bring the bank's reply"), () => open('reply'), 'hot'],
              more.length > 0 && [
                more.length === 1
                  ? t('Make a file for 1 more payment')
                  : t('Make a file for {n} more payments', { n: more.length }),
                () => (S.prepared ? open('mkfile') : go('hours')),
                'hot',
              ],
              st === 'part' &&
                unpaid.length > 0 && [t('Bring another reply'), () => open('reply'), more.length ? '' : 'hot'],
              fresh && [t('Download the file again'), () => toBank(fresh.out)],
              fresh && [st === 'made' ? t('Undo the file') : t('Undo the new file'), cancelFile],
              st === 'paid' && [t('Next month'), () => toast(t('January opens on 1 January'))],
            ]}
          />
          {moved && (
            <Note>
              {t('Something changed after this file was made. Undo the file and make a new one to include it.')}
            </Note>
          )}
          {S.leftOut?.map(([n, why], i) => (
            <Note key={i}>
              {n === 1 ? t('1 row left out') : t('{n} rows left out', { n })}: <bdi>{why}</bdi>
            </Note>
          ))}
          {!S.prepared && (!st || more.length > 0) && (
            <Note>{t('Finish checking the hours first. The button takes you there.')}</Note>
          )}
        </section>
      </div>
    </>
  );
};
SHEETS.hold = ({ a: id }) => {
  const h = HOLD.find((x) => x.id === id),
    p = P[h.p],
    fin = (m, more) => act(id, 'done', m, more),
    other = S.f['py' + id];
  /* the promise on the form: finance looks at the other account before any money goes there */
  if (other)
    return (
      <>
        <H a={nm(p)} b={t('Someone else is paid. Check it first.')} pic={<Face p={p} s="64" />} />
        <Facts
          x={[
            [t('Name on the account'), other['Name on the account']],
            [t('IBAN'), <bdi dir="ltr">{other.IBAN}</bdi>],
            [t('Signed note'), other['Signed note'] || t('Missing')],
            [t('Amount'), kwd(amt(h.p))],
          ]}
        />
        <Go
          x={[
            [
              t('Checked, pay this account'),
              () =>
                fin(t('Payment released'), (on) => {
                  S.ok = { ...S.ok, [id + 'to']: on };
                }),
              'hot',
            ],
            [
              t('Keep their own account'),
              () =>
                doit(
                  () => (S.f = { ...S.f, ['py' + id]: undefined }),
                  () => (S.f = { ...S.f, ['py' + id]: other }),
                  t('Kept'),
                ),
            ],
          ]}
        />
      </>
    );
  return (
    <>
      <H a={nm(p)} b={t(h.why)} pic={<Face p={p} s="64" />} />
      <Facts
        x={
          h.a
            ? [
                [t('This month'), kwd(h.a)],
                [t('Contract'), kwd(h.b)],
                [t('Hours'), num(HOURS[h.p].h)],
              ]
            : h.extra
              ? [
                  [t('December'), kwd(HOURS[h.p].h * HOURS[h.p].pay)],
                  [t('Paid twice'), kwd(h.extra)],
                  [t('Left to pay'), kwd(Math.max(0, HOURS[h.p].h * HOURS[h.p].pay - h.extra))],
                ]
              : [
                  [t('Amount'), kwd(amt(h.p))],
                  [t('Hours'), num(HOURS[h.p].h)],
                  [t('Bank'), p.bank ? '•••• ' + p.acct : '–'],
                ]
        }
      />
      <Go
        x={
          h.a
            ? [
                [
                  t('Use the contract rate'),
                  () =>
                    fin(t('Rate fixed, payment released'), (on) => {
                      HOURS[h.p].pay = on ? h.b : h.a;
                    }),
                  'hot',
                ],
                [t('The new rate is right'), () => fin(t('Payment released'))],
              ]
            : id === 'h2'
              ? [
                  [t('Add their account'), () => open('bankof', h.p, true), 'hot'],
                  [t('Ask for their bank details'), () => toast(t('Asked'))],
                  [t('Release'), () => fin(t('Payment released'))],
                ]
              : id === 'h3'
                ? [
                    [
                      t('Take {k} off this month', { k: kwd(h.extra) }),
                      () =>
                        fin(t('Taken off'), (on) => {
                          HOURS[h.p].less = on ? h.extra : 0;
                        }),
                      'hot',
                    ],
                    [t('It was not paid twice'), () => fin(t('Payment released'))],
                  ]
                : [
                    [t('Fix the account'), () => open('bankof', h.p, true), 'hot'],
                    [t('Try again'), () => fin(t('Goes in the next file'))],
                    [t('Pay someone else instead'), () => open('payee', id)],
                  ]
        }
      />
    </>
  );
};
SHEETS.payee = ({ a: id }) => (
  <>
    <H a={t('Pay someone else instead')} b={t('For family members on the same account, with a signed note.')} />
    <Form
      id={'py' + id}
      done={t('Changed. Finance checks it first.')}
      fields={[
        ['Name on the account', '', 'text', 'must'],
        ['IBAN', '', 'text', 'must'],
        ['Signed note', '', 'file'],
      ]}
      then={() => {}}
    />
  </>
);
/* rows nobody could read are left out by a person, with a reason that stays with the month */
SHEETS.leftout = () => (
  <>
    <H a={t('Leave them out')} b={t('Nobody gets hours from these rows. The reason goes to finance with the month.')} />
    <div className="lines">
      {(S.unread || []).map(([c], i) => (
        <Li key={i} a={<bdi>{c.join(' · ')}</bdi>} />
      ))}
    </div>
    <Form
      id="lo"
      save={t('Leave them out')}
      done=""
      fields={[['Why can they be left out?', '', 'area', 'must']]}
      then={(v) => {
        const was = { unread: S.unread, leftOut: S.leftOut };
        S.leftOut = [...(S.leftOut || []), [S.unread.length, v['Why can they be left out?'].trim()]];
        S.unread = [];
        S.f = { ...S.f, lo: undefined };
        setTimeout(() =>
          said(t('Left out, with your reason'), () => {
            /* rows that came in since then stay as well */
            Object.assign(S, was, { unread: [...was.unread, ...S.unread], prepared: false });
          }),
        );
      }}
    />
  </>
);
const toBank = (rows) => save_('bank-file', rows);
/* The file as it goes to the bank. It is made before anything else changes, and when that fails the very same file is tried
   again: the same payments under the same numbers, unless what they are owed or the answers changed. */
const bankFile = (v) => {
  const again = S.ok.file === 'read',
    pays = (again ? rest() : inFile()).map((r) => ({ ...r, by: basis(r.id), to: payTo(r.id) })),
    all = [v['Pay from'], v['Pay on'], v['Add the payment advice'] ? 'StudentHub December 2026' : ''],
    key = JSON.stringify([again, pays, all]);
  if (S.trying?.key !== key) {
    /* never used before, also after the page is opened again: a reply to an older file cannot match this one */
    const batch = Date.now().toString(36).toUpperCase(),
      made = pays.map((r) => ({ ...r, pay: `DEMO-2612-${batch}-${P[r.id].code}` }));
    S.trying = {
      key,
      again,
      made,
      out: [
        ['Payment ID', 'Name', 'Account', 'KWD', 'Pay from', 'Pay on', 'Advice'],
        ...made.map((r) => [r.pay, r.to.name, toAccount(r), kwd(r.sum), ...all]),
      ],
    };
  }
  return S.trying;
};
/* no way round the check: a file is made from hours that were sent to finance, wherever this was opened from */
SHEETS.mkfile = () => {
  if (!S.prepared)
    return (
      <Empty
        a={t('December is still being checked')}
        b={t('The bank file is made after the hours are sent to finance.')}
        x={[[t("Check the month's hours"), () => go('hours'), 'hot']]}
      />
    );
  return (
    <>
      <H a={t('Make the bank file')} b={t('Nobody is paid until you upload it at the bank.')} />
      <Form
        id="mk"
        save={t('Make the file')}
        done=""
        fields={[
          ['Pay from', 'Kuwait Demo Bank', opts('Banks', 'Kuwait Demo Bank')],
          ['Pay on', '2027-01-03', 'date', 'must'],
          ['Add the payment advice', true, 'yes'],
        ]}
        check={(v) =>
          !toBank(bankFile(v).out) &&
          t('The file could not be made, so nobody is waiting for the bank. Try again: it will be the same file.')
        }
        then={() => {
          const { again, made, out } = S.trying,
            ids = new Set(made.map((r) => r.id));
          S.batches = [
            ...((again && S.batches) || []),
            {
              out,
              pays: made.map((r) => r.pay),
              old: again ? S.file.filter((r) => ids.has(r.id)) : [],
              back: again ? Object.fromEntries(Object.entries(S.reply.back).filter(([x]) => ids.has(+x))) : {},
            },
          ];
          if (again) {
            /* a new payment takes the place of the one that was sent back; what the bank said about the others stays */
            S.file = [...S.file.filter((r) => !ids.has(r.id)), ...made];
            S.reply = {
              ...S.reply,
              odd: [],
              back: Object.fromEntries(Object.entries(S.reply.back).filter(([x]) => !ids.has(+x))),
            };
          } else {
            S.file = made;
            S.reply = null;
            S.ok = { ...S.ok, file: 'made' };
          }
          S.trying = undefined;
        }}
      />
    </>
  );
};
/* what the bank answered for one payment in the file */
const bankSaid = (id) =>
  !theFile()?.some((r) => r.id === id)
    ? t('Not in a file yet')
    : S.reply?.back[id]
      ? t('Sent back: {r}', { r: t(S.reply.back[id]) })
      : S.reply?.held.includes(id)
        ? t('The bank is holding it')
        : S.reply?.paid.includes(id)
          ? t('Paid')
          : t('No answer yet');
/* there is no bank behind a preview, so these write the reply one would send for the file that was made */
const practice = (mixed) =>
  save_(mixed ? 'bank-reply-some-sent-back' : 'bank-reply-all-paid', [
    HEAD,
    ...S.file
      .filter((r) => !isPaid(r.id))
      .map((r, i) => [
        r.pay,
        toAccount(r),
        kwd(r.sum),
        ...(mixed && i === 1
          ? ['Rejected', 'The account is closed']
          : mixed && i === 2
            ? ['Rejected', 'The name does not match']
            : mixed && i === 3
              ? ['Held', '']
              : ['Paid', '']),
      ]),
  ]);
SHEETS.reply = () => {
  if (!theFile())
    return (
      <Empty
        a={t('Make the bank file first')}
        b={t('The reply is matched to it, line by line.')}
        x={[[t('Pay people'), () => go('payout'), 'hot']]}
      />
    );
  return (
    <>
      <H a={t("Bring the bank's reply")} b={t('Nobody shows as paid until the bank says so.')} />
      <Form
        id="rp"
        save={t('Match it')}
        done=""
        check={() => {
          const now = readReply(S.text?.rp, theFile(), S.reply);
          if (!now) return t('This is not a reply to the file you made. Nobody was marked as paid.');
          /* lines, but not one that can be used: that is no answer from the bank, so the file goes on waiting */
          if (now.odd.length && !toldOf(now).length)
            return (
              <>
                {t('No line in this reply could be used. Nothing was changed.')}
                {now.odd.slice(0, 5).map(([pay, why], i) => (
                  <span key={i} style={{ display: 'block' }}>
                    <bdi dir="ltr">{pay}</bdi>: {t(why)}
                  </span>
                ))}
                {now.odd.length > 5 && t('And {n} more', { n: now.odd.length - 5 })}
              </>
            );
        }}
        fields={[
          ["The bank's file", '', 'csv', 'must'],
          ['Paid on', '2027-01-03', 'date', 'must'],
        ]}
        then={() => {
          const was = { ok: S.ok, reply: S.reply },
            now = readReply(S.text.rp, theFile(), S.reply),
            told = toldOf(now);
          S.f = { ...S.f, rp: undefined };
          S.text = {};
          if (!told.length) return void setTimeout(() => toast(t('Nothing new in this file')));
          S.reply = answered(S.reply, now);
          /* the bank's first word on a payment comes after a mark made by hand, whichever way it goes */
          S.ok = { ...S.ok, file: 'read', ...Object.fromEntries(told.map((x) => ['pd' + x, undefined])) };
          const left = theFile().filter((r) => !isPaid(r.id)).length;
          setTimeout(() =>
            said(left ? t('Matched. {n} are not paid yet.', { n: left }) : t('Everyone in the file is paid'), () =>
              Object.assign(S, was),
            ),
          );
        }}
      />
      <Note>
        {t('There is no bank behind this preview. Download a practice reply for your file, then bring it back here.')}
      </Note>
      <Go
        x={[
          [t('Practice reply: all paid'), () => practice(false)],
          [t('Practice reply: some sent back'), () => practice(true)],
        ]}
      />
    </>
  );
};
/* The bank paid it and the money came back: it is sent back like any other, so it can go in a new file. */
const returned = (id) => {
  const was = S.reply;
  doit(
    () => {
      S.reply = {
        ...was,
        paid: was.paid.filter((x) => x !== id),
        back: { ...was.back, [id]: 'Returned after it was paid' },
      };
    },
    () => (S.reply = was),
    t('Back to not paid'),
  );
};
SHEETS.pay1 = ({ a: id }) => {
  const p = P[id],
    row = payment(id),
    /* a payment is explained by what it was worked out from then */
    h = row ? row.by : basis(id),
    to = row ? row.to : payTo(id),
    s = isPaid(id);
  return (
    <>
      <H
        a={kwd(row ? row.sum : amt(id)) + ' ' + t('KWD')}
        b={nm(p) + C() + t('December')}
        pic={<Face p={p} s="60" />}
      />
      <div className="lines">
        <Li a={t('Hours')} end={num(h.h)} />
        {h.split ? (
          h.split.map(([x, rate], i) => (
            <Li key={i} a={t('{h} hours', { h: num(x) })} b={i ? t('New rate') : t('Old rate')} end={kwd(rate)} />
          ))
        ) : (
          <Li a={t('Rate')} end={kwd(h.pay)} />
        )}
        {h.less > 0 && <Li a={t('Paid twice in November')} end={'−' + kwd(h.less)} />}
        {(h.why || []).map(([n, why], i) => (
          <Li key={'w' + i} a={t('{h} hours added', { h: num(n) })} b={why} />
        ))}
        {row && row.sum !== owed(id) && (
          <Li
            a={row.ref ? t('Hours or rate changed after it was paid') : t('Hours or rate changed after the file')}
            b={t('What it comes to now')}
            end={kwd(amt(id))}
            hot
          />
        )}
        {row && s && row.sum !== owed(id) && settled(row) && (
          <Li a={t('Settled with January')} end={plusMinus(owed(id) - row.sum)} />
        )}
        <Li a={t('To')} b={to.other ? to.name : undefined} end={p.bank || to.other ? '•••• ' + to.acct : '–'} />
        <Li a={t('Bank reference')} end={val('pr' + id, 'Bank reference', '–')} />
        <Li a={t('State')} end={!s ? t('Not paid yet') : S.ok['pd' + id] ? t('Paid, marked by hand') : t('Paid')} />
        {theFile() && S.reply && <Li a={t('What the bank said')} end={bankSaid(id)} />}
      </div>
      <Go
        x={[
          row &&
            changed(row) && [
              t('Settle the difference with January'),
              () => mark('cf' + id, row.sum + '>' + owed(id), t('Settled with January')),
              'hot',
            ],
          s
            ? S.ok['pd' + id]
              ? [t('It was not paid'), () => mark('pd' + id, undefined, t('Back to not paid'))]
              : [t('The bank returned it'), () => returned(id)]
            : [t('Mark as paid by hand'), () => open('handpaid', id)],
          !s && S.ok.file && S.reply?.back[id] && [t('Fix the account'), () => open('bankof', id, true)],
          [t('Open their page'), () => open('person', id)],
        ]}
      />
    </>
  );
};
SHEETS.handpaid = ({ a: id }) => (
  <>
    <H
      a={t('Mark as paid by hand')}
      b={t('{n} KWD to {p}. If the hours change later, the difference is shown.', { n: kwd(owed(id)), p: nm(P[id]) })}
    />
    <Form
      id={'pr' + id}
      done={t('Marked as paid')}
      fields={[['Bank reference', '', 'text', 'must']]}
      then={(v) => {
        const paid = { id, sum: owed(id), by: basis(id), to: payTo(id), ref: v['Bank reference'] };
        S.f = { ...S.f, byHand: { ...S.f.byHand, [id]: paid } };
        S.ok = {
          ...S.ok,
          ['pd' + id]: true,
        };
      }}
    />
  </>
);
SHEETS.findpay = () => {
  const q = (S.f.pq || '').toLowerCase(),
    xs = P.filter((p) => HOURS[p.id] && (p.en + p.ar + p.code + p.acct).toLowerCase().includes(q));
  return (
    <>
      <H a={t('Find any payment')} />
      <label
        className="find"
        style={{
          minHeight: '52px',
          marginBottom: '8px',
        }}
      >
        <Ic n="search" />
        <input
          style={{
            height: '52px',
            fontSize: '16px',
          }}
          aria-label={t('Name, ID or last 4 digits')}
          placeholder={t('Name, ID or last 4 digits')}
          value={S.f.pq || ''}
          onChange={(e) =>
            up((s) => ({
              f: {
                ...s.f,
                pq: e.target.value,
              },
            }))
          }
        />
      </label>
      <div className="lines">
        {xs.slice(0, 30).map((p) => (
          <Li
            key={p.id}
            pic={<Face p={p} s="42" />}
            a={nm(p)}
            b={t('December') + C() + (p.bank ? '•••• ' + p.acct : t('No bank account yet'))}
            end={kwd(amt(p.id))}
            f={() => open('pay1', p.id)}
          />
        ))}
      </div>
      <Go
        x={[
          [
            t('Download as Excel'),
            () => save_('payments', [['Name', 'ID', 'KWD'], ...xs.map((p) => [p.en, p.code, kwd(amt(p.id))])]),
          ],
        ]}
      />
    </>
  );
};
SHEETS.files_ = () => (
  <>
    <H a={t('Earlier bank files')} />
    <div className="lines">
      {[
        ['November', 221, 2],
        ['October', 214, 0],
        ['September', 208, 1],
      ].map(([m, n, b], at_) => (
        <Li
          key={at_}
          a={t(m)}
          b={
            t('{n} people', {
              n,
            }) +
            (b
              ? C() +
                t('{n} came back', {
                  n: b,
                })
              : '')
          }
          end={t('Paid')}
          f={() => open('file1', [m, n, b])}
        />
      ))}
    </div>
  </>
);
SHEETS.file1 = ({ a: [m, n, b] }) => (
  <>
    <H
      a={t(m)}
      b={t('{n} people', {
        n,
      })}
    />
    <div className="lines">
      <Li a={t('Bank file')} end="DEMO.txt" />
      <Li a={t('Payment advice')} end="PDF" />
      <Li a={t('Paid')} end={n - b} />
      <Li a={t('Came back')} end={b} hot={b > 0} />
    </div>
    <Go
      x={[
        b > 0 && [t('Pay those again'), () => mark('rs' + m, 1, t('Goes in the next file')), 'hot'],
        [t('Print or save as PDF'), () => print()],
      ]}
    />
  </>
);
/* What the bank says came in. It is matched to a bill that was sent to the company it came from, for exactly what is still
   owed. When more than one fits, a person picks which. Anything else is shown for a person to look at. */
/* which company a bank means by a name, however it writes it */
const payerOf = (from) =>
  Object.keys(CO).find((c) => ['en', 'ar', 'legal', 'legalAr'].some((k) => same(CO[c][k], from)));
const toMatch = () =>
  cameIn()
    .filter((x) => !S.ok[x.id])
    .map((x) => ({ ...x, fits: INV.filter((i) => owes(i) === x.sum && i.co === payerOf(x.from)) }));
/* a payment goes to one bill, and both remember it. Without a bill it is only taken off the list. */
const allocate = (pay, inv, msg) => {
  const o = S.ok;
  doit(
    () => (S.ok = { ...o, [pay]: inv ? inv.id : 'none', ...(inv && { [inv.id]: 'paid' }) }),
    () => (S.ok = o),
    msg,
  );
};
SHEETS.arrived = ({ a: id }) => {
  const i = INV.find((x) => x.id === id),
    left = owes(i),
    fits = toMatch().filter((x) => x.fits.includes(i)),
    known = (ref) => cameIn().find((x) => same(x.ref, ref));
  if (!left) return <Empty a={t('Nothing left to pay')} b={i.no} x={[[t('Back'), back, 'hot']]} />;
  return (
    <>
      <H a={t('Money arrived')} b={nm(CO[i.co]) + C() + i.no + C() + kwd(left)} pic={<Pic co={i.co} />} />
      {fits.length > 0 && (
        <Sec h={t('From the bank')}>
          {fits.map((x) => (
            <Li
              key={x.id}
              a={<bdi dir="ltr">{x.ref}</bdi>}
              b={t('Use this payment')}
              end={kwd(x.sum)}
              f={() => {
                back();
                allocate(x.id, i, t('Matched'));
              }}
            />
          ))}
        </Sec>
      )}
      <h3 style={{ margin: '28px 0 8px' }}>{t('Another payment, not in the bank list yet')}</h3>
      <Form
        id={'ar' + id}
        save={t('Mark as paid')}
        done=""
        fields={[
          ['Bank reference', '', 'text', 'must'],
          ['Amount, KWD', '', 'num', 'must'],
        ]}
        check={(v) => {
          const was = known(v['Bank reference']),
            bill = was && INV.find((x) => x.id === S.ok[was.id]);
          if (bill) return t('This payment is already on bill {n}', { n: bill.no });
          if (was)
            return fits.some((x) => x.id === was.id)
              ? t('This payment is in the bank list. Pick it above.')
              : t('This reference belongs to another payment');
          if (amount(v['Amount, KWD'].trim()) !== left)
            return t('This bill has {k} KWD left to pay, not another amount', { k: kwd(left) });
        }}
        then={(v) => {
          const ref = v['Bank reference'].trim(),
            pay = { id: 'in' + ref.toLowerCase(), ref, from: CO[i.co].en, sum: left, by: MAHA },
            was = { came: S.came, ok: S.ok };
          S.came = [...(S.came || []), pay];
          S.ok = { ...S.ok, [pay.id]: id, [id]: 'paid' };
          S.f = { ...S.f, ['ar' + id]: undefined };
          setTimeout(() => said(t('Marked as paid'), () => Object.assign(S, was)));
        }}
      />
    </>
  );
};
export const MoneyIn = () => {
  const left = INV.reduce((a, i) => a + owes(i), 0),
    lost = unbilled(),
    pays = toMatch();
  return (
    <>
      <PayNav />
      <div className="head">
        <div className="grow stackv">
          <h1>
            {left
              ? t('Companies still owe')
              : lost.length
                ? t('Some hours are on no bill')
                : t('Every company has paid')}
          </h1>
        </div>
        <button className="btn pale" onClick={() => open('newbill')}>
          <Ic n="plus" />
          {t('Make a bill')}
        </button>
      </div>
      <p
        className="paytop"
        style={{
          fontSize: 'clamp(54px,9vw,120px)',
        }}
      >
        <Roll v={left} />
        <small>{t('KWD')}</small>
      </p>
      <div
        className="split"
        style={{
          marginTop: '34px',
        }}
      >
        <section>
          <h2
            style={{
              marginBottom: '8px',
            }}
          >
            {t('Bills')}
          </h2>
          <div className="lines">
            {lost.map(({ k, draft }) => (
              <NoBill key={k} k={k} on={draft} />
            ))}
            {allBills().map((i, at_) => (
              <Li
                key={at_}
                pic={<Pic co={i.co} />}
                a={nm(CO[i.co])}
                b={t(i.m) + C() + t(invState(i.id))}
                end={kwd(i.sum)}
                hot={owes(i) > 0}
                f={() => open('bill', i.id)}
              />
            ))}
          </div>
          <button className="link" onClick={() => go('bills')}>
            {t('December drafts')}
          </button>
        </section>
        <section className="ask1 sticky">
          <h2>
            {pays.length
              ? t('{n} bank payments to match', {
                  n: pays.length,
                })
              : t('All bank payments are matched')}
          </h2>
          {pays.map(({ id, sum, co, from, fits }) => (
            <div key={id} className="row" style={fits.length > 1 ? { flexWrap: 'wrap' } : undefined}>
              <span className="grow" style={fits.length > 1 ? { flexBasis: '100%' } : undefined}>
                <b className="num">{kwd(sum)}</b>
                <br />
                <span className="sub sm">
                  {fits.length
                    ? fits.length > 1
                      ? t('From {n}. Which bill is it for?', { n: nm(CO[fits[0].co]) })
                      : t('Looks like {n}, {m}', { n: nm(CO[fits[0].co]), m: t(fits[0].m) + C() + fits[0].no })
                    : t('From {n}. No open bill is for this amount.', { n: co ? nm(CO[co]) : from || '–' })}
                </span>
              </span>
              {(fits.length ? fits : [null]).map((inv) => (
                <button
                  key={inv ? inv.id : 'none'}
                  className={'btn small ' + (inv ? 'hot' : 'pale')}
                  onClick={() => allocate(id, inv, inv ? t('Matched') : t('Taken off the list. No bill was changed.'))}
                >
                  {!inv ? t('Not for a bill') : fits.length > 1 ? t(inv.m) + C() + inv.no : t('Match')}
                </button>
              ))}
            </div>
          ))}
          <button className="btn pale" onClick={() => open('stmt')}>
            {t('Load a bank statement')}
          </button>
        </section>
      </div>
    </>
  );
};
const STATEMENT = { ref: ['Reference', 'المرجع'], from: ['From', 'من'], sum: ['KWD', 'د.ك'] };
const statement = () =>
  fromSheet('stm', STATEMENT, (r, all) => {
    const was = cameIn().find((x) => same(x.ref, r.ref)),
      sum = amount(r.sum);
    if (!r.ref) return 'There is no reference';
    if (all.filter((x) => same(x.ref, r.ref)).length > 1) return 'Listed more than once';
    if (!(sum > 0)) return 'The amount cannot be read';
    if (was && was.sum !== sum) return 'This reference came before with another amount';
    /* the same payment only when who paid is the same too, under any of the company's names */
    if (was && !same(was.from, r.from) && (!payerOf(r.from) || payerOf(was.from) !== payerOf(r.from)))
      return 'This reference came before from someone else';
    return was ? null : { id: 'in' + r.ref.toLowerCase(), ref: r.ref, from: r.from, sum };
  });
SHEETS.stmt = () => (
  <>
    <H a={t('Load a bank statement')} b={t('We match each payment to a bill. You check the rest.')} />
    <Form
      id="stm"
      save={t('Match it')}
      done=""
      check={() => statement().no}
      then={() => {
        const { rows, passed } = statement(),
          was = S.came;
        S.came = [...(was || []), ...rows];
        S.f = { ...S.f, stm: undefined };
        S.text = {};
        setTimeout(() =>
          rows.length
            ? said(t('New payments: {n}. Already here: {m}.', { n: rows.length, m: passed }), () => (S.came = was))
            : toast(t('Nothing new in this file')),
        );
      }}
      fields={[["The bank's file", '', 'csv', 'must']]}
    />
    <SheetHelp
      cols={STATEMENT}
      name="statement"
      rows={() => [
        ...CAME.map((x) => [x.ref, CO[x.co].en, kwd(x.sum)]),
        ['DEMO-IN-3', CO.burgan.en, kwd(3930.25)],
        ['DEMO-IN-4', CO.dana.en, kwd(75)],
      ]}
    />
  </>
);
const WORK = { what: ['Work', 'العمل'], h: ['Hours', 'الساعات'], rate: ['Rate', 'سعر الساعة'] };
/* what the contract already charges for, under the names our own bills give it. In a sheet it is still that same charge. */
const inContract = (x, c) => {
  const called = (...names) => names.flatMap(inBoth).some((w) => plain(w) === plain(x));
  return called('Fixed price')
    ? 'fixed'
    : called('By the month') ||
        inBoth('{n} people').some((w) =>
          new RegExp('^' + plain(w.replace('{n}', '0')).replace('0', '\\d+') + '$').test(plain(x)),
        )
      ? 'month'
      : called('From approved hours', 'By the hour')
        ? 'hours'
        : '';
};
/* The stores a row can be for. One store with exactly this name, now or before it was renamed, is that store. When two stores
   had the name, or the row only has a store's name in it, or it names a job or a person whose approved hours a store already
   has, nobody but the person who brings the sheet can tell. */
const bare = (w) =>
  ` ${words(w)
    .split(' ')
    .map((x) => x.replace(/^ال(?=..)/, ''))
    .filter((x) => x && x !== 'the')
    .join(' ')} `;
const storesFor = (x, c) => {
  const all = stKeys.filter((k) => ST[k].co === c),
    has = (w) => close(w, x) || (!!bare(w).trim() && bare(x).includes(bare(w))),
    exact = (k) => storeNames(k).some((w) => plain(w) === plain(x)),
    near = (k) => storeNames(k).some(has),
    mine = all.filter(exact),
    others = stKeys.filter((k) => ST[k].co !== c);
  if (mine.length) return { stores: mine, sure: mine.length === 1 };
  /* A job or a person is a part of a store's hours, never all of them, so it cannot stand for the store. */
  if (
    all.length &&
    (RATES(c).some(([job]) => has(job) || has(ROLES[job] || job)) ||
      P.some((p) => all.includes(p.store) && HOURS[p.id]?.h && (has(p.en) || has(p.ar))))
  )
    return { stores: [], ask: true, part: true, other: true };
  const elsewhere = others.find(exact);
  if (elsewhere) return { stores: [], elsewhere };
  const stores = all.filter(near),
    who = P.find((p) => others.includes(p.store) && HOURS[p.id]?.h && (has(p.en) || has(p.ar))),
    looks = stores.length ? undefined : others.find(near) || who?.store;
  return { stores, looks, who: !!looks && !others.some(near), ask: !!stores.length || !!looks, other: true };
};
/* what was answered about the rows of this sheet for this company, and nothing older */
const picks = (c) => (S.pick?.text === S.text?.nb && S.pick?.c === c ? S.pick.is : {});
/* a name in the other language keeps its own direction in a sentence */
const apart = (x) => '\u2068' + x + '\u2069';
/* the store a row names, as somebody who knows the stores would tell it apart: where it is, and the old name the row uses */
const about = (k, x) => {
  const now = [ST[k].en, ST[k].ar],
    old = storeNames(k).find((w) => !now.includes(w) && bare(x).includes(bare(w)));
  return (
    (now.includes(ST[k].area) ? '' : C() + area(ST[k].area)) + (old ? C() + t('was called {a}', { a: apart(old) }) : '')
  );
};
/* Every row that can be for more than one store is its own question, and an answer can be changed until the draft is made. */
const Which = ({ rows, c, no }) => {
  const [changed, setChanged] = useState(0),
    is = picks(c),
    pick = (e, n, k) => {
      e.preventDefault();
      S.pick = { text: S.text.nb, c, is: { ...picks(c), [n]: k } };
      setChanged((x) => x + 1);
    };
  return (
    <>
      {(!changed && no) || t('Say what each of these rows is, then make the draft.')}
      {rows.map(({ r, n, stores, other, part, looks, who }) => (
        <span
          key={n}
          role="group"
          aria-labelledby={'row' + n}
          style={{ display: 'block', marginTop: '16px', color: 'var(--ink)' }}
        >
          <b id={'row' + n}>{t('Row {n}: {a}, {h}', { n, a: apart(r[3]), h: r[2]() })}</b>
          {(part || looks) && (
            <span style={{ display: 'block', fontWeight: 500 }}>
              {part
                ? t('This looks like a job or a person in a store. Are these hours already in the approved hours?')
                : t(
                    who
                      ? 'This looks like somebody who works in {s}, a store of {c}. Those hours go on the bill of that company.'
                      : 'This looks like {s}, a store of {c}. Its hours go on the bill of that company.',
                    {
                      s: nm(ST[looks]),
                      c: nm(CO[ST[looks].co]),
                    },
                  )}
            </span>
          )}
          <span className="chips" style={{ marginTop: '8px' }}>
            {part && (
              <Chip on={is[n] === 'approved'} onClick={(e) => pick(e, n, 'approved')}>
                {t('Yes, they are approved hours')}
              </Chip>
            )}
            {stores.map((k) => (
              <Chip key={k} on={is[n] === k} onClick={(e) => pick(e, n, k)}>
                {nm(ST[k])}
                {about(k, r[3])}
              </Chip>
            ))}
            {other && (
              <Chip on={is[n] === 'other'} onClick={(e) => pick(e, n, 'other')}>
                {part ? t('No, it is extra work') : t('No store, it is other work')}
              </Chip>
            )}
          </span>
        </span>
      ))}
    </>
  );
};
/* A bill from a sheet can have fewer or more hours of a store than were approved. Then the store is not simply done: both
   numbers are shown and somebody says whether that bill is for all of it. The answer is for these hours only. */
const Partly = ({ rows }) =>
  rows.map(({ i, k, is, due }) => (
    <span key={i.id + k} role="group" aria-labelledby={'part' + i.id + k} style={{ display: 'block' }}>
      <span id={'part' + i.id + k}>
        {t('Bill {n} has {a} hours of {s} for {b} KWD. Approved are {c} hours for {d} KWD.', {
          n: i.no,
          s: nm(ST[k]),
          a: num(is.h),
          b: kwd(is.k),
          c: num(due.h),
          d: kwd(due.k),
        })}{' '}
        {t(
          'If that is a mistake, or only a part, cancel that bill first and bill the whole store here. If it is right, say why.',
        )}
      </span>{' '}
      <button type="button" className="link" onClick={() => open('bill', i.id)}>
        {t('Open it')}
      </button>
      <span className="chips" style={{ margin: '8px 0 14px' }}>
        {['The company agreed to this amount', is.k < due.k && 'We do not bill the rest'].filter(Boolean).map((why) => (
          <button
            key={why}
            type="button"
            className="btn small pale"
            onClick={(e) => {
              S.said = { ...S.said, [`${i.id} ${k} whole`]: { basis: basisOf(i, k), why, by: MAHA, is, due } };
              e.currentTarget.form.requestSubmit();
            }}
          >
            {t(why)}
          </button>
        ))}
      </span>
    </span>
  ));
/* a bill that was made before has work under a name of this store: one answer for each, kept beside that bill */
const Settle = ({ rows }) => {
  const say = (e, x, y) => {
    S.said = { ...S.said, [x.i.id + ' ' + x.k]: y };
    e.currentTarget.form.requestSubmit();
  };
  return rows.map((x) => (
    <span key={x.i.id + x.k} role="group" aria-labelledby={'said' + x.i.id + x.k} style={{ display: 'block' }}>
      <span id={'said' + x.i.id + x.k}>
        {t('Bill {n} already has work called {a}. Is it the hours of the store {s}?', {
          n: x.i.no,
          a: apart(x.w),
          s: nm(ST[x.k]),
        })}
      </span>{' '}
      <button type="button" className="link" onClick={() => open('bill', x.i.id)}>
        {t('Open it')}
      </button>
      <span className="chips" style={{ margin: '8px 0 14px' }}>
        <button type="button" className="btn small pale" onClick={(e) => say(e, x, 'same')}>
          {t('Yes, the same hours')}
        </button>
        <button type="button" className="btn small pale" onClick={(e) => say(e, x, 'other')}>
          {t('No, that was other work')}
        </button>
      </span>
    </span>
  ));
};
const workOf = (x) => {
  const known = [ROLES, SKILLS, ...Object.values(L10)]
    .flatMap(Object.entries)
    .find(([, there]) => typeof there === 'string' && plain(there) === plain(x));
  return plain(known ? known[0] : x);
};
const billed = () =>
  fromSheet('nb', WORK, (r) => {
    const h = amount(r.h),
      rate = amount(r.rate);
    if (!r.what) return 'It does not say what the work is';
    if (!(h > 0)) return 'The hours cannot be read';
    if (!(rate > 0)) return 'The rate cannot be read';
    return [
      () => word(r.what),
      +(h * rate).toFixed(3),
      () => t('{h} hours at {k}', { h: num(h), k: kwd(rate) }),
      r.what,
      r.n,
      h,
    ];
  });
/* What a draft is worked out from. No basis, no draft: a bill is never copied from an older one. */
const HOW = ['As in the contract', 'From approved hours', 'Fixed price', 'By the month', 'From an Excel sheet'];
export const draftOf = (v) => {
  const c = Object.keys(CO).find((k) => CO[k].en === v.Company),
    k = CORE[c],
    agreed = val('ct' + c, 'How it is billed', k.contract[0]),
    how = v['How it is billed'] === HOW[0] ? agreed : v['How it is billed'],
    off = amount(String(v['Discount, KWD'] || '0').trim()),
    none = { no: t('{c} has no approved hours in {m}. Pick another way to bill.', { c: nm(CO[c]), m: t(v.Month) }) };
  if (!(off >= 0)) return { no: t('The discount cannot be read') };
  let parts,
    seen,
    lines,
    asked = [];
  /* why there is no draft, with the answers that were given beside it so they can be changed */
  const which = (no) => (asked.length ? <Which key={nextId()} rows={asked} c={c} no={no} /> : no);
  if (how === 'Fixed price') {
    if (!k.price) return { no: t('There is no fixed price in this contract.') };
    lines = ['fixed'];
    parts = [[() => t('Fixed price'), k.price, () => t('From the contract')]];
  } else if (how === 'By the month') {
    if (!k.each) return { no: t('There is no monthly price in this contract.') };
    lines = ['month'];
    parts = [
      [
        () => t('{n} people', { n: k.people }),
        k.people * k.each,
        () => t('{k} KWD a month each, from the contract', { k: kwd(k.each) }),
      ],
    ];
  } else if (how === 'From an Excel sheet') {
    if (!v['Excel sheet']) return { no: t('Choose the Excel sheet first') };
    const sheet = billed();
    if (sheet.no) return sheet;
    const known = sheet.rows.map((r) => {
      const line = inContract(r[3], c),
        is = line ? { stores: [] } : storesFor(r[3], c);
      return { ...is, r, n: r[4], line, pick: is.sure ? is.stores[0] : picks(c)[r[4]] };
    });
    const charge = known.find((x) => x.line && !billedOn({ co: c, m: v.Month, lines: [x.line] }));
    if (charge)
      return {
        no: t(
          'Row {n}: {a} is how a contract is billed, not work. Pick it under "How it is billed" if the contract has it, or give other work another name.',
          { n: charge.n, a: apart(charge.r[3]) },
        ),
      };
    const wrong = known.find((x) => x.elsewhere);
    if (wrong)
      return {
        no: t('Row {n}: {a} is a store of {c}. If this is other work, give it another name in the sheet.', {
          n: wrong.n,
          a: apart(wrong.r[3]),
          c: nm(CO[ST[wrong.elsewhere].co]),
        }),
      };
    asked = known.filter((x) => x.ask || (x.stores.length && !x.sure));
    if (asked.some((x) => !x.pick)) return { no: which() };
    const inside = known.find((x) => x.pick === 'approved');
    if (inside)
      return {
        no: which(
          t(
            'Row {n}: take it out of the sheet. Approved hours are billed for the whole store, under "From approved hours".',
            { n: inside.n },
          ),
        ),
      };
    parts = known.map(({ r, line, stores, pick: k }) =>
      line || !stores.length || k === 'other'
        ? [...r.slice(0, 3), line || 'sheet ' + workOf(r[3]), r[5]]
        : [
            () => nm(ST[k]),
            r[1],
            /* under another name than the store has now, the bill also says what the sheet called it */
            () =>
              ([ST[k].en, ST[k].ar].some((w) => plain(w) === plain(r[3]))
                ? ''
                : t('In the sheet: {a}', { a: apart(r[3]) }) + C()) + r[2](),
            `hours ${k} = ${workOf(r[3])}`,
            r[5],
          ],
    );
    lines = parts.map((r) => r[3]);
    const twice = parts.find((r, i) => lines.slice(0, i).some((x) => sameLine(x, r[3])));
    if (twice)
      return {
        no: which(
          t('{a} is in the sheet more than once. Put it on one line, or give other work another name.', {
            a: twice[0](),
          }),
        ),
      };
  } else {
    const stores = stKeys.filter((s) => ST[s].co === c);
    if (v.Month !== 'December' || !hoursSeen(stores)) return none;
    if (hoursWait())
      return { no: hoursWait() + '. ' + t('This bill is made from hours that are checked and sent to finance.') };
    const all = stores
      .map((s) => {
        const { n, h, k: due } = storeDue(s);
        return [() => nm(ST[s]), due, () => t('{n} people, {h} hours', { n, h: num(h) }), 'hours ' + s, h];
      })
      .filter((x) => x[1] > 0);
    if (!all.length) return none;
    /* a store that is on another bill stays there, and this bill is for the others */
    const on = all.map((x) => billedOn({ co: c, m: v.Month, lines: [x[3]] })),
      left = all.filter((x, n) => !on[n]),
      partly = all.flatMap((x, n) => {
        const k = x[3].slice(6),
          i = on[n];
        return i && unlike(i, k) ? [{ i, k, is: storeOn(i, k), due: storeDue(k) }] : [];
      });
    if (partly.length) return { no: <Partly rows={partly} /> };
    parts = left.length ? left : all;
    lines = parts.map((x) => x[3]);
    seen = hoursSeen(stores.filter((s) => lines.includes('hours ' + s)));
  }
  const other = billedOn({ co: c, m: v.Month, lines });
  if (other)
    return {
      no: which(
        <>
          {onBill({ lines, parts, seen }, other)}{' '}
          <button type="button" className="link" onClick={() => open('bill', other.id)}>
            {t('Open it')}
          </button>
        </>,
      ),
    };
  const unsure = mayBe({ co: c, m: v.Month, lines });
  if (unsure.length) return { no: which(<Settle rows={unsure} />) };
  const sum = +parts.reduce((a, x) => a + x[1], 0).toFixed(3);
  if (off > sum) return { no: t('The discount is more than the bill') };
  if (off) parts.push([() => t('Discount'), -off]);
  return { c, sum: +(sum - off).toFixed(3), parts, seen, lines };
};
export const makeDraft = (v) => {
  const { c, sum, parts, seen, lines } = draftOf(v),
    id = 'n' + INV.length;
  INV.unshift({
    id,
    co: c,
    m: v.Month,
    sum,
    parts,
    seen,
    lines,
    got: 0,
    draft: true,
    no: 'DEMO-' + (1112 + INV.length),
  });
  return id;
};
SHEETS.newbill = () => (
  <>
    <H
      a={t('Make a bill')}
      b={t('Worked out from the contract and the month you pick. You see how before it is sent.')}
    />
    <Form
      id="nb"
      save={t('Make the draft')}
      done={t('Draft made')}
      fields={[
        ['Company', CO.seef.en, Object.values(CO).map((c) => c.en)],
        ['Month', 'December', ['December', 'January']],
        ['How it is billed', HOW[0], HOW],
        ['Excel sheet', '', 'csv'],
        ['Discount, KWD', '0', 'num'],
      ]}
      check={(v) => draftOf(v).no}
      then={(v) => {
        const id = makeDraft(v);
        S.f.nb = undefined;
        S.text = {};
        S.pick = undefined;
        S.stack = [{ n: 'bill', a: id, k: nextId() }];
      }}
    />
    {hoursWait() && (
      <Sec h={t('From approved hours')}>
        <Li a={hoursWait()} b={t("Check the month's hours")} f={() => go('hours')} />
      </Sec>
    )}
    <SheetHelp cols={WORK} name="bill-sheet" rows={() => RATES('seef').map(([job, , bill]) => [job, 120, kwd(bill)])} />
  </>
);
export const COST = [
  ['e1', 'Office rent', 650, 'Paid'],
  ['e2', 'Uniforms', 184.5, 'Waiting', 'seef'],
];
const SALARY = [850, 820, 900];
const salary = (i) =>
  +val('sl' + i, 'Salary a month, KWD', SALARY[i]) +
  +val('sl' + i, 'Extra this month, KWD', 0) -
  +val('sl' + i, 'Taken off, KWD', 0);
export const Costs = () => (
  <>
    <PayNav />
    <div className="head">
      <h1 className="grow">{t('Our own team in December')}</h1>
      <button className="btn pale" onClick={() => open('expense', 0)}>
        <Ic n="plus" />
        {t('Add an expense')}
      </button>
    </div>
    <div className="two">
      <section>
        <h2
          style={{
            marginBottom: '8px',
          }}
        >
          {t('Salaries')}
        </h2>
        <div className="lines">
          {TEAM.map((m, i) => (
            <Li
              key={i}
              pic={<Face p={m} s="46" />}
              a={nm(m)}
              b={S.ok.sal ? t('In the bank file') : t('Ready')}
              end={kwd(salary(i))}
              f={() => open('salary', i)}
            />
          ))}
        </div>
        {!S.ok.sal && (
          <Go
            x={[
              [
                t('Make the salary file'),
                () => {
                  if (save_('salary-file', [['Name', 'KWD'], ...TEAM.map((m, i) => [m.en, kwd(salary(i))])]))
                    mark('sal', 1, t('Salary file made'));
                },
                'hot',
              ],
              [t('Load salaries from Excel'), () => open('salfile')],
            ]}
          />
        )}
      </section>
      <section>
        <h2
          style={{
            marginBottom: '8px',
          }}
        >
          {t('Expenses')}
        </h2>
        <div className="lines">
          {COST.map((e, at_) => (
            <Li
              key={at_}
              a={t(e[1]) + (e[4] ? C() + nm(CO[e[4]]) : '')}
              b={t(S.ok[e[0]] || e[3])}
              end={kwd(val('co' + e[0], 'Amount, KWD', e[2]))}
              f={() => open('cost', e)}
            />
          ))}
          {S.ok.q7 === 'done' && (
            <Li
              a={t('Taxi, {n}', {
                n: nm(TEAM[2]),
              })}
              b={t('Goes with the next salary')}
              end={kwd(18.5)}
            />
          )}
          {(S.f.exps || []).map((x, at_) => (
            <Li key={at_} a={x} />
          ))}
        </div>
      </section>
    </div>
  </>
);
SHEETS.salary = ({ a: i }) => (
  <>
    <H a={nm(TEAM[i])} b={t('Salary')} pic={<Face p={TEAM[i]} s="64" />} />
    {S.ok.sal ? (
      <Facts x={[[t('In the bank file'), kwd(salary(i))]]} />
    ) : (
      <Form
        rec
        id={'sl' + i}
        fields={[
          ['Salary a month, KWD', SALARY[i], 'num', 'must'],
          ['Extra this month, KWD', '0', 'num'],
          ['Taken off, KWD', '0', 'num'],
          ['Why?', '', 'area'],
        ]}
      />
    )}
    <Sec h={t('Before')}>
      {['November', 'October'].map((m, at_) => (
        <Li key={at_} a={t(m)} b={t('Paid')} end={kwd(SALARY[i])} />
      ))}
    </Sec>
  </>
);
const SALARIES = { who: ['Name', 'الاسم'], sum: ['Salary', 'الراتب', 'KWD', 'Salary a month, KWD'] };
const monthly = (i) => +val('sl' + i, 'Salary a month, KWD', SALARY[i]);
const salaries = () =>
  fromSheet('slf', SALARIES, (r) => {
    const i = TEAM.findIndex((m) => same(m.en, r.who) || same(m.ar, r.who)),
      sum = amount(r.sum),
      rows = readSheet(S.text.slf, SALARIES);
    if (i < 0) return 'Nobody on the team has this name';
    if (rows.filter((x) => same(x.who, TEAM[i].en) || same(x.who, TEAM[i].ar)).length > 1)
      return 'Listed more than once';
    if (!(sum > 0)) return 'The amount cannot be read';
    return [i, sum];
  });
SHEETS.salfile = () =>
  S.ok.sal ? (
    <Empty
      a={t('The salary file is already made')}
      b={t('It has the salaries as they were then. A change now goes with January.')}
    />
  ) : (
    <>
      <H a={t('Load salaries from Excel')} b={t('Whoever is not in the sheet keeps the salary they have.')} />
      <Form
        id="slf"
        save={t('Match it')}
        done=""
        check={() => salaries().no}
        then={() => {
          const { rows } = salaries(),
            changed = rows.filter(([i, sum]) => monthly(i) !== sum),
            was = { ...S.f, slf: undefined };
          S.f = {
            ...was,
            ...Object.fromEntries(
              changed.map(([i, sum]) => ['sl' + i, { ...S.f['sl' + i], 'Salary a month, KWD': sum }]),
            ),
          };
          S.text = {};
          setTimeout(() =>
            said(
              t('People matched: {n}. Salaries changed: {m}.', { n: rows.length, m: changed.length }),
              () => (S.f = was),
            ),
          );
        }}
        fields={[['Excel sheet', '', 'csv', 'must']]}
      />
      <SheetHelp
        cols={SALARIES}
        name="salaries"
        rows={() => TEAM.map((m, i) => [m.en, kwd(monthly(i) + (i === 1 ? 15 : 0))])}
      />
    </>
  );
SHEETS.cost = ({ a: e }) => (
  <>
    <H a={t(e[1])} b={t(S.ok[e[0]] || e[3])} />
    <Form
      rec
      id={'co' + e[0]}
      fields={[
        ['Amount, KWD', e[2], 'num', 'must'],
        ['Day', '2026-12-15', 'date'],
        ['Receipt', '', 'file'],
      ]}
    />
    {(S.ok[e[0]] || e[3]) === 'Waiting' && (
      <Go
        x={[
          [t('Mark as paid'), () => mark(e[0], 'Paid', t('Marked as paid')), 'hot'],
          [t('Refuse'), () => mark(e[0], 'Refused', t('Refused'))],
        ]}
      />
    )}
  </>
);
