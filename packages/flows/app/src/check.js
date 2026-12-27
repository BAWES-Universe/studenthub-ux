/* What the browser checks may touch. Never used by the app itself. */
import * as core from './core';
import * as kit from './kit';
import * as data from './data/data';
import * as more from './data/more';
import { EVERY, OUT } from './every';
import { FIRST } from './first/pages';
import { readReply } from './team/reply';
import { readSheet } from './sheet';
import { basisOf, heldBack, readyToBill, sendBill, storeNames, unbilled } from './company/sheets';
import { draftOf, makeDraft } from './team/sheets';

export const expose = () => {
  window.sh = {
    ...core,
    ...kit,
    ...data,
    MGR: more.MGR,
    INV: more.INV,
    byDay: more.byDay,
    setHours: more.setHours,
    readReply,
    readSheet,
    bills: { basisOf, draftOf, heldBack, makeDraft, readyToBill, sendBill, storeNames, unbilled },
    EVERY,
    OUT,
    FIRST,
  };
};
