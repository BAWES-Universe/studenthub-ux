import { useState, useEffect, useRef } from 'react';
import { css } from './css';
import { AVAIL, DAYS, TODAY, WEEK } from './data/data';
import { S, ar, clock, day, draw, dshort, kwd, nowH, t } from './core';

export * from './core';
export * from './brand';

/* ---------- icons ---------- */
export const IC = {
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2 21 21',
  x: 'M6 6l12 12M18 6 6 18',
  down: 'M6 9l6 6 6-6',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  bag: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  coin: 'M3 7h18v11H3zM12 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  me: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
  board: 'M4 6h9M8 12h12M4 18h7',
  ask: 'M4 5h16v11H11l-5 4v-4H4z',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  inbox: 'M4 5h16v14H4zM4 14h5l1.500 2h3L15 14h5',
  people:
    'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 20c.6-3.600 3-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5.500a3.200 3.200 0 0 1 0 6M18 14.800c2 .7 3.200 2.500 3.500 5.200',
  sheet: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',
  pen: 'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',
  undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  shield: 'M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6zM9 12l2 2 4-4',
  pin: 'M12 21c5-5.500 7-8.700 7-11.500a7 7 0 1 0-14 0C5 12.300 7 15.500 12 21zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
};
export const Ic = ({ n, s = 20, flip }) => (
  <svg
    className={'ic' + (flip ? ' flip' : '')}
    width={s}
    height={s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={IC[n]} />
  </svg>
);
/* ---------- rolling money ---------- */
export const Roll = ({ v }) => (
  <span className="roll" dir="ltr" aria-label={kwd(v)}>
    {kwd(v)
      .split('')
      .map((c, i, a) =>
        /\d/.test(c) ? (
          <b key={a.length - i} aria-hidden="true">
            <s
              style={{
                transform: `translateY(${-c * 10}%)`,
              }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d, at_) => (
                <u key={at_}>{d}</u>
              ))}
            </s>
          </b>
        ) : (
          <em key={a.length - i} aria-hidden="true">
            {c}
          </em>
        ),
      )}
  </span>
);
export const useTick = (ms = 1000) => {
  const [, f] = useState(0);
  useEffect(() => {
    const i = setInterval(() => f((x) => x + 1), ms);
    return () => clearInterval(i);
  }, []);
};

/* ---------- slide the dot ---------- */
export const Slide = ({ label, done, tone }) => {
  const box = useRef(),
    [x, setX] = useState(0),
    drag = useRef(null),
    moved = useRef(false);
  const max = () => box.current.clientWidth - 64;
  const down = (e) => {
    drag.current = e.clientX;
    moved.current = false;
    box.current.setPointerCapture(e.pointerId);
    box.current.classList.add('live');
  };
  const move = (e) => {
    if (drag.current === null) return;
    const d = (e.clientX - drag.current) * (ar() ? -1 : 1);
    if (Math.abs(d) > 4) moved.current = true;
    setX(Math.max(0, Math.min(max(), d)));
  };
  const end = () => {
    if (drag.current === null) return;
    drag.current = null;
    box.current.classList.remove('live');
    if (x > max() * 0.72) {
      setX(max());
      navigator.vibrate && navigator.vibrate(12);
      setTimeout(() => {
        setX(0);
        done();
      }, 160);
    } else setX(0);
  };
  /* the phone took the finger away (a call, a scroll): that is not a decision */
  const drop = () => {
    drag.current = null;
    box.current.classList.remove('live');
    setX(0);
  };
  return (
    <button
      ref={box}
      className={'slide ' + (tone || '')}
      style={{
        '--x': `${x}px`,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={drop}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          done();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) done();
      }}
    >
      <span>{label}</span>
      <i>
        <Ic n="next" s="22" flip />
      </i>
    </button>
  );
};

