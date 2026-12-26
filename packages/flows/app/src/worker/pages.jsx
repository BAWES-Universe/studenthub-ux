import { css } from '../css';
import { AVAIL, BOARD, CLASSES, CO, JOBS, MAHA, ME, MYSHIFTS, P, ROLES, ST, TODAY } from '../data/data';
import {
  Back,
  CoLogo,
  Cover,
  JobPic,
  RoleIc,
  C,
  Chip,
  dt,
  Face,
  Ic,
  Pane,
  Roll,
  S,
  Slide,
  Week,
  ar,
  area,
  clock,
  day,
  go,
  kwd,
  first,
  left,
  list,
  morph,
  nm,
  now,
  nowH,
  num,
  patHours,
  patText,
  span,
  t,
  toast,
  up,
  useTick,
} from '../ui';
import { boss } from '../data/more';
import { MeetCard, PASTM, STATE, dayHours, dayState, dec } from './sheets';
import { Empty, Li, open } from '../kit';

/* ---------- the worker's side: Today, Find work, Pay, Profile ---------- */
export const job = (id) => JOBS.find((j) => j.id === id);
export const MYDAY = () => MYSHIFTS.find((m) => m.d === TODAY);
export const earnedH = () => (S.clockIn === null ? 0 : Math.max(0, ((S.clockOut || now()) - S.clockIn) / 36e5));
export const myBlocks = (skip) => [
  ...CLASSES.map((c, i) => ({
    id: 'c' + i,
    d: c[0],
    s: c[1],
    e: c[2],
    kind: 'class',
    label: t('Class'),
  })),
  ...MYSHIFTS.map((m) => ({
    id: m.id,
    d: m.d,
    s: m.s,
    e: m.e,
    kind: m.done || (m.d === TODAY && S.clockOut) ? 'done' : '',
    co: m.co,
    label: nm(ST[m.st] || CO[m.co]),
  })),
  ...S.mine
    .filter((j) => j !== skip)
    .flatMap((j) =>
      job(j).pat.map((p, i) => ({
        id: j + i,
        d: p[0],
        s: p[1],
        e: p[2],
        kind: 'soon',
        from: dt(job(j).from),
        co: job(j).co,
        label: nm(CO[job(j).co]),
      })),
    ),
];
export const overlap = (a, b, c, d) => a < d && c < b;
export const clash = ([d, s, e], self) => {
  if (myBlocks(self).some((b) => b.d === d && overlap(s, e, b.s, b.e))) return true;
  for (let h = Math.floor(s); h < e; h++) if (!AVAIL.has(d + '-' + h)) return true;
  return false;
};
export const fits = (j) => j.pat.filter((p) => !clash(p, j.id)).length;
export const ghost = (j) =>
  j.pat.map((p, i) => ({
    id: 'g' + j.id + i,
    d: p[0],
    s: p[1],
    e: p[2],
    co: j.co,
    kind: clash(p, j.id) ? 'clash' : 'ghost',
    label: nm(CO[j.co]),
  }));
