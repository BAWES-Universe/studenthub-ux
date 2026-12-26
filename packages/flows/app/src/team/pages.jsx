import { useEffect, useRef } from 'react';
import { css } from '../css';
import { AREAS, CO, DAYS, GROUPS, HOURS, ISSUES, P, REQS, ROLES, SKILLS, ST, UNIS, stKeys } from '../data/data';
import {
  Fig,
  JobPic,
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
  calm,
  covered,
  dt,
  draw,
  dshort,
  first,
  go,
  kwd,
  morph,
  nm,
  num,
  patText,
  span,
  t,
  toast,
  up,
} from '../ui';
import { reqCo, reqMatches, share } from '../company/pages';
import { around, setHours, word } from '../data/more';
import { Empty, open, said, Li } from '../kit';
import { FOK, PayNav, PersonLinks, flOn } from './sheets';

/* ---------- the StudentHub team: Requests, People, Hours ---------- */
export const Requests = () => {
  if (!REQS.length)
    return (
      <Empty
        egg={0}
        a={t('No open requests')}
        b={t('When a company asks for people, it lands here. You can also write one for them.')}
        x={[[t('A request for a company'), () => open('reqedit', null), 'hot']]}
      />
    );
  const r = REQS.find((x) => x.id === S.req) || REQS[0],
    ms = reqMatches(r),
    sent = r.asked || [];
  const pickP = (id) =>
    up(() => {
      r.list = r.list.includes(id) ? r.list.filter((x) => x !== id) : [...r.list, id];
    });
  const doShare = () => {
    morph(() => share(r));
    toast(
      r.mine
        ? t('Shared. {c} can choose now.', { c: r.by ? reqCo(r) : nm(GROUPS.dg) })
        : t('Shared with {c}', {
            c: reqCo(r),
          }),
      r.mine ? () => go('staffing') : null,
      t('See their side'),
    );
    if (!r.mine) {
      const ids = r.list.slice(0, r.n - r.yes.length);
      ids.forEach((id, i) =>
        setTimeout(
          () =>
            morph(() => {
              r.yes.push(id);
              r.list = r.list.filter((x) => x !== id);
              /* everyone who was shared has answered: whoever was added since can be shared or taken off */
              if (i === ids.length - 1) r.shared = false;
            }),
          2600 + i * 1100,
        ),
      );
    }
  };
  const need = REQS.filter((x) => x.yes.length < x.n).length;
  return (
    <>
      <div className="head">
        <h1 className="grow">
          {need > 1
            ? t('{n} requests still need people', {
                n: need,
              })
            : need
              ? t('One request still needs people')
              : t('Every request is filled')}
        </h1>
        <button className="btn pale" onClick={() => open('reqedit', null)}>
          <Ic n="plus" />
          {t('A request for a company')}
        </button>
      </div>
      <div className="reqs">
        <div>
          {REQS.map((x) => (
            <button
              key={x.id}
              className={'rq' + (x === r ? ' on' : '')}
              onClick={() =>
                morph({
                  req: x.id,
                })
              }
            >
              <JobPic r={x.role} co={x.co} />
              <span className="stackv">
                <b className="big">{ar() ? ROLES[x.role] : x.role}</b>
                <span className="sub sm">
                  {reqCo(x)}
                  {C()}
                  {area(x.area)}
                </span>
                <span
                  className="row"
                  style={{
                    gap: '10px',
                  }}
                >
                  <Dots n={x.n} on={x.yes.length} half={(x.asked || []).length} />
                  <span className="sm sub">
                    {x.yes.length === x.n ? t('Filled') : x.shared ? t('With the company') : t('Needs a shortlist')}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
        <div key={r.id}>
          <div
            className="row wrap"
            style={{
              marginBottom: '20px',
              gap: '20px',
            }}
          >
            <div className="grow stackv">
              <h2>
                {t('{n} people from {d}', {
                  n: r.n,
                  d: dt(r.from),
                })}
              </h2>
              <p className="sub">
                {patText(r.pat)}
                {C()}
                {span(r.pat[0][1], r.pat[0][2])}
                {C()}
                {t('{r} KWD an hour', {
                  r: kwd(r.rate),
                })}
              </p>
            </div>
            <div style={css('width:170px')}>
              <Week
                mini
                blocks={r.pat.map((p, i) => ({
                  id: i,
                  d: p[0],
                  s: p[1],
                  e: p[2],
                  co: r.co,
                  kind: '',
                }))}
                label={patText(r.pat)}
              />
            </div>
          </div>
          <div
            className="plan row wrap"
            style={{
              padding: '16px 18px',
              borderRadius: '28px',
              minHeight: '84px',
              marginBottom: '14px',
            }}
          >
            {r.list.length || r.yes.length ? (
              <>
                <div className="trayf">
                  {[...r.yes, ...r.list].slice(0, 7).map((id) => (
                    <Face key={id} p={P[id]} s="50" label={nm(P[id])} />
                  ))}
                </div>
                <p
                  className="grow"
                  style={{
                    paddingInlineStart: '16px',
                  }}
                >
                  <b>
                    {t('{n} on the shortlist', {
                      n: r.list.length,
                    })}
                  </b>
                  <br />
                  <span className="sub sm">
                    {t('{n} confirmed', {
                      n: r.yes.length,
                    })}
                  </span>
                </p>
              </>
            ) : (
              <p className="grow sub">{t('Add people below, then share them with the company.')}</p>
            )}
            {r.yes.length < r.n && (
              <button
                className="btn hot small"
                disabled={!r.list.length || r.shared || sent.length > 0}
                onClick={doShare}
              >
                {r.shared ? t('Shared') : t('Share shortlist')}
              </button>
            )}
          </div>
          <button className="link" onClick={() => open('reqmore', r.id)}>
            {t('Answers, interviews and changes')}
            <Ic n="arrow" s="18" flip />
          </button>
          <h3
            style={{
              margin: '14px 0 6px',
            }}
          >
            {t('Best matches')}
          </h3>
          {ms.slice(0, 8).map((p) => {
            const on = r.list.includes(p.id);
            return (
              <div className="cand" key={p.id}>
                <Face p={p} s="50" />
                <div>
                  <b>{nm(p)}</b>
                  <p className="sub sm">
                    {area(p.area)}
                    {C()}
                    {t('{n} shifts done, {o}% on time', {
                      n: p.done,
                      o: p.ontime,
                    })}
                  </p>
                </div>
                {r.shared && on ? (
                  <span className="state">{t('Added')}</span>
                ) : (
                  <button className={'btn small ' + (on ? '' : 'pale')} aria-pressed={on} onClick={() => pickP(p.id)}>
                    {on ? t('Added') : t('Add')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

/* one box: plain words become filters, anything left is a name */
export const WORDS = [
  ...Object.keys(SKILLS).map((k) => ['role', [k.toLowerCase(), SKILLS[k]], (p) => p.skills.includes(k), k, SKILLS[k]]),
  ...Object.keys(AREAS).map((k) => ['store', [k.toLowerCase(), AREAS[k]], (p) => p.area === k, k, AREAS[k]]),
  ...[
    ['Mornings', 'mornings?', 'صباح'],
    ['Evenings', 'evenings?', 'مساء'],
    ['Weekends', 'weekends?', 'نهاية الأسبوع'],
  ].map((k) => ['days', [k[1], k[2]], (p) => p.free.includes(k[0]), k[0], k[2]]),
  ['from', ['not verified|unverified'], (p) => !p.verified, 'ID not checked', 'الهوية غير مفحوصة'],
  ['from', ['verified', 'موثق'], (p) => p.verified, 'ID checked', 'الهوية مفحوصة'],
  ['time', ['not working|unassigned', 'غير معين'], (p) => !p.active, 'Not working now', 'لا يعمل حاليا'],
  ['time', ['working', 'يعمل'], (p) => p.active, 'Working now', 'يعمل حاليا'],
  ...Object.keys(UNIS).map((k) => ['rate', [k.toLowerCase(), UNIS[k]], (p) => p.uni === k, k, UNIS[k]]),
];
export const search = (q) => {
  let rest = ' ' + q.toLowerCase() + ' ';
  const got = [];
  WORDS.forEach((w) =>
    w[1].forEach((x) => {
      const m = new RegExp('(?:^|\\s)(' + x + ')(?=\\s|,)', 'i').exec(rest);
      if (m) {
        rest = rest.replace(m[0], ' ');
        got.push(w);
      }
    }),
  );
  const over = /(\d+)\+? shifts?/.exec(rest);
  if (over) {
    rest = rest.replace(over[0], ' ');
    got.push(['n', [], (p) => p.done >= +over[1], over[1] + '+ shifts', '+' + over[1]]);
  }
  const words = rest
    .replace(/[,،]| (in|with|and|who|is|are|free|from|في|و) /g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return {
    got,
    res: P.filter(
      (p) =>
        FOK(p) &&
        got.every((g) => g[2](p)) &&
        words.every((w) => (p.en + ' ' + p.ar + ' ' + p.code).toLowerCase().includes(w)),
    ),
  };
};
export const PersonMore = ({ p }) => {
  const free = [];
  for (let d = 0; d < 7; d++) {
    if (d > 4 ? p.free.includes('Weekends') : p.free.includes('Mornings'))
      free.push({
        id: 'a' + d,
        d,
        s: 8,
        e: 14,
      });
    if (d > 4 ? p.free.includes('Weekends') : p.free.includes('Evenings'))
      free.push({
        id: 'b' + d,
        d,
        s: d > 4 ? 14 : 16,
        e: 23,
      });
  }
  return (
    <>
      <div
        className="row"
        style={{
          gap: '18px',
          marginBottom: '20px',
        }}
      >
        <Face p={p} s="92" />
        <div className="stackv">
          <h2>{nm(p)}</h2>
          <p className="sub">{[p.code, area(p.area)].filter(Boolean).join(C())}</p>
          <p className="state">
            {p.verified ? (
              <>
                <Ic n="shield" s="19" />
                {t('ID checked')}
              </>
            ) : (
              <>
                <i className="pulse" />
                {t('ID not checked yet')}
              </>
            )}
          </p>
        </div>
      </div>
      <div className="facts">
        <div>
          <span className="sub sm">{t('Shifts')}</span>
          <b>{p.done}</b>
        </div>
        <div>
          <span className="sub sm">{t('On time')}</span>
          <b>{p.done ? p.ontime + '%' : '–'}</b>
        </div>
        <div>
          <span className="sub sm">{t('An hour')}</span>
          <b className="num">{p.rate ? kwd(p.rate) : '–'}</b>
        </div>
      </div>
      <h3
        style={{
          marginBottom: '9px',
        }}
      >
        {t('Free')}
      </h3>
      <Week
        mini
        blocks={free.map((f) => ({
          ...f,
          co: 'burgan',
          kind: '',
        }))}
        label={p.free.join(', ')}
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
      <div
        className="lines"
        style={{
          marginBottom: '20px',
        }}
      >
        <div>
          <span className="grow sub">{t('Good at')}</span>
          <b>{p.skills.map(word).join(C()) || t('Not added yet')}</b>
        </div>
        <div>
          <span className="grow sub">{t('Studies at')}</span>
          <b>{word(p.uni) || t('Not added yet')}</b>
        </div>
        <div>
          <span className="grow sub">{t('Now')}</span>
          <b>{p.active ? nm(CO[ST[p.store].co]) + C() + nm(ST[p.store]) : t('Not working now')}</b>
        </div>
      </div>
      <h3
        style={{
          marginBottom: '10px',
        }}
      >
        {t('Add to a request')}
      </h3>
      <div className="chips">
        {REQS.filter((r) => r.yes.length < r.n).map((r, at_) => {
          const on = r.list.includes(p.id) || r.yes.includes(p.id);
          return (
            <Chip
              key={at_}
              on={on}
              onClick={() => {
                if (r.yes.includes(p.id) || (r.shared && on))
                  return toast(t('That shortlist is already with the company'));
                r.list = on ? r.list.filter((x) => x !== p.id) : [...r.list, p.id];
                draw();
                if (!on)
                  toast(
                    t('{n} is on the shortlist', {
                      n: first(p),
                    }),
                    () =>
                      go('requests', {
                        req: r.id,
                      }),
                    t('Open'),
                  );
              }}
            >
              {ar() ? ROLES[r.role] : r.role}
              {C()}
              {reqCo(r)}
            </Chip>
          );
        })}
      </div>
      <PersonLinks p={p} />
    </>
  );
};
export const People = () => {
  const { got, res } = search(S.q),
    sel = Math.min(S.sel, res.length - 1),
    p = res[sel],
    wide = innerWidth > 1180;
  const key = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      up({
        sel: Math.max(0, Math.min(res.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))),
      });
      const el = document.querySelector('.pr.on');
      el &&
        el.scrollIntoView({
          block: 'nearest',
        });
    }
    if (e.key === 'Enter' && p && !wide)
      morph({
        pane: 'p',
      });
  };
  const tips = ar()
    ? ['كاشير السالمية مساء', 'مبيعات نهاية الأسبوع', 'غير معين موثق']
    : ['cashier in Salmiya evenings', 'sales weekends 40 shifts', 'verified not working'];
  return (
    <>
      <h1 className="vh">{t('People')}</h1>
      <div className="ppl">
        <div>
          <label className="find">
            <Ic n="search" s="24" />
            <input
              id="q"
              placeholder={t('Try “cashier in Salmiya evenings”')}
              aria-label={t('Search people')}
              value={S.q}
              onChange={(e) =>
                up({
                  q: e.target.value,
                  sel: 0,
                  more: 40,
                })
              }
              onKeyDown={key}
              autoComplete="off"
            />
            {S.q && (
              <button
                aria-label={t('Clear')}
                className="round"
                onClick={() => {
                  up({
                    q: '',
                    sel: 0,
                  });
                  document.getElementById('q').focus();
                }}
              >
                <Ic n="x" />
              </button>
            )}
          </label>
          <div
            className="row wrap understood"
            style={{
              margin: '16px 0 12px',
              minHeight: '44px',
              gap: '8px',
            }}
          >
            <b
              style={{
                marginInlineEnd: '6px',
              }}
            >
              {t(res.length === 1 ? '1 person' : '{n} people', {
                n: res.length,
              })}
            </b>
            {got.length
              ? got.map((g, at_) => (
                  <mark key={at_} className={'m-' + g[0]}>
                    {ar() ? g[4] : g[3]}
                  </mark>
                ))
              : tips.map((x, at_) => (
                  <Chip
                    key={at_}
                    onClick={() =>
                      up({
                        q: x,
                        sel: 0,
                      })
                    }
                  >
                    {x}
                  </Chip>
                ))}
            <span
              className="push row"
              style={{
                gap: '8px',
              }}
            >
              <Chip
                on={S.fullt}
                onClick={() =>
                  up({
                    fullt: !S.fullt,
                    sel: 0,
                  })
                }
              >
                {t('Full time')}
              </Chip>
              <Chip on={flOn() > 0} onClick={() => open('filters')}>
                {flOn()
                  ? t('{n} filters', {
                      n: flOn(),
                    })
                  : t('Filters')}
              </Chip>
              <Chip onClick={() => open('addperson')}>{t('Add a person')}</Chip>
            </span>
          </div>
          <div id="plist">
            {res.slice(0, S.more).map((x, i) => (
              <button
                key={x.id}
                className={'pr' + (i === sel && wide ? ' on' : '')}
                onClick={() =>
                  wide
                    ? up({
                        sel: i,
                      })
                    : morph({
                        sel: i,
                        pane: 'p',
                      })
                }
              >
                <Face p={x} s="44" />
                <span>
                  <b>{nm(x)}</b>
                  <br />
                  <span className="sub sm">{area(x.area)}</span>
                </span>
                <span className="c2 sub">{x.skills.map((s) => word(s)).join(ar() ? '، ' : ', ')}</span>
                <span className="c3 sub">{x.active ? nm(ST[x.store]) : t('Not working now')}</span>
                <span className="end num">
                  {x.done ? (
                    <>
                      {x.ontime}%<br />
                      <span className="sub sm">{t('on time')}</span>
                    </>
                  ) : (
                    <span className="sub sm">{t('Just joined')}</span>
                  )}
                </span>
              </button>
            ))}
            {!res.length && (
              <div className="win">
                <h2>{t('Nobody matches all of that')}</h2>
                <p className="sub">{t('Take one word out and try again.')}</p>
              </div>
            )}
            {res.length > S.more && (
              <button
                className="btn pale"
                style={{
                  marginTop: '14px',
                }}
                onClick={() =>
                  up({
                    more: S.more + 60,
                  })
                }
              >
                {t('Show more')}
              </button>
            )}
          </div>
        </div>
        {p && wide && (
          <div
            className="sticky"
            key={p.id}
            style={{
              paddingTop: '8px',
            }}
          >
            <PersonMore p={p} />
          </div>
        )}
      </div>
      {S.pane === 'p' && p && !wide && (
        <Pane
          title={nm(p)}
          close={() =>
            morph({
              pane: false,
            })
          }
        >
          <PersonMore p={p} />
        </Pane>
      )}
    </>
  );
};

/* ---------- month end: 225 dots, one per assignment ---------- */
export const KS = {
  salmiya: 'light-dark(#34427f,#aab5ec)',
  avenues: 'light-dark(#4354a5,#8391d8)',
  sharq: 'light-dark(#8a97d4,#5b6bbf)',
  city: 'light-dark(#2583ab,#a9dbf0)',
  shuwaikh: 'light-dark(#7ac2e4,#4c9fc6)',
};
export const ORDER = stKeys.flatMap((k) => HOURS.filter((r) => P[r.id].store === k));
export const openIssues = () => ISSUES.filter((x) => !x.fixed);
/* everything someone has to answer before the month can go to finance: questions about a row, and rows nobody could read */
export const toCheck = () => openIssues().length + (S.unread?.length || 0);
export const load = () => {
  up({
    sheet: 'reading',
  });
  setTimeout(
    () =>
      up({
        sheet: 'ready',
      }),
    calm.matches ? 0 : 2100,
  );
};
const putBack = (to, was) => {
  Object.keys(to).forEach((k) => delete to[k]);
  Object.assign(to, was);
};
/* a row and the question about it change together, and come back together */
const kept = (ids) => {
  const all = ids.flatMap((id) => [HOURS[id], ...ISSUES.filter((x) => x.row === id)]).map((x) => [x, { ...x }]),
    list = [...ISSUES],
    rows = S.unread;
  return () => {
    all.forEach(([x, was]) => putBack(x, was));
    /* questions that came with this change go with it; those about other rows stay */
    ISSUES.splice(0, ISSUES.length, ...ISSUES.filter((x) => list.includes(x) || !ids.includes(x.row)));
    S.unread = rows;
    S.prepared = false;
  };
};
export const settle = (x, h, extra, msg) => {
  const undo = kept([x.row]);
  morph(() => {
    x.fixed = true;
    /* high hours that someone confirms are the hours, so nothing else about them is open */
    if (x.kind === 'high' && h === x.sheet) answers(x.row);
    Object.assign(HOURS[x.row], extra);
    setHours(x.row, h);
  });
  said(msg, undo);
};
/* more than this in a month cannot be right: 7 hours a day, 6 days a week */
const TOO_MANY = 180;
/* hours are given: that answers every question about the hours. Who it is and which rate are still open. */
const answers = (id) =>
  ISSUES.filter((x) => x.row === id && /high|zero|dup/.test(x.kind)).forEach((x) => (x.fixed = true));
/* rows that could not be used: [cells, why, the people they speak of]. They wait until those people have hours again, or
   someone says why they can be left out. */
const waiting = (rows) => {
  const text = (x) => x[0].join('\t') + x[1];
  S.unread = [...(S.unread || []).filter((x) => !rows.some((r) => text(r) === text(x))), ...rows];
  if (rows.length) S.prepared = false;
};
const answered = (id) =>
  (S.unread = (S.unread || []).flatMap(([c, why, who]) =>
    !who.includes(id) ? [[c, why, who]] : who.length > 1 ? [[c, why, who.filter((x) => x !== id)]] : [],
  ));
/* someone typed or pasted hours. Too many are not taken: the row keeps what it had until a person has looked, and the
   month cannot go to finance before that. Says whether they were taken. */
const typed = (id, h) => {
  const r = HOURS[id],
    taken = h <= TOO_MANY || h === r.h;
  S.prepared = false;
  answered(id);
  if (taken) {
    setHours(id, h);
    answers(id);
  } else {
    const open_ = openIssues().find((x) => x.row === id && x.kind === 'high');
    if (open_) open_.sheet = h;
    else ISSUES.unshift({ row: id, kind: 'high', sheet: h, typed: true });
  }
  return taken;
};
export const Fix = ({ x }) => {
  const el = useRef();
  const r = HOURS[x.row],
    p = P[x.row],
    n = first(p);
  /* what the row has now, so an answer never takes back hours someone approved while the question was open */
  let title, vs, acts;
  if (x.kind === 'high') {
    title = t("{n}'s hours look too high", {
      n,
    });
    vs = [
      [x.typed ? t('New hours') : t('Sheet'), x.sheet],
      [x.typed ? t('Hours now') : t('Clock-in log'), r.h],
    ];
    acts = [
      [x.typed ? t('Leave it at {h} hours', { h: num(r.h) }) : t('Use the log, {h} hours', { h: num(r.h) }), r.h],
      [
        t('Keep {h} hours', {
          h: num(x.sheet),
        }),
        x.sheet,
      ],
    ];
  }
  if (x.kind === 'dup') {
    title = t('{n} is on the sheet twice', {
      n,
    });
    vs = [
      [t('Row 1'), r.h],
      [t('Row 2'), x.b],
    ];
    acts = [
      [
        t('Add them, {h} hours', {
          h: num(r.h + x.b),
        }),
        r.h + x.b,
      ],
      [t('Use the first row only'), r.h],
    ];
  }
  if (x.kind === 'zero') {
    title = t('{n} has no hours on the sheet', {
      n,
    });
    vs = [
      [t('Sheet'), '–'],
      [t('Clock-in log'), r.h],
    ];
    acts = [
      [
        t('Use the log, {h} hours', {
          h: num(r.h),
        }),
        r.h,
      ],
      [t('Leave at zero'), 0],
    ];
  }
  if (x.kind === 'rate') {
    title = t("{n}'s rate changed on 15 December", {
      n,
    });
    const [before, after] = around(x.row, 15);
    vs = [
      [t('Until 14 Dec, {h} hours', { h: num(before) }), kwd(x.old)],
      [t('From 15 Dec, {h} hours', { h: num(after) }), kwd(x.now)],
    ];
    acts = [
      [
        t('Pay each day at its own rate, {k} KWD', { k: kwd(before * x.old + after * x.now) }),
        r.h,
        { paySplit: [x.old, x.now, 15] },
      ],
      [t('Old rate all month, {k} KWD', { k: kwd(r.h * x.old) }), r.h],
    ];
  }
  if (x.kind === 'name') {
    title = t('Is this the same person?');
    vs = [
      [t('Sheet'), ar() ? x.sheetAr : x.sheet],
      ['StudentHub', nm(p)],
    ];
    acts = [
      [t('Yes, match them'), r.h],
      [t('No, leave this row out'), 0],
    ];
  }
  const doIt = (i) =>
    settle(
      x,
      acts[i][1],
      acts[i][2],
      t('{n}: {h} hours', {
        n: nm(p),
        h: num(acts[i][1]),
      }),
    );
  useEffect(() => {
    const k = (e) => {
      /* only for the question in front of someone: not from another control or a panel over it, not when it is scrolled
         away, and one press is one answer */
      const at = e.target === document.body || el.current.contains(e.target),
        y = el.current.querySelector('h2').getBoundingClientRect();
      if (!at || covered() || y.bottom < 0 || y.top > innerHeight) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '1') doIt(0);
      if (e.key === '2') doIt(1);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
  return (
    <section className="fix" ref={el}>
      <div className="row">
        <Face p={p} s="60" />
        <div>
          <b>{nm(p)}</b>
          <p
            style={{
              opacity: '.7',
            }}
            className="sm"
          >
            {nm(CO[ST[p.store].co])}
            {C()}
            {nm(ST[p.store])}
          </p>
        </div>
      </div>
      <h2
        style={{
          animationDelay: '40ms',
        }}
      >
        {title}
      </h2>
      <div
        className="vs"
        style={{
          animationDelay: '80ms',
        }}
      >
        {vs.map((v, at_) => (
          <div key={at_}>
            <span
              className="sm"
              style={{
                opacity: '.75',
              }}
            >
              {v[0]}
            </span>
            <b className="num" style={css(x.kind === 'name' ? 'font-size:22px;line-height:1.25' : '')}>
              {typeof v[1] === 'number' ? num(v[1]) : v[1]}
            </b>
          </div>
        ))}
      </div>
      <div
        className="acts"
        style={{
          animationDelay: '120ms',
        }}
      >
        {acts.map((a, i) => (
          <button key={i} onClick={() => doIt(i)}>
            {a[0]}
            <kbd className="only-l">{i + 1}</kbd>
          </button>
        ))}
      </div>
    </section>
  );
};
/* Hours are a plain number a month can hold, or they are not hours: 46.5, never 46,5 or 46x read as 46 */
const hoursIn = (x) => (/^\d+(\.\d+)?$/.test(String(x).trim()) && +x <= 744 ? +x : NaN);
/* A copied sheet has tabs between its cells, so a comma there is part of a cell. Only a line without tabs or semicolons is
   split at commas, and then two numbers side by side could be one with a decimal comma: that is asked, not guessed. */
const cellsOf = (line) => {
  const mark = ['\t', ';', ','].find((x) => line.includes(x)),
    c = line.split(mark).map((x) => x.trim());
  return [c, mark === ',' && c.some((x, i) => /^\d+$/.test(x) && /^\d/.test(c[i + 1] || ''))];
};
/* everyone a row could mean: by ID when it has one, and then a name on the same row must be theirs too */
const whoHas = (has) => {
  const ids = P.filter((p) => has(p.code)),
    names = P.filter((p) => has(p.en) || has(p.ar));
  return ids.length ? [...ids, ...names.filter((p) => p.en !== ids[0].en)] : names;
};
const whoIs = (cells) => whoHas((x) => cells.some((c) => c.toLowerCase() === x.toLowerCase()));
/* everyone a row speaks of anywhere in its text. Too loose to change hours by, but enough to say a person comes up twice. */
const words = (x) =>
  ` ${x
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')
    .trim()} `;
const speaksOf = (cells) => {
  const text = words(cells.join(' '));
  return whoHas((x) => text.includes(words(x)));
};
/* an ID on the row that belongs to nobody it speaks of */
const strange = (cells, all) =>
  (cells.join(' ').match(/\bc-\d+\b/gi) || []).some((x) => !all.some((p) => p.code.toLowerCase() === x.toLowerCase()));
/* The names of columns, and nothing else on the row. A row that is not blank and not this is somebody's hours until a person
   says otherwise, so a heading written some other way is asked about rather than a worker lost. */
const HEADS = new Set(
  (
    'name names full first last employee worker staff student person candidate id ids code no number hours hour hrs total ' +
    'of per an a worked days day date month week shift shifts store shop branch company brand location role job position note notes ' +
    'comment comments remarks rate pay amount kwd ' +
    'الاسم اسم الأسماء الكامل الموظف الموظفة العامل الطالب الشخص الرقم رقم الرمز الكود المعرف الهوية الساعات ساعات الساعة ' +
    'عدد مجموع إجمالي الإجمالي العمل الأيام اليوم التاريخ الشهر الأسبوع الدوام المحل المتجر الفرع الشركة الموقع الوظيفة الدور ' +
    'ملاحظة ملاحظات الملاحظات الأجر المبلغ'
  ).split(' '),
);
const wordsIn = (x) => x.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
const heading = (cells) => wordsIn(cells.join(' ')).every((x) => HEADS.has(x));
/* the one column that says it has the hours of the month. A rate an hour is not it, and neither are hours a day. */
const HOURS_IN = /^(hours?|hrs|الساعات|ساعات|الساعة)$/,
  WITH_HOURS = /^(total|worked|number|no|of|month|عدد|مجموع|إجمالي|الإجمالي|العمل|الشهر)$/;
const hoursAt = (cells) => {
  const at = cells.flatMap((x, i) => {
    const w = wordsIn(x);
    return w.some((y) => HOURS_IN.test(y)) && w.every((y) => HOURS_IN.test(y) || WITH_HOURS.test(y)) ? [i] : [];
  });
  return at.length === 1 ? at[0] : -1;
};
const filled = (cells) => cells.filter(Boolean).length;
/* Which cell of a row has its hours. Under headings, the one below "Hours" and no other, if the row has as many cells.
   Without them, the last one, and only when every other cell is that person's own ID or name: with anything else beside it
   ("Unavailable", a blank, another number) the last one could just as well be a rate. */
const hoursCell = (c, p, head) => {
  if (head) {
    const at = hoursAt(head);
    return c.length < head.length || c.slice(head.length).some(Boolean) ? -1 : at;
  }
  const last = c.length - 1;
  return p && c.slice(0, last).every((x) => [p.code, p.en, p.ar].some((y) => y.toLowerCase() === x.toLowerCase()))
    ? last
    : -1;
};
export const pasteRows = (text) => {
  /* first who each row is about, then how often, and only then the hours: a second row counts even when it cannot be read
     or has no hours at all. Only blank lines and headings are passed over; every other row changes hours or is asked about. */
  let head = null;
  const rows = text
      .split(/\r\n?|\n/)
      .map((l) => cellsOf(l))
      .flatMap(([c, unsure]) => {
        const who = whoIs(c),
          all = speaksOf(c);
        /* a row of words over the others names their columns, also when they are words we do not know */
        if (!all.length && filled(c) > 1 && !c.some((x) => /^[\p{N}\p{P}\s]+$/u.test(x))) head = c;
        if (!all.length && heading(c)) return [];
        const at = hoursCell(c, who[0], head);
        return [{ c, at, h: unsure || at < 0 ? NaN : hoursIn(c[at] || ''), unsure, who, all }];
      }),
    odd = [],
    once = [];
  /* a few words copied from somewhere else are not a list of hours */
  if (!rows.some(({ c, all }) => all.length || c.length > 1 || /\d/.test(c[0])))
    return toast(t('No StudentHub names or IDs in that paste. Copy the name and hours columns together.'));
  rows.forEach(({ c, at, h, unsure, who, all }) => {
    const id = who[0]?.id,
      no = (why) => odd.push([c, why, all.map((p) => p.id)]);
    if (!all.length || (id !== undefined && !HOURS[id])) return no('Nobody here has this name or ID');
    /* everything on the row that says who it is about has to agree, also inside a longer text */
    if (all.length > 1) return no('This fits more than one person');
    if (strange(c, all)) return no('One of the IDs on this row is nobody here');
    if (rows.filter((r) => r.all.some((p) => all.includes(p))).length > 1) return no('Listed more than once');
    if (c.length < 2 || (at >= 0 ? !c[at] : !c.some((x) => /\p{N}/u.test(x) && x !== who[0]?.code)))
      return no('There are no hours on this row');
    if (!who.length) return no('The name or ID is not in a column of its own');
    if (at < 0 && !unsure) return no('It is not clear which number is the hours. Paste only the name and hours.');
    if (!(h >= 0)) return no('These hours cannot be read. Write them like 46.5');
    once.push([id, h]);
  });
  const undo = kept(once.map(([id]) => id));
  const taken = once.filter(([id, h]) => typed(id, h)).length,
    held = once.length - taken;
  waiting(odd);
  if (once.length && S.sheet === 'none') S.sheet = 'ready';
  draw();
  if (!once.length) return toast(t('Nothing was changed. See which rows need a look.'));
  said(
    [
      taken === 1 ? t('1 row updated from your paste') : taken && t('{n} rows updated from your paste', { n: taken }),
      held > 0 && t('Too many hours, to check first: {n}', { n: held }),
    ]
      .filter(Boolean)
      .join('. '),
    undo,
  );
};
/* rows that were left alone, and why, until someone has seen to them */
const Unread = () =>
  S.unread?.length > 0 && (
    <section style={{ marginBottom: '28px' }}>
      <h2>
        {S.unread.length === 1 ? t('1 row was not changed') : t('{n} rows were not changed', { n: S.unread.length })}
      </h2>
      <div className="lines" style={{ margin: '8px 0 14px' }}>
        {S.unread.map(([c, why], i) => (
          <Li key={i} a={<bdi>{c.join(' · ')}</bdi>} b={t(why)} />
        ))}
      </div>
      <p className="sub" style={{ marginBottom: '14px' }}>
        {t('Type or paste the right hours, or say why they can be left out.')}
      </p>
      <button className="btn pale" onClick={() => open('leftout')}>
        {t('Leave them out')}
      </button>
    </section>
  );
export const Hours = () => {
  const iss = openIssues(),
    cur = iss[0],
    ready = S.sheet !== 'none',
    bad = new Set(iss.map((x) => x.row)),
    tot = {};
  useEffect(() => {
    const f = (e) => {
      if (covered()) return;
      if (/INPUT|TEXTAREA/.test(e.target.tagName) && !/[\n\t]/.test(e.clipboardData.getData('text'))) return;
      e.preventDefault();
      pasteRows(e.clipboardData.getData('text'));
    };
    addEventListener('paste', f);
    return () => removeEventListener('paste', f);
  }, []);
  HOURS.forEach((r) => {
    const k = P[r.id].store;
    tot[k] = tot[k] || {
      h: 0,
      p: 0,
      n: 0,
    };
    tot[k].h += r.h;
    tot[k].p += r.h * r.pay;
    tot[k].n++;
  });
  /* a store that opened this month has nobody to pay yet */
  const paid = stKeys.filter((k) => tot[k]);
  const rows = HOURS.filter(
    (r) =>
      (!S.rowsStore || P[r.id].store === S.rowsStore) &&
      (!S.rowsQ || (P[r.id].en + P[r.id].ar + P[r.id].code).toLowerCase().includes(S.rowsQ.toLowerCase())),
  );
  const set = (r, box) => {
    const v = box.value;
    /* leaving the box as it was is not a change, also when it shows fewer decimals than the sheet has */
    const edited = box.dataset.edited,
      asked = S.unread?.some((x) => x[2].includes(r.id)),
      same = String(v).trim() === String(num(r.h));
    delete box.dataset.edited;
    if (same && !(edited && asked)) return;
    const h = same ? r.h : hoursIn(v);
    if (h === r.h && !asked) return draw();
    const undo = kept([r.id]);
    if (!(h >= 0)) {
      /* the box goes back to what the row has, and what was typed waits with the other rows */
      box.value = num(r.h);
      waiting([
        [
          [P[r.id].code, nm(P[r.id]), String(v).trim() || '–'],
          String(v).trim() ? 'These hours cannot be read. Write them like 46.5' : 'There are no hours on this row',
          [r.id],
        ],
      ]);
      draw();
      return said(t('{n} stays at {h} hours. See which rows need a look.', { n: nm(P[r.id]), h: num(r.h) }), undo);
    }
    const taken = typed(r.id, h);
    if (!taken) box.value = num(r.h);
    draw();
    said(
      taken
        ? t('{n}: {h} hours', { n: nm(P[r.id]), h: num(h) })
        : t('{h} hours is too many for a month. Check it at the top.', { h: num(h) }),
      undo,
    );
  };
  const title = !ready
    ? t('225 people to pay for December')
    : S.sheet === 'reading'
      ? t('Matching people')
      : toCheck()
        ? t('{a} matched, {b} to check', {
            a: 225 - bad.size,
            b: toCheck(),
          })
        : S.prepared
          ? t('December is ready for finance')
          : t('All 225 are right');
  return (
    <>
      <PayNav />
      <div className="head">
        <h1 className="grow">{title}</h1>
      </div>
      <Unread />
      <div className="hz">
        <div>
          {/* a picture of everyone, not 225 tiny buttons: the ones that need you are asked about beside it, everyone is in the list below */}
          <div className={'field' + (S.sheet === 'ready' ? ' still' : '')} role="img" aria-label={title}>
            {ORDER.map((r, i) => (
              <span
                key={r.id}
                style={{ '--i': i, '--k': KS[P[r.id].store] }}
                className={
                  !ready ? '' : bad.has(r.id) ? (cur && cur.row === r.id && S.sheet === 'ready' ? 'cur' : 'bad') : 'ok'
                }
                title={nm(P[r.id]) + (ready ? ', ' + num(r.h) : '')}
              >
                <Fig k={ready && !bad.has(r.id) ? 'on' : ''} />
              </span>
            ))}
          </div>
          <div className="sumr">
            {paid.map((k, at_) => (
              <button
                key={at_}
                style={{
                  '--k': KS[k],
                }}
                onClick={() => {
                  up({
                    rowsStore: k,
                    rowsQ: '',
                  });
                  document.getElementById('rows') &&
                    document.getElementById('rows').scrollIntoView({
                      behavior: 'smooth',
                    });
                }}
              >
                <span className="sm sub">{nm(ST[k])}</span>
                <b>{ready ? kwd(tot[k].p) : '–'}</b>
                <span className="sm sub">
                  {ready
                    ? t('{n} people, {h} hours', {
                        n: tot[k].n,
                        h: num(tot[k].h),
                      })
                    : t('{n} people', {
                        n: tot[k].n,
                      })}
                </span>
              </button>
            ))}
          </div>
        </div>
        {!ready ? (
          <section className="drop">
            <svg className="sheet" viewBox="0 0 300 250" aria-hidden="true">
              <rect x="10" y="0" width="270" height="240" rx="14" fill="#fff" />
              <rect x="10" y="0" width="270" height="34" rx="0" fill="#7ac2e4" />
              {[0, 1, 2, 3, 4, 5].map((i, at_) => (
                <g key={at_} transform={`translate(26 ${50 + i * 31})`}>
                  <rect width={[84, 66, 92, 74, 58, 88][i]} height="11" rx="5.500" fill="#231f20" opacity=".8" />
                  <rect x="120" width="44" height="11" rx="5.500" fill="#231f20" opacity=".25" />
                  <rect x="196" width="36" height="11" rx="5.500" fill={i === 2 ? '#f2994a' : '#4354a5'} />
                </g>
              ))}
            </svg>
            <h2
              style={{
                fontSize: '30px',
              }}
            >
              {t('Bring your Excel sheet')}
            </h2>
            <p>
              {t('Copy the names and hours from the attendance file and paste them here. Everyone is matched for you.')}
            </p>
            <button className="btn hot" onClick={load}>
              {t('Load the December sample')}
            </button>
          </section>
        ) : cur && S.sheet === 'ready' ? (
          <Fix x={cur} key={cur.row + cur.kind} />
        ) : S.sheet === 'reading' ? (
          <section
            className="fix"
            style={{
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <i
              className="pulse"
              style={{
                width: '34px',
                height: '34px',
              }}
            />
          </section>
        ) : S.unread?.length > 0 ? (
          <section className="fix">
            <h2>{t('Some rows still need an answer')}</h2>
            <p>{t('They are at the top of this page. Finance gets the month after that.')}</p>
          </section>
        ) : (
          <section
            className="fix"
            style={{
              background: 'var(--okbg)',
            }}
          >
            <h2
              style={{
                fontSize: '34px',
              }}
            >
              {S.prepared ? t('Sent to finance') : t('Nothing left to check')}
            </h2>
            <p
              className="disp num"
              style={{
                fontSize: 'clamp(44px,5vw,64px)',
              }}
            >
              <Roll v={Object.values(tot).reduce((a, x) => a + x.p, 0)} />
            </p>
            <p>
              {S.prepared
                ? t('Finance checks it and makes the bank file. Nobody has been paid yet.')
                : t('KWD in pay, for 225 people in 5 stores')}
            </p>
            {S.leftOut?.map(([n, why], i) => (
              <p key={i} className="sm">
                {n === 1 ? t('1 row left out') : t('{n} rows left out', { n })}: <bdi>{why}</bdi>
              </p>
            ))}
            <div
              style={{
                marginTop: 'auto',
              }}
            >
              {S.prepared ? (
                <button className="btn pale" onClick={() => go('payout')}>
                  {t('Go on to pay people')}
                </button>
              ) : (
                <button
                  className="btn hot"
                  onClick={() => {
                    morph({
                      prepared: true,
                    });
                    toast(
                      t('Sent to finance'),
                      () =>
                        morph({
                          prepared: false,
                        }),
                      t('Undo'),
                    );
                  }}
                >
                  {t('Send to finance')}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
      {S.sheet === 'ready' && (
        <section
          id="rows"
          style={{
            marginTop: '56px',
            scrollMarginTop: '90px',
          }}
        >
          <div
            className="row wrap"
            style={{
              marginBottom: '16px',
            }}
          >
            <h2 className="grow full">{t('Every row')}</h2>
            <label
              className="find"
              style={{
                minHeight: '48px',
                width: 'min(320px,100%)',
              }}
            >
              <Ic n="search" />
              <input
                id="rowsq"
                style={{
                  height: '48px',
                  fontSize: '16px',
                }}
                placeholder={t('Name or ID')}
                aria-label={t('Name or ID')}
                value={S.rowsQ}
                onChange={(e) =>
                  up({
                    rowsQ: e.target.value,
                  })
                }
              />
            </label>
          </div>
          <div
            className="chips"
            style={{
              marginBottom: '14px',
            }}
          >
            <Chip
              on={!S.rowsStore}
              onClick={() =>
                up({
                  rowsStore: '',
                })
              }
            >
              {t('All stores')}
            </Chip>
            {paid.map((k, at_) => (
              <Chip
                key={at_}
                on={S.rowsStore === k}
                onClick={() =>
                  up({
                    rowsStore: k,
                  })
                }
              >
                {nm(ST[k])}
              </Chip>
            ))}
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('Name')}</th>
                <th className="o">{t('Store')}</th>
                <th className="r">{t('Hours')}</th>
                <th className="r o">{t('Rate')}</th>
                <th className="r">{t('Pay')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, S.more).map((r) => (
                <tr key={r.id} className={r.fixed ? 'ch' : ''}>
                  <td>
                    <span className="row">
                      <Face p={P[r.id]} s="34" />
                      {nm(P[r.id])}
                    </span>
                  </td>
                  <td className="o sub">{nm(ST[P[r.id].store])}</td>
                  <td className="r">
                    <input
                      inputMode="decimal"
                      aria-label={t('Hours') + ' ' + nm(P[r.id])}
                      key={r.h}
                      defaultValue={num(r.h)}
                      onInput={(e) => (e.target.dataset.edited = '1')}
                      onBlur={(e) => set(r, e.target)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                          e.preventDefault();
                          const all = [...document.querySelectorAll('.tbl input')],
                            n = all[all.indexOf(e.target) + (e.key === 'ArrowUp' ? -1 : 1)];
                          n ? (n.focus(), n.select()) : e.target.blur();
                        }
                      }}
                    />
                  </td>
                  <td className="r o sub">{kwd(r.pay)}</td>
                  <td className="r">
                    <b>{kwd(r.h * r.pay)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > S.more && (
            <button
              className="btn pale"
              style={{
                marginTop: '16px',
              }}
              onClick={() =>
                up({
                  more: S.more + 80,
                })
              }
            >
              {t('Show more')}
            </button>
          )}
        </section>
      )}
    </>
  );
};
