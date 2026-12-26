import { useId } from 'react';
import { CO, ROLE_ICON } from './data/data';
import { LOGO } from './logo';
import { ar, t } from './core';

/* Everything a screen can show that is not words. The rules behind each one are in docs/BAR.md, "What each picture means".
   Nothing here depends on an industry or on a company: a new one needs no new drawing. */

/* ---------- the StudentHub mark: three people, a ring for the head and an arch for the body ---------- */
const FIGURE = ['M10 1.8a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4z', 'M3 22v-2.500a7 7 0 0 1 14 0V22'];
export const Mark = ({ s = 32, tile = true }) => (
  <svg className="mark" width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
    {tile && <rect width="64" height="64" rx="16" fill="#4354a5" />}
    <g fill="none" strokeWidth="2.900" strokeLinecap="round">
      <g stroke={tile ? '#fff' : 'currentColor'}>
        <path d="M23.100 20.300a6.050 6.050 0 1 0 3.150 7.600" />
        <path d="M14.600 48v-6a6.050 6.050 0 0 1 10.300-4.300" />
        <path d="M40.900 20.300a6.050 6.050 0 1 1-3.150 7.600" />
        <path d="M49.400 48v-6a6.050 6.050 0 0 0-10.300-4.300" />
      </g>
      <g stroke="#7ac2e4">
        <circle cx="32" cy="21.500" r="7.700" />
        <path d="M24.300 50.200v-7.600a7.700 7.700 0 0 1 15.400 0v7.600" />
      </g>
    </g>
  </svg>
);
export const Brand = () => (
  <span className="brand" role="img" aria-label="StudentHub">
    <Mark s={34} />
    <span className="logo" dangerouslySetInnerHTML={{ __html: LOGO }} />
  </span>
);
/* the same mark, large and quiet, behind every coloured panel */
export const Back = () => (
  <svg className="back" viewBox="0 0 64 64" aria-hidden="true">
    <g fill="none" strokeWidth="4" strokeLinecap="round">
      <circle className="b1" cx="17" cy="27" r="7.500" />
      <path className="b1" d="M9.500 60V49a7.500 7.500 0 0 1 15 0v11" />
      <circle className="b1" cx="50" cy="27" r="7.500" />
      <path className="b1" d="M42.500 60V49a7.500 7.500 0 0 1 15 0v11" />
      <circle className="b2" cx="33.500" cy="17" r="10" />
      <path className="b2" d="M23.500 64V46a10 10 0 0 1 20 0v18" />
    </g>
  </svg>
);

/* ---------- one person from the mark: solid = said yes, dashed = asked, orange ring = still missing ---------- */
export const Fig = ({ k = '' }) => (
  <svg className={'fig ' + k} viewBox="0 0 20 24" aria-hidden="true">
    <path d={FIGURE[0]} />
    <path d={FIGURE[1] + (k === 'on' ? 'z' : '')} />
  </svg>
);
export const Dots = ({ n, on = 0, half = 0 }) => (
  <span className="dots" role="img" aria-label={t('{a} of {b} filled', { a: on, b: n })}>
    {Array.from({ length: n }, (_, i) => (
      <Fig key={i} k={i < on ? 'on' : i < on + half ? 'half' : ''} />
    ))}
  </span>
);

