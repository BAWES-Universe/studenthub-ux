import { css } from '../css';
import { Back, C, CoLogo, Cover, JobPic, Face, Ic, S, ar, clock, ctx, go, kwd, morph, nm, t, toast } from '../ui';
import { Empty, Facts, Form, Go, H, Li, Note, Pic, SHEETS, Sec, back, mark, open, val } from '../kit';
import { JobMore, PASTD, dayName, job } from './pages';
import { CO, MAHA, NEXTCO, P, ST } from '../data/data';
import { INV, boss, opts, word } from '../data/more';

/* ---------- the worker: everything behind Today, Find work, Pay and Profile ---------- */
/* "16:30" to 16.5 */
export const hourOf = (s) => {
  const [h, m] = String(s).split(':');
  return +h + (+m || 0) / 60;
};
/* a sample answer, or nothing for someone who has just joined */
const had = (v, none = '') => (S.fresh ? none : v);
export const dec = (d) => d + ' ' + (ar() ? 'ديسمبر' : 'Dec');
export const BACK15 = {
  said: [16, 20.6667],
  store: 'You left at 8:40. We counted the hours you were there.',
};
export const dayState = (d) =>
  d === 15 ? S.ok.d15 || 'back' : d === 20 ? (S.ok.bn0 === 'yes' ? 'yes' : 'wait') : 'yes';
