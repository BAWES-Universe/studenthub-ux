#!/usr/bin/env node
/* Checks the StudentHub design in a real browser, so a reviewer does not have to look for the same faults by hand.

   npm run build --prefix packages/flows
   node tools/ux-check.mjs                    everything (a few minutes)
   node tools/ux-check.mjs --quick            pages only, not every button of every feature
   node tools/ux-check.mjs --shots out/       also saves a picture of every page
   node tools/ux-check.mjs --url https://…/app/   a published preview instead of the local build

   Each fault is printed with the id of the rule it breaks in docs/BAR.md. Exit code 1 if there is any.
   A pass means these faults are absent. It does not mean the design is good: that is what the audit is for. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { args, opt, start } from './ux-lib.mjs';

const quick = args.includes('--quick');
const shots = opt('--shots');
const { base, browser, stop } = await start();

const faults = new Map();
const fault = (rule, where, what) => {
  const key = rule + ' ' + what;
  if (!faults.has(key)) faults.set(key, { rule, what, where: [] });
  faults.get(key).where.push(where);
};

const openApp = async (width, lang, fresh) => {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 900 ? 844 : 800 },
    colorScheme: 'dark', // a phone set to dark must still open StudentHub light
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fault('Q1', `${width} ${lang}`, 'error: ' + e.message.slice(0, 160)));
  page.on(
    'console',
    (m) => m.type() === 'error' && fault('Q1', `${width} ${lang}`, 'console: ' + m.text().slice(0, 160)),
  );
  await page.goto(`${base}?check${fresh ? '&state=new' : ''}`);
  await page.waitForFunction('window.sh');
  await page.evaluate((l) => {
    window.print = () => {};
    HTMLAnchorElement.prototype.click = () => {};
    sh.S.lang = l;
    sh.untranslated.on = true;
    sh.draw();
  }, lang);
  await page.evaluate(() => document.fonts.ready);
  return page;
};

/* runs in the page: what is wrong with what is on screen now */
const look = () => {
  const out = [];
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const name = (el) =>
    (el.innerText || el.getAttribute('aria-label') || el.className || el.tagName).toString().trim().slice(0, 40);
  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 1) out.push(['Q2', `page is ${over}px too wide`]);
  const bar = [...document.querySelectorAll('.bar .brand, .bar .who, .bar .tabs, .bar > .push')]
    .filter((e) => e.getBoundingClientRect().width > 0)
    .map((e) => [e.getBoundingClientRect(), e.className])
    .sort((a, b) => a[0].left - b[0].left);
  bar.forEach(([r, k], i) => {
    if (i && r.left - bar[i - 1][0].right < 6) out.push(['Q2', `top line: "${bar[i - 1][1]}" runs into "${k}"`]);
  });
  const big = [...document.querySelectorAll('.field > *')].find((e) => e.getBoundingClientRect().width > 48);
  if (big) out.push(['Q2', 'the picture of 225 people is not a small grid']);
  const pin = [...document.querySelectorAll('.pane .pin')].pop();
  if (pin && pin.scrollWidth - pin.clientWidth > 1)
    out.push(['Q2', `side pane is ${pin.scrollWidth - pin.clientWidth}px too wide`]);
  const text = document.querySelector('main').innerText + (pin ? pin.innerText : '');
  const bad = /undefined|NaN|\[object|\bnull\b/.exec(text);
  if (bad) out.push(['Q1', `shows "${bad[0]}"`]);
  if (text.replace(/A design preview.*|معاينة تصميم.*/, '').trim().length < 12) out.push(['E1', 'a blank page']);
  const rgb = (c) => {
    const cv = (window.__cv ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
    cv.clearRect(0, 0, 1, 1);
    cv.fillStyle = c;
    cv.fillRect(0, 0, 1, 1);
    const d = cv.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const lum = (c) => {
    const f = c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  };
  const back = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const st = getComputedStyle(e);
      if (st.backgroundImage !== 'none') return null;
      const c = rgb(st.backgroundColor);
      if (c[3] > 0.95) return c;
      if (c[3] > 0) return null;
    }
    return [255, 255, 255, 1];
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const s = n.data.trim(),
      el = n.parentElement;
    if (!s || el.closest('script,style,svg,.roll,.say,.foot-note,.brand,:disabled') || !seen(el)) continue;
    const st = getComputedStyle(el),
      px = parseFloat(st.fontSize);
    if (px < 12.9 && !el.closest('.colog')) out.push(['L4', `text of ${px}px: "${s.slice(0, 30)}"`]);
    const b = back(el);
    if (b) {
      const a = lum(rgb(st.color)),
        c = lum(b),
        ratio = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05),
        big = px >= 24 || (px >= 18.6 && +st.fontWeight >= 700);
      if (ratio < (big ? 3 : 4.5) - 0.05)
        out.push(['L5', `contrast ${ratio.toFixed(1)}: "${s.slice(0, 30)}" (${st.color})`]);
    }
  }
  for (const el of document.querySelectorAll('button,a[href],select,[role=checkbox]')) {
    if (!seen(el) || el.disabled || el.closest('.lane')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 39.5) out.push(['L6', `only ${Math.round(r.height)}px tall to press: "${name(el)}"`]);
    if (!el.textContent.trim() && !el.getAttribute('aria-label') && !el.title)
      out.push(['L7', `button with no name: ${el.outerHTML.slice(0, 140)}`]);
  }
  return out;
};
const report = (where, list) => list.forEach(([rule, what]) => fault(rule, where, what));