/* ---------- a week, the canvas everything is judged on ---------- */
export const Week = ({ blocks, from = 7, to = 24, mini, paint, nowline, onPick, label }) => {
  useTick(30000);
  const span_ = to - from,
    paintOn = useRef(null),
    stopPaint = useRef(null),
    Pct = (h) => ((h - from) / span_) * 100 + '%';
  const cell = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.dataset && el.dataset.k;
  };
  const setCell = (k) => {
    if (!k) return;
    paintOn.current ? AVAIL.add(k) : AVAIL.delete(k);
    draw();
  };
  useEffect(() => () => stopPaint.current && stopPaint.current(), []);
  const hrs = Array.from(
    {
      length: Math.ceil(span_ / 3),
    },
    (_, i) => from + (from % 3 ? 3 - (from % 3) : 0) + i * 3,
  ).filter((h) => h < to);
  return (
    <div
      className={'week' + (mini ? ' mini' : '') + (paint ? ' paint' : '')}
      role={mini ? 'img' : null}
      aria-label={label}
    >
      {!mini && (
        <div className="wh">
          <span />
          {DAYS.map((d, i) => (
            <div key={i} className={i === TODAY && !paint ? 'now' : ''}>
              <span>{dshort(i)}</span>
              {!paint && <b>{WEEK[i]}</b>}
            </div>
          ))}
        </div>
      )}
      <div className="wb">
        {!mini && (
          <div className="hrs">
            {hrs.map((h, at_) => (
              <span
                key={at_}
                style={{
                  top: `${Pct(h)}`,
                }}
              >
                {clock(h)}
              </span>
            ))}
          </div>
        )}
        {!mini &&
          hrs.map((h, at_) => (
            <hr
              key={at_}
              style={{
                top: `${Pct(h)}`,
              }}
            />
          ))}
        {DAYS.map((_, d) => (
          <div
            key={d}
            className={'col' + (d === TODAY && !mini && !paint ? ' now' : '')}
            onPointerDown={
              paint &&
              ((e) => {
                const k = cell(e);
                if (!k) return;
                e.preventDefault();
                paintOn.current = !AVAIL.has(k);
                setCell(k);
                const mv = (ev) => setCell(cell(ev)),
                  off = () => {
                    removeEventListener('pointermove', mv);
                    removeEventListener('pointerup', u);
                    removeEventListener('pointercancel', u);
                    stopPaint.current = null;
                  },
                  u = () => {
                    off();
                    paint();
                  };
                stopPaint.current = off;
                addEventListener('pointermove', mv);
                addEventListener('pointerup', u);
                addEventListener('pointercancel', u);
              })
            }
          >
            {paint &&
              Array.from(
                {
                  length: span_,
                },
                (_, i) => {
                  const k = d + '-' + (from + i);
                  return (
                    <i
                      key={i}
                      data-k={k}
                      className={AVAIL.has(k) ? 'on' : ''}
                      role="checkbox"
                      tabIndex="0"
                      aria-checked={AVAIL.has(k)}
                      aria-label={day(d) + ' ' + clock(from + i)}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          AVAIL.has(k) ? AVAIL.delete(k) : AVAIL.add(k);
                          draw();
                        }
                      }}
                    />
                  );
                },
              )}
            {blocks
              .filter((b) => b.d === d)
              .map((b) => (
                <div
                  key={b.id}
                  className={'blk ' + b.kind}
                  style={css(`top:${Pct(b.s)};height:${((Math.min(b.e, to) - b.s) / span_) * 100}%;`)}
                  onClick={onPick && b.pick && (() => onPick(b))}
                >
                  {!mini && (
                    <>
                      <b>{b.label}</b>
                      {b.e - b.s >= 3 && (
                        <span>
                          {b.from
                            ? t('From {d}', {
                                d: b.from,
                              })
                            : clock(b.s, 1) + '–' + clock(b.e, 1)}
                        </span>
                      )}
                    </>
                  )}
                </div>
              ))}
            {nowline && d === TODAY && nowH() < 24 && (
              <div
                className="nowl"
                style={{
                  top: `${Pct(nowH())}`,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------- side pane on a computer, a sheet you can pull down on a phone ---------- */
export const Pane = ({ title, close, children, cls, top }) => {
  const el = useRef(),
    y = useRef(null),
    was = useRef(document.activeElement);
  useEffect(() => {
    el.current.focus({
      preventScroll: true,
    });
    const k = (e) => {
      if (e.key === 'Escape' && !S.palette && (top || !S.stack.length)) {
        e.stopImmediatePropagation();
        close();
      }
      /* Tab stays inside while the page behind is covered */
      if (e.key === 'Tab' && !S.palette && (top || !S.stack.length)) {
        const all = [
            ...el.current.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex="0"]'),
          ].filter((x) => !x.disabled && x.getClientRects().length),
          here = document.activeElement,
          end = e.shiftKey ? all[0] : all[all.length - 1];
        if (all.length && (here === end || here === el.current || !el.current.contains(here))) {
          if (here === el.current && !e.shiftKey) return;
          e.preventDefault();
          (e.shiftKey ? all[all.length - 1] : all[0]).focus();
        }
      }
    };
    addEventListener('keydown', k);
    return () => {
      removeEventListener('keydown', k);
      was.current &&
        was.current.focus &&
        was.current.focus({
          preventScroll: true,
        });
    };
  }, []);
  const dn = (e) => {
    y.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    el.current.style.transition = 'none';
  };
  const mv = (e) => {
    if (y.current !== null) el.current.style.transform = `translateY(${Math.max(0, e.clientY - y.current)}px)`;
  };
  const upp = (e) => {
    if (y.current === null) return;
    const d = e.clientY - y.current;
    y.current = null;
    el.current.style.transition = '';
    el.current.style.transform = '';
    if (d > 90) close();
  };
  return (
    <>
      <div className="veil" onClick={close} />
      <aside
        className={'pane ' + (top ? 'top ' : '') + (cls || '')}
        ref={el}
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="grab" onPointerDown={dn} onPointerMove={mv} onPointerUp={upp} onPointerCancel={upp}>
          <i />
        </div>
        <button className="round shut" onClick={close} aria-label={t('Close')}>
          <Ic n="x" />
        </button>
        <div className="pin">{children}</div>
      </aside>
    </>
  );
};
export const Chip = ({ on, children, onClick }) => (
  <button className={'chip' + (on ? ' on' : '')} aria-pressed={!!on} onClick={onClick}>
    {children}
  </button>
);
