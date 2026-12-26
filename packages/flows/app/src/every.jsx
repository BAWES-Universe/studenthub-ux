import { BOARD, NEXTCO, P, REQS } from './data/data';
import { Ic, S, go, nm, t, toast, up } from './ui';
import { Empty, nextId } from './kit';
import { flip } from './first/reset';
import { innerPhone } from './core';
import { JOBSPAST, PASTM } from './worker/sheets';
import { toApprove } from './company/sheets';
import { QUEUE, late1 } from './team/sheets';

/* ---------- every feature of the old apps, and where it lives now ----------
   The codes are the first row of each group in the old-app inventory: M phone app, W candidate site, E company app, S staff app, A admin app. */
export const gapNow = () => BOARD.find((b) => b.status === 'open') || BOARD[0];
export const at = (v, n, a) =>
  go(v, {
    stack: [
      {
        n,
        a,
        k: nextId(),
      },
    ],
  });
/* something about the first request, or the page itself once every request is gone */
const onRequest = (v, n) => (REQS[0] ? at(v, n, REQS[0].id) : go(v));
/* open one decision: beside the list on a computer, over it on a phone */
export const decide = (id) =>
  go('desk', { qk: '', q1: id, stack: innerPhone() ? [{ n: 'q', a: id, k: nextId() }] : [] });
