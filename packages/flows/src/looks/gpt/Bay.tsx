import { useId } from 'react';

// A panoramic corniche. The same shoreline is used in the wide and narrow crops.
export function Bay() {
  const key = useId().replaceAll(':', '');
  const id = (s: string) => key + s;
  const fill = (s: string) => 'url(#' + id(s) + ')';
  const fronds = [-75, -52, -28, -2, 26, 54, 78];
  return (
    <svg
      viewBox="0 0 820 304"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden
      className="nx-bay"
    >
      <defs>
        <linearGradient id={id('sky')} x2="0" y2="1">
          <stop stopColor="#7188fc" />
          <stop offset=".58" stopColor="#c7c1ff" />
          <stop offset=".83" stopColor="#ffd4ae" />
        </linearGradient>
        <linearGradient id={id('sea')} x2=".2" y2="1">
          <stop stopColor="#6dd9e5" />
          <stop offset="1" stopColor="#456aef" />
        </linearGradient>
        <linearGradient id={id('globe')}>
          <stop stopColor="#282897" />
          <stop offset=".55" stopColor="#2aaaca" />
          <stop offset="1" stopColor="#91f2c6" />
        </linearGradient>
        <linearGradient id={id('shaft')}>
          <stop stopColor="#4749c8" />
          <stop offset=".6" stopColor="#ac95f4" />
          <stop offset="1" stopColor="#ffdfbe" />
        </linearGradient>
        <pattern id={id('tile')} width="7" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 5 3.5 0 7 5l-3.5 5Z" fill="none" stroke="#e9faff" strokeWidth=".8" opacity=".48" />
        </pattern>
        <pattern id={id('windows')} width="7" height="6" patternUnits="userSpaceOnUse">
          <path stroke="#fce2c4" strokeWidth="1.8" d="M0 2h2.8" />
        </pattern>
        <g id={id('palm')} fill="currentColor">
          <path d="M-5 0Q-22-58 0-116Q-11-57 5 0" />
          {fronds.map((i) => (
            <path
              key={i}
              transform={'translate(0 -111) rotate(' + i + ')'}
              d="M0 0Q-18-25 6-57L5-38 9-44 8-30 12-36 10-19Z"
            />
          ))}
          <path d="M-1-112q-48-11-56 33l12-15v7l10-14 1 7 16-12v6l16-10M0-112q42-7 52 35l-13-14v7l-7-12v7l-7-12v6l-16-10v6Z" />
        </g>
      </defs>
      <path fill={fill('sky')} d="M0 0h820v304H0z" />
      <circle fill="#ffb17b" cx="572" cy="145" r="88" />
      <circle fill="#ffd06d" cx="572" cy="145" r="76" />
      <g fill="#fff1de">
        <path d="M270 101h167q-4-8-32-10-4-16-28-10-26-45-56-1-26-7-30 13Z" />
        <path d="M600 96h180q-18-13-38-11-21-27-49-6-30-9-40 7Z" />
        <path d="M422 138h144q-30-10-60-9-24-15-49 1Z" />
      </g>
      <g fill="#8174d5">
        {Array.from({ length: 40 }, (_, i) => {
          const h = 8 + ((i * 37) % 45);
          return (
            <path key={i} transform={'translate(' + i * 22 + ' 227)'} d={'M0 0v-' + h + 'h19v' + h + 'Z'} />
          );
        })}
      </g>
      <path
        d="M250 220v-74h26v74h28v-77l28-7v84h66v-89q0-23 18-42v131h37v-69l23-11v80h36v-45h23v45Z"
        fill="#7462cf"
      />
      <path fill="#4e4ec6" d="M357 217V94l27-16q-11 80 13 139Z" />
      <path fill="#ffd4ab" d="M384 78q6 79 24 139h-11Q375 166 384 78" />
      <path fill={fill('windows')} d="M357 216V95l13-9v130M312 222v-77h10v77M462 217v-61h8v61" />
      <path d="M0 229h820v75H0z" fill={fill('sea')} />
      <path d="M524 219h88l-26 14 23 7-65 4 50 9-44 3 25 8-102-4 44-11-28-8 59-4Z" fill="#ffe1a0" />
      <g fill="#fff">
        {Array.from({ length: 28 }, (_, i) => (
          <rect
            rx="1"
            key={i}
            x={200 + ((i * 43) % 630)}
            y={231 + ((i * 13) % 70)}
            width={6 + ((i * 19) % 52)}
            height={1.8}
            opacity={i % 2 ? 0.85 : 0.5}
          />
        ))}
      </g>
      {[
        { x: 642, y: 122, r: 24, h: 48 },
        { x: 571, y: 113, r: 31, h: 10 },
      ].map(({ x, y, r, h }) => (
        <g key={x}>
          <path d={'M' + x + ' ' + h + 'l15 ' + (223 - h) + 'h-30Z'} fill={fill('shaft')} />
          <circle cx={x} cy={y} r={r} fill={fill('globe')} />
          <circle cx={x} cy={y} r={r} fill={fill('tile')} />
          <path
            fill="#dedaff"
            d={
              'M' + (x - r) + ' ' + (y - 4) + 'q' + r + ' 5 ' + 2 * r + ' 0v4q-' + r + ' 5 -' + 2 * r + ' 0Z'
            }
          />
          <path
            stroke="#1d277d"
            strokeWidth="3"
            d={'M' + (x - r) + ' ' + (y + 2) + 'q' + r + ' 5 ' + 2 * r + ' 0'}
          />
        </g>
      ))}
      <circle cx="571" cy="59" r="13" fill={fill('globe')} />
      <path d="M558 59h26" stroke="#fffaf5" strokeWidth="3" />
      <path d="M604 219l8-148 6 148Z" fill={fill('shaft')} />
      <path
        fill="#4139a8"
        d="M0 226q90-21 131-14l74-13 56 9 99-5 115 20 41 2 36-5q22-28 43-6l31-7 109 8q79 5 85 7v9H0Z"
      />
      <path d="M255 226h565" stroke="#ffac81" strokeWidth="3" strokeDasharray="9 5 3 4" />
      <g transform="translate(454 254)">
        <path fill="#2a286f" d="M-44-12q42 11 89-1l-20 14h-51Z" />
        <path stroke="#552575" strokeWidth="2" d="M3-6v-62" />
        <path d="m6-62 30 43-30 7ZM0-57l-34 37 34 8Z" fill="#fffbdf" />
        <path fill="#fc8159" d="M6-62v50l14-3Z" />
      </g>
      <g fill="none" stroke="#2b286d" strokeWidth="2.3" strokeLinecap="round">
        <path d="M439 69q8-1 12 5 2-7 10-9M461 53q5-1 8 4 2-5 7-6M414 65q5-1 7 4 2-6 8-6M667 101q8-2 10 5 3-7 9-6" />
      </g>
      <g color="#4942ac">
        <use href={'#' + id('palm')} transform="translate(684 226) scale(.62)" />
        <use href={'#' + id('palm')} transform="translate(738 241) scale(.95)" />
      </g>
      <path d="M506 304q73-30 104-18l30-18q19-38 45-16l22-24q24-19 54 12l59-20v84Z" fill="#272778" />
      <use href={'#' + id('palm')} color="#171a55" transform="translate(760 291) scale(1.42) rotate(9)" />
      <path
        fill="#141641"
        d="M570 304q19-12 73-14-2-23-20-36 20-4 34 24-5-34 1-42 14 11 11 42 12-32 29-30-3 18-18 28 9-7 52-8l88-21v57Z"
      />
    </svg>
  );
}