export const STATE = {
  yes: 'Approved',
  wait: 'Waiting for approval',
  back: 'Sent back by the store',
  asked: 'StudentHub is looking at it',
  kept: 'Settled at 4.67 hours',
};
export const dayHours = (d, h) => (d === 15 && S.ok.d15 !== 'yes' ? 4.67 : h);
/* from, to: the times someone gave for a shift they forgot to clock */
SHEETS.day = ({ a: [d, h, from, to] }) => {
  const s = dayState(d);
  return (
    <>
      <H a={dayName(d) + C() + dec(d)} b={nm(CO.dana) + C() + nm(ST.salmiya)} pic={<Pic co="dana" />} />
      <Facts
        x={[
          [from ? t('From') : t('Clocked in'), clock(from ? hourOf(from) : 16)],
          [to ? t('To') : t('Clocked out'), clock(to ? hourOf(to) : d === 15 && s !== 'yes' ? 20.6667 : 16 + h)],
          [t('Pay'), kwd(dayHours(d, h) * 3.25)],
        ]}
      />
      <p className="state">
        {/yes|kept/.test(s) ? <Ic n="check" /> : <i className="pulse" />}
        {t(STATE[s])}
      </p>
      {s === 'back' && (
        <>
          <div
            className="plan"
            style={{
              margin: '20px 0',
              padding: '20px',
            }}
          >
            <b>{t('{n} wrote', { n: nm(boss('salmiya')).split(' ')[0] })}</b>
            <p>{t(BACK15.store)}</p>
          </div>
          <Go
            x={[
              [t('That is not right'), () => open('dispute'), 'hot'],
              [
                t('Fine by me'),
                () => {
                  back();
                  mark('d15', 'kept', t('Settled'));
                },
              ],
            ]}
          />
        </>
      )}
      {s === 'asked' && (
        <Note>
          {t('You wrote: {x}', {
            x: val('dispute', 'What happened?', ''),
          })}
        </Note>
      )}
    </>
  );
};
SHEETS.dispute = () => (
  <>
    <H a={t('Tell us what happened')} b={t('StudentHub reads it, asks the store and answers you here.')} />
    <Form
      id="dispute"
      save={t('Send')}
      done={t('Sent to StudentHub')}
      fields={[
        ['I left at', '22:00', 'time', 'must'],
        ['What happened?', '', 'area', 'must'],
        ['A photo, if you have one', '', 'file'],
      ]}
      then={() => {
        S.ok = {
          ...S.ok,
          d15: 'asked',
          q9: undefined,
        };
      }}
    />
  </>
);
SHEETS.addhours = () => (
  <>
    <H a={t('Add hours you missed')} b={t('For a shift you worked but forgot to clock.')} />
    <Form
      id="addhours"
      save={t('Send for approval')}
      done={t('Sent to StudentHub, who asks the store')}
      fields={[
        ['Which day?', '2026-12-21', 'date', 'must'],
        ['From', '16:00', 'time', 'must'],
        ['To', '21:00', 'time', 'must'],
        ['Why was it missed?', '', 'area', 'must'],
      ]}
      check={(v) => {
        const day = v['Which day?'];
        if (day < '2026-12-01' || day > '2026-12-21')
          return t('Pick a day in December before today. For an earlier month, ask for help.');
        const sent = (S.f.missed || []).some((m, i) => m['Which day?'] === day && S.ok['ms' + i + 'a'] !== 'no');
        if (sent || (!S.fresh && PASTD.some((x) => x[0] === +day.slice(8))))
          return t('That day already has a shift. Open it to say the hours are wrong.');
        return v.From === v.To && t('The end must be after the start');
      }}
      then={(v) => {
        S.f.missed = [...(S.f.missed || []), v];
        S.f.addhours = undefined;
      }}
    />
    {(S.f.missed || []).length > 0 && (
      <Sec h={t('Sent')}>
        {S.f.missed.map((m, i) => (
          <Li
            key={i}
            a={m['Which day?']}
            b={t({ yes: 'Approved', no: 'Not approved' }[S.ok['ms' + i + 'a']] || 'Waiting for approval')}
            end={m.From + ' – ' + m.To}
          />
        ))}
      </Sec>
    )}
  </>
);
/* month, hours, day it was sent, the store it was earned in, the rate */
export const PASTM = [
  ['November', 'نوفمبر', 71.5, '2 Dec', 'salmiya', 3.25],
  ['October', 'أكتوبر', 64, '2 Nov', 'salmiya', 3.25],
  ['September', 'سبتمبر', 38, '4 Oct', 'salmiya', 3.25],
];
SHEETS.payslip = ({ a: m }) => (
  <>
    <H a={ar() ? m[1] : m[0]} b={t('Paid to your bank')} />
    <p
      className="disp num"
      style={{
        fontSize: '64px',
        letterSpacing: '-.04em',
      }}
    >
      {kwd(m[2] * m[5])}
    </p>
    <p className="sub">{t('KWD')}</p>
    <Sec>
      <Li
        a={nm(CO[ST[m[4]].co]) + C() + nm(ST[m[4]])}
        b={t('{h} hours at {r}', {
          h: m[2],
          r: kwd(m[5]),
        })}
        end={kwd(m[2] * m[5])}
      />
      <Li a={t('Sent on')} end={m[3]} />
      <Li a={t('To')} end={word(P[0].bank) + ' •••• ' + P[0].acct} />
      <Li a={t('Bank reference')} end={'DEMO-' + ((m[2] * 97) | 0)} />
    </Sec>
    <Go x={[[t('Something is wrong'), () => open('help')]]} />
  </>
);
export const allDays = () => PASTD.map((x) => [x[0], x[1]]);