/* ---------- a job is its kind of work: one line icon from a short fixed list, retail first ---------- */
const WORK = {
  till: 'M3.500 14.500h17V20h-17zM5.500 14.500 7 9h10l1.500 5.500M9 9V4.500h6V9M10 17.200h4',
  sales: 'M5 8.500h14l1 11.500H4zM8.800 11V7.200a3.200 3.200 0 0 1 6.400 0V11',
  stock: 'M4 7.800 12 4l8 3.800v8.400L12 20l-8-3.800zM4 7.800l8 3.900 8-3.900M12 11.700V20',
  fitting:
    'M12 9V7.900c0-1.100 1.900-1.300 1.900-3a1.900 1.900 0 0 0-3.800 0M12 9l8.300 6.300c1 .8.5 2.200-.7 2.200H4.400c-1.200 0-1.700-1.400-.7-2.200z',
  display:
    'M3.500 4h17v12.500h-17zM2 20h20M12 6.800a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM9.200 16.500v-1.200a2.800 2.800 0 0 1 5.600 0v1.200',
  coffee:
    'M4.500 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.500 10.500h1.300a2.300 2.300 0 0 1 0 4.600h-1.400M8.500 3v2.500M12.500 3v2.500',
  kitchen: 'M5 10h14v6.500a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.500 12H5M19 12h2.500M9.500 7V4M14.500 7V4',
  desk: 'M3.500 18.500h17M5.500 15.500a6.500 6.500 0 0 1 13 0zM12 9V6.500M10 6.500h4',
  events:
    'M3 7h18v3.200a1.900 1.900 0 0 0 0 3.700V17H3v-3.100a1.900 1.900 0 0 0 0-3.700zM14.500 7v1.500M14.500 11.300v1.500M14.500 15.500V17',
  promo:
    'M4 10v4.500h3.500l9.500 4V6l-9.500 4zM7.500 14.500 9 20h2.500l-1.200-4.400M19.800 10a3.200 3.200 0 0 1 0 4.500',
  delivery:
    'M2.500 6h11v10.500h-11zM13.500 10h4l4 3.500v3h-8M5 18a1.900 1.900 0 1 0 3.800 0A1.900 1.900 0 0 0 5 18zM15.500 18a1.900 1.900 0 1 0 3.800 0 1.900 1.900 0 0 0-3.800 0z',
  office: 'M5 5h14v10.500H5zM2.500 19.500h19',
  lead: 'M12 3.800a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 20v-1.500a6 6 0 0 1 12 0V20M18 3.500v5M15.500 6h5',
  any: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
};
export const RoleIc = ({ r, s = 26 }) => (
  <svg className="roleic" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
    <path d={WORK[ROLE_ICON[r] || 'any']} />
  </svg>
);

/* ---------- a company is its own logo, exactly as it uploaded it; with none, its first letter on grey ---------- */
const SAMPLE = {
  pearl: (
    <>
      <rect width="48" height="48" fill="#1f1a1c" />
      <path d="M8 27a16 16 0 0 0 32 0z" fill="none" stroke="#e9d8c3" strokeWidth="2.500" strokeLinejoin="round" />
      <circle cx="24" cy="19" r="6.500" fill="#fff" />
    </>
  ),
  books: (
    <>
      <rect width="48" height="48" fill="#fff" />
      <path
        d="M24 14c-4-3-9-3.500-14-3v23c5-.5 10 0 14 3 4-3 9-3.500 14-3V11c-5-.5-10 0-14 3zv23"
        fill="none"
        stroke="#a03123"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </>
  ),
  wave: (
    <>
      <rect width="48" height="48" fill="#0d6e6e" />
      <path
        d="M8 21c4-5 8-5 11 0s7 5 11 0 7-5 10 0M8 31c4-5 8-5 11 0s7 5 11 0 7-5 10 0"
        fill="none"
        stroke="#fff"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
    </>
  ),
};
export const CoLogo = ({ co, name, s: size = 48 }) => {
  const s = +size,
    c = CO[co] || { en: name, ar: name };
  return (
    <span
      className={'colog' + (c.logo ? '' : ' none')}
      style={{ width: s, height: s, fontSize: s * 0.46 }}
      aria-hidden="true"
    >
      {c.logo ? <svg viewBox="0 0 48 48">{SAMPLE[c.logo]}</svg> : ((ar() ? c.ar : c.en) || '?').replace(/^ال/, '')[0]}
    </span>
  );
};
/* the picture of a job in a list: the kind of work, with the company's logo on its corner */
export const JobPic = ({ r, co, s = 72 }) => (
  <span className="jobpic" style={{ width: s, height: s }}>
    <RoleIc r={r} s={s * 0.5} />
    {co && <CoLogo co={co} s={s * 0.4} />}
  </span>
);
/* the top of a panel about a job or a company */
export const Cover = ({ r, co }) => (
  <>
    <Back />
    <span className="cover">
      {r && (
        <span className="jobpic">
          <RoleIc r={r} s={32} />
        </span>
      )}
      {co && <CoLogo co={co} s={56} />}
    </span>
  </>
);

