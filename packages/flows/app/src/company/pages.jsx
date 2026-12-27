import { useState, useRef } from 'react';
import {
  BOARD,
  CO,
  DAYS,
  HOURS,
  MAHA,
  ME,
  MYSHIFTS,
  NEWCO,
  NEAR,
  P,
  REQS,
  ROLES,
  ST,
  TODAY,
  WEEK,
  stKeys,
} from '../data/data';
import { Approve, LogBody, billedOn, storeOn, inScope, invState, newStores, toApprove } from './sheets';
import { word } from '../data/more';
import { clash, overlap } from '../worker/pages';
import {
  CoLogo,
  Fig,
  C,
  Chip,
  Dots,
  Face,
  Ic,
  Pane,
  Roll,
  S,
  Week,
  ar,
  area,
  clock,
  day,
  draw,
  dshort,
  first,
  go,
  kwd,
  list,
  morph,
  nm,
  nowH,
  num,
  patText,
  span,
  t,
  toast,
  up,
  useTick,
} from '../ui';
import { doit, open } from '../kit';

/* ---------- the company's side: Coverage, Get people, Bills ---------- */
export const dayRows = (d) => BOARD.filter((b) => b.d === d && inScope(b));
export const isGap = (b) => b.status === 'open' || b.status === 'asked';
export const roleOf = (b) => b.role || (ST[b.st].co === 'dana' ? 'Sales assistant' : 'Cashier');
export const slot = (d, s) => (d > 4 ? 'Weekends' : s < 13 ? 'Mornings' : 'Evenings');
/* who cannot take this shift: working at that time, or already asked to */
const taken = (b) =>
  new Set(
    BOARD.filter((x) => x.d === b.d && x.id !== b.id && overlap(b.s, b.e, x.s, x.e)).flatMap((x) =>
      x.p !== null ? [x.p] : x.status === 'asked' ? x.asked : [],
    ),
  );
export const matches = (b) => {
  const skill = roleOf(b) === 'Sales assistant' ? 'Sales' : 'Cashier',
    busy = taken(b);
  return P.filter(
    (p) =>
      p.skills.includes(skill) &&
      p.verified &&
      !busy.has(p.id) &&
      p.free.includes(slot(b.d, b.s)) &&
      (p.id !== ME || (S.looking && !clash([b.d, b.s, b.e], b.id))),
  )
    .map((p) => ({
      p,
      why: p.store === b.st ? 0 : p.area === ST[b.st].area ? 1 : (NEAR[ST[b.st].area] || []).includes(p.area) ? 2 : 3,
    }))
    .sort((a, b) => (a.p.id === ME ? -9 : a.why) - (b.p.id === ME ? -9 : b.why) || b.p.ontime - a.p.ontime)
    .slice(0, 6);
};
export const why = (m, b) =>
  [
    m.why === 0
      ? t('Knows this store')
      : m.why === 1
        ? t('Lives in {a}', {
            a: area(m.p.area),
          })
        : m.why === 2
          ? t('Lives nearby, in {a}', {
              a: area(m.p.area),
            })
          : t('Lives in {a}', {
              a: area(m.p.area),
            }),
    t('{n}% on time', {
      n: m.p.ontime,
    }),
  ].join(ar() ? '، ' : ', ');