export const Fit = ({ j }) => {
  const f = fits(j),
    n = j.pat.length;
  return (
    <span className={'fit ' + (f === n ? '' : f ? 'some' : 'no')}>
      {f === n
        ? t('Fits your week')
        : f
          ? t('Fits {a} of {b} shifts', {
              a: f,
              b: n,
            })
          : t('Outside your free time')}
    </span>
  );
};
/* the store's copy of today's shift */
const onBoard = () => BOARD.find((b) => b.d === TODAY && b.p === ME);
export const clockIn = () => {
  morph(() => {
    S.clockIn = now();
    const b = onBoard();
    b.status = 'in';
    b.inAt = nowH();
  });
};
export const clockOut = () => {
  morph(() => {
    S.clockOut = now();
    onBoard().status = 'done';
  });
  toast(
    t('Shift sent to {c} for approval', { c: nm(CO[MYDAY().co]) }),
    () =>
      morph(() => {
        S.clockOut = null;
        onBoard().status = 'in';
      }),
    t('Undo'),
  );
};
/* today's shift: when, what, where, who with, what to wear. Nothing to work out before leaving the house. */
const Crew = ({ m }) => {
  const xs = BOARD.filter(
    (b) => b.d === m.d && b.st === m.st && b.p !== null && b.p !== ME && overlap(m.s, m.e, b.s, b.e),
  )
    .map((b) => P[b.p])
    .slice(0, 4);
  if (!xs.length) return null;
  return (
    <div className="need">
      <span className="trayf">
        {xs.map((p) => (
          <Face key={p.id} p={p} s="34" />
        ))}
      </span>
      <span>{t('With {n}', { n: list(xs.map(first)) })}</span>
    </div>
  );
};
export const Hero = () => {
  useTick(1000);
  const m = MYDAY();
  if (!m) return <NoShift />;
  const h = nowH(),
    on = S.clockIn !== null && !S.clockOut,
    done = !!S.clockOut,
    prog = Math.max(0, Math.min(1, (h - m.s) / (m.e - m.s)));
  return (
    <section className={'hero' + (on ? ' live' : '')}>
      <Back />
      {on && <div className="fill" style={{ width: `${Math.max(3, prog * 100)}%` }} />}
      <div className="row place">
        <CoLogo co={m.co} s={52} />
        <span className="grow">
          <b>{nm(CO[m.co])}</b>
          <br />
          {nm(ST[m.st])}
        </span>
        <button className="btn white small" onClick={() => toast(t('Your maps app opens here'))}>
          <Ic n="pin" s={18} />
          {t('Directions')}
        </button>
      </div>
      {done ? (
        <h1 className="words">
          {t('Good work today')}
          <small>{t('Waiting for approval')}</small>
        </h1>
      ) : on ? (
        <h1 className="words">
          {t("You're on shift")}
          <small>{t('Until {t}', { t: clock(m.e) })}</small>
        </h1>
      ) : (
        <h1>
          {clock(m.s, 2)}
          <small>{t('to {t}, {r}', { t: clock(m.e), r: ar() ? ROLES[m.role] : m.role })}</small>
        </h1>
      )}
      {on || done ? (
        <div>
          <div className="money">
            <Roll v={earnedH() * m.rate} />
          </div>
          <p>{done ? t('KWD earned') : t('KWD so far, at {r} an hour', { r: kwd(m.rate) })}</p>
        </div>
      ) : (
        <div className="needs">
          <Crew m={m} />
          <div className="need">
            <Ic n="ask" s={22} />
            <span>{t('Ask for {n}, the manager there', { n: nm(boss(m.st)).split(' ')[0] })}</span>
          </div>
          <div className="need">
            <RoleIc r="Fitting rooms" s={24} />
            <span>{t(CO[m.co].wear || 'Your name badge')}</span>
          </div>
        </div>
      )}
      <div className="foot">
        {!on && !done && (
          <p className="soon">
            {h < m.s
              ? t('Starts in {t}', { t: left(m.s - h) })
              : h < m.e
                ? t('Started {t} ago', { t: left(h - m.s) })
                : t('Ended at {t}', { t: clock(m.e) })}
          </p>
        )}
        {!done && (
          <Slide
            key={on}
            label={on ? t('Slide to end shift') : t('Slide to clock in')}
            done={on ? clockOut : clockIn}
          />
        )}
      </div>
    </section>
  );
};
/* a day with no work is an answer too: say so, then say what comes next */
const NoShift = () => {
  const next = MYSHIFTS.filter((x) => x.d > TODAY)[0];
  return (
    <section className="hero quiet">
      <Back />
      <h1 className="words">
        {t('Nothing on today')}
        {next && <small>{t('Next: {d}, {t}', { d: day(next.d), t: clock(next.s) })}</small>}
      </h1>
      <div className="foot">
        <button className="btn" onClick={() => go('find')}>
          {t('Find work')}
        </button>
      </div>
    </section>
  );
};
export const answer = (o, yes) => {
  const snap = {
    offers: S.offers,
    mine: S.mine,
  };
  if (o.cover) {
    const b = BOARD.find((b) => b.id === o.cover),
      old = {
        ...b,
      },
      id = 'm' + b.id;
    morph(() => {
      S.offers = S.offers.filter((x) => x !== o);
      S.pane = false;
      if (yes) {
        Object.assign(b, {
          p: ME,
          status: 'ok',
          fresh: true,
        });
        MYSHIFTS.push({
          id,
          d: b.d,
          s: b.s,
          e: b.e,
          co: ST[b.st].co,
          st: b.st,
          role: b.role || 'Sales assistant',
          rate: 3.25,
        });
      } else {
        b.asked = b.asked.filter((x) => x !== ME);
        if (!b.asked.length) b.status = 'open';
      }
    });
    return toast(
      yes ? t("You're on. It's in your week.") : t('Declined. The store can ask someone else.'),
      () =>
        morph(() => {
          S.offers = snap.offers;
          Object.assign(b, old);
          const i = MYSHIFTS.findIndex((x) => x.id === id);
          if (i > -1) MYSHIFTS.splice(i, 1);
        }),
      t('Undo'),
    );
  }
  morph(() => {
    S.offers = S.offers.filter((x) => x !== o);
    S.pane = false;
    if (yes) S.mine = [...S.mine, o.job];
  });
  toast(
    yes
      ? t("Accepted. It's in your week from {d}.", {
          d: dt(job(o.job).from),
        })
      : t('Declined. Maha will keep looking for you.'),
    () => morph(() => Object.assign(S, snap)),
    t('Undo'),
  );
};
export const asJob = (o) => {
  if (o.job) return job(o.job);
  const b = BOARD.find((b) => b.id === o.cover);
  return {
    id: b.id,
    co: ST[b.st].co,
    st: b.st,
    role: b.role || 'Sales assistant',
    rate: 3.25,
    pat: [[b.d, b.s, b.e]],
    cover: true,
  };
};
export const OfferPane = ({ o }) => {
  const j = asJob(o);
  return (
    <Pane
      title={t('Offer')}
      close={() =>
        morph({
          pane: false,
        })
      }
    >
      <div className="banner">
        <Cover r={j.role} co={j.co} />
        <h2>{ar() ? ROLES[j.role] : j.role}</h2>
        <p>{j.cover ? nm(CO[j.co]) + C() + nm(ST[j.st]) : nm(CO[j.co]) + C() + area(j.area)}</p>
      </div>
      <div className="facts">
        <div>
          <span className="sub sm">{t('An hour')}</span>
          <b className="num">{kwd(j.rate)}</b>
        </div>
        <div>
          <span className="sub sm">{j.cover ? t('This shift') : t('A week')}</span>
          <b className="num">{kwd(patHours(j.pat) * j.rate)}</b>
        </div>
        <div>
          <span className="sub sm">{j.cover ? day(j.pat[0][0]) : t('Starts')}</span>
          <b>{j.cover ? span(j.pat[0][1], j.pat[0][2]) : dt(j.from)}</b>
        </div>
      </div>
      <div
        className="row"
        style={{
          marginBottom: '10px',
        }}
      >
        <h3 className="grow">{t('In your week')}</h3>
        <Fit j={j} />
      </div>
      <Week blocks={[...myBlocks(j.id), ...ghost(j)]} label={t('In your week')} />
      {!j.cover && (
        <>
          <p
            className="sub"
            style={{
              margin: '18px 0 0',
            }}
          >
            {ar() ? j.aboutAr : j.about}
          </p>
          <div
            className="row"
            style={{
              marginTop: '18px',
            }}
          >
            <Face p={MAHA} s="44" />
            <p className="sm">
              {t('Maha at StudentHub picked you for this. Answer by {d}.', {
                d: t('tomorrow, 6 PM'),
              })}
            </p>
          </div>
        </>
      )}
      <div
        className="row"
        style={{
          marginTop: '22px',
        }}
      >
        <button className="btn hot grow" onClick={() => answer(o, true)}>
          {t('Accept')}
        </button>
        <button className="btn pale" onClick={() => answer(o, false)}>
          {t('No thanks')}
        </button>
      </div>
    </Pane>
  );
};
export const Today = () => (
  <>
    <div className="today">
      <Hero />
      <div>
        {S.offers.length > 0 && (
          <>
            <h2
              style={{
                margin: '6px 0 14px',
              }}
            >
              {S.offers.length > 1
                ? t('{n} offers for you', {
                    n: S.offers.length,
                  })
                : t('An offer for you')}
            </h2>
            <div className="offers">
              {S.offers.map((o) => {
                const j = asJob(o);
                return (
                  <button
                    key={o.id}
                    className="offer"
                    onClick={() =>
                      morph({
                        pane: o.id,
                      })
                    }
                  >
                    <JobPic r={j.role} co={j.co} s={84} />
                    <span className="stackv">
                      <b className="big">{ar() ? ROLES[j.role] : j.role}</b>
                      <span>{j.cover ? nm(CO[j.co]) + C() + nm(ST[j.st]) : nm(CO[j.co]) + C() + area(j.area)}</span>
                      <span
                        className="sm"
                        style={{
                          fontWeight: '600',
                        }}
                      >
                        {j.cover
                          ? day(j.pat[0][0]) + C() + span(j.pat[0][1], j.pat[0][2])
                          : patText(j.pat) +
                            C() +
                            t('{r} KWD an hour', {
                              r: kwd(j.rate),
                            })}
                      </span>
                    </span>
                    <span
                      className="wk"
                      style={{
                        width: '128px',
                      }}
                    >
                      <Week
                        mini
                        blocks={ghost(j).map((g) => ({
                          ...g,
                          kind: '',
                        }))}
                        label={patText(j.pat)}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        <MeetCard />
        <h2
          style={{
            margin: '6px 0 14px',
          }}
        >
          {t('Your week')}
        </h2>
        <Week blocks={myBlocks()} nowline label={t('Your week')} />
      </div>
    </div>
    {S.pane && S.offers.find((o) => o.id === S.pane) && <OfferPane o={S.offers.find((o) => o.id === S.pane)} />}
  </>
);
export const apply = (j) => {
  const was = S.applied,
    ok = S.ok;
  up({
    applied: [...was.filter((id) => id !== j.id), j.id],
    ok: { ...ok, ['w' + j.id]: undefined },
  });
  toast(
    t('Applied to {c}. Your profile went with it.', {
      c: nm(CO[j.co]),
    }),
    () =>
      up({
        applied: was,
        ok: { ...S.ok, ['w' + j.id]: ok['w' + j.id] },
      }),
    t('Undo'),
  );
};
export const JobMore = ({ j }) => {
  const o = S.offers.find((o) => o.job === j.id),
    has = S.mine.includes(j.id);
  return (
    <>
      <div className="banner">
        <Cover r={j.role} co={j.co} />
        <h2>{ar() ? ROLES[j.role] : j.role}</h2>
        <p>
          {nm(CO[j.co])}
          {C()}
          {area(j.area)}
        </p>
      </div>
      <div className="facts">
        <div>
          <span className="sub sm">{t('An hour')}</span>
          <b className="num">{kwd(j.rate)}</b>
        </div>
        <div>
          <span className="sub sm">{t('A week')}</span>
          <b className="num">{kwd(patHours(j.pat) * j.rate)}</b>
        </div>
        <div>
          <span className="sub sm">{t('Dates')}</span>
          <b>{dt(j.from)}</b>
          <span className="sm sub">
            {t('to {t}', {
              t: dt(j.to),
            })}
          </span>
        </div>
      </div>
      <p
        style={{
          marginBottom: '18px',
        }}
      >
        {ar() ? j.aboutAr : j.about}
      </p>
      <div
        className="row wrap"
        style={{
          marginBottom: '12px',
        }}
      >
        <h3 className="grow">{t('In your week')}</h3>
        <Fit j={j} />
      </div>
      <Week
        blocks={[
          ...myBlocks(j.id),
          ...(has
            ? j.pat.map((p, i) => ({
                id: 'g' + j.id + i,
                d: p[0],
                s: p[1],
                e: p[2],
                co: j.co,
                kind: 'soon',
                label: nm(CO[j.co]),
              }))
            : ghost(j)),
        ]}
        label={t('In your week')}
      />
      <div
        className="row"
        style={{
          marginTop: '20px',
        }}
      >
        {has ? (
          <p className="state">
            <Ic n="check" />
            {t('In your week from {d}', {
              d: dt(j.from),
            })}
          </p>
        ) : o ? (
          <button
            className="btn hot grow"
            onClick={() => {
              answer(o, true);
              up({
                jobPane: false,
              });
            }}
          >
            {t('Accept this offer')}
          </button>
        ) : S.applied.includes(j.id) && !S.ok['w' + j.id] ? (
          <p className="state">
            <Ic n="check" />
            {t('Applied. The answer will show up in Today.')}
          </p>
        ) : (
          <button className="btn grow" onClick={() => apply(j)}>
            {t('Apply with your profile')}
          </button>
        )}
      </div>
    </>
  );
};
export const Find = () => {
  const js = JOBS.filter((j) => !S.fitOnly || fits(j) === j.pat.length).sort((a, b) =>
    S.sort === 'pay' ? b.rate - a.rate : fits(b) / b.pat.length - fits(a) / a.pat.length || b.rate - a.rate,
  );
  const cur = js.find((j) => j.id === S.job) || js[0],
    phone = innerWidth <= 940;
  return (
    <>
      <div className="head">
        <h1 className="grow">{t('Work that fits your week')}</h1>
        <button className="link" onClick={() => open('apps')}>
          {t('Your applications')}
        </button>
      </div>
      <div className="split">
        <div>
          <div
            className="chips"
            style={{
              marginBottom: '14px',
            }}
          >
            <Chip
              on={S.fitOnly}
              onClick={() =>
                up({
                  fitOnly: !S.fitOnly,
                })
              }
            >
              {t('Only what fits')}
            </Chip>
            <Chip
              on={S.sort === 'fit'}
              onClick={() =>
                up({
                  sort: 'fit',
                })
              }
            >
              {t('Best fit first')}
            </Chip>
            <Chip
              on={S.sort === 'pay'}
              onClick={() =>
                up({
                  sort: 'pay',
                })
              }
            >
              {t('Highest pay')}
            </Chip>
          </div>
          <div className="jobs">
            {js.map((j) => (
              <button
                key={j.id}
                className={'job' + (cur === j && !phone ? ' on' : '')}
                onClick={() =>
                  phone
                    ? morph({
                        job: j.id,
                        jobPane: true,
                      })
                    : up({
                        job: j.id,
                      })
                }
              >
                <JobPic r={j.role} co={j.co} />
                <span className="stackv">
                  <b className="big">{ar() ? ROLES[j.role] : j.role}</b>
                  <span className="sub">
                    {nm(CO[j.co])}
                    {C()}
                    {area(j.area)}
                  </span>
                  <Fit j={j} />
                </span>
                <span className="end">
                  <b className="big num">{kwd(j.rate)}</b>
                  <span className="sub sm">{t('KWD an hour')}</span>
                </span>
              </button>
            ))}
          </div>
          {!js.length && (
            <Empty
              a={t('Nothing fits your week right now')}
              b={t('Show everything, or add more free time.')}
              x={[[t('Show all jobs'), () => up({ fitOnly: false }), 'hot']]}
            />
          )}
          <button
            className="link"
            style={{
              marginTop: '14px',
            }}
            onClick={() => go('profile')}
          >
            {t('Change when you are free')}
            <Ic n="arrow" s="18" flip />
          </button>
        </div>
        {!phone && cur && (
          <div className="sticky" key={cur.id}>
            <JobMore j={cur} />
          </div>
        )}
      </div>
      {S.jobPane && cur && (
        <Pane
          title={cur.role}
          close={() =>
            morph({
              jobPane: false,
            })
          }
        >
          <JobMore j={cur} />
        </Pane>
      )}
    </>
  );
};
export const PASTD = [
    [3, 6],
    [5, 6],
    [8, 6],
    [10, 6],
    [12, 6],
    [15, 6],
    [17, 5],
    [20, 5],
  ],
  NEXTD = [
    [22, 6],
    [24, 6],
    [26, 6],
    [27, 5],
    [29, 6],
    [31, 6],
  ];
export const dayName = (n) => day((n + 1) % 7);
export const Pay = () => {
  useTick(1000);
  const h0 = PASTD.reduce((a, x) => a + dayHours(...x), 0),
    live = earnedH() * 3.25,
    total = h0 * 3.25 + live,
    all = (h0 + NEXTD.reduce((a, x) => a + x[1], 0)) * 3.25;
  return (
    <>
      <h1
        className="sub"
        style={{
          fontSize: '22px',
          color: 'var(--ink)',
          marginBottom: '12px',
        }}
      >
        {t('Earned in December')}
      </h1>
      <p className="paytop">
        <Roll v={total} />
        <small>{t('KWD')}</small>
      </p>
      <p
        className="sub"
        style={{
          fontSize: '18px',
        }}
      >
        {t('On track for {n} KWD by the end of the month.', {
          n: kwd(all),
        })}
      </p>
      <div className="daysc" role="img" aria-label={t('Hours worked each day in December')}>
        {Array.from(
          {
            length: 31,
          },
          (_, i) => {
            const n = i + 1,
              w = PASTD.find((x) => x[0] === n),
              f = NEXTD.find((x) => x[0] === n),
              hrs = w ? dayHours(...w) : f && f[1],
              cl = w || (n === 22 && S.clockOut) ? 'w' : f ? 'f' : '';
            return (
              <div
                key={i}
                className={cl + (n === 22 ? ' t lab' : [1, 8, 15, 31].includes(n) ? ' lab' : '')}
                title={hrs ? `${n}: ${num(hrs)} ${t('h')}` : null}
              >
                <i style={css(hrs ? `height:${(Math.min(hrs, 7) / 6) * 84}%` : '')} />
                <span>{n}</span>
              </div>
            );
          },
        )}
      </div>
      <div className="two">
        <section>
          <h2
            style={{
              marginBottom: '8px',
            }}
          >
            {t('Your shifts')}
          </h2>
          <div className="lines">
            {S.clockIn && (
              <div>
                <div className="grow">
                  <b>{t('Today')}</b>
                  <p className="sub sm">{S.clockOut ? t('Waiting for approval') : t('On shift now')}</p>
                </div>
                <b className="num">{kwd(live)}</b>
              </div>
            )}
            {[...PASTD].reverse().map((x) => {
              const s = dayState(x[0]);
              return (
                <Li
                  key={x[0]}
                  a={dayName(x[0]) + C() + dec(x[0])}
                  b={t(STATE[s]) + C() + num(dayHours(...x)) + ' ' + t('hours')}
                  hot={s === 'back'}
                  end={kwd(dayHours(...x) * 3.25)}
                  f={() => open('day', x)}
                />
              );
            })}
          </div>
          <button className="link" onClick={() => open('addhours')}>
            {t('Add hours you missed')}
          </button>
        </section>
        <section>
          <h2
            style={{
              marginBottom: '8px',
            }}
          >
            {t('Earlier months')}
          </h2>
          <div className="lines">
            {PASTM.map((m, at_) => (
              <Li
                key={at_}
                a={ar() ? m[1] : m[0]}
                b={t('Paid to your bank') + C() + m[2] + ' ' + t('hours')}
                end={kwd(m[2] * m[5])}
                f={() => open('payslip', m)}
              />
            ))}
          </div>
          <button className="link" onClick={() => open('bank')}>
            {t('Where your pay goes')}
          </button>
        </section>
      </div>
    </>
  );
};
