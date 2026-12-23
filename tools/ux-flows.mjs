#!/usr/bin/env node
/* Walks the journeys that matter from start to end, pressing what a person would press, and checks that the other side sees it.

   npm run build --prefix packages/flows
   node tools/ux-flows.mjs                all journeys, about a minute
   node tools/ux-flows.mjs --only pay     journeys with "pay" in the name

   Add a journey here whenever a fault is found that ux-check.mjs cannot see. */
import { readFileSync } from 'node:fs';
import { opt, start } from './ux-lib.mjs';

const only = opt('--only');
const { base, browser, stop } = await start();
let failed = 0;

const journey = async (name, { fresh, width = 1440, view = 'today' } = {}, steps) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}?check${fresh ? '&state=new' : ''}#${fresh ? 'hello' : view}`);
  await page.waitForFunction('window.sh');
  const settle = (ms = 650) => page.waitForTimeout(ms);
  await settle();
  const at = {
    page,
    settle,
    go: async (v) => (await page.evaluate((x) => sh.go(x), v), settle()),
    open: async (n, a) => (await page.evaluate(([n, a]) => sh.open(n, a), [n, a]), settle()),
    press: async (text, inside = '.pane:last-of-type') => (
      await page.locator(`${inside} :is(button,summary):has-text("${text}")`).first().click(),
      settle()
    ),
    send: async () => (await page.locator('.form button[type=submit]').click(), settle(900)),
    sees: async (text) => {
      if (!(await page.locator('body').innerText()).includes(text)) throw new Error(`does not see "${text}"`);
    },
    gone: async (text) => {
      if ((await page.locator('body').innerText()).includes(text)) throw new Error(`still sees "${text}"`);
    },
  };
  try {
    await steps(at);
    if (errors.length) throw new Error(errors[0]);
    console.log('ok    ' + name);
  } catch (e) {
    failed++;
    console.log('FAIL  ' + name + '\n      ' + e.message.split('\n')[0]);
  }
  await ctx.close();
};

await journey('A new person answers four questions and gets jobs that fit', { fresh: true, width: 390 }, async (u) => {
  await u.press('Start', '.hello');
  await u.page.locator('.field1').fill('Sara');
  await u.press('Next', '.hello');
  await u.press('Salmiya', '.hello');
  await u.press('Next', '.hello');
  await u.press('The till', '.hello');
  await u.press('Next', '.hello');
  await u.press('After classes', '.hello');
  await u.press('Next', '.hello');
  await u.sees('your week');
  await u.press('See all jobs', '.hello');
  await u.page.locator('.job').first().click();
  await u.settle();
  await u.press('Apply with your profile');
  await u.go('today');
  await u.sees('The store is reading your profile');
});

await journey('A new company gets ready while it is being checked', { fresh: true }, async (u) => {
  await u.go('coverage');
  await u.press('Write who you need', 'main');
  await u.press('Use this example', 'main');
  await u.press('Keep it ready', 'main');
  await u.sees('We are checking your company');
  await u.sees('Change who you need');
  await u.go('desk');
  await u.press('Approve', '.ask1');
  await u.sees('Nothing is waiting');
  await u.go('coverage');
  await u.sees('You are approved');
  await u.press('Look at your request', 'main');
  await u.sees('She is checking who is free');
});

await journey('Hours someone forgot reach the team and their pay', { view: 'pay' }, async (u) => {
  await u.open('addhours');
  await u.page.locator('.form textarea').fill('My phone was off.');
  await u.send();
  await u.sees('Waiting for approval');
  await u.page.keyboard.press('Escape');
  await u.go('desk');
  await u.sees('Noor forgot to clock in');
  await u.press('Add the hours', '.ask1');
  await u.go('pay');
  await u.sees('Monday, 21 Dec');
});

await journey('Escape closes only what is on top, and Tab stays in the sheet', { view: 'pay' }, async (u) => {
  await u.open('addhours');
  await u.page.keyboard.press('Control+k');
  await u.settle();
  await u.page.keyboard.press('Escape');
  await u.settle();
  if (!(await u.page.locator('.pane .form').count())) throw new Error('the form closed with the search');
  for (let i = 0; i < 25; i++) {
    await u.page.keyboard.press('Tab');
    if (!(await u.page.evaluate(() => !!document.activeElement.closest('.pane'))))
      throw new Error('Tab left the sheet');
  }
});

await journey('A profile is read first, and changed only on request', { view: 'profile' }, async (u) => {
  if (await u.page.locator('main :is(input,textarea)').count()) throw new Error('the profile opens as a form');
  await u.press('Change', '.psec');
  if (await u.page.locator('.pane input').count()) throw new Error('the record opens as a form');
  await u.press('Change', '.pane .record');
  await u.page.locator('.form textarea').last().fill('Weekend shifts in Hawalli.');
  await u.send();
  await u.page.keyboard.press('Escape');
  await u.settle();
  await u.sees('Weekend shifts in Hawalli.');
});