const missing = new Set();
let pages = 0,
  features = 0;
for (const fresh of [false, true])
  for (const lang of ['en', 'ar'])
    for (const width of [360, 390, 500, 960, 1280, 1440]) {
      if (quick && (width === 360 || width === 1440)) continue;
      let page = await openApp(width, lang, fresh);
      /* words the page asked for in Arabic and did not find; taken before a page is closed */
      const words = async () => {
        if (lang === 'ar') (await page.evaluate(() => [...sh.untranslated.seen])).forEach((w) => missing.add(w));
      };
      const views = await page.evaluate(() =>
        Object.keys(sh.VIEWS).filter((v) => !(sh.S.fresh && ['lost', 'setup'].includes(v))),
      );
      for (const v of views) {
        const where = `${v} ${width} ${lang}${fresh ? ' first day' : ''}`;
        await page.evaluate((x) => sh.go(x), v);
        await page.waitForTimeout(60);
        report(where, await page.evaluate(look));
        report(
          where,
          await page.evaluate((view) => {
            const out = [],
              shown = (q) => [...document.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().height > 0);
            const bg = getComputedStyle(document.body).backgroundColor;
            if (bg !== 'rgb(255, 255, 255)') out.push(['L1', 'does not open light: ' + bg]);
            if (!shown('.brand .mark').length) out.push(['B1', 'the StudentHub mark is not on the page']);
            if (!shown('main h1, main h2').length) out.push(['L7', 'no heading']);
            if (view === 'profile' && shown('main :is(input,textarea,select)').length)
              out.push(['P1', 'profile opens as a form']);
            return out;
          }, v),
        );
        if (v === 'hours' && !fresh) {
          /* the same page with the sheet in it, which is what the team looks at all day */
          await page.evaluate(() => sh.up({ sheet: 'ready' }));
          await page.waitForTimeout(60);
          report(where + ' with a sheet', await page.evaluate(look));
        }
        if (shots) {
          mkdirSync(shots, { recursive: true });
          await page.screenshot({ path: join(shots, `${fresh ? 'first-day' : 'full'}-${v}-${width}-${lang}.png`) });
        }
        pages++;
      }
      /* the first minute, question by question, and the lists a new person opens before there is anything in them */
      if (fresh) {
        await page.evaluate(() => {
          sh.S.areas = ['Salmiya'];
          sh.S.skills = ['Sales'];
          for (let h = 16; h < 22; h++) for (let d = 0; d < 7; d++) sh.AVAIL.add(d + '-' + h);
        });
        for (let n = 0; n <= 5; n++) {
          await page.evaluate((n) => {
            sh.S.f = { ...sh.S.f, hello: { name: 'Sara', kinds: ['Cashier'], at: n } };
            sh.go('hello');
          }, n);
          report(`first question ${n} ${width} ${lang}`, await page.evaluate(look));
          if (shots) await page.screenshot({ path: join(shots, `first-day-question-${n}-${width}-${lang}.png`) });
        }
        for (const [v, n, a] of [
          ['today', 'news'],
          ['find', 'apps'],
          ['profile', 'past'],
          ['profile', 'about'],
          ['profile', 'studies'],
          ['profile', 'papers'],
          ['profile', 'bank'],
          ['profile', 'links'],
          ['profile', 'free'],
          ['profile', 'skills'],
          ['profile', 'areas'],
          ['company', 'storeedit', 'new:dana'],
          ['company', 'invite'],
        ]) {
          await page.evaluate(
            ([v, n, a]) => {
              sh.go(v);
              sh.open(n, a);
            },
            [v, n, a],
          );
          report(`${n} ${width} ${lang} first day`, await page.evaluate(look));
          if (shots) await page.screenshot({ path: join(shots, `first-day-${n}-${width}-${lang}.png`) });
        }
        await page.evaluate(() => {
          sh.S.applied = ['j3'];
          sh.S.f = { ...sh.S.f, waiting: 'x' };
          sh.go('today');
          sh.go('coverage');
        });
      }
      /* records open to read, never as a form */
      if (!fresh)
        for (const [n, a] of [
          ['about'],
          ['studies'],
          ['bank'],
          ['links'],
          ['pedit', 4],
          ['bankof', 4],
          ['tags', 4],
          ['orgedit', 'dana'],
          ['storeedit', 'salmiya'],
          ['contactedit', 'dana'],
          ['grant', 1],
        ]) {
          const inputs = await page.evaluate(
            ([n, a]) => {
              sh.S.stack = [];
              sh.open(n, a);
              return document.querySelectorAll('.pane :is(input,textarea,select)').length;
            },
            [n, a],
          );
          if (inputs) fault('P2', `${n} ${width} ${lang}`, `"${n}" opens as a form with ${inputs} inputs`);
          report(`${n} ${width} ${lang}`, await page.evaluate(look));
        }
      /* every feature, then every button inside what it opens */
      if (!fresh && !quick && (width === 360 || width === 1440)) {
        const names = await page.evaluate(() => sh.EVERY.flatMap((g, i) => g[1].map((f, j) => [i, j, f[0]])));
        for (const [i, j, label] of names) {
          features++;
          const found = await page.evaluate(
            async ([i, j, lookSrc]) => {
              const look = new Function('return ' + lookSrc)(),
                S = sh.S,
                f = sh.EVERY[i][1][j],
                out = [];
              const run = () => {
                Object.assign(S, {
                  stack: [],
                  menu: false,
                  scope: null,
                  as: null,
                  palette: false,
                  fl: {},
                  q: '',
                  fullt: false,
                  ok: {},
                  f: {},
                  news: [],
                  prepared: false,
                  pane: false,
                  jobPane: false,
                  gap: null,
                  q1: null,
                  qk: '',
                  lost: null,
                });
                sh.draw();
                f[2]();
                sh.draw();
              };
              const wait = () => new Promise((r) => setTimeout(r));
              try {
                run();
                await wait();
                out.push(...look().map((x) => [...x, '']));
                const buttons = () =>
                  S.stack.length
                    ? [...document.querySelectorAll('.pane:last-of-type .pin button:not(.backb):not([type=submit])')]
                    : [];
                const count = Math.min(buttons().length, 16);
                for (let k = 0; k < count; k++) {
                  run();
                  const b = buttons()[k];
                  if (!b || b.disabled) continue;
                  const l = (b.innerText || b.ariaLabel || '').trim().replace(/\n/g, ' ').slice(0, 40);
                  b.click();
                  sh.draw();
                  await wait();
                  out.push(...look().map((x) => [...x, ' > ' + l]));
                }
              } catch (e) {
                out.push(['Q1', 'breaks: ' + e.message, '']);
              }
              return out;
            },
            [i, j, look.toString()],
          );
          for (const [rule, what, more] of found) fault(rule, `${label}${more} ${width} ${lang}`, what);
          /* one button turns the preview into someone's first day, which takes the sample records away: start over */
          if (await page.evaluate(() => sh.S.fresh)) {
            await words();
            await page.context().close();
            page = await openApp(width, lang, false);
          }
        }
      }
      await words();
      await page.context().close();
    }
await stop();

for (const w of missing) fault('A1', 'Arabic', `no Arabic for "${w}"`);
const list = [...faults.values()].sort((a, b) => a.rule.localeCompare(b.rule) || b.where.length - a.where.length);
for (const f of list)
  console.log(
    `${f.rule}  ${f.what}\n      ${f.where[0]}${f.where.length > 1 ? ` and ${f.where.length - 1} more` : ''}`,
  );
console.log(`\n${pages} pages looked at, ${features} features opened, ${list.length} faults.`);
process.exit(list.length ? 1 : 0);
