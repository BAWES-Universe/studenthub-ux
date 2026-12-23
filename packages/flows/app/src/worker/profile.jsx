import { useState } from 'react';
import { AREAS, AVAIL, CLASSES, CO, JOBS, P, SKILLS } from '../data/data';
import { word } from '../data/more';
import { Facts, Go, H, Li, Pic, SHEETS, Tags, back, open, reads, val } from '../kit';
import { C, Chip, Face, Ic, S, Week, area, draw, innerPhone, nm, t, toast, up } from '../ui';
import { fits } from './pages';
import { JOBSPAST, PAPER } from './sheets';

/* ---------- your profile: a page to read, like the one a store sees. Nothing is a form until you press Change ---------- */

/* free hours joined into blocks, so the week reads at a glance */
export const freeBlocks = () => {
  const out = [];
  for (let d = 0; d < 7; d++) {
    let from = null;
    for (let h = 0; h <= 24; h++) {
      const on = AVAIL.has(d + '-' + h);
      if (on && from === null) from = h;
      if (!on && from !== null) {
        out.push({ id: 'f' + d + from, d, s: from, e: h, kind: 'free', label: t('Free') });
        from = null;
      }
    }
  }
  return out;
};
const classes = () =>
  CLASSES.map((c, i) => ({ id: 'c' + i, d: c[0], s: c[1], e: c[2], kind: 'class', label: t('Class') }));
const PRESETS = [
  ['After classes', (d, h) => d < 5 && h >= 16 && h < 22],
  ['Mornings', (d, h) => d < 5 && h >= 8 && h < 14],
  ['Weekends', (d, h) => d > 4 && h >= 10 && h < 22],
];
export const FreeTime = () => {
  const said = () =>
    S.view !== 'hello' &&
    toast(
      t('{a} of {b} jobs now fit your week', {
        a: JOBS.filter((j) => fits(j) === j.pat.length).length,
        b: JOBS.length,
      }),
    );
  const all = (f) => {
      const xs = [];
      for (let d = 0; d < 7; d++) for (let h = 8; h < 24; h++) if (f(d, h)) xs.push(d + '-' + h);
      return xs;
    },
    on = (f) => all(f).every((x) => AVAIL.has(x));
  return (
    <>
      <div className="chips" style={{ marginBottom: 16 }}>
        {PRESETS.map(([l, f]) => (
          <Chip
            key={l}
            on={on(f)}
            onClick={() => {
              const off = on(f);
              all(f).forEach((x) => (off ? AVAIL.delete(x) : AVAIL.add(x)));
              draw();
              said();
            }}
          >
            {t(l)}
          </Chip>
        ))}
      </div>
      <Week from={8} to={24} paint={said} blocks={classes()} label={t('When are you free?')} />
      <p className="sub sm" style={{ marginTop: 12 }}>
        {t('{n} hours open a week', { n: AVAIL.size })}
      </p>
    </>
  );
};
SHEETS.free = () => <Free />;
const Free = () => {
  const [was] = useState(() => [...AVAIL]);
  return (
    <>
      <H a={t('When are you free?')} b={t('Tap one, or draw on the week. Offers and jobs follow it straight away.')} />
      <FreeTime />
      <Go
        x={[
          [t('Done'), back, 'hot'],
          [
            t('Cancel'),
            () => {
              AVAIL.clear();
              was.forEach((k) => AVAIL.add(k));
              back();
            },
          ],
        ]}
      />
    </>
  );
};
const Pick = ({ k, all, title, sub }) => {
  const [had] = useState(S[k]);
  return (
    <>
      <H a={title} b={sub} />
      <div className="chips">
        {all.map((s) => (
          <Chip
            key={s}
            on={S[k].includes(s)}
            onClick={() => up({ [k]: S[k].includes(s) ? S[k].filter((x) => x !== s) : [...S[k], s] })}
          >
            {word(s)}
          </Chip>
        ))}
      </div>
      <Go
        x={[
          [t('Done'), back, 'hot'],
          [
            t('Cancel'),
            () => {
              S[k] = had;
              back();
            },
          ],
        ]}
      />
    </>
  );
};
SHEETS.skills = () => <Pick k="skills" all={Object.keys(SKILLS)} title={t('Good at')} />;
SHEETS.areas = () => <Pick k="areas" all={Object.keys(AREAS)} title={t('Can work in')} />;

const Part = ({ h, to, add, children }) => (
  <section className="psec">
    <header>
      <h2>{h}</h2>
      {to && (
        <button className="change" onClick={() => open(to)} aria-label={(add ? t('Add') : t('Change')) + ': ' + h}>
          <Ic n={add ? 'plus' : 'pen'} s={18} />
          {add ? t('Add') : t('Change')}
        </button>
      )}
    </header>
    {children}
  </section>
);
const Missing = ({ children }) => <p className="sub">{children}</p>;