await journey('Clock in, then accept an offer', {}, async (u) => {
  await u.page.locator('.slide').focus();
  await u.page.keyboard.press('Enter');
  await u.settle(900);
  await u.sees("You're on shift");
  await u.page.locator('.offers .offer').first().click();
  await u.settle();
  await u.press('Accept');
  await u.sees("Accepted. It's in your week");
});

await journey('An open shift is offered and covered', { view: 'coverage' }, async (u) => {
  await u.page.locator('.shift.open').first().click();
  await u.settle();
  await u.page.locator('.cand .btn').nth(1).click();
  await u.settle(4600);
  await u.sees('said yes');
});

await journey('Ask for three people in one sentence, and get them', { view: 'staffing' }, async (u) => {
  await u.page
    .locator('#brief')
    .fill('Three sales assistants for Salmiya, Thursday to Saturday evenings, from 8 January at 3.250 an hour');
  await u.press('Send to Maha', 'main');
  await u.settle(7000);
  await u.sees('Pick 3 people');
  for (let i = 0; i < 3; i++) await u.page.locator('.card').nth(i).click();
  await u.press('Invite', 'main');
  await u.settle(6000);
  await u.sees('All 3 said yes');
});

await journey('Disputed hours reach the team and are paid', { view: 'pay' }, async (u) => {
  await u.press('Tuesday, 15 Dec', 'main');
  await u.press('That is not right');
  await u.send();
  await u.sees('This is needed');
  await u.page.locator('.form textarea').fill('I closed the store with Hassan at 10.');
  await u.send();
  await u.sees('StudentHub is looking at it');
  await u.page.keyboard.press('Escape');
  await u.go('desk');
  await u.sees('Noor says she worked until 10');
  await u.press('Pay 6 hours', '.ask1');
  await u.go('pay');
  await u.gone('Sent back by the store');
});

await journey('A company approves a day of hours, many at once', { view: 'coverage' }, async (u) => {
  await u.page.locator('.dayline button').first().click();
  await u.settle();
  await u.press('Approve the', '.apr');
  await u.press('Look at the others', '.apr');
  for (let i = 0; i < 8 && (await u.page.locator('.pane .btn.hot').count()); i++) {
    await u.page.locator('.pane .btn.hot').first().click();
    await u.settle(500);
  }
  await u.sees('All hours are approved');
});

await journey('A company registers and the team approves it', { view: 'start' }, async (u) => {
  await u.press('Get people', '.land');
  for (const [label, value] of [
    ['Company name', 'Palm Shoes'],
    ['Your name', 'Sara'],
    ['Email', 's@example.com'],
    ['Licence number', 'D1'],
  ])
    await u.page.getByLabel(label, { exact: true }).fill(value);
  await u.send();
  await u.sees('Maha is checking Palm Shoes');
  await u.press('See it as the StudentHub team');
  await u.sees('Palm Shoes wants to join');
  await u.press('Approve', '.ask1');
  await u.gone('Palm Shoes wants to join');
});

await journey(
  'Month end: check hours, clear holds, make the bank file, match the reply (pay)',
  { view: 'hours' },
  async (u) => {
    await u.press('Load the December sample', 'main');
    await u.settle(2200);
    for (let i = 0; i < 6; i++) {
      await u.page.keyboard.press('1');
      await u.settle(700);
    }
    await u.press('Send to finance', 'main');
    await u.press('Go on to pay people', 'main');
    let off = '';
    for (const answer of ['Use the contract rate', 'Release', 'Take it off this month', 'Try again']) {
      const row = u.page.locator('main .lines button').first();
      if (answer.startsWith('Take it off')) off = await row.locator('b').first().innerText();
      await row.click();
      await u.settle();
      await u.press(answer);
      await u.page.keyboard.press('Escape');
      await u.settle();
    }
    await u.sees('Nothing is on hold');
    await u.press('Make the bank file', 'main');
    const file = u.page.waitForEvent('download');
    await u.send();
    const rows = readFileSync(await (await file).path(), 'utf8');
    if (rows.includes(off)) throw new Error(`${off} was taken off this month and is still in the bank file`);
    await u.press("Bring the bank's reply", 'main');
    await u.send();
    await u.sees('This is needed');
    await u.page
      .locator('.pane input[type=file]')
      .setInputFiles({ name: 'reply.csv', mimeType: 'text/csv', buffer: Buffer.from('demo') });
    await u.send();
    await u.sees('December is paid');
  },
);

await journey('Find people by typing, then by filter', { view: 'people' }, async (u) => {
  await u.page.locator('#q').fill('cashier in salmiya');
  await u.settle();
  await u.gone('225 people');
  await u.page.locator('#q').fill('');
  await u.press('Filters', 'main');
  await u.press('Nationality');
  await u.press('Lebanese');
  await u.press('Show ');
  await u.gone('225 people');
});

await stop();
console.log(failed ? `\n${failed} failed.` : '\nAll journeys work.');
process.exit(failed ? 1 : 0);
