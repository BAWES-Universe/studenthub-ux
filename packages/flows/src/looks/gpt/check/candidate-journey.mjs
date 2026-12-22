// Serve a synthetic local copy and supply its full public entry URL in STUDENTHUB_URL.
// Set CHROMIUM if using an external Chromium executable. No fixture or app-state access.
// Set APPEAL=1 to reject, appeal, review and restore the same shift before approval.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const url = new URL(process.env.STUDENTHUB_URL);
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use a local simulation');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--no-sandbox', '--disable-gpu'],
});

async function run(ar) {
  const viewport = ar ? { width: 390, height: 844 } : { width: 1280, height: 900 };
  const page = await browser.newPage({ viewport, isMobile: ar, hasTouch: ar, acceptDownloads: true });
  page.setDefaultTimeout(5500);
  const metrics = {
    viewport,
    input: ar ? 'Arabic touch' : 'English keyboard activation + typed/fill inputs',
    steps: 0,
    tabs: 0,
    recovery: 0,
    overflow: [],
    approvedCloseTrail: [],
    milestonesMs: {},
    complete: false,
  };
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);
  const t = (en, arabic) => (ar ? arabic : en);
  const main = page.getByRole('main');
  const dialog = page.getByRole('dialog').last();
  const btn = (en, arabic) => page.getByRole('button', { name: t(en, arabic), exact: true });
  const box = (en, arabic) => page.getByRole('textbox', { name: t(en, arabic) });
  const seen = (en, arabic) => page.getByText(t(en, arabic), { exact: true }).first().waitFor();
  const step = async (name) => {
    metrics.milestonesMs[name] = elapsed();
    const { direction, overflow } = await main.evaluate((el) => ({
      direction: getComputedStyle(el).direction,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    assert.equal(direction, ar ? 'rtl' : 'ltr');
    if (overflow > 1) metrics.overflow.push([name, overflow]);
  };
  const activate = async (locator) => {
    await locator.waitFor();
    assert(await locator.isEnabled(), 'Expected an enabled control');
    if (ar) await locator.tap();
    else await locator.press('Enter');
    metrics.steps++;
  };
  const hit = (...names) => activate(btn(...names));
  const input = async (en, arabic, value) => {
    await box(en, arabic).fill(value);
    metrics.steps++;
  };
  const myWork = () =>
    activate(
      page.getByRole('navigation').getByRole('button', {
        name: t('My work', 'عملي'),
        exact: true,
      }),
    );
  const operations = () =>
    activate(
      page.getByRole('navigation').getByRole('button', {
        name: t('Run operations', 'العمليات'),
        exact: true,
      }),
    );
  const staff = () => hit(/^Staff Staff/, /^التوظيف التوظيف/);
  const account = () => hit('Account and settings', 'الحساب والإعدادات');
  const close = () => hit('Close', 'إغلاق');
  const profileSave = () => hit('Save and return to job', 'حفظ والعودة للوظيفة');
  const documents = () => hit('Documents', 'المستندات');
  const employer = () => hit('View as employer', 'عرض كصاحب عمل');
  const connections = () => hit('Connections', 'الروابط');
  const assertScope = async (loc, include, exclude) => {
    const visible = await loc.innerText();
    for (const value of include) assert(visible.includes(value), 'Missing in scope: ' + value);
    for (const value of exclude) assert(!visible.includes(value), 'Unexpected in scope: ' + value);
  };
  try {
    await page.goto(url.href);
    if (ar) await hit('', 'عربي');
    const job = btn(/^Evening barista/, /^باريستا/);
    await job.waitFor();
    await step('guest');
    if (ar) await activate(job);
    else {
      // Real Tab discovery from a fresh load. Later button presses use Playwright's locator focus.
      while (!(await job.evaluate((el) => el.matches(':focus')))) {
        assert(++metrics.tabs <= 40, 'Public job unreachable by Tab');
        await page.keyboard.press('Tab');
      }
      await page.keyboard.press('Enter');
      metrics.steps++;
    }
    await btn('Continue to apply', 'المتابعة للتقديم').waitFor();
    await assertScope(main, ['R-1042', '3.250 KWD'], ['5.000 KWD']);
    await step('publicJob');
    await hit('Continue to apply', 'المتابعة للتقديم');
    await hit('Create demo account', 'إنشاء حساب تجريبي');
    await hit('Add profile to apply', 'أكمل ملفك للتقديم');
    const name = box('Display name', 'الاسم المعروض');
    assert.equal(await name.inputValue(), '');
    await step('blank');
    await hit('Use sample', 'بيانات تجريبية');
    const sample = await name.inputValue();
    assert(sample);
    const skill = t('Barista, weekend shifts', 'باريستا، عطلة الأسبوع');
    await input('Skills', 'المهارات', skill);
    await page.reload();
    metrics.steps++;
    const editsKept = async () => {
      assert.equal(await name.inputValue(), sample);
      assert.equal(await box('Skills', 'المهارات').inputValue(), skill);
    };
    await editsKept();
    await step('resumed');
    await account();
    await hit('Fail next save', 'محاكاة فشل الحفظ');
    await profileSave();
    await seen('Couldn’t save', 'تعذّر الحفظ');
    await hit('Return to edit', 'متابعة التعديل');
    await editsKept();
    await profileSave();
    const apply = btn('Apply with profile', 'التقديم بالملف الشخصي');
    const savedWithoutJob = btn('Save profile', 'حفظ الملف');
    await apply.or(savedWithoutJob).first().waitFor();
    metrics.returnedToJob = await apply.isVisible();
    assert(metrics.returnedToJob, 'Saved profile failed to return to the public job');
    await apply.waitFor();
    await assertScope(dialog, ['R-1042', sample], ['5.000 KWD']);
    metrics.recovery++;
    await step('saveRetry');
    await hit('Apply with profile', 'التقديم بالملف الشخصي');
    await seen('Application submitted', 'تم إرسال الطلب');
    await hit('Back to results', 'العودة للنتائج');
    await page.getByRole('searchbox').waitFor();
    await step('applied');
    await operations();
    await staff();
    await hit('Accept demo invite · Staff', 'قبول الدعوة التجريبية · التوظيف');
    await hit('Schedule interview', 'جدولة مقابلة');
    await input('Date', 'التاريخ', '2027-01-05');
    await input('Start time', 'وقت البدء', '16:00');
    await hit('Save appointment', 'حفظ الموعد');
    await myWork();
    await hit(/^Applications & interviews/, /^طلبات التوظيف والمقابلات/);
    await hit('Interview · Awaiting reply', 'المقابلة · بانتظار الرد');
    await assertScope(dialog, ['R-1042', '16:00'], []);
    await hit('Confirm interview', 'تأكيد المقابلة');
    await btn('Interview · Confirmed', 'المقابلة · مؤكدة').waitFor();
    await step('interview');
    await operations();
    await staff();
    await hit('Shortlist', 'ترشيح');
    await hit('Review', 'مراجعة');
    await seen('A verified civil ID is required.', 'يجب توثيق البطاقة المدنية أولًا.');
    await documents();
    await hit('Request new ID', 'طلب بطاقة جديدة');
    await close();
    await myWork();
    await hit(/^Verification/, /^التحقق/);
    await hit('Update ID', 'تحديث البطاقة');
    for (const checkbox of ['Attach sample front', 'Attach sample back'].map((en, i) =>
      dialog.getByRole('checkbox', { name: t(en, i ? /الخلفي/ : /الأمامي/) }),
    )) {
      if (ar) await checkbox.tap();
      else await checkbox.press('Space');
      assert(await checkbox.isChecked());
      metrics.steps++;
    }
    await input('Sample expiry date', 'تاريخ انتهاء تجريبي', '2029-01-01');
    await hit('Submit for review', 'إرسال للمراجعة');
    await operations();
    await staff();
    await hit('Review', 'مراجعة');
    await documents();
    await hit('Verify demo copy', 'توثيق النسخة التجريبية');
    await hit('Assignment', 'التعيين');
    await hit('Invite with terms', 'دعوة بشروط العمل');
    assert.equal(await box('Worker pay', 'أجر العامل').inputValue(), '3.250');
    assert.equal(await box('Client rate', 'تعرفة العميل').inputValue(), '5.000');
    await hit('Confirm invitation', 'تأكيد الدعوة');
    await close();
    await myWork();
    await hit('Review invitation', 'مراجعة الدعوة');
    await assertScope(dialog, ['R-1042', '3.250 KWD'], ['5.000 KWD']);
    await hit('Accept invitation', 'قبول الدعوة');
    await btn('Open in Staff', 'عرض في التوظيف').waitFor();
    const placement = (await dialog.innerText()).match(/INV-W-[\w-]+/)[0];
    await step('verifiedAndAccepted');
    await hit('Open in Staff', 'عرض في التوظيف');
    await btn('Assign to request', 'تعيين لهذا الطلب').waitFor();
    await assertScope(dialog, ['R-1042', 'C-1020', placement], []);
    await hit('Assign to request', 'تعيين لهذا الطلب');
    await employer();
    await hit('Accept demo invite · Employer', 'قبول الدعوة التجريبية · صاحب العمل');
    await btn('Confirm placement', 'تأكيد التعيين').waitFor();
    await assertScope(dialog, [placement, '5.000 KWD'], ['3.250 KWD']);
    await hit('Confirm placement', 'تأكيد التعيين');
    await hit('View as worker', 'عرض كعامل');
    await box('Hours worked', 'ساعات العمل').waitFor();
    await assertScope(dialog, [placement, '3.250 KWD'], ['5.000 KWD']);
    await step('confirmedShift');
    await input('Hours worked', 'ساعات العمل', '6');
    await hit('Submit hours', 'إرسال الساعات');
    await assertScope(dialog, ['19.500 KWD'], ['30.250 KWD']);
    await employer();
    await btn('Approve hours', 'اعتماد الساعات').waitFor();
    await assertScope(dialog, [placement, '30.250 KWD'], ['19.500 KWD']);
    if (process.env.APPEAL === '1') {
      const reason = t('Clock mismatch D1', 'مراجعة الساعات D1');
      const appeal = t('Private worker W1', 'خاص بالعامل W1');
      const title = t('Private title T1', 'عنوان خاص T1');
      const message = t('Private message M1', 'رد خاص M1');
      const inProgress = t('In progress', 'قيد المتابعة');
      const rejected = t('Hours rejected', 'رُفضت الساعات');
      const privateText = [appeal, title, message, '19.500 KWD'];
      const submit = btn('Submit appeal', 'إرسال التظلّم');
      const mark = btn('Mark read', 'تحديد كمقروء');
      const worker = () => hit('View as worker', 'عرض كعامل');
      const oneAppeal = async () => {
        assert.equal(await submit.count(), 0, 'An existing appeal still allows another submission');
        assert.equal(await dialog.getByText(appeal, { exact: true }).count(), 1);
      };
      await activate(dialog.getByText(t('Reject this shift', 'رفض هذه الوردية'), { exact: true }));
      await input('Reason visible to worker', 'السبب الظاهر للعامل', reason);
      await hit('Confirm rejection', 'تأكيد رفض الوردية');
      await assertScope(dialog, [placement, rejected, reason], ['30.250 KWD']);
      await worker();
      await submit.waitFor();
      assert(await submit.isDisabled());
      await assertScope(dialog, [placement, reason, '0.000 KWD'], ['5.000 KWD', '19.500 KWD']);
      await step('rejected');
      await input('Why are you appealing', 'ما سبب التظلّم', appeal);
      await activate(submit);
      await seen('Appeal 1 · Submitted', 'تظلّم 1 · أُرسل');
      await oneAppeal();
      await hit('Open in Staff', 'فتح في التوظيف');
      const status = dialog.getByRole('combobox', { name: t('Appeal status', 'حالة التظلّم') });
      await status.waitFor();
      await assertScope(dialog, [placement, appeal], []);
      await status.selectOption({ label: inProgress });
      metrics.steps++;
      await input('Response title', 'عنوان الرد', title);
      await input('Response to worker', 'الرد على العامل', message);
      await hit('Add reply', 'إضافة الرد');
      await worker();
      await mark.waitFor();
      await assertScope(
        dialog,
        [placement, rejected, inProgress, appeal, title, message, '0.000 KWD'],
        ['5.000 KWD'],
      );
      await oneAppeal();
      await activate(mark);
      await mark.waitFor({ state: 'hidden' });
      await page.reload();
      metrics.steps++;
      await dialog.getByText(message, { exact: true }).waitFor();
      assert.equal(await mark.count(), 0, 'Read state lost on reload');
      await oneAppeal();
      await step('privateReplyRead');
      await close();
      await operations();
      await hit(/^Employer Dana/, /^صاحب العمل قهوة/);
      await hit('Timesheets', 'الساعات');
      const rejectedShift = btn(/R-1042.*rejected/, /R-1042.*رُفضت/);
      await rejectedShift.waitFor();
      await assertScope(main, [rejected], privateText);
      await activate(rejectedShift);
      await btn('Undo rejection', 'التراجع عن الرفض').waitFor();
      await assertScope(dialog, [placement, reason, rejected], privateText);
      await hit('Undo rejection', 'التراجع عن الرفض');
      await btn('Approve hours', 'اعتماد الساعات').waitFor();
      await assertScope(
        dialog,
        [placement, t('Hours submitted', 'أُرسلت الساعات'), t('6 h', '6 س'), '30.250 KWD'],
        privateText,
      );
      await step('restoredSubmission');
    }
    await hit('Approve hours', 'اعتماد الساعات');
    await step('approved');
    while (await dialog.isVisible()) {
      assert(metrics.approvedCloseTrail.length < 10, 'Cannot exit placement');
      metrics.approvedCloseTrail.push(await main.getByRole('heading', { level: 1 }).first().innerText());
      await close();
      // Allow scope changes to render before inspecting the next dialog.
      await page.waitForTimeout(160);
    }
    assert.deepEqual(
      metrics.approvedCloseTrail,
      [t('Timesheets', 'سجلات الدوام')],
      'Closing approved hours must leave the case in one step',
    );
    await main
      .getByRole('heading', { level: 1, name: t('Timesheets', 'سجلات الدوام'), exact: true })
      .waitFor();
    if (!(await btn('Connections', 'الروابط').isVisible())) await myWork();
    await connections();
    await hit(/^05 /, /^05 /);
    await seen('19.500 KWD', '19.500 KWD');
    await assertScope(main, ['R-1042', '3.250 KWD'], ['5.000 KWD', '30.250 KWD']);
    await step('pay');
    await operations();
    await hit(/^Issue a certificate/, /^إصدار شهادة/);
    await hit('Prepare certificate', 'إعداد شهادة');
    await assertScope(dialog, [placement, 'C-1020'], []);
    await hit('Save draft', 'حفظ المسودة');
    await hit('Issue certificate', 'إصدار الشهادة');
    await dialog.getByRole('button', { name: t('Download PDF', 'تنزيل PDF') }).waitFor();
    const edition = (await dialog.innerText()).match(/EXP-C-1020-\d+/)[0];
    await step('issued');
    await close();
    await account();
    await hit('Sign out', 'خروج');
    await btn('Sign in to demo', 'دخول الحساب التجريبي').waitFor();
    await assertScope(main, [], ['C-1020', 'EXP-C-', placement]);
    await hit('Sign in to demo', 'دخول الحساب التجريبي');
    if (ar) {
      await connections();
      await hit(/^06 /, /^06 /);
    } else await hit('Work history & certificates', 'سجل العمل والشهادات');
    await btn('Download PDF', 'تنزيل PDF').waitFor();
    await assertScope(main, [edition, placement, 'v1'], ['Correct certificate', 'تصحيح الشهادة']);
    const [download] = await Promise.all([page.waitForEvent('download'), hit('Download PDF', 'تنزيل PDF')]);
    assert(download.suggestedFilename().includes(edition));
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const pdf = Buffer.concat(chunks);
    assert(pdf.subarray(0, 5).equals(Buffer.from('%PDF-')));
    assert(pdf.subarray(-32).includes('%%EOF'));
    metrics.pdfBytes = pdf.length;
    await step('ownPDF');
    metrics.complete = true;
  } catch (err) {
    process.exitCode = 1;
    console.error(
      err.message.split('\n').slice(0, 5).join('\n'),
      err.stack
        .split('\n')
        .filter((s) => s.includes('run ('))
        .at(0),
    );
    console.error((await page.locator('body').ariaSnapshot()).slice(-780));
  } finally {
    metrics.elapsedMs = elapsed();
    console.log(JSON.stringify(metrics));
    await page.context().close();
  }
}
try {
  for (const ar of [false, true]) await run(ar);
} finally {
  await browser.close();
}
