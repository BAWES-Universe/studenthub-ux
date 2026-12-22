// Playwright black-box checks for a local StudentHub demo. No backend, storage or route manipulation.
// Set STUDENTHUB_URL to the full entry URL and CHROMIUM to a local executable if needed.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.STUDENTHUB_URL;
assert.ok(url, 'Set STUDENTHUB_URL to the demo entry point');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--no-sandbox', '--disable-gpu'],
});

async function journey(mobile) {
  const tr = (en, ar) => (mobile ? ar : en);
  const mode = tr('en-desktop', 'ar-phone');
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: mobile,
    isMobile: mobile,
    locale: tr('en-US', 'ar-KW'),
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.name));
  const main = page.getByRole('main');
  const dialog = page.getByRole('dialog');
  const role = (type, name, scope = page) => scope.getByRole(type, { name, exact: typeof name === 'string' });
  const button = (name, scope) => role('button', name, scope);
  const use = (name, scope) => (mobile ? button(name, scope).tap() : button(name, scope).click());
  const inside = (name) => use(name, main);
  const field = (name) => role('textbox', name);
  const search = (name) => role('searchbox', name);
  const select = (name) => role('combobox', name);
  const visible = (label, scope = main) => scope.getByText(label).first().waitFor({ state: 'visible' });
  const press = (key) => page.keyboard.press(key);
  const settings = () => use(tr('Account and settings', 'الحساب والإعدادات'));
  const operations = async (name) => {
    await use(tr('Run operations', 'العمليات'), page.getByRole('navigation'));
    await inside(new RegExp('^' + name + ' '));
  };
  const accept = (name) => use(tr('Accept demo invite · ', 'قبول الدعوة التجريبية · ') + name);
  const close = () => (mobile ? use('إغلاق', dialog) : press('Escape'));
  const start = performance.now();
  let previous = start;
  const mark = async (checkpoint) => {
    const now = performance.now();
    const metrics = await main.evaluate((el) => ({
      width: document.documentElement.scrollWidth,
      dir: getComputedStyle(el).direction,
      lang: el.closest('[lang]')?.lang,
    }));
    assert.ok(metrics.width <= page.viewportSize().width, checkpoint + ' has horizontal overflow');
    assert.equal(metrics.dir, tr('ltr', 'rtl'));
    assert.ok(metrics.lang?.startsWith(tr('en', 'ar')));
    console.log(
      JSON.stringify({
        mode,
        checkpoint,
        automationMs: Math.round(now - previous),
        totalMs: Math.round(now - start),
        ...metrics,
      }),
    );
    previous = now;
  };

  await page.goto(url);
  if (mobile) await use('عربي');
  await inside(tr('Connections', 'الروابط'));
  await inside(tr('Hire', 'توظيف'));
  const branch = tr('01 Company & stores', '01 الشركة والفروع');
  await button(branch).waitFor();
  if (mobile) {
    await inside('اليوم');
    await inside(/^توظيف أنشئ شركة/);
  } else {
    await inside(branch);
  }
  await inside(tr('Create demo account', 'إنشاء حساب تجريبي'));
  const create = tr('Create company and hire', 'إنشاء الشركة والتوظيف');
  const example = tr('Use example', 'استخدم المثال');
  await inside(create);
  await main.getByRole('alert').waitFor();
  await inside(example);
  await inside(create);
  await inside(example);
  const title = tr('Weekend coffee host', 'مضيف المقهى');
  await field(tr('Job title', 'المسمى الوظيفي')).fill(title);
  if (mobile) {
    await field('عدد العاملين').fill('٣');
    await field('أجر الساعة · د.ك.').fill('٣٫٢٥٠');
  }
  await visible(tr('My copy', 'نسختي'));
  await mark('setup and recovery from blank submission');

  const save = tr('Save staffing draft', 'حفظ مسودة التوظيف');
  const submit = tr('Submit to recruiting', 'إرسال لفريق التوظيف');
  const review = tr('Open recruiting review', 'فتح مراجعة التوظيف');
  const staff = tr('Staff', 'التوظيف');
  await inside(save);
  await visible('H-1 · v1');
  await visible('3.250 KWD');
  await inside(submit);
  await inside(review);
  await visible(tr('No access', 'لا توجد صلاحية'), dialog);
  await use(tr('Leave without joining', 'العودة دون الانضمام'), dialog);
  await dialog.waitFor({ state: 'hidden' });
  await button(review, main).waitFor();
  await visible('H-1 · v1');
  await visible(title);
  await inside(review);
  await accept(staff);
  await visible(title);
  await mark('employer draft, submit, deny and accept Staff invite');
  if (!mobile) {
    await field('If returning, what needs to change?').fill('Add exact start time');
    await inside('Return for changes');
    await inside('See employer record');
    await inside('Edit draft');
    await visible('Add exact start time');
    await field('Shift and requirements').fill('18:00 Sat');
    for (const name of [save, submit, review]) await inside(name);
    await visible('H-1 · v2');
    await visible('18:00 Sat');
  }
  await inside(tr('Mark ready for matching', 'جاهز للترشيح'));
  await visible(tr('Matching is on hold', 'الترشيح معلّق'));
  assert.equal(await button('Browse candidates').count(), 0);
  await mark('recruiting review and hold for separate training data');

  const transfers = tr('Transfers', 'النقل');
  const source = tr('A-001', 'A-225');
  const origin = tr('ST-01', 'ST-02');
  const target = tr('ST-02', 'ST-01');
  await use(transfers);
  await visible(/225 (records|سجل)/);
  const box = await button(transfers).boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width);
  await search(tr('Filter assignments', 'بحث التعيينات')).fill(source);
  if (mobile) await inside(new RegExp(source));
  else {
    await press('ArrowDown');
    assert.match(await page.locator(':focus').innerText(), /A-001/);
    await press('Enter');
  }
  await visible(source + ' · ' + origin);
  await inside(tr('Request from group workspace', 'طلب من مساحة المجموعة'));
  await accept(tr('Group office', 'إدارة المجموعة'));
  const destination = select(tr('Destination store', 'الفرع المطلوب'));
  await destination.waitFor();
  const choices = await destination.getByRole('option').allTextContents();
  assert.equal(choices.length, 2);
  assert.ok(choices[1].includes(target));
  await destination.selectOption({ index: 1 });
  const date = field(tr('From', 'من'));
  const request = tr('Request change', 'طلب التغيير');
  await field(tr('Note to staff', 'ملاحظة للفريق')).fill(tr('Training transfer', 'تجربة النقل'));
  await date.fill('2027-01-21');
  assert.ok(await button(request).isDisabled());
  await date.fill('2027-02-01');
  await inside(request);
  await visible(target + ' · MOVE-1');
  await inside(tr('Open staff review', 'فتح مراجعة الفريق'));
  const schedule = tr('Accept and schedule', 'قبول وجدولة');
  await button(schedule).waitFor();
  assert.ok(await button(schedule).isDisabled());
  await page.getByRole('checkbox').check();
  await inside(schedule);
  await visible(tr('Prior hours stay', 'تبقى الساعات السابقة'));
  await visible(source + ' · ' + origin);
  await visible(target + ' · MOVE-1');
  await mark('same-company transfer, overlap denied and warning acknowledged');

  const delegate = tr('Delegate', 'المندوب');
  await operations(delegate);
  await accept(delegate);
  const roster = search(tr('Search roster', 'بحث في الدوام'));
  for (const id of ['A-002', 'A-003', 'A-225']) {
    await roster.fill(id);
    await visible(tr('No matching assignments', 'لا توجد تعيينات مطابقة'));
  }
  await use(tr('Invoices', 'الفواتير'));
  await visible(tr('Access denied', 'الوصول مرفوض'));
  await use(tr('Companies', 'الشركات'));
  const companies = search(tr('Company search', 'بحث الشركات'));
  for (const id of ['ST-02', 'ST-06']) {
    await companies.fill(id);
    await visible(tr('No matches within your scope', 'لا توجد نتائج ضمن صلاحيتك'));
  }
  await companies.fill('ST-01');
  await button(tr('Store record', 'سجل الفرع')).waitFor();
  await mark('delegate roster, billing and wrong store and company restrictions');

  const admin = tr('Admin', 'الإدارة');
  await operations(admin);
  await accept(admin);
  await visible('535');
  const contexts = search(tr('Search contexts', 'البحث في المساحات'));
  await contexts.fill(tr('W-535', 'W-٥٣٥'));
  await button(/W-535/).waitFor();
  if (mobile) await inside(/W-535/);
  else {
    await press('ArrowDown');
    assert.match(await page.locator(':focus').innerText(), /W-535/);
    await press('Enter');
  }
  await visible('W-535', dialog);
  if (mobile) await use(/CO-05/, dialog);
  else {
    await press('Tab');
    assert.match(await page.locator(':focus').innerText(), /CO-05/);
    await press('Enter');
  }
  await visible('R-1046', dialog);
  await visible('CO-05', dialog);
  await close();
  const back = tr('Back', 'رجوع');
  await role('dialog', 'W-535').or(button(back, main)).first().waitFor();
  if (!(await role('dialog', 'W-535').isVisible())) await inside(back);
  await visible('W-535', dialog);
  await close();
  await contexts.waitFor();
  assert.equal(await contexts.inputValue(), tr('W-535', 'W-٥٣٥'));
  await mark('last of 535 search contexts to source organization');

  const help = tr('Get help with this', 'مساعدة في هذه الصفحة');
  const manual = tr('Continue manually', 'المتابعة يدويًا');
  const external = tr('Connect · External assistant', 'ربط · مساعد خارجي');
  const prepare = tr('Prepare a review note', 'إعداد ملاحظة للمراجعة');
  const tip = tr('Check the acting account', 'تحقق من الحساب');
  await inside(help);
  await use(external, dialog);
  await visible(tr('This record only', 'هذا السجل فقط'), dialog);
  await use(prepare, dialog);
  await visible(tip, dialog);
  await use(manual, dialog);
  await use(tr('Team access', 'وصول الفريق'));
  await inside(help);
  await visible(tr('No access here', 'لا وصول هنا'), dialog);
  assert.equal(await button(prepare, dialog).count(), 0);
  assert.equal(await dialog.getByText(tip).count(), 0);
  await use(tr('Disconnect', 'قطع الاتصال'), dialog);
  await button(external, dialog).waitFor();
  await use(manual, dialog);
  await use(tr('Find a workspace', 'بحث عن مساحة'));
  await inside(help);
  await button(external, dialog).waitFor();
  assert.equal(await button(prepare, dialog).count(), 0);
  await mark('simulated external assistant, other context denial and disconnect');
  await use(tr('Contact support', 'التواصل مع الدعم'), dialog);
  const reason = tr('Company access', 'صلاحيات الشركة');
  const topic = select(tr('What needs attention?', 'كيف نساعدك؟'));
  assert.equal(await topic.locator('option:checked').innerText(), reason);
  const note = tr('Verify demo store scope', 'التأكد من صلاحية الفرع');
  const notes = field(tr('Fictional details only', 'بيانات تجريبية فقط'));
  await notes.fill(note);
  await settings();
  await use(tr('Fail next save', 'محاكاة فشل الحفظ'), dialog);
  const ticket = tr('Open demo ticket', 'فتح تذكرة تجريبية');
  await inside(ticket);
  await use(tr('Return to edit', 'متابعة التعديل'), dialog);
  assert.equal(await notes.inputValue(), note);
  await inside(ticket);
  await visible('T-1 · ' + reason);
  const support = tr('Support', 'الدعم');
  await operations(support);
  await accept(support);
  await visible(note);
  await inside(tr('Take ownership', 'استلام التذكرة'));
  const response = tr('Demo scope checked', 'تم التحقق');
  await field(tr('Response to requester', 'الرد على مقدم الطلب')).fill(response);
  await inside(tr('Reply and close', 'الرد والإغلاق'));
  await visible(response);
  await visible(tr('Closed', 'مغلقة'));
  await mark('failed ticket save, retry, support ownership, reply and closure');

  await inside(tr('Placement handoffs', 'تحويلات التعيين'));
  await inside(/INV-W-007/);
  const followup = tr('Test vacancy review', 'مراجعة الشاغر');
  await field(tr('Follow-up and next step', 'المتابعة والخطوة التالية')).fill(followup);
  await use(tr('Hand to staff', 'إحالة إلى التوظيف'), dialog);
  await visible(followup, dialog);
  await close();
  await operations(staff);
  await use(tr('Assignments', 'التعيينات'));
  await inside(tr('Handoffs', 'الإحالات'));
  await visible(followup);
  await mark('support handoff visible to recruiting');
  if (!mobile) {
    await operations(admin);
    await use('Team access');
    await inside('Review grant & history');
    await visible('ST-01', dialog);
    await use('Revoke access', dialog);
    assert.ok(await button('Confirm revocation').isDisabled());
    await field('Reason for the audit log').fill('Training complete');
    await use('Confirm revocation', dialog);
    await button('Restore access', dialog).waitFor();
    await close();
    await operations(delegate);
    await visible('Store access revoked');
    assert.equal(await search('Search roster').count(), 0);
    await mark('revoked grant blocks a previously accepted invitation');
  }
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await journey(false);
  await journey(true);
} finally {
  await browser.close();
}