export const ask = (b, p) => {
  b.asked = [...(b.asked || []), p.id];
  b.status = 'asked';
  draw();
  if (p.id === ME) {
    S.offers = [
      {
        id: 'c' + b.id,
        cover: b.id,
      },
      ...S.offers,
    ];
    draw();
    return toast(
      t("Noor's phone has it. Answer it as Noor."),
      () =>
        go('today', {
          pane: 'c' + b.id,
        }),
      t('Open as Noor'),
    );
  }
  setTimeout(
    () => {
      if (b.status !== 'asked' || !b.asked.includes(p.id)) return;
      /* they may have been given other hours while we waited */
      if (BOARD.some((x) => x.d === b.d && x.id !== b.id && x.p === p.id && overlap(b.s, b.e, x.s, x.e))) {
        b.asked = b.asked.filter((x) => x !== p.id);
        if (!b.asked.length) b.status = 'open';
        return draw();
      }
      S.offers = S.offers.filter((o) => o.cover !== b.id);
      morph(() =>
        Object.assign(b, {
          p: p.id,
          status: 'ok',
          fresh: true,
        }),
      );
      if (S.gap !== b.id)
        toast(
          t('{n} said yes to {s}, {d}', {
            n: first(p),
            s: nm(ST[b.st]),
            d: span(b.s, b.e),
          }),
        );
    },
    2600 + Math.random() * 1200,
  );
};
export const GapPane = ({ b }) => {
  const p = b.p !== null && P[b.p],
    next =
      dayRows(S.day).find((x) => x.status === 'open' && x.id !== b.id) ||
      BOARD.find((x) => x.status === 'open' && x.id !== b.id && inScope(x));
  const head = (
    <>
      <h2
        style={{
          paddingInlineEnd: '50px',
        }}
      >
        {ar() ? ROLES[roleOf(b)] : roleOf(b)}
        {C()}
        {nm(ST[b.st])}
      </h2>
      <p
        className="sub"
        style={{
          margin: '5px 0 20px',
        }}
      >
        {day(b.d)}
        {C()}
        {span(b.s, b.e)}
      </p>
    </>
  );
  if (b.d < TODAY && b.p !== null)
    return (
      <Pane
        title={nm(p)}
        close={() =>
          morph({
            gap: null,
          })
        }
      >
        <LogBody b={b} />
      </Pane>
    );
  if (!isGap(b))
    return (
      <Pane
        title={nm(p)}
        close={() =>
          morph({
            gap: null,
          })
        }
      >
        {head}
        <div className="win">
          <Face p={p} s="132" />
          <h2>
            {b.fresh
              ? t('{n} said yes', {
                  n: first(p),
                })
              : nm(p)}
          </h2>
          <p className="sub">
            {b.status === 'late'
              ? t('Due at {t}. Not clocked in yet.', {
                  t: clock(b.s),
                })
              : b.status === 'in'
                ? t('Clocked in')
                : b.status === 'done'
                  ? t('Shift finished')
                  : t('Confirmed')}
            {'. '}
            {t('{n} shifts done, {o}% on time', {
              n: p.done,
              o: p.ontime,
            })}
          </p>
        </div>
        <div className="row wrap">
          {b.fresh && next ? (
            <button
              className="btn hot grow"
              onClick={() =>
                morph({
                  gap: next.id,
                  day: next.d,
                })
              }
            >
              {t('Next open shift')}
            </button>
          ) : (
            <>
              {b.status !== 'in' && b.status !== 'done' && (
                <button
                  className="btn pale grow"
                  onClick={() => {
                    /* the same shift is in the worker's own week, so it leaves there too */
                    const old = { my: undefined, ...b },
                      at = MYSHIFTS.findIndex((m) => m.id === b.my || m.id === 'm' + b.id),
                      theirs = at < 0 ? null : MYSHIFTS[at];
                    doit(
                      () => {
                        if (theirs) MYSHIFTS.splice(at, 1);
                        Object.assign(b, { p: null, status: 'open', asked: [], my: undefined });
                      },
                      () => {
                        if (theirs) MYSHIFTS.splice(at, 0, theirs);
                        Object.assign(b, old);
                      },
                      t('Shift opened. Pick who to ask.'),
                    );
                  }}
                >
                  {t('Find someone else')}
                </button>
              )}
              <button className="btn pale grow" onClick={() => open('worker', p.id)}>
                {t('Open their page')}
              </button>
            </>
          )}
        </div>
      </Pane>
    );
  const ms = matches(b);
  return (
    <Pane
      title={t('Who can cover')}
      close={() =>
        morph({
          gap: null,
        })
      }
    >
      {head}
      {b.status === 'asked' && (
        <p
          className="state"
          style={{
            marginBottom: '14px',
          }}
        >
          <i className="pulse" />
          {t('Asked {n}. First yes gets the shift.', {
            n: list(b.asked.map((i) => first(P[i]))),
          })}
        </p>
      )}
      <h3
        style={{
          marginBottom: '8px',
        }}
      >
        {t('Free, checked and close')}
      </h3>
      {ms.map((m) => (
        <div className="cand" key={m.p.id}>
          <Face p={m.p} s="54" />
          <div>
            <b>{nm(m.p)}</b>
            <p className="sub sm">{why(m, b)}</p>
          </div>
          {b.asked && b.asked.includes(m.p.id) ? (
            <span className="state">{t('Asked')}</span>
          ) : (
            <button className="btn small" onClick={() => ask(b, m.p)}>
              {t('Ask')}
            </button>
          )}
        </div>
      ))}
      {!ms.length && (
        <p className="sub">{t('Nobody is free for these hours. Send it to Maha and she will look wider.')}</p>
      )}
    </Pane>
  );
};
export const Board = () => {
  useTick(20000);
  const A = 7,
    Z = 24,
    W = Z - A,
    pc = (h) => ((h - A) / W) * 100,
    [draft, setDraft] = useState(null),
    from = useRef(null);
  const at = (e, el) => {
    const r = el.getBoundingClientRect(),
      x = ar() ? r.right - e.clientX : e.clientX - r.left;
    return Math.max(A, Math.min(Z, Math.round((A + (x / r.width) * W) * 2) / 2));
  };
  const down = (st) => (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('.shift') || e.button) return;
    const h = at(e, e.currentTarget);
    from.current = h;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      st,
      s: h,
      e: h,
    });
  };
  const move = (e) => {
    if (from.current === null) return;
    const h = at(e, e.currentTarget);
    setDraft({
      ...draft,
      s: Math.min(h, from.current),
      e: Math.max(h, from.current),
    });
  };
  const upp = () => {
    if (from.current === null) return;
    from.current = null;
    const d = draft;
    setDraft(null);
    if (d && d.e - d.s >= 1.5) addShift(d.st, d.s, d.e);
  };
  return (
    <div className="board">
      <div className="ticks">
        {[8, 10, 12, 14, 16, 18, 20, 22].map((h, at_) => (
          <span
            key={at_}
            style={{
              insetInlineStart: `${pc(h)}%`,
            }}
          >
            {clock(h, 1)}
          </span>
        ))}
      </div>
      {S.day === TODAY && (
        <div
          className="nowv"
          style={{
            '--p': Math.min(1, (nowH() - A) / W),
          }}
          data-t={clock(Math.floor(nowH() * 60) / 60, 1)}
        />
      )}
      {stKeys
        .filter((k) => !S.scope || k === S.scope)
        .map((k) => {
          const rows = dayRows(S.day)
            .filter((b) => b.st === k)
            .sort((a, b) => a.s - b.s);
          return (
            <div className="store" key={k}>
              <div>
                <h3>{nm(ST[k])}</h3>
                <p className="sub sm">{nm(CO[ST[k].co])}</p>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '7px',
                  }}
                >
                  <Dots
                    n={rows.length}
                    on={rows.filter((b) => !isGap(b)).length}
                    half={rows.filter((b) => b.status === 'asked').length}
                  />
                </span>
                <button className="round only-s push" aria-label={t('Add a shift')} onClick={() => addShift(k, 17, 22)}>
                  <Ic n="plus" />
                </button>
              </div>
              <div
                className="lane"
                onPointerDown={down(k)}
                onPointerMove={move}
                onPointerUp={upp}
                onPointerCancel={upp}
              >
                {rows.map((b) => {
                  const p = b.p !== null && P[b.p],
                    st = isGap(b)
                      ? b.status
                      : b.status === 'late'
                        ? 'late'
                        : b.status === 'in' || (S.day === TODAY && b.my === undefined && b.s <= nowH() && b.e > nowH())
                          ? 'in'
                          : S.day < TODAY || (S.day === TODAY && b.e <= nowH())
                            ? 'past'
                            : '';
                  return (
                    <div className="ln" key={b.id}>
                      <button
                        className={`shift ${st}${S.gap === b.id ? ' sel' : ''}${b.fresh ? ' new' : ''}`}
                        style={{
                          insetInlineStart: `${pc(b.s)}%`,
                          width: `${pc(b.e) - pc(b.s)}%`,
                        }}
                        onClick={() =>
                          morph({
                            gap: b.id,
                          })
                        }
                      >
                        {p ? (
                          <>
                            <Face p={p} s="36" />
                            <span>
                              {first(p)}
                              {st === 'late' ? ', ' + t('late') : ''}
                            </span>
                          </>
                        ) : (
                          <>
                            <Fig k={b.status === 'asked' ? 'half' : ''} />
                            <span>
                              {b.status === 'asked'
                                ? t('Asking {n}', {
                                    n: first(P[b.asked[0]]),
                                  })
                                : ar()
                                  ? ROLES[roleOf(b)]
                                  : roleOf(b)}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
                {draft && draft.st === k && draft.e > draft.s && (
                  <div className="ln">
                    <div
                      className="shift draft"
                      style={{
                        insetInlineStart: `${pc(draft.s)}%`,
                        width: `${pc(draft.e) - pc(draft.s)}%`,
                      }}
                    >
                      {span(draft.s, draft.e)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
};
export let newId = 0;
export const addShift = (st, s, e) => {
  const b = {
    id: 'x' + newId++,
    d: S.day,
    st,
    p: null,
    s,
    e,
    status: 'open',
    asked: [],
    fresh: true,
  };
  morph(() => {
    BOARD.push(b);
    S.gap = b.id;
  });
  toast(
    t('Shift added'),
    () =>
      morph(() => {
        BOARD.splice(BOARD.indexOf(b), 1);
        S.gap = null;
      }),
    t('Undo'),
  );
};
export const Coverage = () => {
  const rows = dayRows(S.day),
    opens = rows.filter((b) => b.status === 'open'),
    asked = rows.filter((b) => b.status === 'asked'),
    late = rows.filter((b) => b.status === 'late'),
    g = S.gap && BOARD.find((b) => b.id === S.gap && inScope(b));
  const wait = toApprove(S.day).length,
    n = opens.length,
    title =
      S.day < TODAY
        ? wait
          ? t('{d} is waiting for you', {
              d: day(S.day),
            })
          : t('{d} is done', {
              d: day(S.day),
            })
        : n > 1
          ? t('{n} shifts need someone', {
              n,
            })
          : n
            ? t('One shift needs someone')
            : asked.length
              ? t('Waiting for a yes')
              : t("Everyone's covered");
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>{title}</h1>
          <p className="sub">
            {late.length
              ? t('{n} is late at {s}.', {
                  n: first(P[late[0].p]),
                  s: nm(ST[late[0].st]),
                }) + ' '
              : ''}
            <span
              className="only-l"
              style={{
                display: 'inline',
              }}
            >
              {S.day < TODAY ? '' : t('Drag across any store to add a shift.')}
            </span>
          </p>
        </div>
        {!S.scope && (
          <button className="btn only-l" onClick={() => go('staffing')}>
            <Ic n="plus" />
            {t('Get people')}
          </button>
        )}
      </div>
      <div className="dayline">
        {DAYS.map((_, d) => {
          const r = dayRows(d),
            o = r.filter(isGap);
          return (
            <button
              key={d}
              className={S.day === d ? 'on' : ''}
              aria-pressed={S.day === d}
              onClick={() =>
                morph({
                  day: d,
                  gap: null,
                })
              }
            >
              <span>{dshort(d)}</span>
              <b>{WEEK[d]}</b>
              {o.length ? (
                <Dots n={o.length} half={o.filter((b) => b.status === 'asked').length} />
              ) : toApprove(d).length ? (
                <Dots n={1} half={1} />
              ) : (
                <Ic n="check" s="15" />
              )}
            </button>
          );
        })}
      </div>
      <Approve />
      <Board key={S.day} />
      {g && <GapPane b={g} key={g.id} />}
    </>
  );
};

/* ---------- say what you need ---------- */
export const NUMS = {
  one: 1,
  a: 1,
  an: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  eight: 8,
  ten: 10,
  ثلاثة: 3,
  أربعة: 4,
  خمسة: 5,
};
/* "3 to 9 pm" and "من 3 إلى 9 مساء" both become [15, 21] */
const hours = (m) => {
  const f = (h, a) => (+h % 12) + (/pm|م/i.test(a) ? 12 : 0);
  let e = f(m[4], m[6]) + (+m[5] || 0) / 60,
    s = f(m[1], m[3] || (+m[1] < +m[4] || +m[4] === 12 ? m[6] : 'am')) + (+m[2] || 0) / 60;
  if (e <= s) e = 24;
  return [s, e];
};
/* a store is known by its name in either language, new ones too */
const NAMES = (k) => [ST[k].en.replace(/^The /, ''), ST[k].ar].map((x) => x.toLowerCase());
export const aStore = {
  exec: (s) => {
    const low = s.toLowerCase(),
      hit = stKeys
        .flatMap((k) => NAMES(k).map((n) => [low.indexOf(n), n, k]))
        .filter((x) => x[0] > -1 && x[1])
        .sort((a, b) => b[1].length - a[1].length)[0];
    return hit && Object.assign([s.substr(hit[0], hit[1].length)], { index: hit[0], k: hit[2] });
  },
};
export const READ = [
  ['time', /\b(?:from )?(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:to|-|–)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i, hours],
  [
    'time',
    /(?:من )?(\d{1,2})(?::(\d\d))?\s*(?:(صباحا|ص|مساء|م)ً?)?\s*(?:إلى|حتى|-|–)\s*(\d{1,2})(?::(\d\d))?\s*(?:في )?(?:ال)?(صباحا?|ص|مساء|م)ً?(?=[\s،,.]|$)/,
    hours,
  ],
  ['rate', /(\d+\.\d+)(?:\s*(?:kwd|kd|دينار))?(?:\s*(?:an|per) hour|\s*في الساعة| ?\/ ?h(?:our)?)?/i, (m) => +m[1]],
  [
    'from',
    /(?:from|starting|ابتداء من|من)\s+(\d{1,2}\s+(?:january|jan|february|feb|march|mar|december|dec|يناير|فبراير|مارس))/i,
    (m) => m[1],
  ],
  [
    'days',
    /\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:to|-|–)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*/i,
    (m) => {
      const k = (x) => DAYS.findIndex((d) => d.toLowerCase().startsWith(x.toLowerCase())),
        a = [];
      for (let i = k(m[1]); ; i = (i + 1) % 7) {
        a.push(i);
        if (i === k(m[2])) break;
      }
      return a;
    },
  ],
  ['days', /من الخميس إلى السبت/, () => [4, 5, 6]],
  ['days', /\bweekends?\b|عطلة نهاية الأسبوع/i, () => [5, 6]],
  ['days', /\bweekdays?\b|أيام الأسبوع/i, () => [0, 1, 2, 3, 4]],
  ['days', /\b(?:every day|daily)\b|يوميا/i, () => [0, 1, 2, 3, 4, 5, 6]],
  [
    'days',
    /\b(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*(?:(?:,| and|, and)\s*(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*)*/i,
    (m) => DAYS.map((d, i) => (new RegExp('\\b' + d.slice(0, 3), 'i').test(m[0]) ? i : -1)).filter((i) => i > -1),
  ],
  ['time', /\bevenings?\b|مساء|المساء/i, () => [17, 23]],
  ['time', /\bmornings?\b|صباحا|الصباح/i, () => [8, 14]],
  ['time', /\bafternoons?\b|بعد الظهر/i, () => [13, 18]],
  [
    'role',
    /\b(sales(?: assistants?| people)?|baristas?|cashiers?|booksellers?|supervisors?|stockers?)\b|مساعدي مبيعات|مساعد مبيعات|مبيعات|باريستا|كاشير|بائعي كتب/i,
    (m) =>
      ({
        b: /^bar/i.test(m[0]) ? 'Barista' : 'Bookseller',
        c: 'Cashier',
        s: /^sup/i.test(m[0]) ? 'Supervisor' : /^sa/i.test(m[0]) ? 'Sales assistant' : 'Stocker',
      })[m[0][0].toLowerCase()] ||
      (/كاشير/.test(m[0])
        ? 'Cashier'
        : /بائعي/.test(m[0])
          ? 'Bookseller'
          : /بار/.test(m[0])
            ? 'Barista'
            : 'Sales assistant'),
  ],
  ['store', aStore, (m) => m.k],
  [
    'n',
    /(?:^|\s)(\d{1,2}|one|two|three|four|five|six|eight|ten|an?|ثلاثة|أربعة|خمسة)(?=\s)/i,
    (m) => NUMS[m[1].toLowerCase()] || +m[1],
  ],
];
export const parse = (s) => {
  const out = {},
    marks = [];
  let work = s;
  READ.forEach(([k, re, f]) => {
    if (out[k] !== undefined) return;
    const m = re.exec(work);
    if (!m) return;
    const v = f(m);
    if (v === undefined || Number.isNaN(v)) return;
    out[k] = v;
    const lead = m[0].length - m[0].trimStart().length;
    marks.push([m.index + lead, m[0].trim().length, k]);
    work = work.slice(0, m.index) + '\u0000'.repeat(m[0].length) + work.slice(m.index + m[0].length);
  });
  return {
    ...out,
    marks: marks.sort((a, b) => a[0] - b[0]),
  };
};
export const Say = ({ value, onInput }) => {
  const bits = [];
  let i = 0;
  parse(value).marks.forEach(([a, l, k]) => {
    bits.push(value.slice(i, a), <mark className={'m-' + k}>{value.slice(a, a + l)}</mark>);
    i = a + l;
  });
  bits.push(value.slice(i) + '\u200b');
  return (
    <div className="say">
      <div aria-hidden="true">{value ? bits : EX()}</div>
      <textarea
        id="brief"
        spellCheck="false"
        placeholder={EX()}
        aria-label={t('Who do you need?')}
        value={value}
        onChange={(e) => onInput(e.target.value)}
      />
    </div>
  );
};
export const EX = () =>
  ar()
    ? `ثلاثة مساعدي مبيعات في ${ST.salmiya.ar}، من الخميس إلى السبت مساء، من 8 يناير، 3.250 في الساعة`
    : `Three sales assistants for ${ST.salmiya.en}, Thursday to Saturday evenings, from 8 January at 3.250 an hour`;
export const AGAIN = () =>
  ar()
    ? [
        `4 كاشير في ${ST.city.ar}، عطلة نهاية الأسبوع من 3 إلى 9 مساء، 2.750 في الساعة`,
        `2 مساعد مبيعات في ${ST.avenues.ar}، أيام الأسبوع الصباح، 3.000 في الساعة`,
      ]
    : [
        `4 cashiers for ${ST.city.en}, weekends 3 to 9 pm, 2.750 an hour`,
        `Two sales assistants for ${ST.avenues.en}, weekday mornings, 3.000 an hour`,
        `One supervisor for ${ST.sharq.en}, Sunday to Thursday 2 to 8 pm, 4.500 an hour`,
      ];
/* whose company side is open: one just registered, or the sample one */
export const side = () => (S.fresh ? S.f.me || 'jnew' : undefined);
/* the company a request is for, by the name it registered with */
export const reqCo = (r) => nm(r.by || CO[r.co]);
export const mine = () => REQS.find((r) => r.mine);
/* wider: the right skill and a checked ID, whatever hours they said they are free */
export const reqMatches = (r, wider) => {
  const skill = /Sales|Supervisor/.test(r.role)
      ? 'Sales'
      : /host/i.test(r.role)
        ? 'Events'
        : /Front/.test(r.role)
          ? 'Customer service'
          : /Stock/.test(r.role)
            ? 'Stock'
            : 'Cashier',
    free = new Set(
      r.pat.flatMap(([d, s, e]) =>
        d > 4 ? ['Weekends'] : [s < 13 && 'Mornings', (e > 17 || s >= 13) && 'Evenings'].filter(Boolean),
      ),
    );
  return P.filter(
    (p) =>
      p.id !== ME &&
      p.verified &&
      p.skills.includes(skill) &&
      (wider || [...free].every((x) => p.free.includes(x))) &&
      !r.yes.includes(p.id),
  ).sort((a, b) => (b.area === r.area) - (a.area === r.area) || b.ontime - a.ontime);
};
/* how many places are still empty, and who on the shortlist can still be asked */
export const need = (r) => r.n - r.yes.length;
export const canAsk = (r) => r.list.filter((id) => !r.yes.includes(id) && !(r.asked || []).includes(id));
/* enough people to fill every place, and two more to choose from */
const add = (r, wider) => {
  const more = reqMatches(r, wider)
    .filter((p) => !r.list.includes(p.id))
    .slice(0, Math.max(0, need(r) + 2 - canAsk(r).length))
    .map((p) => p.id);
  r.list = [...r.list, ...more];
  return more.length;
};
export const share = (r) => {
  if (!r.list.length) add(r);
  r.shared = true;
};
const moreFor = (r) => {
  /* the change may run a moment later, so what is said about it is worked out with it */
  morph(() => {
    const n = add(r) || add(r, true);
    toast(n ? t('Maha added {n} more', { n }) : t('Nobody else has the right skill yet. Maha keeps looking.'));
  });
};
/* owner: the registration that wrote it. Another company's request goes to the team, not onto the page that is open. */
export const sendBrief = (b, owner = side(), by = S.fresh && { ...NEWCO }) => {
  const r = {
    id: 'rm' + (owner || ''),
    owner,
    by,
    mine: owner === side(),
    co: ST[b.store].co,
    role: b.role,
    area: ST[b.store].area,
    st: b.store,
    n: b.n,
    rate: b.rate,
    pat: b.days.map((d) => [d, ...b.time]),
    from: b.from || t('as soon as possible'),
    list: [],
    shared: false,
    yes: [],
    asked: [],
    chosen: [],
  };
  morph(() => {
    REQS.unshift(r);
    S.req = r.id;
  });
  setTimeout(() => {
    if (r.mine && !r.shared && REQS.includes(r) && S.view !== 'requests') {
      morph(() => share(r));
      if (S.view !== 'staffing') toast(t('Your shortlist is ready'), () => go('staffing'), t('Look'));
    }
  }, 6500);
};
/* a company still being checked: what they wrote waits with them, and goes out when they are approved */
const keepBrief = (text) => {
  /* what was read is kept too: a store renamed in the meantime is still the same store */
  S.f = { ...S.f, waiting: text, kept: parse(text) };
  go('coverage');
  toast(t('Kept. It goes to Maha the moment you are approved.'));
};
export const invite = (r) => {
  r.asked = [...r.chosen];
  morph(() => {});
  r.asked.forEach((id, i) =>
    setTimeout(
      () => {
        if (!REQS.includes(r)) return;
        morph(() => {
          r.yes.push(id);
          r.asked = r.asked.filter((x) => x !== id);
          if (!r.asked.length) r.chosen = [];
        });
        if (r.yes.length === r.n)
          toast(
            t('All {n} said yes', {
              n: r.n,
            }),
          );
      },
      1800 + i * 1500,
    ),
  );
};
export const Staffing = () => {
  const r = mine();
  if (!r) {
    const v = S.brief || '',
      b = parse(v),
      miss = [
        ['n', 'How many people?', ' 2 '],
        ['role', 'Doing what?'],
        ['store', 'Which store?'],
        ['days', 'Which days?'],
        ['time', 'What hours?'],
        ['rate', 'Pay an hour?'],
      ].filter((m) => b[m[0]] === undefined);
    const ADD = {
      n: ['2 ', '4 '],
      role: ar() ? [' مساعد مبيعات', ' كاشير'] : [' sales assistants', ' cashiers'],
      store: stKeys.filter((k) => !S.fresh || !newStores('dana').length || ST[k].added).map((k) => ' ' + nm(ST[k])),
      days: ar() ? [' عطلة نهاية الأسبوع', ' أيام الأسبوع'] : [' weekends', ' weekdays'],
      time: ar() ? [' مساء', ' الصباح'] : [' evenings', ' mornings'],
      rate: [' 3.250', ' 2.750'],
    };
    const hours = b.days && b.time ? b.days.length * (b.time[1] - b.time[0]) : 0;
    return (
      <div className="split">
        <section>
          <h1
            style={{
              fontSize: '22px',
              margin: '8px 0 24px',
            }}
          >
            {t('Who do you need?')}
          </h1>
          <Say
            value={v}
            onInput={(x) =>
              up({
                brief: x,
              })
            }
          />
          <div
            style={{
              marginTop: '26px',
              minHeight: '90px',
            }}
          >
            {!v.trim() ? (
              <button className="btn pale" onClick={() => up({ brief: EX() })}>
                {t('Use this example')}
              </button>
            ) : miss.length ? (
              <>
                <p
                  style={{
                    fontWeight: '600',
                    marginBottom: '10px',
                  }}
                >
                  {t(miss[0][1])}
                </p>
                <div className="chips">
                  {ADD[miss[0][0]].map((a, at_) => (
                    <Chip
                      key={at_}
                      onClick={() => {
                        up({
                          brief: miss[0][0] === 'n' ? a + v.trimStart() : v.trimEnd() + a,
                        });
                        document.getElementById('brief').focus();
                      }}
                    >
                      {a.trim()}
                    </Chip>
                  ))}
                </div>
              </>
            ) : (
              <p
                className="state"
                style={{
                  fontSize: '16px',
                }}
              >
                <Ic n="check" />
                {t('Maha has everything she needs')}
              </p>
            )}
          </div>
          {!S.fresh && (
            <>
              <h3
                style={{
                  margin: '30px 0 6px',
                }}
              >
                {t('Ask again')}
              </h3>
              <div className="lines">
                {AGAIN().map((x, at_) => (
                  <button
                    key={at_}
                    onClick={() => {
                      up({
                        brief: x,
                      });
                      document.getElementById('brief').focus();
                    }}
                  >
                    <Ic n="undo" s="19" />
                    <span className="grow">{x}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
        <section className="plan sticky">
          <div
            className="row"
            style={{
              marginBottom: '18px',
            }}
          >
            <Face p={MAHA} s="52" />
            <p>
              <b>{t('Maha, your recruiter')}</b>
              <br />
              <span className="sub sm">{t('Finds, checks and invites people for you')}</span>
            </p>
          </div>
          <Week
            mini
            blocks={
              b.days && b.time
                ? b.days.map((d) => ({
                    id: 'p' + d,
                    d,
                    s: b.time[0],
                    e: b.time[1],
                    co: b.store ? ST[b.store].co : 'dana',
                    kind: '',
                  }))
                : []
            }
            label={t('The week you described')}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7,1fr)',
              textAlign: 'center',
              margin: '6px 0 20px',
            }}
            className="sm sub"
          >
            {DAYS.map((_, d) => (
              <span key={d}>{dshort(d)}</span>
            ))}
          </div>
          <div className="lines">
            <div>
              <span className="grow">
                {b.n
                  ? t('{n} people', {
                      n: b.n,
                    })
                  : '–'}
                {b.role ? ', ' + (ar() ? ROLES[b.role] : b.role) : ''}
              </span>
              <b>{b.store ? nm(S.fresh ? NEWCO : CO[ST[b.store].co]) + C() + nm(ST[b.store]) : '–'}</b>
            </div>
            <div>
              <span className="grow">{t('Each person')}</span>
              <b>
                {hours
                  ? t('{n} hours a week', {
                      n: num(hours),
                    })
                  : '–'}
              </b>
            </div>
            <div>
              <span className="grow">{t('Their pay, all together')}</span>
              <b className="num">{hours && b.n && b.rate ? kwd(hours * b.n * b.rate) + ' ' + t('KWD a week') : '–'}</b>
            </div>
          </div>
          <button
            className="btn hot"
            style={{
              width: '100%',
              marginTop: '18px',
            }}
            disabled={miss.length > 0}
            onClick={() => (S.fresh && !S.approved ? keepBrief(v) : sendBrief(b))}
          >
            {S.fresh && !S.approved ? t('Keep it ready') : t('Send to Maha')}
          </button>
          {(!S.fresh || S.approved) && (
            <div className="jumps">
              <button className="link" onClick={() => open('reqlist')}>
                {t('Your requests')}
              </button>
              <button className="link" onClick={() => open('meets')}>
                {t('Interviews')}
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }
  const left = need(r),
    stage = left < 1 ? 4 : r.asked.length ? 3 : r.shared ? 2 : 1;
  const titles = {
    1: t('Maha is matching people'),
    2: r.yes.length
      ? t('{a} said yes, pick {n} more', { a: r.yes.length, n: left })
      : t('Pick {n} people', { n: left }),
    3: t('Waiting for answers'),
    4: t('All {n} said yes', {
      n: r.n,
    }),
  };
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>{titles[stage]}</h1>
          <p className="sub">
            {r.n}
            {' × '}
            {ar() ? ROLES[r.role] : r.role}
            {C()}
            {nm(ST[r.st])}
            {C()}
            {patText(r.pat)}
            {C()}
            {span(r.pat[0][1], r.pat[0][2])}
          </p>
        </div>
        <Dots n={r.n} on={r.yes.length} half={r.asked.length} />
      </div>
      <div
        className="steps"
        style={{
          maxWidth: '820px',
        }}
      >
        {['Sent', 'Matching', 'Shortlist', 'Invited', 'Confirmed'].map((s, i) => (
          <div key={i} className={i < stage || stage === 4 ? 'on' : i === stage ? 'cur on' : ''}>
            {t(s)}
          </div>
        ))}
      </div>
      {stage === 1 ? (
        <div className="win">
          <Face p={MAHA} s="132" />
          <h2>{t('She is checking who is free')}</h2>
          <p className="sub">{t('You can leave. The shortlist will find you.')}</p>
        </div>
      ) : (
        <>
          <div className="short">
            {r.list.map((id, i) => {
              const p = P[id],
                on = r.chosen.includes(id),
                y = r.yes.includes(id),
                a = r.asked.includes(id);
              return (
                <button
                  key={id}
                  className={'card' + (on ? ' on' : '')}
                  style={{
                    animationDelay: `${i * 90}ms`,
                  }}
                  aria-pressed={on}
                  disabled={stage > 2 || y}
                  onClick={() =>
                    up(() => {
                      r.chosen = on
                        ? r.chosen.filter((x) => x !== id)
                        : r.chosen.length < left
                          ? [...r.chosen, id]
                          : r.chosen;
                    })
                  }
                >
                  <span
                    className="row top"
                    style={{
                      width: '100%',
                    }}
                  >
                    <Face p={p} s="84" />
                    <span className="tick">
                      {y || (on && stage === 2) ? <Ic n="check" s="18" /> : a ? <i className="pulse" /> : ''}
                    </span>
                  </span>
                  <span className="stackv">
                    <b className="big">{nm(p)}</b>
                    <span className="sub sm">{p.skills.map((s) => word(s)).join(ar() ? '، ' : ', ')}</span>
                    <span className="sm">
                      {t('{n} shifts done, {o}% on time', {
                        n: p.done,
                        o: p.ontime,
                      })}
                    </span>
                    <span
                      className="sm"
                      style={{
                        fontWeight: '650',
                      }}
                    >
                      {y
                        ? t('Said yes')
                        : a
                          ? t('Invited')
                          : t('Lives in {a}', {
                              a: area(p.area),
                            })}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div
            className="row wrap"
            style={{
              marginTop: '26px',
            }}
          >
            {stage === 2 && (
              <button className="btn hot" disabled={!r.chosen.length} onClick={() => invite(r)}>
                {r.chosen.length
                  ? t('Invite {n}', {
                      n: list(r.chosen.map((i) => first(P[i]))),
                    })
                  : t('Choose who to invite')}
              </button>
            )}
            {stage === 2 && canAsk(r).length < left && (
              <button className="btn pale" onClick={() => moreFor(r)}>
                {t('Ask Maha for more people')}
              </button>
            )}
            {stage === 4 && (
              <button
                className="btn"
                onClick={() =>
                  morph(() => {
                    REQS.splice(REQS.indexOf(r), 1);
                    S.brief = '';
                  })
                }
              >
                {t('Ask for more people')}
              </button>
            )}
            <button className="link" onClick={() => open('reqmore', r.id)}>
              {t('Change or cancel')}
            </button>
            <button className="link" onClick={() => open('meets')}>
              {t('Interviews')}
            </button>
          </div>
        </>
      )}
    </>
  );
};
export const Bills = () => {
  const tot = {};
  HOURS.forEach((r) => {
    const k = P[r.id].store;
    tot[k] = tot[k] || {
      h: 0,
      b: 0,
      n: 0,
      fix: 0,
    };
    tot[k].h += r.h;
    tot[k].b += r.h * r.bill;
    tot[k].n++;
    if (r.fixed) tot[k].fix++;
  });
  return (
    <>
      <div className="head">
        <div className="grow stackv">
          <h1>{t('December so far')}</h1>
          <p className="sub">
            {t('Each company in your group gets its own bill. Drafts follow the hours until the month closes.')}
          </p>
        </div>
        <button className="btn pale" onClick={() => open('bills', 'dg')}>
          {t('Earlier bills and payments')}
        </button>
      </div>
      <div
        className="two"
        style={{
          gap: '20px',
        }}
      >
        {['dana', 'burgan'].map((c, at_) => {
          const ks = stKeys.filter((k) => ST[k].co === c && tot[k]),
            /* once a store's hours are on a bill that was sent, that bill is what is owed for it. The other stores keep
               their running hours. */
            on = (k) => billedOn({ co: c, m: 'December', lines: ['hours ' + k] }, true),
            sent = [...new Set(ks.map(on).filter(Boolean))],
            open_ = ks.filter((k) => !on(k)),
            whole = sent.length === 1 && !open_.length,
            lines = [
              ...sent.flatMap((i) =>
                i.parts.map((p) => {
                  const [a, sum, b] = p.map((x) => (typeof x === 'function' ? x() : x));
                  const k = ks.find((x) => p[3]?.startsWith(`hours ${x} = `)),
                    /* a bill from a sheet can have other hours than were worked: then the page says both */
                    more =
                      k &&
                      Math.abs(storeOn(i, k).h - tot[k].h) > 0.005 &&
                      t('{h} hours worked in all', { h: num(tot[k].h) });
                  return [a, sum, [b, more, ...(whole ? [] : [i.no, t(invState(i.id))])].filter(Boolean).join(C())];
                }),
              ),
              ...open_.map((k) => [
                nm(ST[k]),
                +tot[k].b.toFixed(3),
                t('{n} people, {h} hours', { n: tot[k].n, h: num(tot[k].h) }) +
                  (tot[k].fix ? C() + t('{n} corrected', { n: tot[k].fix }) : '') +
                  (sent.length ? C() + t('Not billed yet') : ''),
              ]),
            ];
          return (
            <section key={at_} className="bill">
              <CoLogo co={c} s={56} />
              <h2>{ar() ? CO[c].legalAr : CO[c].legal}</h2>
              <p
                style={{
                  opacity: '.8',
                }}
              >
                {whole
                  ? sent[0].no + C() + t(invState(sent[0].id))
                  : !sent.length
                    ? t('Draft bill')
                    : open_.length
                      ? t('Some stores are billed, the others are not yet')
                      : t('On {n} bills', { n: sent.length })}
              </p>
              <p className="tot num">
                <Roll v={lines.reduce((a, x) => a + x[1], 0)} />
              </p>
              <div className="lines">
                {lines.map(([a, sum, b], at_) => (
                  <div key={at_}>
                    <span className="grow">
                      <b>{a}</b>
                      <br />
                      <span className="sm" style={{ opacity: '.8' }}>
                        {b}
                      </span>
                    </span>
                    <b className="num">{kwd(sum)}</b>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
};
