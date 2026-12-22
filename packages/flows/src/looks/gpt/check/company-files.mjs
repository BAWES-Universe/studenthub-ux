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
      await route('employer/hire');
      if (ar) await click('عربي', 'عربي');
      await click('Create demo account', 'إنشاء حساب تجريبي');
      await page.getByText(t('Start hiring', 'ابدأ التوظيف')).first().waitFor();
      await shot('blank');
      await click('Join a team', 'انضم إلى فريق');
      await page.locator('select').selectOption({ index: 1 });
      await click('Request team access', 'طلب صلاحية الفريق');
      assert.match(await body(), /No access|لا صلاحية/);
      await route('employer/hire/new');
      await click('Use example', 'استخدم المثال');
      await click('Account and settings', 'الحساب والإعدادات');
      await click('Fail next save', 'محاكاة فشل الحفظ');
      await click('Create company and hire', 'إنشاء الشركة والتوظيف');
      await page.reload();
      await click('Create company and hire', 'إنشاء الشركة والتوظيف');
      await click('Use example', 'استخدم المثال');
      await shot('hire');
      await click('Account and settings', 'الحساب والإعدادات');
      await click('Fail next save', 'محاكاة فشل الحفظ');
      await click('Save staffing draft', 'حفظ مسودة التوظيف');
      await page.reload();
      await click('Save staffing draft', 'حفظ مسودة التوظيف');
      await page.reload();
      await click('Submit to recruiting', 'إرسال لفريق التوظيف');
      await click('Open recruiting review', 'فتح مراجعة التوظيف');
      await click('Accept demo invite · Staff', 'قبول الدعوة التجريبية · التوظيف');
      await page.locator('input:not([type=search])').fill('DEMO');
      await click('Return for changes', 'إعادة للتعديل');
      await click('See employer record', 'عرض سجل صاحب العمل');
      await click('Edit draft', 'تعديل المسودة');
      await page.locator('[inputmode=numeric]').fill('4');
      await click('Save staffing draft', 'حفظ مسودة التوظيف');
      await click('Submit to recruiting', 'إرسال لفريق التوظيف');
      await click('Open recruiting review', 'فتح مراجعة التوظيف');
      await click('Mark ready for matching', 'جاهز للترشيح');
      await shot('staff');
      await click('See employer record', 'عرض سجل صاحب العمل');
      await click('Company setup', 'إعداد الشركة');
      await click('Add subsidiary or store', 'أضف شركة تابعة أو فرعاً');
      await click('Use example', 'استخدم المثال');
      await click('Add store and hire', 'إضافة الفرع والتوظيف');
      await click('Files', 'الملفات');
      await click('Add a file', 'إضافة ملف');
      await page.locator('dialog input:not([type=checkbox])').fill('Demo');
      await page.locator('dialog textarea').fill('Private V1');
      await click('Save version · 1', 'حفظ الإصدار · 1');
      await click('New version', 'إصدار جديد');
      await page.locator('dialog textarea').fill('Shared V2');
      await page.locator('dialog input[type=checkbox]').check();
      await click('Save version · 2', 'حفظ الإصدار · 2');
      await click('Close', 'إغلاق');
      await click('Team', 'الفريق');
      await click('Use example', 'استخدم المثال');
      await click('Create local invitation', 'إنشاء دعوة محلية');
      await click('Simulate team member accepting', 'محاكاة قبول العضو للدعوة');
      assert.match(await body(), /Shared V2/);
      assert.doesNotMatch(await body(), /Private V1/);
      await page.locator('dialog select').selectOption({ index: 1 });
      assert.doesNotMatch(await body(), /Shared V2/);
      await page.locator('dialog select').selectOption({ index: 0 });
      await click('Revoke access', 'سحب الصلاحية');
      assert.doesNotMatch(await body(), /Shared V2/);
      await shot('test');
      await click('Close', 'إغلاق');
      await click('Account and settings', 'الحساب والإعدادات');
      await click('Sign out', 'خروج');
      await route('employer/files');
      assert.doesNotMatch(await body(), /Shared V2|Private V1/);
      await click('Sign in to demo', 'دخول الحساب التجريبي');
      await page.getByText('Demo', { exact: true }).first().waitFor();
      console.log(ar, 'PASS');
    } catch (e) {
      console.log((await body()).slice(-1050));
      throw e;
    }
  }
} finally {
  await browser.close();
}
