import { css } from '../css';
import { AR } from '../words/ar';
import { CO, HOURS, JOBS, MAHA, NEWCO, P, REQS, ST, stKeys } from '../data/data';
import { CATS, TEAM, word } from '../data/more';
import { Bars, Facts, Form, Go, H, Li, Note, SHEETS, Sec, doit, mark, open, nextId, val } from '../kit';
import { flip, startFresh } from '../first/reset';
import {
  Back,
  Cover,
  Dots,
  Egg,
  JobPic,
  C,
  Chip,
  Face,
  Ic,
  S,
  ar,
  area,
  clock,
  dt,
  draw,
  first,
  go,
  kwd,
  nm,
  patHours,
  t,
  toast,
  up,
} from '../ui';
import { dec } from '../worker/sheets';
import { side } from '../company/pages';
import { QS, SheetHelp, allBills, fromSheet, invState, newStores, save_ } from '../company/sheets';
import { amount, same } from '../sheet';
import { FOK } from './sheets';
import { job } from '../worker/pages';
import { Sq } from '../app';

/* ---------- rare things: one settings page, reports, the front door, and pages that go wrong ---------- */
export const SET = () => [
  [
    'The team',
    [
      ['Who can do what', '3 people', () => open('access')],
      ['Morning questions', 'Asked when someone starts the day', () => open('qset', 'day')],
      ['Interview questions', 'Used to score people', () => open('qset', 'iv')],
    ],
  ],
  [
    'Messages',
    [
      ['Email many people', 'Pick who with the same filters', () => open('camps')],
      ['Sign-up links', 'See which post or poster brought people', () => open('links_')],
    ],
  ],
  [
    'Numbers',
    [
      ['Reports', 'Revenue, places filled, why people leave', () => go('reports')],
      ['Download lists', 'People, companies, hours, pay', () => open('lists')],
    ],
  ],
  ['Lists', [['Areas, banks, universities and 8 more', 'The choices in every form', () => open('cats')]]],
  [
    'Connections',
    [
      ['Other apps', 'Email, bank, maps, sign-in', () => open('conn')],
      ['Tell another system', 'Sends a message when something changes', () => open('hooks')],
      ['Bring in old data', null, () => open('import')],
    ],
  ],
  [
    'History',
    [
      ['Who changed what', null, () => open('audit')],
      ['Emails we sent', null, () => open('mails')],
      ['Jobs that run by themselves', 'All fine today', () => open('jobs_')],
      ['Blocked addresses', null, () => open('ips')],
    ],
  ],
];
export const Setup = () => (
  <>
    <div className="head">
      <div className="grow stackv">
        <h1>{t('Settings')}</h1>
        <p className="sub">{t('Things you change once in a while. Search finds all of them too.')}</p>
      </div>
    </div>
    <div className="set">
      {SET().map(([h, xs], at_) => (
        <Sec key={at_} h={t(h)}>
          {xs.map(([a, b, f], at_) => (
            <Li key={at_} a={t(a)} b={b && t(b)} f={f} />
          ))}
        </Sec>
      ))}
    </div>
  </>
);

