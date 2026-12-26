/* What the browser checks may touch. Never used by the app itself. */
import * as core from './core';
import * as kit from './kit';
import * as data from './data/data';
import * as more from './data/more';
import { EVERY, OUT } from './every';
import { FIRST } from './first/pages';

export const expose = () => {
  window.sh = { ...core, ...kit, ...data, MGR: more.MGR, EVERY, OUT, FIRST };
};
