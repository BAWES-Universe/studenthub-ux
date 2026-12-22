import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.STUDENTHUB_URL.split('#')[0];
assert.equal(new URL(base).hostname, '127.0.0.1', 'Run against the local Vite preview only');
const widths = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1280, 390];
const warmups = 5,
  runs = 30;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--disable-gpu', '--no-sandbox'],
});
const round = (n) => Number(n.toFixed(2));
function distribution(sample) {
  const sorted = sample.slice().sort((a, b) => a - b);
  const rank = (p) => round(sorted[Math.ceil(p * sample.length) - 1]);
  return { p50: rank(0.5), p95: rank(0.95), max: rank(1) };
}
try {
  console.log(
    JSON.stringify({
      browser: browser.version(),
      mode: 'headless, no GPU, no CPU or network throttling',
      base,
      widths,
      warmups,
      runs,
    }),
  );
  for (const width of widths) {
    const height = width === 390 ? 844 : 860;
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(4000);
    const faults = [];
    page.on('pageerror', (e) => faults.push(e.message));
    await page.addInitScript(() => {
      const shifts = [];
      const observer = new PerformanceObserver((list) => {
        for (const s of list.getEntries())
          shifts.push({ time: s.startTime, value: s.value, recent: s.hadRecentInput });
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      window.layout = () => {
        let first = -Infinity,
          last = -Infinity,
          sum = 0,
          cls = 0;
        for (const s of shifts.filter((s) => !s.recent)) {
          if (s.time - first >= 5000 || s.time - last >= 1000) {
            first = s.time;
            sum = 0;
          }
          last = s.time;
          sum += s.value;
          cls = Math.max(cls, sum);
        }
        return {
          cls,
          unexpected: shifts.filter((s) => !s.recent),
          recentInputShifts: shifts.filter((s) => s.recent).length,
        };
      };
      // Measure trusted browser input. Include at least one full render opportunity:
      // the first frame must contain the focused palette, or the matching visible row.
      // Re-check on the following frame, when that first frame has had a chance to paint.
      window.startMeasure = (mode, expected) => {
        const type = mode === 'search' ? 'input' : 'keydown';
        const visible = (node) => {
          if (!node || !node.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            return false;
          const b = node.getBoundingClientRect();
          return (
            b.width > 0 &&
            b.height > 0 &&
            b.bottom > 0 &&
            b.top < innerHeight &&
            b.right > 0 &&
            b.left < innerWidth
          );
        };
        const ready = () => {
          if (mode === 'search') {
            const people = document.querySelectorAll('.pg-person');
            return (
              people.length === 1 &&
              people[0].dataset.item === expected &&
              visible(people[0]) &&
              document.querySelector('.pg-result-head bdi')?.textContent === '1'
            );
          }
          const input = document.querySelector('dialog[open] input[type=search]');
          return (
            input === document.activeElement &&
            visible(input) &&
            visible(document.querySelector('.sg-results button'))
          );
        };
        window.measured = new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(Error('Missing rendered ' + mode + ' for ' + expected)),
            2500,
          );
          const begin = (e) => {
            if (!e.isTrusted) return;
            if (
              mode === 'search'
                ? !e.target.matches('.pg-query input')
                : !e.ctrlKey || e.key.toLowerCase() !== 'k'
            )
              return;
            window.removeEventListener(type, begin, true);
            const start = e.timeStamp;
            let frame;
            function check() {
              if (ready()) {
                if (frame !== undefined) {
                  clearTimeout(timeout);
                  resolve({ frame, after: performance.now() - start });
                  return;
                }
                frame = performance.now() - start;
              } else frame = undefined;
              requestAnimationFrame(check);
            }
            requestAnimationFrame(check);
          };
          window.addEventListener(type, begin, true);
        });
      };
    });
    await page.goto(base + '#/gpt/next/staff/people');
    await page.getByRole('button', { name: 'Create demo account' }).click();
    await page.getByRole('button', { name: /Accept demo invite/ }).click();
    await page.locator('.pg-query input').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const candidates = await page
      .locator('.pg-person')
      .evaluateAll((rows) =>
        rows.map((row) => ({ id: row.dataset.item, name: row.querySelector('strong').textContent })),
      );
    assert(candidates.length > 1);
    const result = { width, height, records: candidates.length };
    await page.keyboard.press('/');
    assert(await page.locator('.pg-query input').evaluate((e) => document.activeElement === e));
    for (const mode of ['search', 'palette']) {
      const times = [];
      for (let k = -warmups; k < runs; k++) {
        const item = candidates[(k + warmups) % candidates.length];
        if (mode === 'search') await page.keyboard.press('Control+a');
        await page.evaluate(([mode, id]) => window.startMeasure(mode, id), [mode, item.id]);
        if (mode === 'search') await page.keyboard.insertText(k % 2 ? item.id : item.name);
        else await page.keyboard.press('Control+k');
        const measurement = await page.evaluate(() => window.measured);
        if (k >= 0) times.push(measurement);
        if (mode === 'palette') await page.keyboard.press('Escape');
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        );
      }
      result[mode] = {
        firstReadyFrameMs: distribution(times.map((x) => x.frame)),
        afterOneFrameMs: distribution(times.map((x) => x.after)),
        underTarget: times.filter((x) => x.after < (mode === 'search' ? 100 : 50)).length,
      };
      if (mode === 'search') {
        await page.locator('.pg-query input').fill('');
        assert.equal(await page.locator('.pg-person').count(), candidates.length);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(250);
      }
    }
    await page.waitForTimeout(600);
    result.layout = await page.evaluate(() => window.layout());
    assert.deepEqual(faults, []);
    console.log(JSON.stringify(result));
    await page.close();
  }
} finally {
  await browser.close();
}
