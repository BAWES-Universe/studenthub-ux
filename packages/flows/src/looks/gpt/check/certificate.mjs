import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--disable-gpu'],
});
try {
  for (const ar of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: ar ? 390 : 1200, height: 850 },
      isMobile: ar,
      hasTouch: ar,
    });
    page.on('pageerror', (e) => console.warn(e.message));
    page.setDefaultTimeout(6000);
    const t = (e, a) => (ar ? a : e);
    const click = async (e, a) => {
      const b = page.getByRole('button', { name: t(e, a), exact: true });
      if (ar) await b.tap();
      else await b.click();
    };
    const shot = async (label) => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    };
    const route = (s) => page.goto(process.env.STUDENTHUB_URL + '/' + s);
    const body = () => page.locator('body').innerText();
    try {
      await route('staff/letters');
      if (ar) await click('عربي', 'عربي');
      await click('Create demo account', 'إنشاء حساب تجريبي');
      await click('Accept demo invite · Staff', 'قبول الدعوة التجريبية · التوظيف');
      async function download(e, a, fragment) {
        const [dl] = await Promise.all([page.waitForEvent('download'), click(e, a)]);
        assert.ok(dl.suggestedFilename().includes(fragment));
        console.log(dl.suggestedFilename());
      }
      await click('New manual certificate', 'شهادة يدوية جديدة');
      await page.locator('dialog select').selectOption({ index: 1 });
      await page.locator('input[type=date]').first().fill('2027-01-20');
      await page.locator('input[type=date]').last().fill('2027-01-30');
      await click('Save draft', 'حفظ المسودة');
      await click('Issue certificate', 'إصدار الشهادة');
      await click('Close', 'إغلاق');
      await click('Account and settings', 'الحساب والإعدادات');
      await click('Sign out', 'خروج');
      await route('worker/history');
      assert.doesNotMatch(await body(), /EXP-C-1020-1/);
      await click('Sign in to demo', 'دخول الحساب التجريبي');
      await download('Download PDF', 'تنزيل PDF', 'DEMO-certificate-v1-EXP-C-1020-1');
      await click('View & history', 'عرض وسجل الإصدارات');
      await shot('certreal');
      await route('worker/history/C-1020~view~EXP-C-1001-1');
      await page.getByRole('alert').waitFor();
      console.log(ar, 'PASS');
    } catch (e) {
      console.log((await body()).slice(-1050));
      throw e;
    }
  }
} finally {
  await browser.close();
}