/* access */
export const CAP = [
  ['See people', 1, 1, 1],
  ['Change people', 1, 1, 0],
  ['Open IDs and papers', 1, 0, 0],
  ['Send shortlists', 1, 1, 0],
  ['Decide on hours', 1, 1, 1],
  ['See pay and rates', 0, 0, 1],
  ['Make bank files', 0, 0, 1],
  ['See what others see', 1, 0, 0],
  ['Change settings', 1, 0, 0],
];
SHEETS.access = () => (
  <>
    <H a={t('Who can do what')} />
    <div className="lines">
      {TEAM.map((m, i) => (
        <Li
          key={i}
          pic={<Face p={m} s="46" />}
          a={nm(m)}
          b={S.ok['tm' + i] ? t('Cannot sign in') : t(m.job)}
          f={() => open('grant', i)}
        />
      ))}
      {(S.f.newteam || []).map((n, at_) => (
        <Li key={at_} a={n} b={t('Invited, not answered yet')} />
      ))}
    </div>
    <Go
      x={[
        [t('Invite someone'), () => open('teamnew'), 'hot'],
        [t('What each permission means'), () => open('capinfo')],
      ]}
    />
  </>
);
SHEETS.teamnew = () => (
  <>
    <H a={t('Invite someone')} />
    <Form
      id="tn"
      save={t('Send invite')}
      done={t('Invite sent')}
      fields={[
        ['Name', '', 'text', 'must'],
        ['Email', '', 'email', 'must'],
        ['Start with', 'Recruiter', ['Recruiter', 'Finance', 'Nothing yet']],
      ]}
      then={(v) => {
        S.f.newteam = [...(S.f.newteam || []), v.Name];
        S.f.tn = undefined;
      }}
    />
  </>
);
SHEETS.grant = ({ a: i }) => {
  const m = TEAM[i],
    off = S.ok['tm' + i];
  return (
    <>
      <H a={nm(m)} b={off ? t('Cannot sign in') : t(m.job)} pic={<Face p={m} s="72" />} />
      <Form
        rec
        id={'gr' + i}
        fields={[
          ...CAP.map((c) => [c[0], !!c[i + 1], 'yes']),
          ['For these companies', Object.values(CO).map((c) => c.en), Object.values(CO).map((c) => c.en)],
          ['Until', '', 'date'],
        ]}
      />
      <Sec h={t('Changes to their access')}>
        <Li a={t('Maha added “Decide on hours”')} end={dec(3)} />
      </Sec>
      <Go
        x={[
          [
            off ? t('Let them sign in again') : t('Stop their sign-in'),
            () => mark('tm' + i, off ? 0 : 1, off ? t('They can sign in again') : t('Signed out everywhere')),
          ],
        ]}
      />
    </>
  );
};
SHEETS.capinfo = () => (
  <>
    <H a={t('What each permission means')} />
    <div className="lines">
      {CAP.map((c, at_) => (
        <Li
          key={at_}
          a={t(c[0])}
          b={t('Given to {x}', {
            x:
              TEAM.filter((_, i) => val('gr' + i, c[0], !!c[i + 1]))
                .map(nm)
                .join(C()) || '–',
          })}
        />
      ))}
    </div>
  </>
);
SHEETS.qset = ({ a: k }) => {
  const key = k === 'day' ? 'sq2' : 'qs',
    xs = S.f[key] || (k === 'day' ? ['What will you finish today?', 'Is anything in your way?'] : QS);
  return (
    <>
      <H a={k === 'day' ? t('Morning questions') : t('Interview questions')} />
      <div className="lines">
        {xs.map((q, i) => (
          <div key={i}>
            <span className="grow">{t(q)}</span>
            <button
              className="link"
              onClick={() => {
                const o = S.f[key];
                doit(
                  () => {
                    S.f[key] = xs.filter((_, j) => j !== i);
                  },
                  () => {
                    S.f[key] = o;
                  },
                  t('Removed'),
                );
              }}
            >
              {t('Remove')}
            </button>
          </div>
        ))}
      </div>
      <Form
        id={'q' + key}
        stay
        key={xs.length}
        save={t('Add')}
        done={t('Added')}
        fields={[['A new question', '', 'text', 'must']]}
        then={(v) => {
          S.f[key] = [...xs, v['A new question']];
          S.f['q' + key] = undefined;
        }}
      />
    </>
  );
};

