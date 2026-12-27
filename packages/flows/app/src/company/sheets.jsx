import { Fragment } from 'react';
import { css } from '../css';
import { BOARD, CO, GROUPS, HOURS, NEWCO, P, ST, TODAY, stKeys } from '../data/data';
import {
  CoLogo,
  Cover,
  C,
  Dots,
  Face,
  Ic,
  S,
  ar,
  area,
  ctx,
  day,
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
import { CANS, CORE, INV, MGR, byDay, cameIn, opts, toCheck, word } from '../data/more';
import { dayName } from '../worker/pages';
import { MEET, dec } from '../worker/sheets';
import { amount, plain, readSheet, same } from '../sheet';
import { EX, aStore, isGap, mine } from './pages';

/* ---------- the company: approving hours, people, stores, managers, contracts, bills ---------- */
BOARD.filter((b) => b.d < TODAY && b.p !== null).forEach((b, i) => {
  b.status = 'ok';
  b.in = b.s + (i % 7 === 3 ? 0.25 : 0);
  b.out = b.e - (i % 11 === 6 ? 1.25 : 0);
  b.odd = b.in !== b.s || b.out !== b.e;
});
export const inScope = (b) => !S.scope || b.st === S.scope;
export const toApprove = (d) =>
  BOARD.filter((b) => b.d === d && b.d < TODAY && b.p !== null && inScope(b) && !S.ok[b.id]);
export const approveAll = (d) => {
  const xs = toApprove(d).filter((b) => !b.odd),
    o = S.ok,
    n = {
      ...S.ok,
    };
  xs.forEach((b) => (n[b.id] = 'yes'));
  doit(
    () => {
      S.ok = n;
    },
    () => {
      S.ok = o;
    },
    t('{n} shifts approved', {
      n: xs.length,
    }),
  );
};
export const Approve = () => {
  if (S.day >= TODAY) return null;
  const xs = toApprove(S.day),
    odd = xs.filter((b) => b.odd),
    fine = xs.length - odd.length;
  return (
    <section className="ask1 apr">
      <div className="grow">
        <h2>
          {xs.length
            ? t('{n} shifts to approve', {
                n: xs.length,
              })
            : t('All hours are approved')}
        </h2>
        <p className="sub">
          {odd.length
            ? t('{n} did not match the plan. Open each one to decide.', {
                n: odd.length,
              })
            : xs.length
              ? t('Everyone worked as planned.')
              : t('They count towards pay and your bill.')}
        </p>
      </div>
      {fine > 0 && (
        <button className="btn hot" onClick={() => approveAll(S.day)}>
          {t('Approve the {n} that match', {
            n: fine,
          })}
        </button>
      )}
      {odd.length > 0 && (
        <button
          className="btn pale"
          onClick={() =>
            morph({
              gap: odd[0].id,
            })
          }
        >
          {t('Look at the others')}
        </button>
      )}
    </section>
  );
};
export const LogBody = ({ b }) => {
  const p = P[b.p],
    s = S.ok[b.id],
    nxt = toApprove(b.d).find((x) => x.odd && x.id !== b.id),
    end = (v) => {
      const o = S.ok[b.id];
      doit(
        () => {
          S.ok = {
            ...S.ok,
            [b.id]: v,
          };
          if (nxt && b.odd) S.gap = nxt.id;
        },
        () => {
          S.ok = {
            ...S.ok,
            [b.id]: o,
          };
        },
        v === 'yes'
          ? t('Approved')
          : t('Sent back to {n}', {
              n: first(p),
            }),
      );
    };
  return (
    <>
      <H a={nm(p)} b={nm(ST[b.st]) + C() + day(b.d)} pic={<Face p={p} s="64" />} />
      <Facts
        x={[
          [t('Planned'), span(b.s, b.e)],
          [t('Clocked'), span(b.in, b.out)],
          [t('Hours'), num(b.out - b.in)],
        ]}
      />
      {s ? (
        <p className="state">
          <Ic n={s === 'yes' ? 'check' : 'undo'} />
          {s === 'yes' ? t('Approved') : t('Sent back')}
        </p>
      ) : (
        <>
          {b.odd && (
            <p className="state">
              <i className="pulse" />
              {b.in > b.s
                ? t('Came {n} min late', {
                    n: (b.in - b.s) * 60,
                  })
                : t('Left {n} min early', {
                    n: Math.round((b.e - b.out) * 60),
                  })}
            </p>
          )}
          <Go
            x={[
              [
                t('Approve {n} hours', {
                  n: num(b.out - b.in),
                }),
                () => end('yes'),
                'hot',
              ],
              [t('Send back'), () => open('sendback', b.id)],
            ]}
          />
        </>
      )}
      <Sec>
        <Li
          a={t('Rate this shift')}
          b={
            val('rate' + b.id, 'How was it?')
              ? t('{a} of {b}', {
                  a: val('rate' + b.id, 'How was it?'),
                  b: 5,
                })
              : t('Optional, it helps the next match')
          }
          f={() => open('rate', b.id)}
        />
        <Li a={t('Open their page')} f={() => open('worker', p.id)} />
      </Sec>
    </>
  );
};
SHEETS.sendback = ({ a: id }) => {
  const b = BOARD.find((x) => x.id === id);
  return (
    <>
      <H
        a={t('What should {n} know?', {
          n: first(P[b.p]),
        })}
        b={t('They can answer, and StudentHub decides if you disagree.')}
      />
      <Form
        id={'sb' + id}
        save={t('Send back')}
        done={t('Sent back to {n}', {
          n: first(P[b.p]),
        })}
        fields={[
          ['Reason', 'Different hours', ['Different hours', 'Did not come', 'Wrong store', 'Something else']],
          ['Say more', '', 'area', 'must'],
        ]}
        then={() => {
          S.ok = {
            ...S.ok,
            [id]: 'back',
          };
        }}
      />
    </>
  );
};
SHEETS.rate = ({ a: id }) => (
  <>
    <H a={t('Rate this shift')} />
    <Form
      id={'rate' + id}
      fields={[
        ['How was it?', 0, 'dots'],
        ['A note, only managers see it', '', 'area'],
      ]}
    />
  </>
);

/* one worker, as a company sees them */
export const storeOf = (p) => S.ok['mv' + p.id] || p.store;
SHEETS.worker = ({ a: id }) => {
  const p = P[id],
    st = storeOf(p),
    hrs = HOURS[id].h;
  return (
    <>
      <H a={nm(p)} b={nm(CO[ST[st].co]) + C() + nm(ST[st])} pic={<Face p={p} s="84" />} />
      <Facts
        x={[
          [t('Shifts'), p.done],
          [t('On time'), p.ontime + '%'],
          [t('This month'), num(hrs) + ' ' + t('h')],
        ]}
      />
      <p className="state">
        <Ic n="shield" s="19" />
        {p.verified ? t('ID checked by StudentHub') : t('StudentHub is still checking their ID')}
      </p>
      {S.ok['end' + id] && (
        <p
          className="state"
          style={{
            marginTop: '8px',
          }}
        >
          <i className="pulse" />
          {t('Leaving. StudentHub confirms the last day.')}
        </p>
      )}
      <Sec>
        <Li a={t('Good at')} end={p.skills.map(word).join(C())} />
        <Li a={t('Hours by day')} b={t('This month')} f={() => open('hoursof', id)} />
        <Li a={t('Papers you may see')} b={t('CV and certificates')} f={() => open('files', id)} />
        <Li a={t('Move to another store')} f={() => open('move', id)} />
        <Li a={t('End their work here')} f={() => open('endwork', id)} />
      </Sec>
    </>
  );
};
SHEETS.hoursof = ({ a: id }) => {
  const p = P[id],
    xs = byDay(id);
  return (
    <>
      <H a={t('Hours by day')} b={nm(p)} pic={<Face p={p} s="56" />} />
      {!xs.length && <p className="sub">{t('No hours this month')}</p>}
      <div className="lines">
        {xs.map(([d, h], i) => (
          <Li
            key={i}
            a={dayName(d) + C() + dec(d)}
            b={i ? t('Approved') : t('Waiting for approval')}
            end={num(h) + ' ' + t('h')}
          />
        ))}
      </div>
      <Go
        x={[
          [
            t('Download as Excel'),
            () => save_('hours-' + p.code, [['Day', 'Hours'], ...xs.map((x) => [dec(x[0]), x[1]])]),
          ],
        ]}
      />
    </>
  );
};
SHEETS.files = ({ a: id }) => {
  const p = P[id];
  return (
    <>
      <H a={t('Papers')} b={nm(p)} />
      <div className="lines">
        <Li a="CV" end={p.cv ? t('Open') : t('None yet')} />
        {p.certs.map((c, at_) => (
          <Li key={at_} a={word(c)} end={t('Open')} />
        ))}
        <Li
          a={t('Civil ID')}
          b={ctx() === 'sh' ? word(p.idState) : t('Checked by StudentHub, only staff can open it')}
          end={ctx() === 'sh' ? t('Open') : ''}
        />
      </div>
    </>
  );
};
SHEETS.move = ({ a: id }) => {
  const p = P[id];
  return (
    <>
      <H
        a={t('Move {n} to another store', {
          n: first(p),
        })}
        b={t('StudentHub confirms it, because the rate can change.')}
      />
      <Form
        id={'move' + id}
        save={t('Ask to move')}
        done={t('Asked. You will hear back here.')}
        fields={[
          ['New store', '', stKeys.filter((k) => k !== storeOf(p)).map((k) => ST[k].en), 'must'],
          ['From', '2026-12-27', 'date', 'must'],
          ['Why?', '', 'area'],
        ]}
        then={(v) => {
          S.f.moves = [
            ...(S.f.moves || []),
            {
              id,
              to: stKeys.find((k) => ST[k].en === v['New store']),
              from: v.From,
            },
          ];
        }}
      />
    </>
  );
};
SHEETS.endwork = ({ a: id }) => (
  <>
    <H
      a={t("End {n}'s work here", {
        n: first(P[id]),
      })}
      b={t('Shifts already worked are still paid.')}
    />
    <Form
      id={'end' + id}
      save={t('Ask to end')}
      done={t('Sent to StudentHub')}
      fields={[
        ['Last day', '2026-12-31', 'date', 'must'],
        ['Reason', 'Season is over', ['Season is over', 'Not the right fit', 'They asked to leave', 'Something else']],
        ['Say more', '', 'area'],
      ]}
      then={() => {
        S.ok = {
          ...S.ok,
          ['end' + id]: 1,
        };
      }}
    />
  </>
);
SHEETS.staffof = ({ a: k }) => {
  const isCo = !!CO[k],
    all = P.filter((p) => p.active && (isCo ? ST[storeOf(p)].co === k : k === 'all' ? true : storeOf(p) === k)),
    q = (S.f.sq || '').toLowerCase(),
    xs = all.filter((p) => (p.en + p.ar + p.code).toLowerCase().includes(q));
  return (
    <>
      <H
        a={t('{n} people work here', {
          n: all.length,
        })}
        b={isCo ? nm(CO[k]) : k === 'all' ? t('All stores') : nm(ST[k])}
      />
      <label
        className="find"
        style={{
          minHeight: '50px',
          marginBottom: '8px',
        }}
      >
        <Ic n="search" />
        <input
          style={{
            height: '50px',
            fontSize: '16px',
          }}
          aria-label={t('Name or ID')}
          placeholder={t('Name or ID')}
          value={S.f.sq || ''}
          onChange={(e) =>
            up((s) => ({
              f: {
                ...s.f,
                sq: e.target.value,
              },
            }))
          }
        />
      </label>
      <div className="lines">
        {xs.slice(0, 40).map((p) => (
          <Li
            key={p.id}
            pic={<Face p={p} s="44" />}
            a={nm(p)}
            b={
              nm(ST[storeOf(p)]) +
              C() +
              t('{n}% on time', {
                n: p.ontime,
              })
            }
            f={() => open(ctx() === 'sh' ? 'person' : 'worker', p.id)}
          />
        ))}
      </div>
      {xs.length > 40 && <Note>{t('Type a name to see the rest')}</Note>}
      <Go
        x={[
          [
            t('Download as Excel'),
            () =>
              save_('people', [
                ['Name', 'ID', 'Store', 'On time'],
                ...xs.map((p) => [p.en, p.code, ST[storeOf(p)].en, p.ontime + '%']),
              ]),
          ],
        ]}
      />
    </>
  );
};

/* stores, managers, details */
export const newStores = (c) => stKeys.filter((k) => ST[k].co === c && ST[k].added);
/* every name a store has or had, in both languages. Older sheets still use the old ones. */
export const storeNames = (k) => [...new Set([ST[k].en, ST[k].ar, ...(ST[k].names || [])])];
const taken = (name, co, k) =>
  stKeys.some(
    (x) =>
      x !== k &&
      (ST[x].co === co || (CO[co].group && CO[ST[x].co].group === CO[co].group)) &&
      [ST[x].en, ST[x].ar].some((w) => plain(w) === plain(name)),
  );
/* what the form says about a store is what every page shows */
const keepStore = (k) => {
  const s = ST[k],
    was = (s.was = s.was || { en: s.en, ar: s.ar, area: s.area }),
    name = val('store' + k, 'Name', was.en),
    /* what a company already wrote follows the new name, when it is this store it names and not one that sounds like it */
    follow = (text) => {
      const m = aStore.exec(text || '');
      return m?.k === k ? text.slice(0, m.index) + name + text.slice(m.index + m[0].length) : text;
    };
  if (s.added && name !== s.en) {
    S.brief = follow(S.brief);
    S.f = { ...S.f, waiting: follow(S.f.waiting) };
  }
  s.names = storeNames(k);
  Object.assign(s, { en: name, ar: name === was.en ? was.ar : name, area: val('store' + k, 'Area', was.area) });
};
const coName = (c) => nm(S.fresh && c === 'dana' ? NEWCO : CO[c]);
SHEETS.store = ({ a: k }) => {
  const s = ST[k],
    n = P.filter((p) => p.active && storeOf(p) === k).length,
    g = BOARD.filter((b) => b.st === k && b.status === 'open');
  return (
    <>
      <div className="banner">
        <Cover co={s.co} />
        <h2>{nm(s)}</h2>
        <p>
          {coName(s.co)}
          {C()}
          {area(s.area)}
        </p>
      </div>
      <Facts
        x={[
          [t('People'), n],
          [t('Open shifts'), g.length],
          [t('Open'), val('store' + k, 'Opens', '07:00') + ' – ' + val('store' + k, 'Closes', '23:59')],
        ]}
      />
      <Sec>
        <Li
          a={t('Coverage this week')}
          f={() =>
            go('coverage', {
              gap: null,
            })
          }
        />
        <Li a={t('Who works here')} f={() => open('staffof', k)} />
        <Li
          a={t('Who runs it')}
          b={MGR.filter((m) => m.stores === 'all' || m.stores.includes(k))
            .map(nm)
            .join(C())}
          f={() => open('team')}
        />
        <Li a={t('Name, address and hours')} f={() => open('storeedit', k)} />
      </Sec>
      {ctx() === 'co' && (
        <Go
          x={[
            [
              t('See it as its manager'),
              () =>
                go('coverage', {
                  scope: k,
                }),
            ],
          ]}
        />
      )}
    </>
  );
};
SHEETS.storeedit = ({ a: k }) => {
  const s = ST[k];
  return (
    <>
      <H a={s ? nm(s) : t('A new store')} />
      <Form
        rec={!!s}
        id={'store' + (s ? k : 'new')}
        sync={s ? () => keepStore(k) : undefined}
        check={(v) => taken(v.Name, s ? s.co : k.slice(4), s && k) && t('Another store already has this name')}
        done={s ? undefined : ''}
        fields={[
          ['Name', s ? s.en : '', 'text', 'must'],
          ['Area', s ? s.area : 'Salmiya', opts('Areas', s && s.area)],
          ['Inside a mall', '', opts('Malls', s && val('store' + k, 'Inside a mall'))],
          ['Address', s ? 'Block 9, Gulf Street' : '', 'text', 'must'],
          ['Opens', '07:00', 'time'],
          ['Closes', '23:59', 'time'],
          ['People must be here to clock in', false, 'yes'],
        ]}
        then={
          s
            ? undefined
            : (v) => {
                /* a real store from here on: it has a page, a row on the coverage board, and people can be asked for it */
                const id = 'st' + nextId();
                ST[id] = { co: k.slice(4), en: v.Name, ar: v.Name, area: v.Area, added: true };
                stKeys.push(id);
                S.f = { ...S.f, storenew: undefined, ['store' + id]: v };
                said(t('Store added'), () => {
                  stKeys.splice(stKeys.indexOf(id), 1);
                  S.stack = S.stack.filter((x) => x.a !== id);
                });
              }
        }
      />
    </>
  );
};
export const team = () => [...MGR.filter((m, i) => !S.ok['rm' + i]), ...(S.f.invited || [])];
export const canText = (m) =>
  val('mgr' + m.en, 'can') ||
  CANS.filter((c) => m.can.includes(c[0]))
    .map((c) => t(c[1]))
    .join(C());
SHEETS.team = () => (
  <>
    <H a={t('Who can do what')} />
    <div className="lines">
      {team().map((m, at_) => (
        <Li
          key={at_}
          pic={
            m.look ? (
              <Face p={m} s="46" />
            ) : (
              <i
                className="pulse"
                style={{
                  margin: '0 17px',
                }}
              />
            )
          }
          a={nm(m)}
          b={
            m.look
              ? t(m.job) + C() + (m.stores === 'all' ? t('all stores') : m.stores.map((k) => nm(ST[k])).join(C()))
              : t('Invited, not answered yet')
          }
          f={() => open('member', m.en)}
        />
      ))}
    </div>
    <Go x={[[t('Invite someone'), () => open('invite'), 'hot']]} />
  </>
);
SHEETS.member = ({ a: n }) => {
  const m = team().find((x) => x.en === n);
  if (!m) return <p>{t('Removed')}</p>;
  const i = MGR.indexOf(m);
  return (
    <>
      <H a={nm(m)} b={m.look ? t(m.job) : m.mail} pic={m.look && <Face p={m} s="72" />} />
      <Form
        rec
        id={'mgr' + n}
        fields={[
          ...CANS.map(([k, l]) => [l, m.can.includes(k), 'yes']),
          [
            'In these stores',
            m.stores === 'all' ? stKeys.map((k) => ST[k].en) : m.stores.map((k) => ST[k].en),
            stKeys.map((k) => ST[k].en),
          ],
        ]}
      />
      <Go
        x={[
          !m.look && [t('Send the invite again'), () => toast(t('Sent again'))],
          [
            t('Remove from the team'),
            () => {
              back();
              if (i > -1)
                mark(
                  'rm' + i,
                  1,
                  t('{n} can no longer sign in here', {
                    n: nm(m),
                  }),
                );
              else {
                const o = S.f.invited;
                doit(
                  () => {
                    S.f.invited = o.filter((x) => x !== m);
                  },
                  () => {
                    S.f.invited = o;
                  },
                  t('Invite cancelled'),
                );
              }
            },
          ],
        ]}
      />
    </>
  );
};
SHEETS.invite = () => (
  <>
    <H a={t('Invite someone')} b={t('They sign in with their own account and only see what you allow.')} />
    <Form
      id="inv"
      save={t('Send invite')}
      done={t('Invite sent')}
      fields={[
        ['Name', '', 'text', 'must'],
        ['Email', '', 'email', 'must'],
        ...CANS.map(([k, l], i) => [l, i === 0, 'yes']),
        ['In these stores', ['Salmiya'], stKeys.map((k) => ST[k].en)],
      ]}
      then={(v) => {
        S.f.invited = [
          ...(S.f.invited || []),
          {
            en: v.Name,
            ar: v.Name,
            mail: v.Email,
            can: CANS.filter((c) => v[c[1]]).map((c) => c[0]),
            stores: stKeys.filter((k) => v['In these stores'].includes(ST[k].en)),
          },
        ];
        S.f.inv = undefined;
      }}
    />
  </>
);
SHEETS.orgedit = ({ a: c }) => (
  <>
    <H a={t('Company details')} b={nm(CO[c])} pic={<Pic co={c} s="64" />} />
    <Form
      rec
      id={'org' + c}
      fields={[
        ['Name in English', CO[c].en, 'text', 'must'],
        ['Name in Arabic', CO[c].ar, 'text', 'must'],
        ['Legal name', CO[c].legal || CO[c].en, 'text', 'must'],
        ['Email for bills', 'accounts@example.com', 'email', 'must'],
        ['Phone', '+965 2200 0000', 'tel'],
        ['Licence number', 'DEMO-' + CORE[c].people],
        ['Licence file', '', 'file'],
        ['Logo', '', 'file'],
        ['What you do', '', 'area'],
      ]}
    />
  </>
);

/* contracts, bills, notes: the same sheets for the company and for the team */
export const canEdit = () => ctx() === 'sh';
export const KIND = {
  'By the hour': 'Each hour worked is billed at the agreed rate.',
  'Fixed price': 'One price for the whole job, whatever the hours.',
  'By the month': 'One price a month for each person.',
};
export const RATES = (c) =>
  ({
    dana: [
      ['Sales assistant', 3.25, 3.985],
      ['Cashier', 2.75, 3.395],
      ['Supervisor', 4.5, 5.46],
    ],
    burgan: [
      ['Bookseller', 2.75, 3.395],
      ['Cashier', 2.5, 3.1],
    ],
    seef: [['Event host', 4, 4.87]],
    failaka: [['Front desk', 3.1, 3.808]],
    marsa: [
      ['Cashier', 2.5, 3.1],
      ['Stocker', 2.6, 3.218],
    ],
  })[c];
export const until = (c) => (S.ok['rn' + c] ? '31 Dec 2027' : reads(val('ct' + c, 'Ends on', CORE[c].contract[2])));
SHEETS.contract = ({ a: c }) => {
  const k = CORE[c],
    type = val('ct' + c, 'How it is billed', k.contract[0]);
  return (
    <>
      <H a={t('Contract and rates')} b={nm(CO[c])} pic={<Pic co={c} s="64" />} />
      <Facts
        x={[
          [t('Type'), t(type)],
          [t('From'), reads(val('ct' + c, 'Starts on', k.contract[1]))],
          [t('Until'), until(c)],
        ]}
      />
      <p className="sub">{t(KIND[type])}</p>
      <Sec h={t('An hour')}>
        {RATES(c).map((r, at_) => (
          <Li
            key={at_}
            a={word(r[0])}
            b={
              canEdit()
                ? t('Worker gets {a}', {
                    a: kwd(val('rt' + c, r[0] + ' pay', r[1])),
                  })
                : null
            }
            end={kwd(val('rt' + c, r[0] + ' bill', r[2]))}
          />
        ))}
      </Sec>
      <Sec h={t('Signed files')}>
        <Li a={t('Contract 2026, demo copy')} end="PDF" />
        {val('ct' + c, 'Signed file') && <Li a={val('ct' + c, 'Signed file')} />}
      </Sec>
      {canEdit() ? (
        <>
          <Go
            x={[
              [t('Change rates'), () => open('rates', c)],
              [t('Edit contract'), () => open('contractedit', c)],
              !S.ok['rn' + c] && [
                t('Renew for a year'),
                () => mark('rn' + c, 1, t('Renewed until 31 Dec 2027')),
                'hot',
              ],
            ]}
          />
          <Note>{t('A new rate starts on the date you pick. Hours before it keep the old one.')}</Note>
        </>
      ) : (
        <Note>
          {t('To change something here, ask {n}.', {
            n: t(k.owner),
          })}
        </Note>
      )}
    </>
  );
};
/* The rows of the sheet chosen in a form. one(row, all) gives what a row means, a reason in words when it means nothing, or
   null when there is nothing to do for it. One bad row and nothing at all is used. */
export const fromSheet = (id, cols, one) => {
  const all = readSheet(S.text?.[id], cols);
  if (!all)
    return {
      no: t('This sheet cannot be read. It has to be a CSV file with the columns {c}. Nothing was changed.', {
        c: titles(cols).join(ar() ? '، ' : ', '),
      }),
    };
  const got = all.map((r) => (r.bad ? 'This line is damaged' : one(r, all))),
    at = got.findIndex((x) => typeof x === 'string');
  if (at >= 0) return { no: t('Row {n}: {w}. Nothing was changed.', { n: all[at].n, w: t(got[at]) }) };
  const rows = got.filter(Boolean);
  return { rows, passed: got.length - rows.length };
};
const titles = (cols) => Object.values(cols).map((x) => x[ar() ? 1 : 0]);
/* how to bring a sheet here, and one to try it with */
export const SheetHelp = ({ cols, name, rows }) => (
  <>
    <Note>
      {t('In Excel, save the sheet as CSV. It needs the columns {c}.', { c: titles(cols).join(ar() ? '، ' : ', ') })}
    </Note>
    <Go x={[[t('Practice sheet'), () => save_(name, [titles(cols), ...rows()])]]} />
  </>
);
const RATE = { job: ['Job', 'الوظيفة'], pay: ['Pay', 'الأجر'], bill: ['Bill', 'الفاتورة'] };
const rateSheet = (c) =>
  fromSheet('rt' + c, RATE, (r, all) => {
    const job = RATES(c).find((x) => same(x[0], r.job) || same(word(x[0]), r.job))?.[0],
      pay = amount(r.pay),
      bill = amount(r.bill);
    if (!job) return 'This job is not in the contract';
    if (all.filter((x) => same(x.job, job) || same(x.job, word(job))).length > 1) return 'Listed more than once';
    if (!(pay > 0 && bill > 0)) return 'The rate cannot be read';
    return [
      [job + ' pay', pay],
      [job + ' bill', bill],
    ];
  });
SHEETS.rates = ({ a: c }) => {
  const was = S.f['rt' + c],
    sheet = 'Or load a rates sheet';
  return (
    <>
      <H a={t('Change rates')} b={nm(CO[c])} />
      <Form
        id={'rt' + c}
        done=""
        check={(v) => v[sheet] && rateSheet(c).no}
        then={(v) => {
          const rows = v[sheet] ? rateSheet(c).rows : [];
          S.f = { ...S.f, ['rt' + c]: { ...v, [sheet]: '', ...Object.fromEntries(rows.flat()) } };
          S.text = {};
          setTimeout(() =>
            said(rows.length ? t('Saved. Jobs taken from the sheet: {n}.', { n: rows.length }) : t('Saved'), () => {
              S.f = { ...S.f, ['rt' + c]: was };
            }),
          );
        }}
        fields={[
          ['Starts on', '2027-01-01', 'date', 'must'],
          ...RATES(c).flatMap((r) => [
            [r[0] + ' pay', r[1], 'num', 'must'],
            [r[0] + ' bill', r[2], 'num', 'must'],
          ]),
          [sheet, '', 'csv'],
        ]}
      />
      <SheetHelp
        cols={RATE}
        name="rates"
        rows={() => RATES(c).map(([job, pay, bill]) => [word(job), kwd(pay + 0.1), kwd(bill + 0.12)])}
      />
    </>
  );
};
SHEETS.contractedit = ({ a: c }) => (
  <>
    <H a={t('Edit contract')} b={nm(CO[c])} />
    <Form
      id={'ct' + c}
      fields={[
        ['How it is billed', CORE[c].contract[0], Object.keys(KIND)],
        ['Starts on', iso(CORE[c].contract[1]), 'date', 'must'],
        ['Ends on', iso(CORE[c].contract[2]), 'date', 'must'],
        ['Covers', 'All stores', ['All stores', 'One store', 'One person']],
        ['Signed file', '', 'file'],
      ]}
    />
  </>
);
/* A bill is a draft until somebody sends it. A draft is owed by nobody: it is in no total, no statement and no match, and
   the company does not see it. One that is thrown away was never a bill: it is gone from every list, unlike a bill that was
   sent and then cancelled. */
/* Whether a bill was sent is one question and whether it is paid is another. A draft is a draft whatever its amount is. */
const billStage = (id) => {
  const s = S.ok[id];
  return s === 'tossed'
    ? 'Thrown away'
    : s === 'cancel'
      ? 'Cancelled'
      : INV.find((x) => x.id === id).draft && !s
        ? 'Draft'
        : 'Sent';
};
export const invState = (id) => {
  const x = INV.find((v) => v.id === id),
    stage = billStage(id);
  return stage !== 'Sent'
    ? stage
    : !x.sum
      ? 'No payment due'
      : S.ok[id] === 'paid' || x.got >= x.sum
        ? 'Paid'
        : x.got
          ? 'Partly paid'
          : 'Waiting for payment';
};
export const wasSent = (i) => /Sent|Cancelled/.test(billStage(i.id));
/* what a company still has to pay on a bill */
export const owes = (i) =>
  /^(Partly paid|Waiting for payment)$/.test(invState(i.id)) ? +(i.sum - i.got).toFixed(3) : 0;
export const lastBill = (c) => INV.find((i) => i.co === c && wasSent(i));
/* every bill and draft there is, without what was thrown away */
export const allBills = () => INV.filter((i) => invState(i.id) !== 'Thrown away');
/* A bill from approved hours needs hours that were approved: the month is checked and sent to finance. This says what is
   still missing, or nothing. Other ways to bill do not wait for the hours. */
export const hoursWait = () => {
  const n = toCheck();
  return S.prepared
    ? ''
    : S.sheet !== 'ready'
      ? t("December's hours have not come in yet")
      : n
        ? n === 1
          ? t("1 row of December's hours still has to be checked")
          : t("{n} rows of December's hours still have to be checked", { n })
        : t("December's hours are checked, but not sent to finance yet");
};
/* the exact hours and prices these stores are billed for */
export const hoursSeen = (stores) =>
  HOURS.filter((r) => stores.includes(P[r.id].store))
    .map((r) => [r.id, r.h, r.bill].join(':'))
    .join();
/* What a bill is for: a company, a month and its lines. The monthly price and the fixed price are one line each, and so are the
   approved hours of each store and every kind of work named in a sheet. 'hours' without a store is all of them. A line is billed once, whatever else is on the bill and also when its
   hours or rate are different: that is a correction, and the first bill is cancelled for it. This finds the bill or draft a
   line is already on. Other work needs another name. */
export const sameLine = (a, b) => {
  /* a store in a sheet is 'hours <store> = <the name it was written with>'. Between two stores the store decides, so a new name
     changes nothing. Beside work that was not known as a store, the written name does. */
  const [x, y] = [a, b].map((l) => /^hours(?: (\S+))?(?: = (.*))?$/.exec(l));
  if (x && y) return !x[1] || !y[1] || x[1] === y[1];
  return a === b || (!!x?.[2] && b === 'sheet ' + x[2]) || (!!y?.[2] && a === 'sheet ' + y[2]);
};
const onBoth = (a, b) => !!a && !!b && a.some((x) => b.some((y) => sameLine(x, y)));
/* Work that was billed under a name a store has or had, before or after it had it, may be that store's hours or not. Nobody can
   tell from the bill, and a sent bill is never rewritten, so what a person says about it is kept beside it, in S.said. */
const storesIn = (lines) => (lines || []).flatMap((l) => /^hours (\S+)/.exec(l || '')?.[1] || []);
const saidSame = (id, lines) => !!id && storesIn(lines).some((k) => S.said?.[id + ' ' + k] === 'same');
/* the hours of a store that a bill has, and what it charges for them */
export const storeOn = (i, k) => {
  const ps = i.parts.filter(
    (p) =>
      storesIn([p[3]])[0] === k ||
      (S.said?.[i.id + ' ' + k] === 'same' && storeNames(k).some((w) => p[3] === 'sheet ' + plain(w))),
  );
  return { h: +ps.reduce((a, p) => a + (p[4] || 0), 0).toFixed(2), k: +ps.reduce((a, p) => a + p[1], 0).toFixed(3) };
};
/* the hours that were approved for a store, and what they come to at each person's own rate */
export const storeDue = (k) => {
  const rows = HOURS.filter((r) => P[r.id].store === k);
  return {
    n: rows.length,
    h: +rows.reduce((a, r) => a + r.h, 0).toFixed(2),
    k: +rows.reduce((a, r) => a + r.h * r.bill, 0).toFixed(3),
  };
};
/* A store on another bill is left out of a new one only when that bill has all its approved hours at their price, or when
   somebody said why it does not. What they said is about these hours, these prices and that bill. When one of them changes,
   it is asked again. */
export const basisOf = (i, k) => Object.values(storeOn(i, k)).join() + ' > ' + hoursSeen([k]);
export const unlike = (i, k) => {
  const [is, due] = [storeOn(i, k), storeDue(k)];
  return (is.h !== due.h || is.k !== due.k) && S.said?.[`${i.id} ${k} whole`]?.basis !== basisOf(i, k);
};
export const mayBe = ({ co, m, lines, id }, sent) => {
  const pairs = (stores, work, i) =>
    storesIn(stores)
      .filter((k) => ST[k] && i.id && !S.said?.[i.id + ' ' + k])
      .flatMap((k) => {
        const w = storeNames(k).find((x) => work?.includes('sheet ' + plain(x)));
        return w ? [{ k, w, i }] : [];
      });
  return INV.filter(
    (i) =>
      i.co === co &&
      i.m === m &&
      i.id !== id &&
      invState(i.id) !== 'Cancelled' &&
      (sent ? wasSent(i) : invState(i.id) !== 'Thrown away'),
  ).flatMap((i) => [...pairs(lines, i.lines, i), ...pairs(i.lines, lines, { id }).map((x) => ({ ...x, i }))]);
};
/* the stores whose approved hours a bill is made from, or every store it has a line for */
const storesOn = (i, any) =>
  stKeys.filter((k) => (any ? storesIn(i.lines).includes(k) && i.m === 'December' : i.lines.includes('hours ' + k)));
export const billedOn = ({ co, m, lines, id }, sent) =>
  INV.find(
    (i) =>
      (onBoth(i.lines, lines) || saidSame(i.id, lines) || saidSame(id, i.lines)) &&
      i.co === co &&
      i.m === m &&
      i.id !== id &&
      invState(i.id) !== 'Cancelled' &&
      (sent ? wasSent(i) : invState(i.id) !== 'Thrown away'),
  );
export const onBill = ({ lines, parts, seen }, other) => {
  /* a store, or a row of a sheet, keeps the line it is, so it can be pointed at */
  const at = parts.findIndex((p) => p[3] && onBoth([p[3]], other.lines));
  return at < 0 || (seen && lines.every((x) => onBoth([x], other.lines)))
    ? t('This is already on bill {n}', { n: other.no })
    : seen
      ? t('{a} is already on bill {n}', { a: parts[at][0](), n: other.no })
      : t('{a} is already on bill {n}. If this is other work, give it another name in the sheet.', {
          a: parts[at][0](),
          n: other.no,
        });
};
/* A draft from approved hours is for every store that is not billed yet. This looks again at the ones it leaves out: each must
   be on another bill that was sent, because a draft is owed by nobody and can be thrown away, and that bill must still answer
   for all its hours. Gives back why not, and the bill it is about. */
const leftOut = (i) => {
  for (const k of stKeys.filter((x) => ST[x].co === i.co && !storesOn(i).includes(x) && storeDue(x).k > 0)) {
    const b = billedOn({ ...i, lines: ['hours ' + k] }),
      say = { s: nm(ST[k]), n: b?.no };
    if (!b)
      return [
        t('{s} is not on this bill, and not on another one either. Throw this draft away and make a new one.', say),
      ];
    if (unlike(b, k))
      return [
        t(
          '{s} is on bill {n} with other hours or another amount than approved. Throw this draft away and make a new one, and you will be asked.',
          say,
        ),
        b,
      ];
    if (!wasSent(b))
      return [
        t(
          '{s} is left out because it is on {n}, and that is still a draft. Send that one first. If it is wrong, throw both away and make a new one.',
          say,
        ),
        b,
      ];
  }
};
/* which bill each store is on that a bill leaves out, and why that is enough */
const notOn = (i) =>
  stKeys
    .filter((k) => ST[k].co === i.co && !storesOn(i).includes(k))
    .flatMap((k) => {
      const b = billedOn({ ...i, lines: ['hours ' + k] });
      return b ? [{ k, id: b.id, why: S.said?.[`${b.id} ${k} whole`]?.why }] : [];
    });
/* A sent bill is never worked out again, so what it leaves out and why is written on it when it is sent. */
export const sendBill = (i) => {
  const was = { ok: S.ok[i.id], apart: i.apart };
  if (i.seen) i.apart = notOn(i);
  S.ok = { ...S.ok, [i.id]: 'sent' };
  return () => {
    S.ok = { ...S.ok, [i.id]: was.ok };
    i.apart = was.apart;
  };
};
/* a bill that was sent for a store, also when it was cancelled since: cancelling a bill does not settle the hours on it */
const sentFor = (i, k) =>
  i.m === 'December' && wasSent(i) && (storesOn(i, true).includes(k) || saidSame(i.id, ['hours ' + k]));
/* how a company is billed, as the contract says now */
export const billedBy = (c) => val('ct' + c, 'How it is billed', CORE[c].contract[0]);
/* The stores with approved hours that are on no sent December bill, and the draft they are on if there is one. This follows
   the approved hours, not the bills, so a new month is here before its first bill. A company with a fixed or monthly price
   owes nothing for hours, unless it was sent a bill for them (had). While hours are being checked, only a store that was
   billed before is still shown. */
export const unbilled = () => {
  const on = (k, sent) => billedOn({ co: ST[k].co, m: 'December', lines: ['hours ' + k] }, sent),
    was = (k) => INV.some((i) => sentFor(i, k)),
    wait = hoursWait();
  return stKeys
    .filter((k) => storeDue(k).k > 0 && !on(k, true))
    .map((k) => ({ k, draft: on(k), had: stKeys.some((x) => ST[x].co === ST[k].co && was(x)) }))
    .filter(({ k, had }) => (wait ? was(k) : had || billedBy(ST[k].co) === 'By the hour'));
};
/* What December still has to bill, before anything was sent: for each company its approved hours, or its monthly price.
   What is on a draft is apart from what is on nothing. */
export const readyToBill = () => {
  const fresh = unbilled().filter((x) => !x.had),
    drafts = [...new Set(fresh.map((x) => x.draft))],
    price = Object.keys(CORE).filter(
      (c) =>
        billedBy(c) === 'By the month' &&
        CORE[c].each &&
        !billedOn({ co: c, m: 'December', lines: ['month'] }, true) &&
        !fresh.some((x) => ST[x.k].co === c),
    );
  return [
    ...drafts.flatMap((draft) =>
      Object.keys(CO).flatMap((co) => {
        const ks = fresh.filter((x) => x.draft === draft && ST[x.k].co === co).map((x) => x.k),
          add = (what) => ks.reduce((a, k) => a + storeDue(k)[what], 0);
        return ks.length ? [{ co, ks, draft, h: +add('h').toFixed(2), sum: +add('k').toFixed(3) }] : [];
      }),
    ),
    ...price.map((co) => ({
      co,
      draft: billedOn({ co, m: 'December', lines: ['month'] }),
      sum: CORE[co].people * CORE[co].each,
    })),
  ];
};
const startBill = (co, how) => {
  S.f = { ...S.f, nb: { Company: CO[co].en, Month: 'December', 'How it is billed': how } };
  open('newbill');
};
/* the part of Money in that says what is not billed yet, so a month never looks settled before its first bill */
export const ToBill = () => {
  const lost = unbilled().filter((x) => x.had),
    ready = readyToBill(),
    wait = hoursWait();
  return (
    (wait || lost.length > 0 || ready.length > 0) && (
      <section className="tobill" style={{ marginBottom: '40px' }}>
        <h2 style={{ marginBottom: '8px' }}>{t('To bill for December')}</h2>
        <div className="lines">
          {wait && <Li a={wait} b={t('Companies billed by the hour wait for this')} f={() => go('hours')} />}
          {lost.map(({ k, draft }) => (
            <NoBill key={k} k={k} on={draft} />
          ))}
          {ready.map(({ co, ks, h, draft, sum }) => (
            <Li
              key={co + (draft?.id || '')}
              pic={<Pic co={co} />}
              a={nm(CO[co])}
              b={
                <>
                  {ks
                    ? t('{h} approved hours', { h: num(h) }) + C() + ks.map((k) => nm(ST[k])).join(C())
                    : t('Monthly price for {n} people', { n: CORE[co].people })}
                  <br />
                  {draft ? t('Only on a draft, {n}. Send it to bill this.', { n: draft.no }) : t('Ready to bill')}
                </>
              }
              end={kwd(sum)}
              f={() => (draft ? open('bill', draft.id) : startBill(co, ks ? 'From approved hours' : 'By the month'))}
            />
          ))}
        </div>
      </section>
    )
  );
};
export const NoBill = ({ k, on }) => (
  <Li
    pic={<Pic co={ST[k].co} />}
    a={
      on
        ? t(wasSent(on) ? 'Hours from {s} are now on bill {n}' : 'Hours from {s} are only on a draft, {n}', {
            s: nm(ST[k]),
            n: on.no,
          })
        : t(hoursWait() ? '{s} is on no December bill' : 'Approved hours from {s} are on no bill', { s: nm(ST[k]) })
    }
    b={
      on && wasSent(on)
        ? t(invState(on.id))
        : on
          ? t('Nobody owes this until it is sent')
          : hoursWait() ||
            t('{c} hours for {d} KWD. Make a bill for them.', { c: num(storeDue(k).h), d: kwd(storeDue(k).k) })
    }
    hot={!on || !wasSent(on)}
    f={() => {
      if (on) return open('bill', on.id);
      if (hoursWait()) return go('hours');
      startBill(ST[k].co, 'From approved hours');
    }}
  />
);
/* why a draft cannot be sent now, and the bill it is about, looked at again each time: things can change after it was made */
export const heldBack = (i, other = billedOn(i, true)) => {
  if (i.seen && hoursWait()) return [hoursWait()];
  if (other) return [onBill(i, other), other];
  if (i.seen && hoursSeen(storesOn(i)) !== i.seen)
    return [t('The hours changed after this draft was made. Throw it away and make a new one.')];
  const [x] = mayBe(i, true);
  return (
    (i.seen && leftOut(i)) ||
    (x && [
      t('{a} may already be on bill {n}. Throw this draft away and make a new one, and you will be asked.', {
        a: nm(ST[x.k]),
        n: x.i.no,
      }),
      x.i,
    ])
  );
};
SHEETS.bill = ({ a: id }) => {
  const i = INV.find((x) => x.id === id),
    s = invState(id),
    got = s === 'Paid' ? i.sum : i.got,
    by = cameIn().filter((x) => S.ok[x.id] === id),
    other = s === 'Draft' && billedOn(i, true),
    held = canEdit() && s === 'Draft' && heldBack(i, other),
    ks = stKeys.filter((k) => ST[k].co === i.co),
    /* the stores a bill from approved hours leaves out. A sent bill keeps what was true when it was sent. */
    apart = !canEdit() || !i.seen ? [] : i.apart || notOn(i),
    lost = unbilled().filter(({ k }) => sentFor(i, k)),
    /* a part keeps how to say itself, so it follows the language */
    parts = i.parts
      ? i.parts.map((p) => p.map((x) => (typeof x === 'function' ? x() : x)))
      : ks.length
        ? ks.map((k, n) => [
            nm(ST[k]),
            n === ks.length - 1
              ? i.sum - ks.slice(1).reduce((a) => a + +(i.sum / ks.length).toFixed(3), 0)
              : +(i.sum / ks.length).toFixed(3),
          ])
        : RATES(i.co).map((r, n, a) => [word(r[0]), i.sum / a.length]);
  return (
    <>
      <div className="bill" style={css('margin-bottom:22px')}>
        <CoLogo co={i.co} s={56} />
        <p>{ar() ? CO[i.co].legalAr || CO[i.co].ar : CO[i.co].legal || CO[i.co].en}</p>
        <p
          style={{
            opacity: '.8',
          }}
        >
          {t(i.m)}
          {C()}
          {i.no}
        </p>
        <p
          className="tot num"
          style={{
            fontSize: '44px',
            margin: '60px 0 6px',
          }}
        >
          {kwd(i.sum)}
        </p>
        <b>{t(s)}</b>
      </div>
      <Sec h={t('What it covers')}>
        {parts.map((p, at_) => (
          <Li key={at_} a={p[0]} b={p[2]} end={kwd(p[1])} />
        ))}
      </Sec>
      {canEdit() &&
        Object.entries(S.said || {})
          .filter(([x, y]) => y && x.split(' ')[0] === id)
          .map(([x, y]) => {
            const s = nm(ST[x.split(' ')[1]]),
              was = S.said;
            return (
              <Sec key={x} h={t('What you said about this bill')}>
                <Li
                  a={
                    y.basis
                      ? t('It is for the whole store {s}', { s })
                      : y === 'same'
                        ? t("It has {s}'s hours", { s })
                        : t("It is other work, not {s}'s hours", { s })
                  }
                  b={
                    <>
                      {y.basis && (
                        <>
                          {t(y.why)}
                          <br />
                          {t(
                            'Said by {n}. Then it was {a} hours for {b} KWD on this bill, and {c} hours for {d} KWD approved.',
                            {
                              n: nm(y.by),
                              a: num(y.is.h),
                              b: kwd(y.is.k),
                              c: num(y.due.h),
                              d: kwd(y.due.k),
                            },
                          )}
                          <br />
                        </>
                      )}
                      {invState(id) !== 'Cancelled' && t('Press to take this back. You will be asked again.')}
                    </>
                  }
                  /* what a cancelled bill was for is history, and taking it back would change nothing else */
                  f={
                    invState(id) !== 'Cancelled' &&
                    (() =>
                      doit(
                        () => (S.said = { ...was, [x]: undefined }),
                        () => (S.said = was),
                        t('Taken back'),
                      ))
                  }
                />
              </Sec>
            );
          })}
      {canEdit() &&
        s === 'Draft' &&
        !i.seen &&
        !hoursWait() &&
        storesOn(i, true)
          .filter((k) => unlike(i, k))
          .map((k) => (
            <Sec key={k} h={t('Not what was approved')}>
              <Li
                a={nm(ST[k])}
                b={t('Approved are {c} hours for {d} KWD.', { c: num(storeDue(k).h), d: kwd(storeDue(k).k) })}
              />
            </Sec>
          ))}
      {canEdit() && s === 'Cancelled' && lost.length > 0 && (
        <Sec h={t('Not billed yet')}>
          {lost.map(({ k, draft }) => (
            <NoBill key={k} k={k} on={draft} />
          ))}
        </Sec>
      )}
      {apart.length > 0 && (
        <Sec h={t('Not on this bill')}>
          {apart.map(({ k, id: b, why }) => {
            const no = INV.find((x) => x.id === b).no,
              now = billedOn({ ...i, lines: ['hours ' + k] });
            return (
              <Fragment key={k}>
                <Li
                  a={nm(ST[k])}
                  b={
                    <>
                      {t(i.apart ? 'On bill {n} when this one was sent' : 'Already on bill {n}', { n: no })}
                      {C()}
                      {i.apart ? t('now: {a}', { a: t(invState(b)) }) : t(invState(b))}
                      {why && (
                        <>
                          <br />
                          {t(why)}
                        </>
                      )}
                    </>
                  }
                  f={() => open('bill', b)}
                />
                {i.apart && now?.id !== b && <NoBill k={k} on={now} />}
              </Fragment>
            );
          })}
        </Sec>
      )}
      <Sec h={t('Payments')}>
        <Li a={t('Received')} end={kwd(got)} />
        {by.map((x) => (
          <Li
            key={x.id}
            a={t('Bank reference')}
            b={x.by && canEdit() ? t('Written down by {n}', { n: nm(x.by) }) : ''}
            end={<bdi dir="ltr">{x.ref}</bdi>}
          />
        ))}
        <Li a={t('Left to pay')} end={kwd(owes(i))} hot={owes(i) > 0} />
      </Sec>
      {held && (
        <Sec h={t('This bill cannot be sent yet')}>
          <Li a={held[0]} f={held[1] && (() => open('bill', held[1].id))} />
        </Sec>
      )}
      <Go
        x={[
          held && i.seen && hoursWait() && [t("Check the month's hours"), () => go('hours'), 'hot'],
          [t('Print or save as PDF'), () => print()],
          [t('Download as Excel'), () => save_(i.no, [['Part', 'KWD'], ...parts.map((p) => p.slice(0, 2))])],
          canEdit() &&
            s === 'Draft' &&
            !held && [
              t('Send the bill'),
              () => {
                let undo;
                doit(
                  () => (undo = sendBill(i)),
                  () => undo(),
                  t('Bill sent'),
                );
              },
              'hot',
            ],
          canEdit() && s === 'Draft' && [t('Throw the draft away'), () => mark(id, 'tossed', t('Draft thrown away'))],
          canEdit() &&
            s === 'Thrown away' && [t('Keep it as a draft'), () => mark(id, undefined, t('Back to a draft'))],
          canEdit() && owes(i) > 0 && [t('Money arrived'), () => open('arrived', id), 'hot'],
          canEdit() &&
            /^(Waiting for payment|No payment due)$/.test(s) && [
              t('Cancel this bill'),
              () => mark(id, 'cancel', t('Bill cancelled')),
            ],
          !canEdit() && [t('Ask about this bill'), () => open('help')],
        ]}
      />
    </>
  );
};
SHEETS.bills = ({ a: c }) => {
  const xs = allBills().filter((i) => (c === 'dg' ? CO[i.co].group : i.co === c) && (canEdit() || wasSent(i))),
    sent = xs.filter(wasSent),
    left = sent.reduce((a, i) => a + owes(i), 0);
  return (
    <>
      <H
        a={t('Bills and payments')}
        b={
          left
            ? t('{n} KWD left to pay', {
                n: kwd(left),
              })
            : t('Nothing left to pay')
        }
      />
      <div className="lines">
        {xs.map((i, at_) => (
          <Li
            key={at_}
            pic={<Pic co={i.co} />}
            a={t(i.m) + C() + nm(CO[i.co])}
            b={t(invState(i.id))}
            end={kwd(i.sum)}
            f={() => open('bill', i.id)}
          />
        ))}
      </div>
      <Go
        x={[
          [t('The year in numbers'), () => open('year', c)],
          [
            t('Download statement'),
            () => save_('statement', [['Bill', 'KWD', 'State'], ...sent.map((i) => [i.no, i.sum, invState(i.id)])]),
          ],
        ]}
      />
    </>
  );
};
/* the year up to November, so a bill for a later month never changes it */
export const YEAR = (c) =>
  ['Jul', 'Aug', 'Sep', 'Oct', 'Nov'].map((m, i) => [
    ar()
      ? {
          Jul: 'يوليو',
          Aug: 'أغسطس',
          Sep: 'سبتمبر',
          Oct: 'أكتوبر',
          Nov: 'نوفمبر',
        }[m]
      : m,
    Math.round(
      (c === 'dg' ? 23140 : INV.find((x) => x.co === c && x.m === 'November').sum) * [0.7, 0.78, 0.84, 0.95, 1][i],
    ),
  ]);
SHEETS.year = ({ a: c }) => (
  <>
    <H a={t('The year in numbers')} b={nm(GROUPS[c] || CO[c])} />
    <h3>{t('Billed each month, KWD')}</h3>
    <Bars x={YEAR(c)} label={t('Billed each month, KWD')} />
    <h3
      style={{
        marginTop: '28px',
      }}
    >
      {t('Why people left')}
    </h3>
    <Bars
      x={[
        [t('Season is over'), 9],
        [t('They asked to leave'), 6],
        [t('Studies'), 4],
        [t('Not the right fit'), 2],
      ]}
      label={t('Why people left')}
    />
  </>
);
SHEETS.notes = ({ a: k }) => {
  const base =
      k[0] === 'p'
        ? [['Prefers evenings during exams.', 'Maha', '3 Dec']]
        : [
            ['Wants two extra sales assistants for February.', 'Maha', '18 Dec'],
            ['Asked for one bill per store. Explained why it stays per company.', 'Rana', '2 Dec'],
          ],
    xs = [...(S.f['nt' + k] || []), ...base];
  return (
    <>
      <H a={t('Notes')} b={ctx() === 'co' ? t('Between you and StudentHub') : t('Only the team sees these')} />
      <Form
        id={'n' + k}
        stay
        save={t('Add note')}
        done={t('Note added')}
        fields={[['Write a note', '', 'area', 'must']]}
        then={(v) => {
          S.f['nt' + k] = [
            [v['Write a note'], ctx() === 'co' ? nm(MGR[0]) : 'Maha', t('Today')],
            ...(S.f['nt' + k] || []),
          ];
          S.f['n' + k] = undefined;
        }}
        key={xs.length}
      />
      <div
        className="lines"
        style={{
          marginTop: '18px',
        }}
      >
        {xs.map((n, i) => (
          <div key={i}>
            <span className="grow">
              {t(n[0])}
              <br />
              <span className="sub sm">
                {t(n[1])}
                {C()}
                {n[2]}
              </span>
            </span>
            {i < xs.length - base.length && (
              <button
                className="link"
                onClick={() => {
                  const o = S.f['nt' + k];
                  doit(
                    () => {
                      S.f['nt' + k] = o.filter((_, j) => j !== i);
                    },
                    () => {
                      S.f['nt' + k] = o;
                    },
                    t('Note deleted'),
                  );
                }}
              >
                {t('Delete')}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
};

const peopleAt = (k) => {
  const n = P.filter((p) => p.active && storeOf(p) === k).length;
  return n ? t('{n} people', { n }) : t('New, nobody works here yet');
};
/* the company's own page */
export const Company = () => (
  <>
    <div className="head">
      <div className="grow stackv">
        <h1>{t('{n} stores, one group', { n: stKeys.length })}</h1>
        <p className="sub">
          {t('{n} people from StudentHub work with you.', {
            n: P.filter((p) => p.active).length,
          })}
        </p>
      </div>
    </div>
    <div className="split">
      <section>
        {['dana', 'burgan'].map((c, at_) => (
          <div
            key={at_}
            style={{
              marginBottom: '34px',
            }}
          >
            <div
              className="row"
              style={{
                marginBottom: '8px',
              }}
            >
              <Pic co={c} s="56" />
              <h2 className="grow">{nm(CO[c])}</h2>
            </div>
            <div className="lines">
              {stKeys
                .filter((k) => ST[k].co === c)
                .map((k, at_) => {
                  const g = BOARD.filter((b) => b.st === k && isGap(b)).length;
                  return (
                    <Li
                      key={at_}
                      a={nm(ST[k])}
                      b={peopleAt(k)}
                      end={g ? <Dots n={g} /> : <Ic n="check" s="18" />}
                      f={() => open('store', k)}
                    />
                  );
                })}
              <button onClick={() => open('storeedit', 'new:' + c)}>
                <Ic n="plus" />
                <b>{t('Add a store')}</b>
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="sticky">
        <div className="lines">
          <Li pic={<Ic n="people" s="26" />} a={t('Everyone who works here')} f={() => open('staffof', 'all')} />
          <Li pic={<Ic n="me" s="26" />} a={t('Who can do what')} b={team().map(nm).join(C())} f={() => open('team')} />
          <Li
            pic={<Ic n="sheet" s="26" />}
            a={t('Contract and rates')}
            b={t('Two contracts, one for each company')}
            f={() => open('pickco', 'contract')}
          />
          <Li pic={<Ic n="bill" s="26" />} a={t('Bills and payments')} f={() => open('bills', 'dg')} />
          <Li
            pic={<Ic n="bag" s="26" />}
            a={t('Company details')}
            b={t('Names, licence, logo')}
            f={() => open('pickco', 'orgedit')}
          />
          <Li
            pic={<Ic n="ask" s="26" />}
            a={t('Notes')}
            b={t('Between you and StudentHub')}
            f={() => open('notes', 'dana')}
          />
        </div>
      </section>
    </div>
  </>
);
SHEETS.pickco = ({ a: n }) => (
  <>
    <H a={t('Which company?')} />
    <div className="lines">
      {['dana', 'burgan'].map((c, at_) => (
        <Li key={at_} pic={<Pic co={c} />} a={nm(CO[c])} f={() => open(n, c)} />
      ))}
    </div>
  </>
);

/* requests, interviews, scores */
SHEETS.reqlist = () => (
  <>
    <H a={t('Your requests')} />
    <div className="lines">
      {mine() && (
        <Li
          pic={<Pic co={mine().co} />}
          a={mine().n + ' × ' + word(mine().role)}
          b={t('Open now')}
          f={() => open('reqmore', mine().id)}
        />
      )}
      {S.brief.trim() && !mine() && <Li a={S.brief} b={t('Not sent yet')} f={shut} />}
      <Li
        pic={<Pic co="dana" />}
        a={'3 × ' + word('Sales assistant')}
        b={t('Filled in 3 days') + C() + t('October')}
        end={t('Again')}
        f={() => {
          S.brief = EX();
          go('staffing');
        }}
      />
      <Li pic={<Pic co="burgan" />} a={'2 × ' + word('Bookseller')} b={t('You cancelled it') + C() + t('September')} />
    </div>
  </>
);
SHEETS.meets = () => (
  <>
    <H a={t('Interviews')} />
    <div className="lines">
      <Li
        pic={<Face p={P[0]} s="46" />}
        a={nm(P[0]) + C() + word('Front desk')}
        b={nm(CO.failaka) + C() + MEET().when}
        end={S.ok.meet === 'yes' ? t('Confirmed') : S.ok.meet === 'no' ? t('Not coming') : ''}
        f={() => open('meet', 'co')}
      />
      {S.f.meets &&
        S.f.meets.map((m, at_) => (
          <Li
            key={at_}
            pic={<Face p={P[m.id]} s="46" />}
            a={nm(P[m.id])}
            b={m.on + ' ' + m.at}
            f={() => open('score', m.id)}
          />
        ))}
      <Li
        pic={<Face p={P[17]} s="46" />}
        a={nm(P[17]) + C() + word('Event host')}
        b={nm(CO.seef) + C() + t('Yesterday')}
        end={
          val('score17', 'Overall')
            ? t('{a} of {b}', {
                a: val('score17', 'Overall'),
                b: 5,
              })
            : t('Write it up')
        }
        hot={!val('score17', 'Overall')}
        f={() => open('score', 17)}
      />
    </div>
  </>
);
SHEETS.meetnew = ({ a: id }) => (
  <>
    <H
      a={t('Interview {n}', {
        n: first(P[id]),
      })}
      pic={<Face p={P[id]} s="64" />}
    />
    <Form
      id={'mn' + id}
      save={t('Send the invite')}
      done={t('{n} will confirm the time', {
        n: first(P[id]),
      })}
      fields={[
        ['Day', '2026-12-24', 'date', 'must'],
        ['Time', '17:00', 'time', 'must'],
        ['How', 'Video call', ['Video call', 'At the store', 'Phone']],
        ['Something to prepare', '', 'area'],
      ]}
      then={(v) => {
        S.f.meets = [
          ...(S.f.meets || []),
          {
            id,
            on: v.Day,
            at: v.Time,
          },
        ];
      }}
    />
  </>
);
SHEETS.score = ({ a: id }) => (
  <>
    <H
      a={t('How did {n} do?', {
        n: first(P[id]),
      })}
      pic={<Face p={P[id]} s="64" />}
    />
    <Form
      id={'score' + id}
      fields={[
        ...(S.f.qs || QS).map((q) => [q, 0, 'dots']),
        ['Overall', 0, 'dots', 'must'],
        ['Your notes', '', 'area'],
        ['Next step', 'Offer the job', ['Offer the job', 'Second interview', 'Not this time']],
      ]}
    />
    <Go x={[[t('Print or save as PDF'), () => print()]]} />
  </>
);
export const QS = ['On time and ready', 'Talks to customers well', 'Knows the work'];

/* real downloads, as a plain table every spreadsheet opens */
/* says whether there is a file, so nothing is marked as done without one */
export const save_ = (name, rows) => {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(
        ['\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')],
        {
          type: 'text/csv',
        },
      ),
    );
    a.download = 'demo-' + name + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) {
    toast(t('The file could not be made. Try again.'));
    return false;
  }
  toast(
    t('File made: {n}', {
      n: 'demo-' + name + '.csv',
    }),
  );
  return true;
};