/* ---------- the egg: the start of something. whole = nothing yet, cracked = under way, hatched = done ---------- */
export const Egg = ({ step = 0, s = 132 }) => {
  const id = useId();
  return (
    <svg className={'egg e' + step} width={s} height={s} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse className="sh" cx="60" cy="109" rx="34" ry="5" />
      {step === 3 && (
        <g className="who1">
          <circle cx="60" cy="33" r="14" />
          <path d="M42 84V71a18 18 0 0 1 36 0v13" />
        </g>
      )}
      <clipPath id={id}>
        {step === 3 ? (
          <path d="M20 74l10-8 10 9 10-9 10 9 10-9 10 9 10-9 10 8v40H20z" />
        ) : (
          <rect width="120" height="120" />
        )}
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <path className="sl" d="M60 12c20 0 36 32 36 56a36 38 0 0 1-72 0C24 44 40 12 60 12z" />
        <path
          className="lo"
          d="M24.500 74c4 20 18 32 35.500 32s31.500-12 35.500-32c-6 14-19 21-35.500 21s-29.500-7-35.500-21z"
        />
      </g>
      {step === 1 && <path className="cr" d="M60 40l-7 10 10 6-7 10" />}
      {step === 2 && <path className="cr" d="M25 66l11-7 10 9 10-10 10 9 10-9 9 8 10-6" />}
    </svg>
  );
};

/* ---------- a person is their photo. These drawn faces stand in for photos, because everyone here is made up;
   someone with no photo is the figure from the mark, never initials ---------- */
