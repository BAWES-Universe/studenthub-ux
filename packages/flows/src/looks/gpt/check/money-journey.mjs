// Black-box Chromium journeys. Serve the chosen build on loopback and set
// STUDENTHUB_URL to the full entry URL. Timings measure automation only.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = new URL(process.env.STUDENTHUB_URL);
assert(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Use the isolated local demo');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--disable-gpu'],
});
const kwd = (fils) => (fils / 1000).toFixed(3) + ' KWD';
const id = (i) => 'A-' + String(i).padStart(3, '0');
const hours = [
  [5, 4.5],
  [4.5, 4],
  [4, 8],
  [8, 5],
];
// Independent expected values from the five stores' visible rate cards.
// Each row carries a separate 250 fils fee, including the second assignment.
const rows = Array.from({ length: 225 }, (_, index) => {
  const i = index + 1;
  const [a, b] = i === 1 ? [5.5, 4.5] : i === 2 ? [0, 4] : hours[index % 4];
  const store = i === 225 ? '02' : ['01', '02', '05', '06', '07'][index % 5];
  const company = store <= '02' ? '01' : store === '07' ? '05' : '04';
  const rate = company === '04' ? 2750 : 3000;
  const charge = company === '04' ? 4250 : 4750;
  const change = store === '01' ? a * 250 : 0;
  return {
    id: id(i),
    store,
    company,
    a,
    b,
    pay: (a + b) * rate + change,
    bill: (a + b) * charge + change + 250,
  };
});
const sum = (subset, key) => subset.reduce((value, row) => value + row[key], 0);
const affected = [22, 69, 138, 190, 225];
const input = (r, a = r.a) => [r.id, a, r.b].join('\t');
const bad = { 1: '5:30:00', 22: '4:80:00', 69: '-1', 138: '', 190: '99999' };
const messy = [
  'Assignment ID\t08–15\t16–31',
  ...rows.map((r, i) => input(r, bad[i + 1])),
  'A-225\t3\t3',
  'A-999\t3\t4',
].join('\n');
const repair = affected.map((i) => input(rows[i - 1])).join('\n');

async function trial(name, phone, run) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 860 },
    isMobile: phone,
    hasTouch: phone,
    locale: phone ? 'ar-KW' : 'en-US',
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url());
    return request.origin === url.origin ? route.continue() : route.abort();
  });
  page.setDefaultTimeout(5000);
  const began = performance.now();
  const log = (step) =>
    console.log(name, step, ((performance.now() - began) / 1000).toFixed(2) + 's elapsed (automation)');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const field = (name) => page.getByLabel(name, { exact: true });
  const dialog = page.getByRole('dialog');
  const press = (key) => page.keyboard.press(key);
  async function act(...steps) {
    for (const step of steps) {
      const el = typeof step === 'string' || step instanceof RegExp ? button(step) : step;
      await el.waitFor({ state: 'visible' });
      assert(await el.isEnabled(), 'Unavailable action ' + step);
      if (phone) await el.tap();
      else await el.press('Enter');
    }
  }
  async function check(name) {
    const box = field(name);
    await box.waitFor();
    assert(await box.isEnabled());
    if (!(await box.isChecked())) phone ? await box.tap() : await box.press('Space');
    assert(await box.isChecked());
  }
  const visible = (text) => page.getByText(text, { exact: true }).first().waitFor({ state: 'visible' });
  const main = page.getByRole('main');
  const content = async (loc = main) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
  async function bounds() {
    const [dir, width, scroll, inner] = await main.evaluate((el) => [
      getComputedStyle(el).direction,
      innerWidth,
      document.documentElement.scrollWidth,
      el.scrollWidth,
    ]);
    assert.equal(dir, phone ? 'rtl' : 'ltr');
    assert.equal(width, phone ? 390 : 1280);
    assert(scroll <= width && inner <= width, 'Unexpected horizontal overflow');
  }
  try {
    await page.goto(url.href);
    await button('Today').waitFor();
    await run({ page, button, field, dialog, press, act, check, visible, content, bounds, log });
    assert.deepEqual(errors, []);
    log('PASS');
  } catch (e) {
    console.error(name, 'failed near', (await content()).slice(0, 270));
    throw e;
  } finally {
    await page.close();
  }
}