/* profile */
export const DONE = () => [
  ['about', 1],
  ['studies', 1],
  ['papers', !!val('papers', 'Intro video')],
  ['bank', 1],
];
/* the name on the profile is the one saved here */
const ME = {};
const named = () => {
  const en = val('about', 'Name in English', ME.en),
    arabic = val('about', 'Name in Arabic', ME.ar);
  Object.assign(P[0], {
    en,
    ar: arabic,
    fe: en === ME.en ? ME.fe : en.split(' ')[0],
    fa: arabic === ME.ar ? ME.fa : arabic.split(' ')[0],
  });
};
SHEETS.about = () => {
  /* until this form is saved, they are called what they told us before: that is what Undo goes back to */
  if (!S.f.about) ['en', 'ar', 'fe', 'fa'].forEach((k) => (ME[k] = P[0][k]));
  return (
    <>
      <H a={t('About you')} />
      <Form
        rec
        sync={named}
        id="about"
        fields={[
          ['Name in English', (S.f.hello || {}).name || had('Noor Salem'), 'text', 'must'],
          ['Name in Arabic', had('نور سالم'), 'text', 'must'],
          ['Phone', had('+965 5000 0000'), 'tel', 'must'],
          ['Date of birth', had('2006-05-14'), 'date'],
          ['Gender', had('Woman'), ['Woman', 'Man']],
          ['Nationality', had('Kuwaiti'), opts('Nationalities', val('about', 'Nationality', had('Kuwaiti')))],
          ['Kuwaiti mother', had(true, false), 'yes'],
          ['Home area', had('Salmiya'), opts('Areas', val('about', 'Home area', had('Salmiya')))],
          ['Street and block', had('Block 4, Street 12')],
          ['Driving licence', had(true, false), 'yes'],
          ['What you are looking for', had('Evening work near home, in a shop if possible.'), 'area'],
        ]}
      />
    </>
  );
};
SHEETS.studies = () => (
  <>
    <H a={t('Studies and experience')} />
    <Form
      rec
      id="studies"
      fields={[
        [
          'Studies at',
          had('Kuwait University'),
          opts('Universities', val('studies', 'Studies at', had('Kuwait University'))),
        ],
        ['Degree', had('Bachelor'), opts('Degrees', val('studies', 'Degree', had('Bachelor')))],
        ['Subject', had('Marketing'), opts('Subjects', val('studies', 'Subject', had('Marketing')))],
        ['Studying now', had(true, false), 'yes'],
        ['Finishes in', had('2028'), 'num'],
        ['Earlier work', had('Volunteer at the university book fair, 2025'), 'area'],
      ]}
    />
  </>
);
export const PAPER = [
  ['Photo', 1],
  ['CV', 1],
  ['Intro video', 0],
  ['Civil ID, front', 1],
  ['Civil ID, back', 1],
];
SHEETS.papers = () => (
  <>
    <H a={t('Photo, CV and ID')} b={t('Only StudentHub staff can open your ID.')} />
    <div className="form">
      {PAPER.map(([k, had_]) => {
        const has = had(had_),
          v = val('papers', k);
        return (
          <div key={k}>
            <span className="flab" id={'pp' + k.replace(/\W/g, '')}>
              {t(k)}
            </span>
            <label className="up">
              <input
                type="file"
                aria-labelledby={'pp' + k.replace(/\W/g, '')}
                accept={k === 'CV' ? '.pdf,.doc,.docx' : k === 'Intro video' ? 'video/*' : 'image/*'}
                onChange={(e) => {
                  const f = e.target.files[0];
                  if (f) {
                    morph(() => {
                      S.f.papers = {
                        ...S.f.papers,
                        [k]: f.name,
                      };
                    });
                    toast(t('Added. StudentHub checks it next.'));
                  }
                }}
              />
              <Ic n={v || has ? 'check' : 'plus'} />
              <span className="grow">
                {v || (has ? t('On file, choose another to replace it') : t('Choose a file'))}
                {v && (
                  <>
                    <br />
                    <span className="sub sm">{t('Waiting for a check')}</span>
                  </>
                )}
              </span>
            </label>
          </div>
        );
      })}
    </div>
    <Note>{t('In this preview the file stays on your device.')}</Note>
  </>
);
SHEETS.bank = () => (
  <>
    <H a={t('Where your pay goes')} b={t('A change is checked before the next payday.')} />
    <Form
      rec
      id="bank"
      done={t('Saved. We check it before the next payday.')}
      fields={[
        ['Bank', had('Kuwait Demo Bank'), opts('Banks', val('bank', 'Bank', had('Kuwait Demo Bank')))],
        ['Name on the account', had('Noor Salem'), 'text', 'must'],
        ['IBAN', had('KW00 DEMO 0000 0000 0000 0000 4821'), 'text', 'must'],
      ]}
    />
  </>
);
SHEETS.links = () => {
  const u = val('links', 'Your page', 'noor-salem'),
    on = val('links', 'Anyone with the link can see it', true);
  return (
    <>
      <H
        a={t('Your public page')}
        b={on ? t('Your name, skills and shifts done. Never your phone, ID or pay.') : t('Hidden')}
      />
      <Form
        rec
        id="links"
        fields={[
          ['Your page', 'noor-salem', 'text', 'must'],
          ['Anyone with the link can see it', true, 'yes'],
        ]}
      />
      <div className="cert" style={css('margin-top:26px;min-height:240px')}>
        <Back />
        <Face p={P[0]} s="84" />
        <h2>{nm(P[0])}</h2>
        <p>
          {S.fresh
            ? t('Your first shift goes here')
            : t('{n} shifts at {c}', { n: JOBSPAST[0][4], c: nm(CO[JOBSPAST[0][0]]) })}
        </p>
        <p dir="ltr" className="sm">
          studenthub.example/{u}
        </p>
      </div>
    </>
  );
};
export const JOBSPAST = [
  ['dana', 'Sales assistant', '1 Sep 2026', null, 41],
  ['marsa', 'Cashier', '1 Jun 2026', '31 Aug 2026', 36],
  ['seef', 'Event host', '10 Jan 2026', '28 Feb 2026', 14],
];
SHEETS.past = () => (
  <>
    <H a={t('Where you have worked')} />
    {S.fresh && (
      <Empty
        egg={0}
        a={t('Your first shift goes here')}
        b={t('Every place you work adds itself, with a certificate you can share.')}
      />
    )}
    <div className="lines">
      {had(JOBSPAST, []).map((j, at_) => (
        <Li
          key={at_}
          pic={<Pic co={j[0]} />}
          a={word(j[1]) + C() + nm(CO[j[0]])}
          b={
            j[2] +
            ' – ' +
            (j[3] || t('now')) +
            C() +
            t('{n} shifts', {
              n: j[4],
            })
          }
          f={() => open('cert', [P[0], j])}
        />
      ))}
    </div>
  </>
);
SHEETS.cert = ({ a: [p, j] }) => (
  <>
    <div className="cert">
      <Cover co={j[0]} />
      <p className="sm">{t('Work certificate, demo copy')}</p>
      <h2
        style={{
          fontSize: '36px',
        }}
      >
        {nm(p)}
      </h2>
      <p>
        {t('worked at {c} as {r}', {
          c: nm(CO[j[0]]),
          r: word(j[1]),
        })}
      </p>
      <p>
        {j[2]}
        {' – '}
        {j[3] || t('today')}
        {C()}
        {t('{n} shifts', {
          n: j[4],
        })}
      </p>
    </div>
    <Go x={[[t('Print or save as PDF'), () => print(), 'hot']]} />
  </>
);
SHEETS.account = () => (
  <>
    <H a={t('Your account')} b={t('One sign-in for work, hiring and everything else.')} />
    <div className="lines">
      <Li a={t('Email')} b="noor@example.com" f={() => open('email')} />
      <Li
        a={t('Password and sign-in')}
        b={t('Kept by Universe, not by StudentHub')}
        f={() => open('signin', 'change')}
      />
      <Li
        a={t('Language')}
        end={ar() ? 'العربية' : 'English'}
        f={() =>
          morph({
            lang: ar() ? 'en' : 'ar',
            brief: '',
          })
        }
      />
    </div>
    <Sec h={t('Signed in on')}>
      <Li a={t('This device')} end={t('Now')} />
      {!S.ok.dev && (
        <Li
          a={t('Phone, Salmiya')}
          b={t('Yesterday, 9:14 PM')}
          end={t('Sign out')}
          hot
          f={() => mark('dev', 1, t('Signed out there'))}
        />
      )}
    </Sec>
    <Go x={[[t('Sign out'), () => go('start')]]} />
  </>
);
SHEETS.email = () => (
  <>
    <H a={t('Change your email')} b={t('We send a link to the new address. The old one works until you open it.')} />
    <Form
      id="email"
      save={t('Send the link')}
      done={t('Link sent. Open it to finish.')}
      fields={[['New email', '', 'email', 'must']]}
    />
  </>
);
SHEETS.help = () => (
  <>
    <H
      a={t('Get help')}
      b={t('A person at StudentHub answers, usually the same day.')}
      pic={<Face p={MAHA} s="56" />}
    />
    <Form
      id="help"
      save={t('Send')}
      done={t('Sent. The answer comes to your updates.')}
      fields={[
        ['What is it about?', 'A shift', ['A shift', 'My pay', 'My profile', 'Something else']],
        ['What happened?', '', 'area', 'must'],
        ['A photo, if you have one', '', 'file'],
      ]}
      then={(v) => {
        S.f.sent = [...(S.f.sent || []), v];
      }}
    />
    {(S.f.sent || []).length > 0 && (
      <Sec h={t('Your questions')}>
        {S.f.sent.map((x, at_) => (
          <Li key={at_} a={t(x['What is it about?'])} b={x['What happened?']} end={t('Sent')} />
        ))}
      </Sec>
    )}
  </>
);

