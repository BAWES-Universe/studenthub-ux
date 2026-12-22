import { companyById, type Store } from '../../data/mockData';
import { named, seed, type State } from './hub';
import {
  allocations,
  branches,
  emptyLedger,
  focusInvitation,
  focusPerson,
  sampleHours,
  stateOf,
  type Allocation,
} from './period';

// One comparison session. Reproduce an already available range of the January
// roster so both layouts open on identical, actionable records. Original preview
// progress is independent. A change to a row is never replayed over a saved row.
export const managed = branches.find((s) => s.id === 'ST-05')!;
export const workHistory = allocations.find((a) => a.personId === focusPerson.id && a.site.id === 'ST-02')!;
export const companyName = (site: Store, ar: boolean) =>
  named(companyById(site.companyId)!, ar).split(' (')[0];
export function initialDay() {
  const d = seed();
  d.current = focusInvitation.id;
  d.epoch = 'navigation';
  const book = emptyLedger();
  const stores = new Set(['ST-02', managed.id, 'ST-06']);
  for (const [index, a] of allocations.entries()) {
    if (!stores.delete(a.site.id) && a !== workHistory) continue;
    const [early, late] = sampleHours(index);
    const approved = a === workHistory;
    book.cells[a.id] = {
      early: early * 3600,
      late: late * 3600,
      version: approved ? 2 : 1,
      approved,
      history: [],
    };
  }
  d.ledger = book;
  return d;
}
export const atMyStore = (a: Allocation) =>
  a.site.id === managed.id && a.site.companyId === managed.companyId && a.personId !== focusPerson.id;
export function teamHours(d: State) {
  const { cells } = stateOf(d);
  return allocations
    .filter((a) => atMyStore(a) && !!cells[a.id])
    .sort((a, b) => Number(cells[a.id].approved) - Number(cells[b.id].approved));
}
export const myHistory = (d: State, personId: string, id: string) =>
  allocations.find((a) => a.id === id && a.personId === personId && stateOf(d).cells[a.id]?.approved);