async function roster({ page, button, field, dialog, press, act, check, visible, content, bounds, log }) {
  await act(/Run operations Recruit/, /Finance Finance Demo/, 'Create demo account');
  await visible(/No access/);
  await act('Accept demo invite · Finance', 'Roster');
  await button('Inspect A-001').waitFor();
  assert.equal(await button('Paste range').count(), 0);
  await act('Inspect A-001');
  assert.match(await content(dialog), /3.250 KWD.*5.000 KWD.*3.000 KWD.*4.750 KWD/);
  await press('Escape');
  await act('Run operations', /Enter January hours/, 'Accept demo invite · Staff', 'Paste range');
  await field('Spreadsheet rows').fill(messy);
  await visible(/220 valid · 7 excluded · 5 missing/);
  assert.match(await content(dialog), /Duplicate · both excluded.*Unknown or outside scope/);
  await act('Stage valid rows · 220');
  await button('Review all changes · 220').waitFor();
  log('220 staged, 7 excluded');
  await page.reload();
  await button('Review all changes · 220').waitFor();
  await act(button('Missing').first());
  assert.deepEqual(
    await button(/^Inspect A-/)
      .allTextContents()
      .then(async () =>
        button(/^Inspect A-/).evaluateAll((nodes) =>
          nodes.map((n) => n.getAttribute('aria-label') || n.innerText),
        ),
      ),
    affected.map((i) => 'Inspect ' + id(i)),
  );
  await act('Paste range');
  await field('Spreadsheet rows').fill(repair);
  await act('Stage valid rows · 5');
  await bounds();
  assert.equal(await field('A-001 08–15').inputValue(), '5:30:00');
  assert.equal(await field('A-002 08–15').inputValue(), '0');
  await field('A-001 08–15').press('Enter');
  assert(await field('A-002 08–15').evaluate((el) => el === document.activeElement));
  await press('Shift+Enter');
  assert(await field('A-001 08–15').evaluate((el) => el === document.activeElement));
  await press('Control+Enter');
  await button('Submit changes').waitFor();
  const preview = await content(dialog);
  assert(preview.includes('Pay · ' + kwd(sum(rows, 'pay'))));
  assert(preview.includes('Bill including fees · ' + kwd(sum(rows, 'bill'))));
  for (const r of rows) {
    const excerpt = preview.split(r.id + ' / ST-' + r.store + ' / CO-' + r.company)[1]?.slice(0, 75);
    assert(excerpt?.includes(kwd(r.pay) + ' / ' + kwd(r.bill)), 'Rate check ' + r.id);
  }
  await press('Escape');
  await act('Account and settings', 'Fail next save');
  async function submit() {
    await act('Review all changes · 225');
    assert(await button('Submit changes').isDisabled());
    await check('I reviewed these assignments');
    await press('Tab');
    assert(await button('Submit changes').evaluate((el) => el === document.activeElement));
    await press('Enter');
  }
  await submit();
  await visible(/The change was not saved/);
  assert.match(await content(), /Submitted 0 \/ 225/);
  await page.reload();
  await submit();
  await visible(/Saved to this browser · 225 assignments/);
  assert.match(await content(), /Submitted 225 \/ 225 Approved 0 Total hours 2413.5/);
  log(
    '225 submitted after forced failure and reload, 2413.5h, pay ' +
      kwd(sum(rows, 'pay')) +
      ', bill ' +
      kwd(sum(rows, 'bill')),
  );
  await act('Resolve hours', 'Open first record', 'Open approval workspace');
  await visible(/No access/);
  await act('Accept demo invite · Employer');
  await button('Review approval').waitFor();
  assert(!(await content(dialog)).includes('Worker pay'));
  // Closing a cross-workspace detail returns to the referring staff review.
  await press('Escape');
  await act('Run operations', /Employer Open/, 'Roster', 'Paste range');
  await field('Spreadsheet rows').fill('A-003\t5\t9');
  await visible(/Unknown or outside scope/);
  assert(await button('Stage valid rows · 0').isDisabled());
  await press('Escape');
  await field('Select all').press('Space');
  await act('Review approval · 91');
  const approval = await content(dialog);
  assert(!approval.includes('CO-04') && !approval.includes('CO-05'));
  await check('I reviewed these assignments');
  await act('Approve selected');
  await visible(/Saved to this browser · 91 assignments/);
  log('foreign row blocked and only 91 Dana lines approved');
  await act('Run operations', /Finance Finance Open/, 'Roster', /Dana Coffee House Draft/);
  const dana = rows.filter((r) => r.company === '01');
  const total = kwd(sum(dana, 'bill')).split(' ')[0];
  assert.match(await content(dialog), /91 \/ 91.*2969.000 KWD.*4665.625 KWD.*22.750 KWD.*4688.375 KWD/);
  await check('I reviewed the lines and totals');
  await act('Prepare payroll');
  const [download] = await Promise.all([page.waitForEvent('download'), act('Payroll review CSV')]);
  let csv = '';
  for await (const chunk of await download.createReadStream()) csv += chunk;
  const exported = csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.replaceAll('"', '').split(','));
  assert.equal(exported.length, dana.length);
  for (const r of dana) {
    const record = exported.find((cols) => cols[0] === r.id);
    assert.equal(record[1], 'ST-' + r.store);
    assert.equal(record[3], (r.pay / 1000).toFixed(3));
  }
  assert.equal(new Set(exported.map((cols) => cols[2])).size, 90);
  await check('I reviewed the lines and totals');
  await act('Issue invoice');
  await field(/Statement amount/).fill('4688.374');
  await check('I reviewed the lines and totals');
  assert(await button('Reconcile invoice').isDisabled());
  await visible(/Amount does not match/);
  await field(/Statement amount/).fill(total);
  await check('I reviewed the lines and totals');
  await act('Reconcile invoice');
  await visible(/Reconciled against the entered statement/);
  await page.reload();
  await button(/Dana Coffee House Reconciled 4688.375/).waitFor();
  await button(/Lulu Market Draft 4149.250/).waitFor();
  await button(/Failaka Fitness Draft 2257.750/).waitFor();
  log('91 CSV amounts verified, one-fils discrepancy rejected, exact amount reconciled');
  await act('Run operations', /Resolve disputed hours/);
  await visible(/Payroll or invoice locked/);
}