export const Face = ({ p, s = 40, label }) => {
  if (!p.look || p.photo === false)
    return (
      <span
        className="face none"
        style={{ width: +s, height: +s }}
        role={label ? 'img' : null}
        aria-label={label}
        aria-hidden={label ? null : 'true'}
      >
        <Fig k="on" />
      </span>
    );
  const { skin, top, bg, hair, style, cloth } = p.look,
    face = <ellipse cx="20" cy="18.500" rx="7" ry="8.200" fill={skin} />;
  const eyes = (
    <>
      <g fill="#1d1420">
        <circle cx="17.200" cy="18.600" r=".95" />
        <circle cx="22.800" cy="18.600" r=".95" />
      </g>
      <path d="M17.500 22.300q2.500 2 5 0" fill="none" stroke="#1d1420" strokeWidth=".95" strokeLinecap="round" />
    </>
  );
  const body = (
    <>
      <path d="M6 42c0-9 6-12.500 14-12.500S34 33 34 42z" fill={top} />
      <path d="M17 24h6v5.500q-3 2.600-6 0z" fill={skin} />
      <path d="M17 26.200q3 2.200 6 0v1.300q-3 2-6 0z" fill="#000" opacity=".12" />
    </>
  );
  const by = {
    hijab: (
      <>
        {body}
        <path
          d="M20 6.500c-8 0-10.500 6-10.500 12.500 0 5-2 9-3 12 3 4 23 4.500 27 0-1-3-3-7-3-12C30.500 12.500 28 6.500 20 6.500z"
          fill={cloth}
        />
        <path d="M13 27.500c4 3.500 10 3.500 14.500-.5l2.500 4.500c-6 4-14 4-19.500 0z" fill="#000" opacity=".1" />
        {face}
      </>
    ),
    long: (
      <>
        <path d="M20 7c-8 0-10.300 5.500-10.300 12v11.500h20.600V19C30.300 12.500 28 7 20 7z" fill={hair} />
        {body}
        {face}
        <path
          d="M12.700 17.500c.3-5.500 3.500-7.800 8-7.800 4 0 6.600 2.600 6.700 7.800-3.500-.6-6.500-2.300-8.200-4.800-1.500 2.500-3.700 4.200-6.500 4.800z"
          fill={hair}
        />
      </>
    ),
    curly: (
      <>
        <g fill={hair}>
          <circle cx="12.500" cy="15" r="5" />
          <circle cx="27.500" cy="15" r="5" />
          <circle cx="16.500" cy="10.500" r="5" />
          <circle cx="23.500" cy="10.500" r="5" />
          <circle cx="11.500" cy="21" r="4.200" />
          <circle cx="28.500" cy="21" r="4.200" />
        </g>
        {body}
        {face}
        <path d="M13 16c1.500-4 4-4.800 7-4.800s5.500.8 7 4.800c-4-2-10-2-14 0z" fill={hair} />
      </>
    ),
    bun: (
      <>
        <circle cx="20" cy="6.800" r="4" fill={hair} />
        <path d="M20 8.500c-7 0-8.700 5-8.300 11h16.600c.4-6-1.300-11-8.300-11z" fill={hair} />
        {body}
        {face}
        <path
          d="M12.900 17c.5-4.500 3.500-6.600 7.100-6.600s6.600 2.100 7.100 6.600c-4.500-2.500-9.700-2.500-14.200 0z"
          fill={hair}
        />
      </>
    ),
    short: (
      <>
        {body}
        {face}
        <path
          d="M12.300 18c-1-7 3-10 7.900-10 5 0 8.400 3 7.500 10-1-2.800-1.700-4-2.700-4.900-3.500 1-7 .8-10-.3-1.200 1-2 2.500-2.700 5.200z"
          fill={hair}
        />
      </>
    ),
    curls: (
      <>
        {body}
        {face}
        <g fill={hair}>
          <circle cx="14" cy="12.500" r="3.400" />
          <circle cx="18" cy="10" r="3.600" />
          <circle cx="22.500" cy="10" r="3.600" />
          <circle cx="26" cy="12.500" r="3.400" />
        </g>
      </>
    ),
    beard: (
      <>
        {body}
        {face}
        <path
          d="M12.900 18.500c0 6 2.600 9.300 7.100 9.300s7.100-3.300 7.100-9.300c-1.200 2.300-2.600 2-4.300 1.900-1.900-.2-3.700-.2-5.600 0-1.700.1-3.100.4-4.300-1.900z"
          fill={hair}
        />
        <path
          d="M12.300 17.500c-1-6.500 3-9.500 7.900-9.500 5 0 8.400 3 7.500 9.500-1.200-3.500-3-5-7.700-5s-6.500 1.500-7.700 5z"
          fill={hair}
        />
        <path d="M17.800 22.800q2.200 1.500 4.400 0" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
      </>
    ),
    ghutra: (
      <>
        {body}
        <path
          d="M20 7c-7.500 0-9.800 4.500-9.800 10.500 0 5-1.700 9-3.700 14.500l7-1.500 1-9h11l1 9 7 1.500c-2-5.500-3.700-9.500-3.700-14.500C29.800 11.500 27.500 7 20 7z"
          fill="#fff"
        />
        {face}
        <path
          d="M12.300 15.500c1-4 4-5.300 7.700-5.300s6.700 1.300 7.700 5.300c-4.500-1.600-10.900-1.600-15.400 0z"
          fill="#fff"
        />
        <path d="M11 13.200c5-2.600 13-2.600 18 0" fill="none" stroke="#1a1a1a" strokeWidth="1.700" />
      </>
    ),
  };
  return (
    <svg
      className="face"
      width={s}
      height={s}
      viewBox="0 0 40 40"
      role={label ? 'img' : null}
      aria-label={label}
      aria-hidden={label ? null : 'true'}
    >
      <g clipPath="url(#round)">
        <rect width="40" height="40" fill={bg} />
        {by[style]}
        {eyes}
      </g>
    </svg>
  );
};