/* messages */
SHEETS.camps = () => (
  <>
    <H a={t('Email many people')} />
    <div className="lines">
      {(S.f.camps || []).map((c, at_) => (
        <Li key={at_} a={c.Subject} b={t('Sent in this preview only')} />
      ))}
      <Li
        a={t('Winter concert hosts needed')}
        b={t('{a} people, {b} opened it', {
          a: 184,
          b: 121,
        })}
        f={() => open('camp1')}
      />
    </div>
    <Go x={[[t('Write one'), () => open('campnew'), 'hot']]} />
  </>
);
SHEETS.camp1 = () => (
  <>
    <H a={t('Winter concert hosts needed')} b={dec(14)} />
    <Bars
      label={t('Winter concert hosts needed')}
      x={[
        [t('Sent'), 184],
        [t('Opened'), 121],
        [t('Applied'), 37],
      ]}
    />
    <Go x={[[t('Send it again'), () => open('campnew')]]} />
  </>
);
SHEETS.campnew = () => {
  const n = P.filter((p) => FOK(p)).length;
  return (
    <>
      <H
        a={t('Write one')}
        b={t('Goes to {n} people', {
          n,
        })}
      />
      <Go x={[[t('Choose who gets it'), () => open('filters')]]} />
      <div
        style={{
          height: '18px',
        }}
      />
      <Form
        id="camp"
        save={t('Send to {n} people', {
          n,
        })}
        done={t('Sent in this preview only')}
        fields={[
          ['Subject', '', 'text', 'must'],
          ['Message', '', 'area', 'must'],
          ['Send on', '2026-12-23', 'date'],
        ]}
        then={(v) => {
          S.f.camps = [v, ...(S.f.camps || [])];
          S.f.camp = undefined;
        }}
      />
    </>
  );
};
SHEETS.links_ = () => (
  <>
    <H a={t('Sign-up links')} b={t('People who joined from each one')} />
    <Bars
      label={t('Sign-up links')}
      x={[
        [t('University fair'), 64],
        [t('Instagram'), 41],
        [t('Poster in Salmiya'), 12],
        ...(S.f.utms || []).map((x) => [x.n, 0]),
      ]}
    />
    {S.f.utms && (
      <Sec h={t('Links you made')}>
        {S.f.utms.map((x) => (
          <Li
            key={x.url}
            a={x.n}
            b={<bdi dir="ltr">{x.url}</bdi>}
            end={t('Copy')}
            f={() => {
              navigator.clipboard?.writeText(x.url).catch(() => {});
              toast(t('Link copied'));
            }}
          />
        ))}
      </Sec>
    )}
    <Form
      id="utm"
      stay
      key={(S.f.utms || []).length}
      save={t('Make a link')}
      done={t('Link made')}
      fields={[['Name of the link', '', 'text', 'must']]}
      then={(v) => {
        const xs = S.f.utms || [],
          n = v['Name of the link'].trim(),
          slug = n
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
          used = (x) => xs.some((y) => y.tag === x);
        let tag = slug || 'link';
        for (let i = 2; used(tag); i++) tag = (slug || 'link') + '-' + i;
        S.f.utms = [...xs, { n, tag, url: 'https://studenthub.example/join?from=' + tag }];
        S.f.utm = undefined;
      }}
    />
  </>
);

/* lists */
SHEETS.cats = () => (
  <>
    <H a={t('Lists')} b={t('The choices in every form')} />
    <div className="lines">
      {CATS().map(([n, xs], at_) => (
        <Li key={at_} a={t(n)} end={xs.length + (S.f['ct_' + n] || []).length} f={() => open('cat', n)} />
      ))}
    </div>
  </>
);
SHEETS.cat = ({ a: n }) => {
  const add = S.f['ct_' + n] || [],
    xs = [...CATS().find((c) => c[0] === n)[1], ...add];
  return (
    <>
      <H a={t(n)} />
      <div className="lines">
        {xs.map((x, at_) => {
          const off = S.ok['hide' + n + x];
          return (
            <div key={at_}>
              <span className="grow" style={css(off ? 'opacity:.5' : '')}>
                {typeof x === 'string' ? word(x) : ''}
              </span>
              <button
                className="link"
                onClick={() => mark('hide' + n + x, off ? 0 : 1, off ? t('Shown again') : t('Hidden from new forms'))}
              >
                {off ? t('Show') : t('Hide')}
              </button>
            </div>
          );
        })}
      </div>
      <Form
        id={'cf' + n}
        stay
        key={add.length}
        save={t('Add')}
        done={t('Added')}
        fields={[
          ['In English', '', 'text', 'must'],
          ['In Arabic', '', 'text', 'must'],
        ]}
        then={(v) => {
          const x = v['In English'].trim();
          if (!xs.includes(x)) {
            AR[x] = AR[x] || v['In Arabic'].trim();
            S.f['ct_' + n] = [...add, x];
          }
          S.f['cf' + n] = undefined;
        }}
      />
    </>
  );
};
SHEETS.lists = () => (
  <>
    <H a={t('Download lists')} b={t('Opens in Excel. Every download is written in the history.')} />
    <div className="lines">
      {[
        ['People', P.map((p) => [p.en, p.code, p.area])],
        ['Companies', Object.values(CO).map((c) => [c.en])],
        ['Who worked where', P.map((p) => [p.en, CO[ST[p.store].co].en, ST[p.store].en, p.since])],
        ['Hours', HOURS.map((h) => [P[h.id].en, h.h])],
        ['Pay', HOURS.map((h) => [P[h.id].en, kwd(h.h * h.pay)])],
        ['Bills', allBills().map((i) => [i.no, CO[i.co].en, i.sum, invState(i.id)])],
      ].map(([n, r], at_) => (
        <Li
          key={at_}
          a={t(n)}
          end={t('{n} rows', {
            n: r.length,
          })}
          f={() => save_(n.toLowerCase().replace(/ /g, '-'), r)}
        />
      ))}
    </div>
  </>
);