async function correction({ page, button, field, dialog, press, act, check, visible, content, bounds, log }) {
  await act(
    'Connections',
    button('Run operations').last(),
    '04 Review dispute',
    'Create demo account',
    'Accept demo invite · Staff',
    'Load disputed period',
  );
  await visible(/Disputed · on hold/);
  const snapshots = async () => {
    await act('Roster');
    const texts = [];
    for (const company of [/CO-01/, /CO-04/, /CO-05/]) {
      await act(company);
      texts.push(await content(dialog));
      await press('Escape');
    }
    return texts;
  };
  const before = await snapshots();
  assert.match(before[0], /2971.438 KWD.*4692.125 KWD.*A-001 · ST-01 · v2 31.500 KWD/);
  await act('Run operations', /Resolve disputed hours/, page.getByText(/Source, shifts and rates/));
  assert.match(await content(), /Recorded 6.25 h · Store 5.5 h/);
  assert(await button('Save correction').isDisabled());
  await field('Reason for the record').fill('Store log confirms a 45 minute break in the first window.');
  await check(/I checked the source/);
  await act('Save correction');
  await visible(/Correction saved/);
  log('saved correction v2 to v3');
  await page.reload();
  await button('Worker pay').waitFor();
  const article = await content(page.getByRole('article'));
  assert.match(article, /20.313 KWD → 17.875 KWD.*31.500 KWD → 27.750 KWD.*4692.125 KWD → 4688.375 KWD/);
  console.log('Resolved hours summary:', article.slice(0, 170));
  await act('Worker pay');
  await visible(/Corrected · 20.313 KWD → 17.875 KWD/);
  assert.match(await content(), /A-225.*28.500 KWD/);
  await act('Back', 'Finance invoices', 'Accept demo invite · Finance');
  await dialog.getByText('4688.375 KWD', { exact: true }).waitFor();
  assert.match(await content(dialog), /A-001 · ST-01 · v3 27.750 KWD/);
  await act('Close');
  await button(/CO-01/).waitFor();
  await act('Reconcile');
  await visible(/Client invoices/);
  console.log('Finance entry:', (await content()).slice(0, 290));
  await act('Run operations', /Enter January hours/);
  const after = await snapshots();
  assert.match(after[0], /2969.000 KWD.*4688.375 KWD.*A-001 · ST-01 · v3 27.750 KWD/);
  assert.deepEqual(before.slice(1), after.slice(1));
  const unchanged = (s) => s.match(/A-\d{3} · ST-\d{2} · v\d+ [\d.]+ KWD/g).slice(1);
  assert.equal(unchanged(before[0]).length, 90);
  assert.deepEqual(unchanged(before[0]), unchanged(after[0]));
  log('unrelated companies and all other 90 Dana lines unchanged');
}