export const Profile = () => {
  const p = P[0],
    now_ = (id, k, d) => val(id, k, S.fresh ? '' : d),
    looks = now_('about', 'What you are looking for', 'Evening work near home, in a shop if possible.'),
    uni = now_('studies', 'Studies at', 'Kuwait University'),
    home = now_('about', 'Home area', 'Salmiya') || S.areas[0],
    bank = now_('bank', 'IBAN', '4821'),
    missing = PAPER.filter(([k, has]) => !(has && !S.fresh) && !val('papers', k)).map((x) => x[0]),
    past = S.fresh ? [] : JOBSPAST;
  return (
    <>
      <div className="row wrap" style={{ gap: 22, margin: '10px 0 34px' }}>
        <Face p={S.fresh && !val('papers', 'Photo') ? {} : p} s={innerPhone() ? 84 : 116} />
        <div className="grow stackv pname">
          <h1>{nm(p)}</h1>
          <p className="sub" style={{ fontSize: 18 }}>
            {[uni && word(uni), home && area(home)].filter(Boolean).join(C())}
          </p>
        </div>
        <button
          className={'btn ' + (S.looking ? 'hot' : 'pale')}
          aria-pressed={S.looking}
          onClick={() => {
            up({ looking: !S.looking });
            toast(S.looking ? t('Recruiters can find you') : t('Hidden from recruiters. Your current shifts stay.'));
          }}
        >
          {S.looking ? t('Open to work') : t('Not looking')}
        </button>
      </div>
      <div className="prof">
        <div>
          {!S.fresh && (
            <Facts
              x={[
                [t('Shifts done'), p.done],
                [t('On time'), p.ontime + '%'],
                [t('Companies'), JOBSPAST.length],
              ]}
            />
          )}
          <Part h={t('What you are looking for')} to="about" add={!looks}>
            {looks ? (
              <p style={{ fontSize: 18 }}>{t(looks)}</p>
            ) : (
              <Missing>{t('One line is enough. Stores read it first.')}</Missing>
            )}
          </Part>
          <Part h={t('Where you have worked')}>
            {past.length ? (
              <div className="lines">
                {past.map((j) => (
                  <Li
                    key={j[0]}
                    pic={<Pic co={j[0]} />}
                    a={word(j[1]) + C() + nm(CO[j[0]])}
                    b={j[2] + ' – ' + (j[3] || t('now')) + C() + t('{n} shifts', { n: j[4] })}
                    f={() => open('cert', [p, j])}
                  />
                ))}
              </div>
            ) : (
              <Missing>{t('Every place you work adds itself, with a certificate you can share.')}</Missing>
            )}
          </Part>
          <Part h={t('Studies and experience')} to="studies" add={!uni}>
            {uni ? (
              <p>
                <b>{word(uni)}</b>
                <br />
                {[word(val('studies', 'Degree', 'Bachelor')), word(val('studies', 'Subject', 'Marketing'))].join(C())}
                {C()}
                {t('finishes in {y}', { y: val('studies', 'Finishes in', '2028') })}
              </p>
            ) : (
              <Missing>{t('Only if you study. Working is enough.')}</Missing>
            )}
          </Part>
          <button className="link" onClick={() => open('links')}>
            {t('See it as others do')}
          </button>
        </div>
        <div>
          <Part h={t('When you are free')} to="free" add={!AVAIL.size}>
            {AVAIL.size ? (
              <div className="calmw">
                <Week from={8} to={24} blocks={[...freeBlocks(), ...classes()]} label={t('When you are free')} />
              </div>
            ) : (
              <Missing>{t('Say when, and only work that fits is shown to you.')}</Missing>
            )}
          </Part>
          <Part h={t('Good at')} to="skills" add={!S.skills.length}>
            {S.skills.length ? <Tags x={S.skills} /> : <Missing>{t('Pick a few. It helps stores find you.')}</Missing>}
          </Part>
          <Part h={t('Can work in')} to="areas" add={!S.areas.length}>
            {S.areas.length ? <Tags x={S.areas} /> : <Missing>{t('Pick the areas you can get to.')}</Missing>}
          </Part>
          <section className="mine">
            <div className="row">
              <Ic n="shield" />
              <h3>{t('Only you and StudentHub see this')}</h3>
            </div>
            <div className="lines">
              <Li
                a={t('Phone, birthday, address')}
                b={
                  now_('about', 'Phone', '+965 5000 0000')
                    ? '\u2066' +
                      now_('about', 'Phone', '+965 5000 0000') +
                      '\u2069' +
                      C() +
                      reads(now_('about', 'Date of birth', '2006-05-14'))
                    : t('Not added yet')
                }
                f={() => open('about')}
              />
              <Li
                a={t('Photo, CV and ID')}
                b={
                  missing.length === 0
                    ? t('All added')
                    : missing.length > 1 || missing[0] !== 'Intro video'
                      ? t('Needed before your first shift')
                      : t('An intro video is the only thing missing')
                }
                f={() => open('papers')}
              />
              <Li
                a={t('Where your pay goes')}
                b={
                  bank
                    ? word(val('bank', 'Bank', P[0].bank)) + ' •••• ' + String(bank).slice(-4)
                    : t('Needed before your first payday')
                }
                f={() => open('bank')}
              />
            </div>
          </section>
        </div>
      </div>
    </>
  );
};