/* connections and history */
SHEETS.conn = () => (
  <>
    <H a={t('Other apps')} />
    <div className="lines">
      {[
        ['Universe sign-in', 'Working'],
        ['Email', 'Working'],
        ['Maps', 'Working'],
        ['File storage', 'Working'],
      ].map(([n, s], at_) => (
        <Li key={at_} a={t(n)} b={t(s)} f={() => open('conn1', n)} />
      ))}
    </div>
  </>
);
SHEETS.conn1 = ({ a: n }) => (
  <>
    <H a={t(n)} />
    <p className="state">
      <Ic n="check" />
      {t('Working')}
    </p>
    <Note>{t('Keys are never shown here, only replaced.')}</Note>
    <Form
      id={'cx' + n}
      save={t('Replace the key')}
      done={t('Replaced')}
      fields={[['New key', '', 'password', 'must']]}
    />
    <Go x={[[t('Try it now'), () => toast(t('It works'))]]} />
  </>
);
SHEETS.hooks = () => (
  <>
    <H a={t('Tell another system')} />
    <div className="lines">
      {(
        S.f.hooks || [
          {
            'Send to': 'https://example.com/hook',
            When: ['A shift is approved'],
          },
        ]
      ).map((h, i) => (
        <Li key={i} a={h['Send to']} b={h.When.map((x) => t(x)).join(C())} f={() => open('hook', i)} />
      ))}
    </div>
    <Go x={[[t('Add one'), () => open('hooknew'), 'hot']]} />
  </>
);
SHEETS.hook = () => (
  <>
    <H a={t('What was sent')} />
    <div className="lines">
      <Li a={t('A shift is approved')} b={t('Today') + C() + clock(15.5)} end={t('Arrived')} />
      <Li a={t('A shift is approved')} b={t('Yesterday')} end={t('Tried twice')} />
    </div>
    <Go x={[[t('Send a test'), () => toast(t('Test arrived')), 'hot']]} />
  </>
);
SHEETS.hooknew = () => (
  <>
    <H a={t('Add one')} />
    <Form
      id="hk"
      done={t('Added')}
      fields={[
        ['Send to', 'https://', 'url', 'must'],
        [
          'When',
          ['A shift is approved'],
          ['A shift is approved', 'Someone joins', 'A request is filled', 'A bill is paid'],
        ],
      ]}
      then={(v) => {
        S.f.hooks = [
          ...(S.f.hooks || [
            {
              'Send to': 'https://example.com/hook',
              When: ['A shift is approved'],
            },
          ]),
          v,
        ];
        S.f.hk = undefined;
      }}
    />
  </>
);
const OLD = {
  People: { who: ['Name', 'الاسم'] },
  Companies: { who: ['Name', 'الاسم'] },
  Hours: { who: ['ID', 'الرقم'], h: ['Hours', 'الساعات'] },
};
/* what a file from another system holds, said row by row from the file itself. Nothing is saved by looking. */
const oldData = (what) =>
  fromSheet('imp', OLD[what], (r, all) => {
    const here = S.fresh ? [] : what === 'Companies' ? Object.values(CO) : P,
      it = here.find((x) => (what === 'Hours' ? same(x.code, r.who) : same(x.en, r.who) || same(x.ar, r.who)));
    if (!r.who) return what === 'Hours' ? 'There is no ID' : 'There is no name';
    if (all.filter((x) => same(x.who, r.who)).length > 1) return 'Listed more than once';
    if (what === 'Hours' && !(amount(r.h) <= 744)) return 'The hours cannot be read';
    return it ? { here: 1 } : { fresh: 1 };
  });