async function arabic({ page, button, field, dialog, act, check, visible, content, bounds, log }) {
  await act('عربي', 'الروابط', 'إدارة العمليات', '04 مراجعة الاعتراض');
  await bounds();
  await act(
    'إنشاء حساب تجريبي',
    /قبول الدعوة التجريبية · التوظيف/,
    'تحميل فترة الاعتراض',
    page.getByText(/المصدر والفترات والأسعار/),
  );
  await bounds();
  assert.match(await content(), /6.25 س.*5.5 س.*20.313 KWD.*17.875 KWD/);
  await field('سبب القرار للسجل').fill('راجعت سجل الفرع وخصمت استراحة مدتها ٤٥ دقيقة.');
  await check(/راجعت المصدر/);
  await act('حفظ التصحيح', 'أجر العامل');
  await visible(/مصحح · 20.313 KWD → 17.875 KWD/);
  assert.match(await content(), /A-225.*28.500 KWD/);
  await bounds();
  log('disputed period corrected and both assignments verified');
  await act('رجوع', 'فواتير المالية', /قبول الدعوة التجريبية · المالية/);
  await dialog.getByText('4688.375 KWD', { exact: true }).waitFor();
  await bounds();
  assert.match(await content(dialog), /2969.000 KWD.*4688.375 KWD.*A-001 · ST-01 · v3 27.750 KWD/);
  await check('راجعت السطور والإجمالي');
  await act('تجهيز الرواتب');
  await check('راجعت السطور والإجمالي');
  await act('إصدار الفاتورة');
  await field(/مبلغ كشف الحساب/).fill('٤٦٨٨٫٣٧٥');
  await check('راجعت السطور والإجمالي');
  await act('مطابقة الفاتورة');
  await visible(/تمت المطابقة مع كشف الحساب/);
  await bounds();
  log('prepared payroll, issued and reconciled using Arabic numerals');
}

async function salary({ page, button, field, dialog, act, check, visible, content, log }) {
  await act(
    /Run operations Recruit/,
    /Finance Finance Demo/,
    'Create demo account',
    'Accept demo invite · Finance',
    'Salaries',
    /Dalal Al-Rashidi CTR-1046/,
  );
  await field('Adjustment ± (KWD)').fill('1.250');
  assert(await button('Save input').isDisabled());
  await field(/Reason for the change/).fill('Demo shift allowance.');
  assert.match(await content(dialog), /4 × 3.000 KWD.*13.250 KWD/);
  await act('Save input', 'Payroll');
  assert(await field('Select Noor Salem').isDisabled());
  await check('Select Dalal Al-Rashidi');
  await act('Review export · 1');
  assert.match(await content(dialog), /CTR-1046.*13.250 KWD/);
  await act('Prepare export');
  await visible(/Prepared for review only/);
  await act('Reconcile', /Failaka Fitness INV-1046/);
  assert.match(await content(dialog), /19.000 KWD.*47.500 KWD.*66.500 KWD/);
  await field(/Amount on the statement/).fill('66.499');
  assert(await button('Reconcile invoice').isDisabled());
  await field(/Amount on the statement/).fill('66.500');
  await check(/I matched this receipt/);
  await act('Reconcile invoice');
  await button(/INV-1046.*66.500 KWD Reconciled/).waitFor();
  await page.reload();
  await button(/INV-1046.*66.500 KWD Reconciled/).waitFor();
  await button(/INV-1042.*25.000 KWD Issued/).waitFor();
  log('13.250 salary, 66.500 invoice reconciled, 25.000 still issued');
}

try {
  for (const [name, phone, fn] of [
    ['dispute', false, correction],
    ['arabic', true, arabic],
    ['salary', false, salary],
    ['roster', false, roster],
  ]) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
    try {
      await trial(name, phone, fn);
    } catch (error) {
      console.error(error);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