/* updates, interviews, applications */
const owed = INV.find((i) => i.id === 'i2');
export const NEWS = () =>
  S.fresh
    ? S.news
    : {
        me: [
          ...S.news,
          [
            'n1',
            t('{c} sent back a shift', { c: nm(CO.dana) }),
            dayName(15) + C() + dec(15),
            'dana',
            () => open('day', [15, 6]),
          ],
          [
            'n2',
            t('Interview with {c}', { c: nm(CO.failaka) }),
            t('Thursday, 11:00 AM'),
            'failaka',
            () => open('meet', 'me'),
          ],
          ['n3', t('Your November pay was sent'), t('2 December'), 'dana', () => open('payslip', PASTM[0])],
        ],
        co: [
          [
            'c1',
            t('Hours are waiting for you'),
            t('Sunday and Monday'),
            'dana',
            () =>
              go('coverage', {
                day: 0,
              }),
          ],
          [
            'c2',
            t('Your {c} bill is partly paid', { c: nm(CO[owed.co]) }),
            t('{k} KWD left', { k: kwd(owed.sum - owed.got) }),
            'burgan',
            () => open('bill', owed.id),
          ],
        ],
        sh: [
          ['s1', t('A new company wants to join'), nm(NEXTCO), NEXTCO, () => go('desk')],
          ['s2', t('2 payments came back from the bank'), t('November'), 'dana', () => go('payout')],
        ],
      }[ctx()] || [];