SHEETS.import = () => (
  <>
    <H a={t('Bring in old data')} b={t('We show what will change before anything is saved.')} />
    <Form
      id="imp"
      stay
      save={t('Check the file')}
      done={t('File checked, nothing saved')}
      check={(v) => {
        const { no } = oldData(v['What is in it?']);
        if (no) up({ looked: undefined });
        return no;
      }}
      then={(v) => {
        const what = v['What is in it?'],
          { rows } = oldData(what);
        S.looked = { what, file: v.File, all: rows.length, here: rows.filter((x) => x.here).length };
        S.f = { ...S.f, imp: { 'What is in it?': what } };
      }}
      fields={[
        ['What is in it?', 'People', ['People', 'Companies', 'Hours']],
        ['File', '', 'csv', 'must'],
      ]}
    />
    {S.looked && (
      <Sec h={S.looked.file}>
        <Li a={t(S.looked.what)} b={t('Rows in the file')} end={S.looked.all} />
        <Li a={t('Already here')} end={S.looked.here} />
        <Li
          a={t(S.looked.what === 'Hours' ? 'Nobody here has this ID' : 'Not here yet')}
          end={S.looked.all - S.looked.here}
        />
      </Sec>
    )}
    <Note>{t('This preview reads the file and says what is in it. Bringing it in is not built yet.')}</Note>
    <SheetHelp
      cols={OLD.People}
      name="people"
      rows={() => [...P.slice(0, 2).map((p) => [p.en]), ['Fictional Newcomer']]}
    />
  </>
);
SHEETS.audit = () => (
  <>
    <H a={t('Who changed what')} />
    <div className="lines">
      {[
        [P[3], 'opened an ID', 0, 15.2],
        [P[31], 'changed a rate', 2, 14.1],
        [P[8], 'looked at their view', 0, 11.6],
      ].map(([p, w, m, h], at_) => (
        <Li
          key={at_}
          pic={<Face p={TEAM[m]} s="42" />}
          a={nm(TEAM[m]) + ' ' + t(w)}
          b={nm(p) + C() + t('Today') + C() + clock(h)}
          f={() => open('person', p.id)}
        />
      ))}
    </div>
  </>
);
SHEETS.mails = () => (
  <>
    <H a={t('Emails we sent')} />
    <div className="lines">
      {[
        ['Your shift is confirmed', 'Arrived'],
        ['December hours are ready to check', 'Opened'],
        ['Welcome to StudentHub', 'Came back'],
      ].map(([s, r], i) => (
        <Li key={i} a={t(s)} b={nm(P[i * 9 + 2])} end={t(r)} hot={r === 'Came back'} />
      ))}
    </div>
  </>
);
SHEETS.jobs_ = () => (
  <>
    <H a={t('Jobs that run by themselves')} />
    <div className="lines">
      {[
        ['Remind people about tomorrow', 18],
        ['Look for IDs that end soon', 6],
        ['Tidy old files', 3],
      ].map(([n, h], at_) => (
        <Li key={at_} a={t(n)} b={t('Every day') + C() + clock(h)} end={t('Fine')} f={() => toast(t('Started now'))} />
      ))}
    </div>
  </>
);
SHEETS.ips = () => {
  const xs = S.f.ips || ['203.0.113.9'];
  return (
    <>
      <H a={t('Blocked addresses')} />
      <div className="lines">
        {xs.map((x, at_) => (
          <div key={at_}>
            <span className="grow" dir="ltr">
              {x}
            </span>
            <button
              className="link"
              onClick={() =>
                doit(
                  () => {
                    S.f.ips = xs.filter((y) => y !== x);
                  },
                  () => {
                    S.f.ips = xs;
                  },
                  t('Unblocked'),
                )
              }
            >
              {t('Unblock')}
            </button>
          </div>
        ))}
      </div>
      <Form
        id="ipf"
        stay
        key={xs.length}
        save={t('Block')}
        done={t('Blocked')}
        fields={[
          ['Address', '', 'text', 'must'],
          ['Why?', '', 'text'],
        ]}
        then={(v) => {
          S.f.ips = [...xs, v.Address];
          S.f.ipf = undefined;
        }}
      />
    </>
  );
};