export const EVERY = [
  [
    'Workers',
    [
      ['Home', 'M1 W32 W33 W61', () => go('today')],
      ['Clock in and out', 'M4 M16 W56', () => go('today')],
      ['Add hours by hand', 'M16', () => at('pay', 'addhours')],
      ['Hours for each day', 'M14 W56', () => go('pay')],
      ['Disagree with hours', 'W59', () => at('pay', 'day', [15, 6])],
      ['See pay', 'M3 W44 W62', () => go('pay')],
      ['Pay from earlier months', 'W44 M3', () => at('pay', 'payslip', PASTM[0])],
      ['Bank account', 'M52 W50', () => at('profile', 'bank')],
      ['Find jobs', 'M12 W40', () => go('find')],
      [
        'Open a job and apply',
        'M12 W40',
        () =>
          go('find', {
            job: 'j3',
            jobPane: innerWidth <= 940,
          }),
      ],
      ['Your applications', 'M7 W42 W64', () => at('find', 'apps')],
      [
        'Offers and invites',
        'M8 W36',
        () =>
          go(
            'today',
            S.offers[0]
              ? {
                  pane: S.offers[0].id,
                }
              : {},
          ),
      ],
      ['Interviews', 'M10 W38', () => at('today', 'meet', 'me')],
      ['Current job and earlier jobs', 'M19 W55 W54 M53', () => at('profile', 'past')],
      ['Work certificate', 'W54 M53', () => at('profile', 'cert', [P[0], JOBSPAST[0]])],
      ['Profile', 'M6 W49', () => go('profile')],
      ['Name, phone, birthday, nationality', 'M27 W8', () => at('profile', 'about')],
      ['Address and home area', 'M51 M27 W8', () => at('profile', 'about')],
      ['Driving licence', 'W20', () => at('profile', 'about')],
      ['When you are free', 'W26', () => go('profile')],
      ['Skills', 'M43 W16', () => go('profile')],
      ['Education and experience', 'M43 W16', () => at('profile', 'studies')],
      ['What you are looking for', 'M27 W22', () => at('profile', 'about')],
      ['Public profile link', 'M27 W26', () => at('profile', 'links')],
      ['Photo', 'M46 W21', () => at('profile', 'papers')],
      ['CV and intro video', 'M46 W22', () => at('profile', 'papers')],
      ['Civil ID', 'M50 W25', () => at('profile', 'papers')],
      ['Uploads kept private', 'M66', () => at('profile', 'papers')],
      ['Notifications', 'M21 W35 W63 M65', () => at('today', 'news')],
      ['Ask for help', 'M24 W60', () => at('profile', 'help')],
      ['Language', 'W67', () => at('profile', 'account')],
    ],
  ],
  [
    'Signing in',
    [
      ['Front page', 'M57 W1', () => go('start')],
      ['Join as a worker', 'M57 W1', () => go('hello')],
      ['Sign in', 'M57 W1 W34 E5 E50 S14 A6', () => at('start', 'signin')],
      ["Can't get in", 'M54 W1', () => at('start', 'locked')],
      ['Change email', 'M54 S61', () => at('start', 'email')],
      ['Change password', 'M54 W51 W66 E12 S67', () => at('start', 'signin', 'change')],
      ['Links from posters and posts', 'M64', () => at('setup', 'links_')],
      ['Your account and devices', 'E12 S80 W69', () => at('profile', 'account')],
      [
        'Switch between work, company and team',
        'E1 E50 A1 S1',
        () =>
          up({
            menu: true,
          }),
      ],
      ['Error and offline pages', 'M63 W30 E49 S30 S91 A2 A100', () => go('lost')],
    ],
  ],
  [
    'Companies',
    [
      ['Register a company', 'E5', () => at('start', 'register')],
      ['Waiting for approval', 'E47', () => at('start', 'checking', nm(NEXTCO))],
      ['Company details and logo', 'E14', () => at('company', 'orgedit', 'dana')],
      ['More than one company', 'E15', () => go('company')],
      ['Stores', 'E17', () => go('company')],
      ['Open one store', 'E17', () => at('company', 'store', 'salmiya')],
      ['Managers and what they may do', 'E19', () => at('company', 'team')],
      ['Invite a manager', 'E19', () => at('company', 'invite')],
      [
        'A manager who sees one store',
        'E2',
        () =>
          go('coverage', {
            scope: 'salmiya',
          }),
      ],
      ['Who works in each store', 'E2 E45', () => at('company', 'staffof', 'all')],
      ['One worker', 'E22', () => at('company', 'worker', 4)],
      ['Move someone to another store', 'E24', () => at('company', 'move', 4)],
      ["End someone's work", 'E24', () => at('company', 'endwork', 4)],
      [
        'Fill an open shift',
        'E2',
        () =>
          go('coverage', {
            day: gapNow().d,
            gap: gapNow().id,
          }),
      ],
      [
        'Approve hours',
        'E25',
        () =>
          go('coverage', {
            day: 0,
          }),
      ],
      [
        'Send hours back with a reason',
        'E25',
        () =>
          go('coverage', {
            day: 0,
            gap: (toApprove(0).find((b) => b.odd) || BOARD.find((b) => b.d === 0)).id,
          }),
      ],
      ['Rate a shift', 'E25', () => at('coverage', 'rate', BOARD.find((b) => b.d === 0).id)],
      ['Download hours', 'E25', () => at('company', 'hoursof', 4)],
      ['Ask for people', 'E3 E36', () => go('staffing')],
      ['Your requests', 'E3 E32 E48', () => at('staffing', 'reqlist')],
      ['Change or cancel a request', 'E36 E32', () => onRequest('staffing', 'reqmore')],
      ['Shortlist and invites', 'E32 E22', () => go('staffing')],
      ['Interviews', 'E32 E35', () => at('staffing', 'meets')],
      ['Contracts', 'E39', () => at('company', 'contract', 'dana')],
      ['Monthly bills', 'E4 E41', () => go('bills')],
      ['Paid and unpaid bills', 'E4 E41', () => at('bills', 'bills', 'dg')],
      ['Hours from an Excel sheet', 'E41', () => go('hours')],
    ],
  ],
  [
    'The StudentHub team',
    [
      ['Work waiting for you', 'S1 S2 S11 S65', () => go('desk')],
      ['Start the day and morning questions', 'S2', () => at('desk', 'mywork')],
      ['Your own hours', 'S13', () => at('people', 'myhours')],
      ['Time off', 'S73', () => at('people', 'leave')],
      ['Your expenses', 'S75', () => at('people', 'expense', 1)],
      ['Search people', 'S3', () => go('people')],
      ['All 28 filters', 'S3', () => at('people', 'filters')],
      [
        'Full-time people',
        'S7 S44 A41',
        () =>
          go('people', {
            q: '',
            sel: 0,
            fullt: true,
          }),
      ],
      ['One person', 'S17 A32 A104', () => at('people', 'person', 8)],
      ['Add a person', 'S17', () => at('people', 'addperson')],
      ['Edit a person', 'S17 S61 S90', () => at('people', 'pedit', 8)],
      [
        'People with missing details',
        'S17',
        () =>
          go('people', {
            q: '',
            sel: 0,
            fl: {
              'Profile finished': ['No'],
            },
          }),
      ],
      [
        'People without a bank account',
        'S17',
        () =>
          go('people', {
            q: '',
            sel: 0,
            fl: {
              Bank: ['None yet'],
            },
          }),
      ],
      [
        'Expired IDs',
        'S17 S41',
        () =>
          go('people', {
            q: '',
            sel: 0,
            fl: {
              'Civil ID is': ['Expired'],
            },
          }),
      ],
      [
        'People with no shifts',
        'S41',
        () =>
          go('people', {
            q: 'not working',
            sel: 0,
            fl: {},
          }),
      ],
      [
        'Committed people',
        'S41',
        () =>
          go('people', {
            q: '',
            sel: 0,
            fl: {
              Committed: ['Yes'],
            },
          }),
      ],
      ['Check a new person', 'S33 A32', () => decide('q2')],
      ['Papers and ID', 'S90 A102 A105', () => at('people', 'papersof', 8)],
      ['StudentHub cards', 'S17 S88', () => at('people', 'card', 8)],
      ['Print many cards', 'S88', () => at('people', 'cards')],
      ['Tags', 'S76', () => at('people', 'tags', 8)],
      ['Warnings', 'S77', () => at('people', 'warn', 8)],
      ['Notes about a person', 'S57 S44', () => at('people', 'notes', 'p8')],
      ['Merge, pause or delete a person', 'A32', () => at('people', 'pacts', 8)],
      ['See what someone sees', 'A11 M64', () => at('people', 'actas', 8)],
      ['Give someone work', 'S72 S69', () => at('people', 'assign', 8)],
      ['Where people worked', 'S70 A74', () => at('people', 'jobsof', 8)],
      ['Hours by day', 'S71 A32', () => at('people', 'hoursof', 8)],
      [
        'Store moves to approve',
        'S81',
        () => {
          if (!(S.f.moves || []).length)
            S.f.moves = [
              {
                id: 40,
                to: 'avenues',
                from: '2026-12-27',
              },
            ];
          decide('mv_' + S.f.moves[0].id + 0);
        },
      ],
      ['Hours people disagree with', 'S87', () => decide('q3')],
      [
        'Add or correct hours',
        'S87',
        () =>
          at(
            'people',
            'fixhours',
            QUEUE().find((q) => q.id === 'q3') || {
              id: 'q3',
              p: late1,
            },
          ),
      ],
      ['Requests', 'S9 S38 A74', () => go('requests')],
      ['Write a request for a company', 'S35 S38', () => at('requests', 'reqedit', null)],
      ['Who looks after a request', 'S62 A101', () => onRequest('requests', 'reqwho')],
      ['Suggest people', 'S50 S58 S44', () => go('requests')],
      ['Invites and answers', 'S60 S66', () => onRequest('requests', 'reqmore')],
      ['Put a job in Find work', 'S52', () => onRequest('requests', 'jobpost')],
      ['Interviews', 'S82', () => at('desk', 'meets')],
      ['Plan an interview', 'S82', () => at('people', 'meetnew', 8)],
      ['Score a person', 'S85 S74', () => at('people', 'score', 8)],
      ['Interview questions', 'S85 A37', () => at('people', 'qset', 'iv')],
      ['Scores and reports', 'S74 A37', () => at('people', 'evals', 8)],
      ['Email many people', 'S4 A81', () => at('people', 'camps')],
      ['Sign-up link results', 'A81', () => at('people', 'links_')],
    ],
  ],
  [
    'Companies, seen by the team',
    [
      ['All companies', 'S8 A43 A101', () => go('companies')],
      ['One company', 'S31 A43', () => at('companies', 'company', 'dana')],
      ['New companies to approve', 'S79', () => decide('q1')],
      ['Edit a company', 'S31 A43', () => at('companies', 'orgedit', 'dana')],
      ['Who works at a company', 'S78', () => at('companies', 'staffof', 'dana')],
      ['Stores and managers', 'S25 S90 A43', () => at('companies', 'stores', 'dana')],
      ['Contacts', 'S46 A43', () => at('companies', 'contacts', 'failaka')],
      ['Calls to make', 'S34 S45', () => at('companies', 'calls', 'seef')],
      ['Notes about a company', 'S49 A103', () => at('companies', 'notes', 'dana')],
      ['Contracts and rates', 'S86 S53', () => at('companies', 'contract', 'dana')],
      ['Why people left', 'S84 A43', () => at('companies', 'year', 'dana')],
    ],
  ],
  [
    'Money',
    [
      ["Check the month's hours", 'S53', () => go('hours')],
      ['Bills to companies', 'S53 A56', () => go('moneyin')],
      ['Make a bill', 'S53', () => at('moneyin', 'newbill')],
      ['Money received', 'A56', () => at('moneyin', 'bill', 'i3')],
      ['Pay people', 'A62', () => go('payout')],
      ['Odd payments on hold', 'A56', () => at('payout', 'hold', 'h1')],
      ['Payments the bank sent back', 'A62', () => at('payout', 'hold', 'h4')],
      ['Pay a different account', 'A62', () => at('payout', 'payee', 'h4')],
      ['Make the bank file', 'A62', () => at('payout', 'mkfile')],
      ["Bring the bank's reply", 'A56 A62', () => at('payout', 'reply')],
      ['Earlier bank files', 'A62', () => at('payout', 'files_')],
      ['Find any payment', 'A62', () => at('payout', 'findpay')],
      ['Match a bank statement', 'A62', () => go('moneyin')],
      ["A person's pay", 'S68', () => at('people', 'payof', 8)],
      ["A person's bank account", 'S17', () => at('people', 'bankof', 8)],
      ['Team salaries', 'A17', () => go('costs')],
      ['Load salaries', 'A17', () => at('costs', 'salfile')],
      ['Expenses', 'A71 A21', () => go('costs')],
      ['Time off and expenses to approve', 'A21', () => decide('q6')],
    ],
  ],
  [
    'Settings and numbers',
    [
      ['Reports', 'S10 S63 A8', () => go('reports')],
      ['Revenue', 'A8 S53', () => go('reports')],
      ['How each recruiter is doing', 'S43 S63', () => go('reports')],
      ['Download lists', 'S70 S10', () => at('setup', 'lists')],
      ['The team and their accounts', 'S43 S80 A11', () => at('setup', 'access')],
      ['What each person may do', 'A92', () => at('setup', 'grant', 0)],
      ['Morning questions and team hours', 'A24', () => at('setup', 'qset', 'day')],
      ['Countries, universities, banks and other lists', 'S24 S29 S36 S37 S59 S69 A94', () => at('setup', 'cats')],
      ['Other apps', 'A88', () => at('setup', 'conn')],
      ['Tell another system', 'A85', () => at('setup', 'hooks')],
      ['Bring in old data', 'A91', () => at('setup', 'import')],
      ['Emails we sent', 'A89', () => at('setup', 'mails')],
      ['Jobs that run by themselves', 'S89', () => at('setup', 'jobs_')],
      ['Blocked addresses', 'A87', () => at('setup', 'ips')],
      ['Who changed what', 'A92', () => at('setup', 'audit')],
    ],
  ],
];
export const OUT = [
  ['Chat between people', 'M22 W52 E37', 'Left out of the first version'],
  ['Support tickets with a full history', 'M24 S83', 'Left out of the first version. Ask for help is in.'],
  ['Voicemail inbox', 'S64 A89', 'Left out of the first version'],
  ['Recruiter stories', 'S12 S51', 'You decided not to build it'],
  ['Discounts and perks', 'M5 W47 W65 A52', 'Dropping it is not decided yet'],
  ['Wallet', 'M20 W46', 'Dropping it is not decided yet'],
  ['Inspector accounts', 'A29', 'Dropping it is not decided yet'],
  ['Looking up a civil ID on the government site', 'M50 W68', 'Dropping it is not decided yet'],
  ['Clear the cache button', 'A8', 'Dropping it is not decided yet'],
  ['Link to Plugn', 'E51', 'Dropping it is not decided yet'],
  ['Old password, Google and Apple sign-in', 'M57 W69', 'Replaced by Universe sign-in, not signed off yet'],
];
export const Every = () => {
  /* every one of these opens a sample record, and a first day has none */
  if (S.fresh)
    return (
      <Empty
        egg={0}
        a={t('Every feature, and where it lives')}
        b={t('Each one opens on a real example, so this list needs the preview in full swing.')}
        x={[[t('See it in full swing'), () => flip('every'), 'hot']]}
      />
    );
  const q = (S.eq || '').toLowerCase(),
    hit = (f) => !q || (f[0] + ' ' + t(f[0])).toLowerCase().includes(q),
    n = EVERY.reduce((a, g) => a + g[1].length, 0);
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>{t('Every feature, and where it lives')}</h1>
          <p className="sub">
            {t('{n} features from the five old apps. Press one to open it.', {
              n,
            })}
          </p>
        </div>
      </div>
      <label
        className="find"
        style={{
          marginBottom: '12px',
        }}
      >
        <Ic n="search" s="24" />
        <input
          id="eq"
          placeholder={t('Search features')}
          aria-label={t('Search features')}
          value={S.eq || ''}
          onChange={(e) =>
            up({
              eq: e.target.value,
            })
          }
          autoComplete="off"
        />
      </label>
      {EVERY.map(([g, fs], at_) => {
        const xs = fs.filter(hit);
        return (
          xs.length > 0 && (
            <section
              key={at_}
              style={{
                marginTop: '38px',
              }}
            >
              <h2
                style={{
                  marginBottom: '12px',
                }}
              >
                {t(g)}
              </h2>
              <div className="feat">
                {xs.map((f, at_) => (
                  <button
                    key={at_}
                    onClick={() => {
                      f[2]();
                      toast(t(f[0]), () => go('every'), t('Back to the list'));
                    }}
                  >
                    <b className="grow">{t(f[0])}</b>
                    <Ic n="next" s="18" flip />
                  </button>
                ))}
              </div>
            </section>
          )
        );
      })}
      {OUT.some(hit) && (
        <section
          style={{
            marginTop: '38px',
          }}
        >
          <h2
            style={{
              marginBottom: '12px',
            }}
          >
            {t('Not in the design')}
          </h2>
          <div className="feat">
            {OUT.filter(hit).map((f, at_) => (
              <div key={at_}>
                <span className="grow">
                  <b>{t(f[0])}</b>
                  <br />
                  <span className="sub sm">{t(f[2])}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
};
