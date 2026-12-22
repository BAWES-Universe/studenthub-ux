import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.STUDENTHUB_URL;
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--disable-gpu', '--no-sandbox'],
});
try {
  for (const width of [1280, 390, 420, 480, 600]) {
    const ar = width === 390 || width === 480;
    const p = await b.newPage({
      viewport: { width, height: 850 },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    p.setDefaultTimeout(5000);
    const err = [];
    p.on('pageerror', (e) => err.push(e.message));
    const t = (en, rtl) => (ar ? rtl : en);
    const btn = (n) => p.getByRole('button', { name: n, exact: true }).first();
    const click = async (e, a) => btn(t(e, a)).click();
    const capture = async (title) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(100);
      const overflow = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            'html,main,.rs-list,.rs-detail,.nx-sheet,.nx-head,.nx-context,dialog[open]',
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 2)
          .map((el) => [el.className, el.scrollWidth - el.clientWidth]),
      );
      if (process.env.CAPTURE)
        await p.screenshot({ path: process.env.CAPTURE + '/' + width + title + '.jpg' });
      assert.deepEqual(overflow, [], width + title + ' ' + JSON.stringify(overflow));
    };
    await p.goto(base);
    if (ar) await click('عربي', 'عربي');
    await btn(t('Today', 'اليوم')).waitFor();
    await capture('welcome');
    if (width === 420) {
      await click('Account and settings');
      await click('Dark mode');
      await p.keyboard.press('Escape');
    }
    await click('Create account', 'إنشاء حساب');
    await click('Create demo account', 'إنشاء حساب تجريبي');
    await capture('work');
    await p.goto(base + '/staff/exceptions/A-001');
    await click('Accept demo invite · Staff', 'قبول الدعوة التجريبية · التوظيف');
    await click('Load disputed period', 'تحميل فترة الاعتراض');
    await p.locator('.rs-decision').waitFor();
    await capture('review');
    await p.locator('input[name="resolution-reason"]').fill('Demo store log');
    await p.reload();
    assert.equal(await p.locator('input[name="resolution-reason"]').inputValue(), 'Demo store log');
    await p.locator('.rs-agree input').check();
    await click('Save correction', 'حفظ التصحيح');
    await p.locator('.rs-decision').waitFor({ state: 'detached' });
    await capture('recorded');
    await p.keyboard.press('Control+k');
    const box = p.locator('dialog[open] input[type=search]');
    await box.fill(t('Fahaheel hours', 'ساعات الفحيحيل'));
    await box.press('Enter');
    await p.waitForURL(/exceptions\/ST-05$/);
    await p.goBack();
    await p.waitForURL(/exceptions\/A-001$/);
    await p.getByText('Demo store log', { exact: false }).first().waitFor();
    assert.deepEqual(err, []);
    console.log('passed', width, ar ? 'AR' : 'EN');
    await p.close();
  }
} finally {
  await b.close();
}