/* reports */
export const Reports = () => {
  const per = S.per || 'Month',
    k = {
      Week: 0.24,
      Month: 1,
      Year: 9.4,
    }[per],
    rev = [
      ['Jul', 'يوليو', 27.1],
      ['Aug', 'أغسطس', 25.4],
      ['Sep', 'سبتمبر', 28.9],
      ['Oct', 'أكتوبر', 31.2],
      ['Nov', 'نوفمبر', 29.9],
      ['Dec', 'ديسمبر', 33.4],
    ];
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>
            {t('{n} places filled', {
              n: Math.round(67 * k),
            })}
          </h1>
          <p className="sub">{t('Most companies waited 5 days or less.')}</p>
        </div>
        <div className="chips">
          {['Week', 'Month', 'Year'].map((x, at_) => (
            <Chip
              key={at_}
              on={per === x}
              onClick={() =>
                up({
                  per: x,
                })
              }
            >
              {t(x)}
            </Chip>
          ))}
        </div>
      </div>
      <div
        className="two"
        style={{
          gap: '48px 64px',
        }}
      >
        <section>
          <h2>{t('Billed, thousand KWD')}</h2>
          <Bars label={t('Billed, thousand KWD')} x={rev.map((r) => [ar() ? r[1] : r[0], r[2]])} />
        </section>
        <section>
          <h2>{t('Places filled by each recruiter')}</h2>
          <Bars
            label={t('Places filled by each recruiter')}
            x={TEAM.slice(0, 2).map((m) => [nm(m), Math.round(m.filled * k)])}
          />
          <h2
            style={{
              marginTop: '34px',
            }}
          >
            {t('From request to first day')}
          </h2>
          <Bars
            unit={' ' + t('days')}
            label={t('From request to first day')}
            x={TEAM.slice(0, 2).map((m) => [nm(m), m.days])}
          />
        </section>
        <section>
          <h2>{t('Invites')}</h2>
          <Bars
            label={t('Invites')}
            x={[
              [t('Sent'), Math.round(212 * k)],
              [t('Said yes'), Math.round(141 * k)],
              [t('Started work'), Math.round(119 * k)],
            ]}
          />
        </section>
        <section>
          <h2>{t('Where people stop working')}</h2>
          <Bars
            label={t('Where people stop working')}
            x={Object.keys(CO).map((c, i) => [nm(CO[c]), Math.max(1, Math.round([7, 4, 9, 1, 3][i] * k))])}
          />
        </section>
      </div>
      <div className="jumps">
        <button className="link" onClick={() => open('lists')}>
          {t('Download lists')}
        </button>
        <button
          className="link"
          onClick={() =>
            go('people', {
              q: '',
              fl: {
                'Working now': ['Yes'],
              },
              sel: 0,
            })
          }
        >
          {t('Everyone working now')}
        </button>
        <button className="link" onClick={() => open('meets')}>
          {t('Interviews')}
        </button>
      </div>
    </>
  );
};

