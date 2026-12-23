import { useEffect, useRef } from 'react';
import { AVAIL, CO, JOBS, P } from '../data/data';
import { opts, word } from '../data/more';
import { open } from '../kit';
import { C, Chip, Egg, JobPic, RoleIc, S, area, go, kwd, morph, nm, t, up } from '../ui';
import { Fit, fits } from '../worker/pages';
import { FreeTime } from '../worker/profile';

/* ---------- a person's first minute: one question on a screen, taps before typing, jobs at the end.
   Nothing here asks for an ID, a CV or a bank account. Those wait until a store says yes. ---------- */
const KINDS = [
  ['Sales assistant', 'Helping customers', 'Sales'],
  ['Cashier', 'The till', 'Cashier'],
  ['Stocker', 'Shelves and stock', 'Stock'],
  ['Fitting rooms', 'Fitting rooms', 'Customer service'],
  ['Window display', 'Making it look good', 'Window display'],
  ['Front desk', 'Front desk', 'Customer service'],
  ['Event host', 'Events', 'Events'],
  ['Supervisor', 'Leading a team', 'Team lead'],
];
const a = () => S.f.hello || {};
const set = (x) => up({ f: { ...S.f, hello: { ...a(), ...x } } });

const Name = () => {
  const el = useRef();
  useEffect(() => el.current.focus({ preventScroll: true }), []);
  return (
    <input
      ref={el}
      className="field1"
      aria-label={t('What should we call you?')}
      placeholder={t('Your first name')}
      autoComplete="given-name"
      value={a().name || ''}
      onChange={(e) => set({ name: e.target.value })}
    />
  );
};
const Where = () => (
  <div className="chips">
    {opts('Areas', S.areas).map((x) => (
      <Chip
        key={x}
        on={S.areas.includes(x)}
        onClick={() => up({ areas: S.areas.includes(x) ? S.areas.filter((y) => y !== x) : [...S.areas, x] })}
      >
        {area(x)}
      </Chip>
    ))}
  </div>
);
const What = () => {
  const ks = a().kinds || [];
  return (
    <div className="kinds">
      {KINDS.map(([r, l]) => (
        <button
          key={r}
          className={ks.includes(r) ? 'on' : ''}
          aria-pressed={ks.includes(r)}
          onClick={() => {
            const next = ks.includes(r) ? ks.filter((x) => x !== r) : [...ks, r];
            S.skills = [...new Set(KINDS.filter((k) => next.includes(k[0])).map((k) => k[2]))];
            set({ kinds: next });
          }}
        >
          <RoleIc r={r} s={34} />
          {t(l)}
        </button>
      ))}
    </div>
  );
};
const ASK = [
  ['What should we call you?', null, Name, () => (a().name || '').trim()],
  ['Where can you get to?', 'Pick as many as you like.', Where, () => S.areas.length],
  [
    'What would you enjoy?',
    'No experience needed. Most stores train you on the first day.',
    What,
    () => S.skills.length,
  ],
  ['When are you free?', 'Tap one, or draw on the week. You can change it any time.', FreeTime, () => AVAIL.size],
];
const step = (n) =>
  morph(() => {
    S.f = { ...S.f, hello: { ...a(), at: n } };
    if (n >= ASK.length && S.fresh) {
      const name = (a().name || '').trim();
      if (name) Object.assign(P[0], { en: name, ar: name, fe: name, fa: name });
    }
    scrollTo(0, 0);
  });

export const Hello = () => {
  const n = a().at || 0;
  if (n === 0)
    return (
      <section className="hello" style={{ justifyItems: 'start' }}>
        <Egg step={0} s={170} />
        <h1>{t("Let's find your first shift")}</h1>
        <p className="sub" style={{ fontSize: 19 }}>
          {t('Four quick questions, then jobs that fit. No CV and no ID yet.')}
        </p>
        <div className="foot1">
          <button className="btn hot" onClick={() => step(1)}>
            {t('Start')}
          </button>
          <button className="btn pale" onClick={() => open('signin')}>
            {t('I have an account')}
          </button>
        </div>
      </section>
    );
  if (n > ASK.length) return <Ready />;
  const [q, sub, View, ok] = ASK[n - 1];
  return (
    <form
      className="hello"
      key={n}
      onSubmit={(e) => {
        e.preventDefault();
        if (ok()) step(n + 1);
      }}
    >
      <div className="top">
        <Egg step={n > 2 ? 2 : 1} s={72} />
        <span className="sub">{t('{a} of {b}', { a: n, b: ASK.length })}</span>
        <button type="button" className="link push" onClick={() => step(n + 1)}>
          {t('Skip')}
        </button>
      </div>
      <div className="stackv" style={{ gap: 8 }}>
        <h1>{t(q)}</h1>
        {sub && <p className="sub">{t(sub)}</p>}
      </div>
      <div onClick={(e) => e.target.closest('button') && e.preventDefault()}>
        <View />
      </div>
      <div className="foot1">
        <button className="btn hot" type="submit" disabled={!ok()}>
          {t('Next')}
        </button>
        <button className="btn pale" type="button" onClick={() => step(n - 1)}>
          {t('Back')}
        </button>
      </div>
    </form>
  );
};
/* what fits the week first, then what they said they would enjoy, then where they can get to */
const score = (j) =>
  (2 * fits(j)) / j.pat.length + ((a().kinds || []).includes(j.role) ? 1 : 0) + (S.areas.includes(j.area) ? 0.5 : 0);
export const best = () => [...JOBS].sort((x, y) => score(y) - score(x) || y.rate - x.rate).slice(0, 3);
export const JobRow = ({ j }) => (
  <button className="job" onClick={() => go('find', { job: j.id, jobPane: innerWidth <= 940 })}>
    <JobPic r={j.role} co={j.co} />
    <span className="stackv">
      <b className="big">{word(j.role)}</b>
      <span className="sub">
        {nm(CO[j.co])}
        {C()}
        {area(j.area)}
      </span>
      {AVAIL.size > 0 && <Fit j={j} />}
    </span>
    <span className="end">
      <b className="big num">{kwd(j.rate)}</b>
      <span className="sub sm">{t('KWD an hour')}</span>
    </span>
  </button>
);
const Ready = () => {
  const n = JOBS.filter((j) => fits(j) === j.pat.length).length,
    name = (a().name || '').trim();
  return (
    <section className="hello">
      <div className="top">
        <Egg step={3} s={120} />
      </div>
      <h1>
        {n === 1
          ? t('One job fits your week')
          : n
            ? name
              ? t('{x}, {n} jobs fit your week', { x: name, n })
              : t('{n} jobs fit your week', { n })
            : t('You are in. Here is what is open now')}
      </h1>
      <div className="jobs">
        {best().map((j) => (
          <JobRow key={j.id} j={j} />
        ))}
      </div>
      <p className="sub">{t('You add your phone and ID when a store says yes, not before.')}</p>
      <div className="foot1">
        <button className="btn hot" onClick={() => go('find')}>
          {t('See all jobs')}
        </button>
        <button className="btn pale" onClick={() => go('today')}>
          {t('Go to Today')}
        </button>
      </div>
    </section>
  );
};