export const unread = () => NEWS().filter((n) => !S.read[n[0]]).length;
SHEETS.news = () => (
  <>
    <H a={t('Updates')} />
    {!NEWS().length && <Empty egg={0} a={t('All quiet')} b={t('Offers, answers and pay will show up here.')} />}
    <div className="lines">
      {NEWS().map((n) => (
        <Li
          key={n[0]}
          pic={n[3].en ? <CoLogo name={nm(n[3])} /> : <Pic co={n[3]} />}
          a={n[1]}
          b={n[2]}
          end={
            S.read[n[0]] ? (
              ''
            ) : (
              <i
                className="pulse"
                style={{
                  display: 'inline-block',
                  animation: 'none',
                }}
              />
            )
          }
          f={() => {
            S.read = {
              ...S.read,
              [n[0]]: 1,
            };
            n[4]();
          }}
        />
      ))}
    </div>
    <Go
      x={[
        NEWS().length > 0 && [
          t('Mark all as seen'),
          () => {
            morph(() => {
              S.read = { ...S.read, ...Object.fromEntries(NEWS().map((n) => [n[0], 1])) };
            });
          },
        ],
        [t('What to tell me about'), () => open('newsset')],
      ]}
    />
  </>
);
SHEETS.newsset = () => (
  <>
    <H a={t('What to tell me about')} />
    <Form
      id="newsset"
      fields={[
        ['Offers and shifts', true, 'yes'],
        ['Pay', true, 'yes'],
        ['Interviews', true, 'yes'],
        ['News from StudentHub', false, 'yes'],
        ['Also by email', true, 'yes'],
      ]}
    />
  </>
);
export const MEET = () => ({
  when: t(val('meet', 'When', 'Thursday, 11:00 AM')),
  how: t('Video call, 20 minutes'),
});
SHEETS.meet = ({ a: who }) => {
  const st = S.ok.meet,
    p = P[0];
  return (
    <>
      <div className="banner">
        <Cover r="Front desk" co="failaka" />
        <h2>{who === 'me' ? t('Interview') : nm(p)}</h2>
        <p>
          {word('Front desk')}
          {C()}
          {nm(CO.failaka)}
        </p>
      </div>
      <Facts
        x={[
          [t('When'), MEET().when],
          [t('How'), MEET().how],
          [t('With'), t('Fahad, manager')],
        ]}
      />
      {st === 'yes' && (
        <p className="state">
          <Ic n="check" />
          {t('Confirmed')}
        </p>
      )}
      {st === 'move' && (
        <p className="state">
          <i className="pulse" />
          {t('Asked for another time')}
        </p>
      )}
      <Go
        x={
          who === 'me'
            ? [
                st !== 'yes' && [t("I'll be there"), () => mark('meet', 'yes', t('Confirmed')), 'hot'],
                [t('Suggest another time'), () => open('remeet')],
                [
                  t("Can't come"),
                  () => {
                    back();
                    mark('meet', 'no', t('They know. The job stays open to you.'));
                  },
                ],
              ]
            : [
                [t('Write how it went'), () => open('score', 0), 'hot'],
                [t('Suggest another time'), () => open('remeet')],
              ]
        }
      />
    </>
  );
};
SHEETS.remeet = () => (
  <>
    <H a={t('When suits you?')} />
    <Form
      id="meet"
      save={t('Suggest')}
      done={t('Sent. They will confirm or pick another.')}
      fields={[['When', 'Thursday, 4:00 PM', ['Thursday, 4:00 PM', 'Saturday, 11:00 AM', 'Sunday, 6:00 PM']]]}
      then={() => {
        S.ok = {
          ...S.ok,
          meet: 'move',
        };
      }}
    />
  </>
);
SHEETS.apps = () => {
  const xs = [
    ...S.applied.map((id) => [job(id), S.ok['w' + id] ? 'You withdrew' : 'Sent', id]),
    ...had(
      [
        [job('j3'), S.ok.meet === 'no' ? 'You withdrew' : 'Interview on Thursday'],
        [{ co: 'marsa', role: 'Stocker', area: 'Jahra' }, 'Went to someone else'],
      ],
      [],
    ),
  ];
  return (
    <>
      <H a={t('Your applications')} />
      {!xs.length && (
        <Empty
          egg={0}
          a={t('You have not applied yet')}
          b={t('Apply with one press. Your profile goes with it, and the answer comes back here.')}
          x={[[t('Find work'), () => go('find'), 'hot']]}
        />
      )}
      <div className="lines">
        {xs.map(([j, s, id], at_) => (
          <Li
            key={at_}
            pic={<Pic co={j.co} />}
            a={word(j.role) + C() + nm(CO[j.co])}
            b={t(s)}
            f={s === 'Interview on Thursday' ? () => open('meet', 'me') : id ? () => open('app', id) : null}
          />
        ))}
      </div>
    </>
  );
};
SHEETS.app = ({ a: id }) => (
  <>
    <JobMore j={job(id)} />
    {!S.ok['w' + id] && (
      <Go
        x={[
          [
            t('Withdraw'),
            () => {
              back();
              mark('w' + id, 1, t('Withdrawn'));
            },
          ],
        ]}
      />
    )}
  </>
);
export const MeetCard = () =>
  S.ok.meet !== 'no' &&
  !S.fresh && (
    <button className="offer" style={css('margin-bottom:26px')} onClick={() => open('meet', 'me')}>
      <JobPic r="Front desk" co="failaka" s={84} />
      <span className="stackv">
        <b className="big">{t('Interview')}</b>
        <span>
          {nm(CO.failaka)}
          {C()}
          {word('Front desk')}
        </span>
        <span
          className="sm"
          style={{
            fontWeight: '600',
          }}
        >
          {MEET().when}
        </span>
      </span>
      <span className="state only-l">
        {S.ok.meet === 'yes' ? (
          <>
            <Ic n="check" />
            {t('Confirmed')}
          </>
        ) : S.ok.meet === 'move' ? (
          t('Asked for another time')
        ) : (
          t('Answer')
        )}
      </span>
    </button>
  );
