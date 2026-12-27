import { useEffect, useRef, useState } from 'react';
import { Chip, CoLogo, Egg, Ic, Pane, S, ar, dt, morph, num, t, toast } from './ui';
import { word } from './data/more';

/* ---------- one way to open anything: a record slides in, details open inside it ---------- */
Object.assign(S, {
  stack: [],
  f: {},
  ok: {},
  news: [],
  read: {},
  scope: null,
  as: null,
  fl: {},
  off: false,
});
export const SHEETS = {};
let sid = 0;
export const nextId = () => ++sid;
/* edit: the button already said "fix" or "add", so go straight to the form */
export const open = (n, a, edit) => {
  const deep = S.stack.length > 0;
  morph(() => {
    S.stack = [
      ...S.stack,
      {
        n,
        a,
        edit,
        k: nextId(),
        deep,
      },
    ];
    S.menu = false;
    S.palette = false;
  });
};
export const back = () =>
  morph(() => {
    S.stack = S.stack.slice(0, -1);
    if (S.stack.length) S.stack[S.stack.length - 1].deep = true;
  });
export const shut = () =>
  morph({
    stack: [],
  });
export const Stack = () => {
  const x = S.stack[S.stack.length - 1];
  if (!x) return null;
  const V = SHEETS[x.n];
  return (
    <Pane key={x.k} top title={t('Details')} close={back} cls={x.deep ? 'deep' : ''}>
      {S.stack.length > 1 && (
        <button className="backb" onClick={back}>
          <Ic n="back" flip />
          {t('Back')}
        </button>
      )}
      <V a={x.a} />
    </Pane>
  );
};

/* a remembered change, always with a way back */
export const doit = (fn, undo, msg) => {
  morph(fn);
  toast(msg, () => morph(undo), t('Undo'));
};
/* for a change that is already made: say so, with the way back */
export const said = (msg, undo) => toast(msg, () => morph(undo), t('Undo'));
export const mark = (k, v, msg) => {
  const o = S.ok[k];
  doit(
    () => {
      S.ok = {
        ...S.ok,
        [k]: v,
      };
    },
    () => {
      S.ok = {
        ...S.ok,
        [k]: o,
      };
    },
    msg,
  );
};
export const H = ({ a, b, pic }) => (
  <div className="shead">
    {pic}
    <div className="stackv">
      <h2>{a}</h2>
      {b && <p className="sub">{b}</p>}
    </div>
  </div>
);
/* one line of a list: a picture, two lines of words, a value. It is a button only when it opens something. */
export const Li = ({ pic, a, b, end, f, hot }) => {
  const Tag = f ? 'button' : 'div';
  return (
    <Tag onClick={f}>
      {pic}
      <span className="grow">
        <b>{a}</b>
        {b && (
          <>
            <br />
            <span className="sub sm">{dt(b)}</span>
          </>
        )}
      </span>
      {end && <span className={'num endv' + (hot ? ' hotv' : '')}>{dt(end)}</span>}
      {f && <Ic n="next" s={18} flip />}
    </Tag>
  );
};
export const Sec = ({ h, children, more }) => (
  <section className="secs">
    {h && <h3>{h}</h3>}
    <div className="lines">{children}</div>
    {more}
  </section>
);
export const Facts = ({ x }) => (
  <div className="facts">
    {x.map(([a, b], at_) => (
      <div key={at_}>
        <span className="sub sm">{a}</span>
        <b className="num">{dt(b)}</b>
      </div>
    ))}
  </div>
);
export const Pic = ({ co, s = 48 }) => <CoLogo co={co} s={s} />;
export const Go = ({ x, dis }) => (
  <div className="row wrap acts2">
    {x.filter(Boolean).map(([l, f, tone], at_) => (
      <button key={at_} className={'btn ' + (tone || 'pale')} disabled={dis} onClick={f}>
        {l}
      </button>
    ))}
  </div>
);
export const Note = ({ children }) => (
  <p
    className="sub sm"
    style={{
      margin: '14px 0',
    }}
  >
    {children}
  </p>
);

/* A place with nothing in it yet. It says what will be here, and gives the one thing to do about it.
   egg: 0 = nothing yet, 1 or 2 = under way, 3 = done. Leave it out for a search with no results. */
export const Empty = ({ egg, a, b, x, children }) => (
  <div className={'empty' + (egg === undefined ? ' small' : '')}>
    {egg !== undefined && <Egg step={egg} />}
    <h2>{a}</h2>
    {b && <p className="sub">{b}</p>}
    {children}
    {x && <Go x={x} />}
  </div>
);
export const Tags = ({ x }) => (
  <p className="tags">
    {x.map((v) => (
      <span key={v}>{word(v)}</span>
    ))}
  </p>
);