/* the front door */
/* joining is a page of short questions, not a form: first/hello.jsx */
export const join = () => (S.fresh ? go('hello') : flip('hello'));
export const Start = () => (
  <>
    <div className="head">
      <h1 className="grow">{t('Good work, close to home')}</h1>
      <button className="btn pale" onClick={() => open('signin')}>
        {t('Sign in')}
      </button>
    </div>
    <div className="land">
      <button onClick={join}>
        <Back />
        <JobPic r="Sales assistant" s={92} />
        <b>{t('Find work')}</b>
        <span>{t('Shifts that fit around your classes.')}</span>
      </button>
      <button onClick={() => open('register')}>
        <Back />
        <span className="jobpic" style={{ width: 92, height: 92 }}>
          <Dots n={3} on={2} />
        </span>
        <b>{t('Get people')}</b>
        <span>{t('Say who you need. We find and check them.')}</span>
      </button>
    </div>
    <h2
      style={{
        margin: '48px 0 12px',
      }}
    >
      {t('Open now')}
    </h2>
    <div className="jobs">
      {JOBS.slice(0, 3).map((j, at_) => (
        <button key={at_} className="job" onClick={() => open('guestjob', j.id)}>
          <JobPic r={j.role} co={j.co} />
          <span className="stackv">
            <b className="big">{word(j.role)}</b>
            <span className="sub">
              {nm(CO[j.co])}
              {C()}
              {area(j.area)}
            </span>
          </span>
          <span className="end">
            <b className="big num">{kwd(j.rate)}</b>
            <span className="sub sm">{t('KWD an hour')}</span>
          </span>
        </button>
      ))}
    </div>
    <h2
      style={{
        margin: '48px 0 12px',
      }}
    >
      {t('One shift, seen by everyone')}
    </h2>
    <p
      className="sub"
      style={{
        maxWidth: '60ch',
      }}
    >
      {t('{n} clocks in. {c} sees the store covered. StudentHub pays the right hours. It is the same shift.', {
        n: first(P[0]),
        c: nm(CO.dana),
      })}
    </p>
    <div className="jumps">
      <button className="btn" onClick={() => go('today')}>
        {t("See Noor's side")}
      </button>
      <button className="btn pale" onClick={() => go('coverage')}>
        {t('See the company side')}
      </button>
    </div>
  </>
);
SHEETS.guestjob = ({ a: id }) => {
  const j = job(id);
  return (
    <>
      <div className="banner">
        <Cover r={j.role} co={j.co} />
        <h2>{word(j.role)}</h2>
        <p>
          {nm(CO[j.co])}
          {C()}
          {area(j.area)}
        </p>
      </div>
      <Facts
        x={[
          [t('An hour'), kwd(j.rate)],
          [t('A week'), kwd(patHours(j.pat) * j.rate)],
          [t('Starts'), dt(j.from)],
        ]}
      />
      <p>{ar() ? j.aboutAr : j.about}</p>
      <Go
        x={[
          [t('Join to apply'), () => join(), 'hot'],
          [t('I have an account'), () => open('signin')],
        ]}
      />
    </>
  );
};
SHEETS.signin = ({ a }) => (
  <>
    <div
      className="win"
      style={{
        padding: '26px 0',
      }}
    >
      <Sq k="sh" />
      <h2>{a === 'change' ? t('Password and sign-in') : t('Welcome back')}</h2>
      <p className="sub">{t('You sign in with your Universe account. It also handles codes and lost passwords.')}</p>
    </div>
    <Go
      x={[
        [
          a === 'change' ? t('Open Universe') : t('Sign in with Universe'),
          () => (a === 'change' ? toast(t('Universe opens here in the real app')) : go('today')),
          'hot',
        ],
        [t("I can't get in"), () => open('locked')],
      ]}
    />
  </>
);
SHEETS.locked = () => (
  <>
    <H a={t("I can't get in")} b={t('Tell us who you are and a person will help.')} />
    <Form
      id="lk"
      save={t('Send')}
      done={t('Sent. We answer by email.')}
      fields={[
        ['Your name', '', 'text', 'must'],
        ['Email you can open', '', 'email', 'must'],
        ['What happens?', '', 'area', 'must'],
      ]}
    />
  </>
);
SHEETS.register = ({ a: team_ }) => (
  <>
    <H
      a={team_ ? t('Add a company') : t('Tell us about your company')}
      b={team_ ? null : t('We check it, usually the same day. Then you can ask for people.')}
    />
    <Form
      id="rg"
      save={team_ ? t('Add') : t('Send')}
      done=""
      fields={[
        ['Company name', '', 'text', 'must'],
        ['Your name', '', 'text', 'must'],
        ['Email', '', 'email', 'must'],
        ['Phone', '+965 ', 'tel', 'must'],
        ['Licence number', '', 'text', 'must'],
        ['Licence file', '', 'file'],
        ['Who do you need?', '', 'area'],
      ]}
      then={(v) => {
        const id = 'jn' + nextId();
        S.f.joined = [{ ...v, id }, ...(S.f.joined || [])];
        S.f.rg = undefined;
        if (team_) toast(t('Added. Approve it in Today.'));
        else
          S.stack = [
            {
              n: 'checking',
              a: id,
              k: nextId(),
              deep: true,
            },
          ];
      }}
    />
  </>
);
/* From here on this is their company: nothing of the sample one, and what one registered before it wrote is put aside for it,
   and nothing goes out before the approval of this registration. */
