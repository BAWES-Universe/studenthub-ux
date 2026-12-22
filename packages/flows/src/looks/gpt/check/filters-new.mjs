import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--disable-gpu'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const base = process.env.STUDENTHUB_URL + '/';
  const hit = (x) => x.first().click();
  const b = (name) => hit(p.getByRole('button', { name, exact: typeof name === 'string' }));
  const q = (x) => hit(p.locator(x));
  const d = () => p.locator('dialog[open]').last();
  const esc = () => p.keyboard.press('Escape');
  const list = () =>
    p.locator('main:not([hidden]) .pg-person').evaluateAll((els) => els.map((x) => x.dataset.item));
  await p.goto(base + 'staff/people');
  await b('Create demo account');
  await b(/Accept demo invite/);
  await p.locator('[data-filters]').waitFor();
  const original = await list();
  for (let id = 1; id <= 28; id++) {
    await q('[data-filters]');
    const btn = d().locator('[data-filter="' + id + '"]');
    if ((await btn.getAttribute('aria-expanded')) !== 'true') await btn.click();
    const opt = d().locator('[data-value]');
    if (await opt.count()) await opt.first().click();
    else {
      const e = d().locator('.pg-bounds input');
      if (id === 3) await e.first().fill('23');
      else await e.last().fill('2026-06-30');
    }
    const apply = d().locator('.pg-facet-foot button').last();
    const expected = Number((await apply.innerText()).match(/\d+/)[0]);
    await apply.click();
    const rows = await list();
    assert.equal(rows.length, expected);
    if (rows.length === original.length) console.log('whole pool', id, rows.length);
    if (id === 3 && rows.length) {
      await q('[data-bookmark="' + rows[0] + '"]');
      const before = await list();
      await q('button[data-item="' + rows[0] + '"]');
      await d().waitFor();
      await esc();
      assert.deepEqual(await list(), before);
    }
    await b('Reset');
    assert.equal((await list()).length, original.length);
    process.stdout.write(id + '=' + expected + ' ');
  }
  console.log('Filters & return complete');
  await p.goto(base + 'finance/salary');
  await b(/Accept demo invite/);
  await b('Import Excel');
  assert(await d().getByRole('button', { name: 'Apply reviewed rows' }).isDisabled());
  await b(/^Use \d/);
  await b('Apply reviewed rows');
  const lines = p.locator('.mf-grid button[data-item]');
  await lines.first().focus();
  await p.keyboard.press('ArrowDown');
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.item),
    await lines.nth(1).getAttribute('data-item'),
  );
  await p.keyboard.press('Enter');
  await d().waitFor();
  console.log('Excel invalid → fix → commit, arrow + Enter review passed');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