/* How a saved answer reads when nobody is editing it */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const reads = (v, type) => {
  if (type === 'yes') return v ? t('Yes') : t('No');
  if (Array.isArray(v)) return v.map(word).join(ar() ? '، ' : ', ');
  const day_ = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v);
  if (day_) return dt(+day_[3] + ' ' + MON[day_[2] - 1]) + ' ' + day_[1];
  return typeof v === 'string' && Array.isArray(type) ? word(v) : v;
};

/* "5 Jan" or "1 Jan 2026" as a date field wants it. This season runs over a new year, so no year means the next one from July. */
export const iso = (s) => {
  const m = /^(\d{1,2}) ([A-Z][a-z]{2})[a-z]*(?: (\d{4}))?$/.exec(s || ''),
    i = m ? MON.indexOf(m[2]) : -1;
  return i < 0 ? '' : [m[3] || (i > 6 ? 2026 : 2027), String(i + 1).padStart(2, '0'), m[1].padStart(2, '0')].join('-');
};
/* One form for everything that can be edited. check(answers) returns what is wrong in words, or nothing.
   rec: this is something that already exists, so it opens as facts to read, with a Change button. Only a new thing opens as a form. */
export const val = (id, k, d) => (S.f[id] && S.f[id][k] !== undefined ? S.f[id][k] : d);
export const Form = ({ id, fields, save, done, then, sync, check, stay, rec: record }) => {
  const [rec] = useState(record && !S.stack[S.stack.length - 1]?.edit);
  const [d, setD] = useState({}),
    filled = fields.some((f) => f[2] !== 'yes' && String(val(id, f[0], f[1]) || '').trim()),
    [edit, setEdit] = useState(!rec || !filled),
    [bad, setBad] = useState(false),
    [wrong, setWrong] = useState(''),
    get = (k, v) => (d[k] !== undefined ? d[k] : val(id, k, v)),
    set = (k, v) => {
      setBad(false);
      setWrong('');
      setD((was) => ({
        ...was,
        [k]: v,
      }));
    },
    [reading, setReading] = useState(false),
    turn = useRef(0);
  useEffect(() => () => void turn.current++, []);
  /* A csv is read, not only named, so what is in it can be checked. Until the newest choice is read there is no file:
     the one before it is gone, and a slow read that was replaced is ignored. */
  const read = async (k, file) => {
    const mine = ++turn.current;
    S.text = { ...S.text, [id]: undefined };
    S.pick = undefined;
    set(k, '');
    setReading(true);
    const text = await file.text().catch(() => null);
    if (mine !== turn.current) return;
    setReading(false);
    if (text === null) return setWrong(t('This file could not be read. Choose it again.'));
    S.text = { ...S.text, [id]: text };
    set(k, file.name);
  };
  const send = (e) => {
    e.preventDefault();
    if (reading) return;
    if (fields.some((f) => f[3] === 'must' && !String(get(f[0], f[1]) || '').trim())) return setBad(true);
    const o = S.f[id],
      v = {};
    fields.forEach((f) => (v[f[0]] = get(f[0], f[1])));
    /* a number is written as one, like 3.250. Anything else is asked again, never read as something near it. */
    if (fields.some((f) => f[2] === 'num' && !/^(\d+(\.\d+)?)?$/.test(String(v[f[0]] ?? '').trim())))
      return setWrong(t('Write numbers like 3.250, with a point and no commas'));
    const no = check && check(v);
    if (no) return setWrong(no);
    morph(() => {
      S.f = {
        ...S.f,
        [id]: {
          ...o,
          ...v,
        },
      };
      if (rec) {
        setEdit(false);
        setD({});
      } else if (!stay) S.stack = S.stack.slice(0, -1);
      then && then(v);
      sync && sync();
    });
    if (done !== '')
      toast(
        done || t('Saved'),
        then
          ? null
          : () =>
              morph(() => {
                S.f = {
                  ...S.f,
                  [id]: o,
                };
                sync && sync();
              }),
        t('Undo'),
      );
  };
  if (!edit)
    return (
      <div className="record">
        <dl>
          {fields.map(([k, v, type]) => {
            const x = reads(val(id, k, v), type);
            return (
              <div key={k}>
                <dt>{t(k)}</dt>
                <dd className={x ? '' : 'none'}>
                  {x ? /tel|email|url/.test(type) ? <bdi dir="ltr">{x}</bdi> : dt(x) : t('Not added yet')}
                </dd>
              </div>
            );
          })}
        </dl>
        <button className="btn pale" onClick={() => setEdit(true)}>
          <Ic n="pen" s={18} />
          {t('Change')}
        </button>
      </div>
    );
  return (
    <form className="form" onSubmit={send} noValidate>
      {fields.map(([k, v, type = 'text', x]) => {
        const cur = get(k, v),
          lab = t(k),
          miss = bad && x === 'must' && !String(cur || '').trim(),
          need = miss && (
            <span className="err" role="alert">
              {t('This is needed')}
            </span>
          ),
          fid = id + k.replace(/\W/g, '');
        if (Array.isArray(type))
          return (
            <fieldset key={k}>
              <legend>{lab}</legend>
              <div className="chips">
                {type.map((o, at_) => (
                  <Chip
                    key={at_}
                    on={Array.isArray(cur) ? cur.includes(o) : cur === o}
                    onClick={(e) => {
                      e.preventDefault();
                      set(k, Array.isArray(cur) ? (cur.includes(o) ? cur.filter((y) => y !== o) : [...cur, o]) : o);
                    }}
                  >
                    {word(o)}
                  </Chip>
                ))}
              </div>
            </fieldset>
          );
        if (type === 'yes')
          return (
            <label key={k} className="sw">
              <span className="grow">{lab}</span>
              <input type="checkbox" role="switch" checked={!!cur} onChange={(e) => set(k, e.target.checked)} />
              <i />
            </label>
          );
        if (type === 'file' || type === 'csv')
          return (
            <div key={k}>
              <span className="flab" id={fid}>
                {lab}
              </span>
              <label className="up">
                <input
                  type="file"
                  aria-labelledby={fid}
                  aria-describedby={fid + 'v'}
                  aria-invalid={miss}
                  accept={type === 'csv' ? '.csv,text/csv' : undefined}
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) type === 'csv' ? read(k, file) : set(k, file.name);
                  }}
                />
                <Ic n={cur ? 'check' : 'plus'} />
                <span className="grow" id={fid + 'v'}>
                  {cur || (type === 'csv' && reading ? t('Reading the file') : t('Choose a file'))}
                </span>
              </label>
              {need}
            </div>
          );
        if (type === 'dots')
          return (
            <fieldset key={k} className="score">
              <legend>{lab}</legend>
              <div
                className="row"
                style={{
                  gap: '4px',
                }}
              >
                {[1, 2, 3, 4, 5].map((n, at_) => (
                  <button
                    key={at_}
                    type="button"
                    aria-label={t('{a} of {b}', {
                      a: n,
                      b: 5,
                    })}
                    aria-pressed={cur >= n}
                    className={cur >= n ? 'on' : ''}
                    onClick={() => set(k, n)}
                  />
                ))}
              </div>
              {need}
            </fieldset>
          );
        return (
          <label key={k} htmlFor={fid}>
            <span className="flab">{lab}</span>
            {type === 'area' ? (
              <textarea id={fid} rows="4" value={cur} onChange={(e) => set(k, e.target.value)} />
            ) : (
              <input
                id={fid}
                type={type === 'num' ? 'text' : type}
                inputMode={type === 'num' ? 'decimal' : null}
                dir={/num|tel|email|url/.test(type) ? 'ltr' : null}
                value={cur}
                onChange={(e) => set(k, e.target.value)}
                aria-invalid={miss}
              />
            )}
            {need}
          </label>
        );
      })}
      {wrong && (
        <p className="err" role="alert">
          {wrong}
        </p>
      )}
      <div className="row">
        <button className="btn hot grow" type="submit" disabled={reading}>
          {save || t('Save')}
        </button>
        {rec && filled && (
          <button
            className="btn pale"
            type="button"
            onClick={() => {
              setD({});
              setEdit(false);
            }}
          >
            {t('Cancel')}
          </button>
        )}
      </div>
    </form>
  );
};
/* one-series bars, labelled directly */
export const Bars = ({ x, unit, label }) => {
  const m = Math.max(...x.map((i) => i[1]));
  return (
    <div className="hbars" role="table" aria-label={label}>
      {x.map(([a, v], at_) => (
        <div key={at_} role="row" title={a + ': ' + num(v)}>
          <span role="cell">{a}</span>
          <i>
            <u
              style={{
                width: `${(v / m) * 100}%`,
              }}
            />
          </i>
          <b role="cell" className="num">
            {num(v)}
            {unit || ''}
          </b>
        </div>
      ))}
    </div>
  );
};