const become = (c, name) => {
  const me = c && c.id;
  if (!S.fresh || S.f.me !== me) {
    const from = side(),
      { waiting, kept, invited, joined = [] } = S.f,
      stores = newStores('dana'),
      sides = { ...S.f.sides, ...(from && { [from]: { waiting, kept, invited, stores, brief: S.brief } }) },
      own = sides[me] || {},
      sent = REQS.filter((r) => r.owner);
    /* the one before it stays in the team's list, with what it wrote */
    const first = from === 'jnew' &&
      (waiting || S.f.talk?.jnew) &&
      S.ok.jnew !== 'done' && { id: 'jnew', 'Company name': nm(NEWCO), 'Licence number': 'DEMO-7790' };
    startFresh();
    REQS.push(...sent.map((r) => Object.assign(r, { mine: r.owner === me })));
    stores.forEach((k) => stKeys.splice(stKeys.indexOf(k), 1));
    stKeys.push(...(own.stores || []));
    S.f = {
      ...S.f,
      me,
      sides,
      joined: first ? [...joined, first] : joined,
      waiting: own.waiting,
      kept: own.kept,
      invited: own.invited,
    };
    S.brief = own.brief || '';
  }
  S.approved = !!me && S.ok[me] === 'done';
  Object.assign(NEWCO, { en: name, ar: name });
  go('staffing');
};
SHEETS.checking = ({ a }) => {
  const c = (S.f.joined || []).find((x) => x.id === a),
    n = c ? c['Company name'] : a;
  return (
    <>
      <div className="win">
        <Face p={MAHA} s="132" />
        <h2>
          {t('Maha is checking {n}', {
            n,
          })}
        </h2>
        <p className="sub">{t('You can already write down who you need. It is sent when you are approved.')}</p>
      </div>
      <Go
        x={[
          [t('Write who you need'), () => become(c, n), 'hot'],
          [
            t('See it as the StudentHub team'),
            () =>
              go('desk', {
                q1: a,
              }),
          ],
        ]}
      />
    </>
  );
};

/* when something goes wrong */
export const LOST = {
  gone: ["This page isn't here", 'It moved, or the link is old.'],
  no: ["You can't open this", 'Someone with access can give it to you.'],
  down: ['Something broke on our side', 'What you typed is safe. Try again in a moment.'],
  old: ['Someone changed this before you', 'Here is the newest version. Your changes are kept below it.'],
};
export const Lost = () => {
  const k = S.lost || 'gone';
  return (
    <>
      <div
        className="win"
        style={{
          minHeight: '56vh',
          alignContent: 'center',
        }}
      >
        <Egg step={1} s={150} />
        <h1>{t(LOST[k][0])}</h1>
        <p
          className="sub"
          style={{
            fontSize: '18px',
          }}
        >
          {t(LOST[k][1])}
        </p>
        <div
          className="row wrap"
          style={{
            justifyContent: 'center',
          }}
        >
          <button className="btn" onClick={() => go('today')}>
            {t('Go to Today')}
          </button>
          <button className="btn pale" onClick={() => open('help')}>
            {t('Get help')}
          </button>
        </div>
      </div>
      <div
        className="chips"
        style={{
          justifyContent: 'center',
        }}
      >
        {Object.keys(LOST).map((x, at_) => (
          <Chip
            key={at_}
            on={k === x}
            onClick={() =>
              up({
                lost: x,
              })
            }
          >
            {t(LOST[x][0])}
          </Chip>
        ))}
      </div>
    </>
  );
};
addEventListener('offline', () => {
  S.off = true;
  draw();
});
addEventListener('online', () => {
  S.off = false;
  draw();
});
export const OffBar = () =>
  S.off && (
    <div className="asbar" role="status">
      {t("You're offline. What you type is kept and sent later.")}
    </div>
  );
