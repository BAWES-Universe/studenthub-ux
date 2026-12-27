import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/nunito-sans';
import '@fontsource-variable/readex-pro';
import './style.css';
import './words/ar-more';
import './words/ar-first';
import { S, VIEWS, draw, go, morph, onDraw, up } from './core';
import { App } from './app';
import { startFresh } from './first/reset';

/* One state object, one draw. Every change ends in draw(), which redraws the page before it returns. */
const root = createRoot(document.getElementById('app'));
onDraw(() => flushSync(() => root.render(<App />)));

const fromHash = () => {
  const view = location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.hasOwn(VIEWS, view) ? view : view ? 'lost' : null;
};
try {
  const kept = JSON.parse(sessionStorage.getItem('sh') || '{}');
  if (kept.lang) S.lang = kept.lang;
  S.dark = !!kept.dark;
} catch {
  /* private windows can refuse storage; the preview still works */
}
if (new URLSearchParams(location.search).get('state') === 'new') startFresh();
S.view = fromHash() || (S.fresh ? 'hello' : 'today');
draw();

const closed = { gap: null, pane: false, jobPane: false, palette: false, menu: false, stack: [] };
addEventListener('popstate', () => {
  const view = fromHash() || 'today';
  if (view !== S.view) morph({ view, ...closed });
});
addEventListener('hashchange', () => {
  const view = fromHash();
  if (view && view !== S.view) go(view);
});
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    up({ palette: !S.palette });
  } else if (e.key === 'Escape' && (S.palette || S.menu)) {
    /* one press closes one thing: the sheet underneath stays */
    e.stopImmediatePropagation();
    up({ palette: false, menu: false });
  }
});
let frame;
addEventListener('resize', () => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
});

/* the checks in tools/ read the app through this handle */
if (import.meta.env.DEV || location.search.includes('check')) import('./check').then((m) => m.expose());
