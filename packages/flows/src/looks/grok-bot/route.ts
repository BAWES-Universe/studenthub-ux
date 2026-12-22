import type { Role, Route } from './types';

export function parseRoute(hash = window.location.hash): Route {
  const raw = hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] !== 'grok-bot') return { name: 'home' };
  const a = parts[1];
  const b = parts[2];
  const c = parts[3];
  if (!a) return { name: 'discover' };
  if (a === 'discover') return { name: 'discover', inviteId: b };
  if (a === 'invite' && b) return { name: 'invite', inviteId: b };
  if (a === 'case' && b) return { name: 'case', caseId: b };
  if (a === 'worker') return { name: 'worker', page: b ?? 'today' };
  if (a === 'employer') return { name: 'employer', page: b ?? 'requests' };
  if (a === 'staff') return { name: 'staff', page: b ?? 'search', candidateId: c };
  if (a === 'admin') return { name: 'admin', page: b ?? 'orgs' };
  if (a === 'finance') return { name: 'finance', page: b ?? 'hours' };
  if (a === 'brick') return { name: 'brick' };
  return { name: 'discover' };
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/grok-bot';
    case 'discover':
      return route.inviteId ? `#/grok-bot/discover/${route.inviteId}` : '#/grok-bot/discover';
    case 'invite':
      return `#/grok-bot/invite/${route.inviteId}`;
    case 'case':
      return `#/grok-bot/case/${route.caseId}`;
    case 'worker':
      return `#/grok-bot/worker/${route.page}`;
    case 'employer':
      return `#/grok-bot/employer/${route.page}`;
    case 'staff':
      return route.candidateId
        ? `#/grok-bot/staff/${route.page}/${route.candidateId}`
        : `#/grok-bot/staff/${route.page}`;
    case 'admin':
      return `#/grok-bot/admin/${route.page}`;
    case 'finance':
      return `#/grok-bot/finance/${route.page}`;
    case 'brick':
      return '#/grok-bot/brick';
  }
}

export function go(route: Route) {
  const next = hrefFor(route);
  if (window.location.hash !== next) window.location.hash = next;
}

export function roleHome(role: Role): Route {
  if (role === 'worker') return { name: 'discover' };
  if (role === 'employer') return { name: 'employer', page: 'requests' };
  if (role === 'staff') return { name: 'staff', page: 'search' };
  if (role === 'admin') return { name: 'admin', page: 'orgs' };
  return { name: 'finance', page: 'hours' };
}
