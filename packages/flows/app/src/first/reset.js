import { AVAIL, BOARD, CLASSES, MYSHIFTS, P, REQS } from '../data/data';
import { S } from '../core';
import { PASTD } from '../worker/pages';

/* Someone's first day. Everything that comes from having used StudentHub is taken away; jobs to find stay. */
export const startFresh = () => {
  [CLASSES, MYSHIFTS, BOARD, REQS].forEach((list) => list.splice(0));
  /* only days they told us about themselves are theirs */
  PASTD.splice(0, PASTD.length, ...PASTD.filter((x) => x.missed !== undefined));
  AVAIL.clear();
  Object.assign(S, { fresh: true, offers: [], skills: [], areas: [] });
  Object.assign(P[0], { en: 'You', ar: 'أنت', fe: 'You', fa: 'أنت', photo: false, done: 0, verified: false });
};
/* the same page, on the other side of the first day */
export const flip = (hash) => {
  const url = new URL(location.href);
  if (S.fresh) url.searchParams.delete('state');
  else url.searchParams.set('state', 'new');
  url.hash = hash || (S.fresh && S.view !== 'hello' ? S.view : 'hello');
  location.href = url;
};
