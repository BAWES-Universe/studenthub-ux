import { useId } from 'react';
/** Paper-cut seafront. Decorative only. */
export function Coast({ coffee = true }: { coffee?: boolean }) {
  const uid = useId().replace(/[^a-z0-9]/gi, '');
  return (
    <svg className="sg-coast" viewBox="0 0 500 340" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id={uid + 'sun'} x2="0" y2="1">
          <stop stopColor="#ffba57" />
          <stop offset="1" stopColor="#ff7652" />
        </linearGradient>
        <linearGradient id={uid + 'paper'}>
          <stop stopColor="#fff1cc" />
          <stop offset=".28" stopColor="#fffef8" />
          <stop offset=".73" stopColor="#fff9ec" />
          <stop offset="1" stopColor="#eca36d" />
        </linearGradient>
        <linearGradient id={uid + 'foil'}>
          <stop stopColor="#4033cd" />
          <stop offset=".35" stopColor="#5952ff" />
          <stop offset=".83" stopColor="#4038ea" />
          <stop offset="1" stopColor="#2a249e" />
        </linearGradient>
        <path id={uid + 'shine'} d="M0-18Q1 0 16 0Q1 0 0 18Q-1 0-16 0Q-1 0 0-18" />
        <g id={uid + 'frond'}>
          <path d="M0 0Q16-46 95-31L75-26 64-28 67-25 47-21 35-22 38-19 26-15 21-17 21-13Z" />
        </g>
      </defs>
      <circle cx="313" cy="163" r="135" fill={'url(#' + uid + 'sun)'} />
      <path
        d="M36 134h163c-9-11-17-13-30-13-13-28-41-26-57-8-8-6-21-3-30 7-21-3-34 2-46 14M328 91h166c-8-11-23-14-39-14-17-24-50-19-57-5-16-6-27-2-34 9-15-2-26 1-36 10"
        fill="#fff8ed"
      />
      <path
        d="M73 254v-35h28v-18h10v-22l25-22v75h10v-28h14v-9h30v-39l14-10 12 10v49h18v-23h27v-11l17-12 17 12v46h14v-28h34v-38h13v-22h13v54h23v-18h8v-13h18v20h28v28h50v54Z"
        fill="#a79cfa"
      />
      <g fill="#4943bc">
        <path d="M345 253l10-218 10 218ZM381 253l6-187 7 187M407 253l3-136 5 136" />
        <circle cx="355" cy="101" r="10" />
        <circle cx="355" cy="146" r="19" />
        <circle cx="387" cy="135" r="13" />
      </g>
      <path d="M338 139h34l2 8h-38ZM375 130h24l1 5h-26Zm-30-31h20v4h-20Z" fill="#88e4ec" />
      <path d="M41 263q92-75 202-24 102-17 142-5 68-51 130-28v63H46Z" fill="#6557d6" />
      <path d="M28 269q87-30 193-17t282-4v93H26Z" fill="#69c9db" />
      <path
        d="M65 279h114m161-13h89m-261 15h198m44-3h75M307 291h87m-15 7h34"
        strokeWidth="3"
        stroke="#d8f5ff"
        strokeLinecap="round"
      />
      <g transform="translate(458 199) rotate(7)" fill="#22256b">
        <path d="M4 0Q30 67 12 148h-19Q13 66-2 0Z" />
        {[-37, -4, 32, 66].map((v) => (
          <use key={v} href={'#' + uid + 'frond'} transform={'rotate(' + v + ')'} />
        ))}
        {[-28, 5, 34, 72].map((v) => (
          <use key={v} href={'#' + uid + 'frond'} transform={'scale(-1 1) rotate(' + v + ')'} />
        ))}
      </g>
      <path d="M-28 342Q65 294 188 303q103 9 170-1 101-14 151-7v52Z" fill="#5048c4" />
      <path d="M3 336q187-48 318-25t207-42v80H2Z" fill="#252967" />
      <path
        d="M104 79q10-3 16 5 4-9 14-10m18 8q7 0 11 5 4-7 9-7M389 39q7 1 10 7 7-8 14-7"
        fill="none"
        stroke="#353489"
        strokeLinecap="round"
        strokeWidth="3"
      />
      {coffee ? (
        <g transform="rotate(-11 224 188)">
          <path d="M149 120 161 284Q229 310 293 284L307 120Z" fill={'url(#' + uid + 'paper)'} />
          <path d="M149 120q74 26 157 4l-2 23q-79 18-153-2Z" fill="#ce8d55" opacity=".36" />
          <path d="M152 161q78 20 152 0l-8 94q-64 23-137 0Z" fill={'url(#' + uid + 'foil)'} />
          <g fill="#fff0b5" transform="translate(226 215)">
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse key={i} transform={'rotate(' + 40 * i + ')'} rx="7.8" ry="17" cy="-18" />
            ))}
            <circle r="11.5" fill="#443ede" />
          </g>
          <path d="M145 106l9-21c14-14 131-16 149 0l8 21Z" fill="#252456" />
          <ellipse cx="228" cy="85" rx="74" ry="11" fill="#464278" />
          <path d="M189 84q14-4 77-2" stroke="#79769e" strokeLinecap="round" strokeWidth="3" />
          <path d="M139 108Q226 94 316 108v18q-94 16-177 0Z" fill="#1a1b47" />
          <ellipse cx="228" cy="108" rx="89" ry="8" fill="#35345e" />
          <path
            d="M205 60c-22-28 19-24-3-51 45 25 1 31 3 51m31-6c-9-18 9-19 6-33 23 19-1 22-6 33"
            fill="#fffdf5"
          />
        </g>
      ) : (
        <g fill="#fff1b4" transform="translate(213 171)">
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              width="24"
              height="95"
              x="-12"
              y="-111"
              rx="12"
              transform={'rotate(' + (360 / 14) * i + ')'}
            />
          ))}
          <circle fill="#4943bc" r="35" />
        </g>
      )}
      <use href={'#' + uid + 'shine'} transform="translate(81 182) scale(.8)" fill="#6155ee" />
      <use href={'#' + uid + 'shine'} transform="translate(319 52) scale(.64)" fill="#fffddd" />
      <use href={'#' + uid + 'shine'} transform="translate(337 213)" fill="#fffddd" />
    </svg>
  );
}
