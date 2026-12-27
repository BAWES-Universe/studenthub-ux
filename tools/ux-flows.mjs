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
let failed = 0,
  ran = 0;

const journey = async (name, { fresh, width = 1440, view = 'today' } = {}, steps) => {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  ran++;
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
  const pay = () => u.page.evaluate(() => sh.HOURS[0].h);
  const was = await pay();
  await u.press('Add the hours', '.ask1');
  if ((await pay()) !== was + 5) throw new Error('5 hours were approved and the pay sheet does not have them');
  await u.press('Undo', 'body');
  if ((await pay()) !== was) throw new Error('Undo left the hours on the pay sheet');
  await u.press('Add the hours', '.ask1');
  await u.go('pay');
  await u.sees('Monday, 21 Dec');
  /* the day shows the times that were sent, not sample ones, and cannot be sent twice */
  await u.open('day', [21, 2, '08:00', '10:00']);
  await u.sees('8 AM');
  await u.sees('10 AM');
  await u.open('addhours');
  await u.page.locator('.form textarea').fill('Again.');
  await u.send();
  await u.sees('That day already has a shift');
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

/* the rows of the bank file that is made next */
const HEAD = 'Payment ID,Account,KWD,Result,Reason';
const madeFile = async (u, button = 'Make the bank file') => {
  await u.press(button, 'main');
  const file = u.page.waitForEvent('download');
  await u.send();
  return readFileSync(await (await file).path(), 'utf8')
    .replace(/^\ufeff/, '')
    .split('\n')
    .slice(1)
    .map((r) => r.slice(1, -1).split('","'));
};
const answers = (rows, said) =>
  [HEAD, ...rows.map(([pay, , acct, sum], i) => `${pay},${acct},"${sum}",${said(i)},`)].join('\n');
const asFile = (text, name = 'reply.csv') => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const bringSheet = async (u, text, name = 'sheet.csv') => {
  await u.page.locator('.pane input[type=file]').setInputFiles(asFile(text, name));
  await u.settle(300);
  await u.send();
};
const bringReply = async (u, text) => {
  await u.press('Bring ', 'main .sticky');
  await u.page.locator('.pane input[type=file]').setInputFiles(asFile(text));
  await u.settle(300);
  await u.send();
};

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
    let off = '',
      less = '';
    for (const answer of ['Use the contract rate', 'Release', 'off this month', 'Try again']) {
      const row = u.page.locator('main .lines button').first();
      if (answer.startsWith('off')) off = await row.locator('b').first().innerText();
      await row.click();
      await u.settle();
      if (off && !less) less = (await u.page.locator('.pane .facts b').last().innerText()).trim();
      await u.press(answer);
      await u.page.keyboard.press('Escape');
      await u.settle();
    }
    await u.sees('Nothing is on hold');
    await u.press('Make the bank file', 'main');
    await u.page.locator('.form input[type=date]').fill('2027-01-04');
    const file = u.page.waitForEvent('download');
    await u.send();
    const rows = readFileSync(await (await file).path(), 'utf8');
    if (
      !rows.includes(`"${off}"`) ||
      !rows
        .split('\n')
        .find((r) => r.includes(off))
        ?.includes(`"${less}"`)
    )
      throw new Error(`${off} should get ${less} after the double payment, and the bank file says otherwise`);
    if (!rows.split('\n')[1].includes('"Kuwait Demo Bank","2027-01-04","StudentHub December 2026"'))
      throw new Error('the file does not say what was chosen for it: ' + rows.split('\n')[1]);
    /* the bank's reply: only what it names, for this file, for the right amount, is paid */
    const made = rows
      .replace(/^\ufeff/, '')
      .split('\n')
      .slice(1)
      .map((r) => r.split('","').map((x) => x.replaceAll('"', '')));
    const bring = async (text) => {
      if (!(await u.page.locator('.pane input[type=file]').count())) await u.press('Bring ', 'main .sticky');
      await u.page
        .locator('.pane input[type=file]')
        .setInputFiles({ name: 'reply.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
      await u.settle(300);
      await u.send();
    };
    const head = 'Payment ID,Account,KWD,Result,Reason';
    const line = ([pay, , acct, sum], result, amount = sum) => [pay, acct, `"${amount}"`, result, ''].join(',');
    const all = made.map((r) => line(r, 'Paid'));
    await u.press("Bring the bank's reply", 'main');
    await u.send();
    await u.sees('This is needed');
    for (const wrong of [
      'not a bank reply',
      '',
      head,
      [head, 'DEMO-2612-0-0001,1,3.000,Paid,'].join('\n'),
      all.join('\n'),
    ]) {
      await bring(wrong || ' ');
      await u.sees('Nobody was marked as paid');
      if ((await u.page.locator('main h1').innerText()) !== 'Waiting for the bank')
        throw new Error('a file that is not a reply changed the month');
    }
    await bring(
      [
        head,
        line(made[0], 'Rejected'),
        line(made[1], 'Held'),
        line(made[2], 'Paid', '1.000'),
        line(made[3], 'Paid'),
        line(made[3], 'Paid'),
        line(made[4], 'Maybe'),
        line([made[5][0], '', 'DEMO 9999', made[5][3]], 'Paid'),
        'DEMO-2612-1-NOBODY,1,3.000,Paid,',
        ...all.slice(6),
      ].join('\n'),
    );
    await u.sees(`${made.length - 6} of ${made.length} are paid`);
    await u.sees('6 not paid yet');
    await u.sees('6 lines did not match');
    await u.sees('A different account');
    await u.gone('December is paid');
    await u.page.locator('main .lines button').first().click();
    await u.settle();
    await u.sees('Not paid yet');
    await u.sees('Sent back: No reason given');
    await u.page.keyboard.press('Escape');
    await u.settle();
    /* a payment the bank sent back is not paid by a later line about it: it needs a new payment */
    await bring([head, ...all.slice(0, 6)].join('\n'));
    await u.sees('1 not paid yet');
    await u.sees('The bank already gave another answer');
    await u.press('Undo', 'body');
    await u.sees('6 not paid yet');
    await bring([head, ...all.slice(1, 6)].join('\n'));
    const again = await madeFile(u, 'Make a file for 1 more payment');
    await bring([head, line(again[0], 'Paid')].join('\n'));
    await u.sees('December is paid');
  },
);

/* runs in the page: renames every company and manager, then opens pages, features and their buttons from `at` on.
   One button turns the preview into someone's first day, which takes the records away: it stops there and says where to go on. */
const asClinics = async ([lang, at]) => {
  const S = sh.S,
    names = [],
    firsts = [],
    found = new Set(),
    swap = (o, n) => {
      for (const k of ['en', 'ar', 'legal', 'legalAr']) if (o[k]) names.push(o[k]);
      Object.assign(o, { en: `Clinic ${n}`, ar: `عيادة ${n}` });
      if (o.legal) Object.assign(o, { legal: `Clinic ${n} Co.`, legalAr: `شركة عيادة ${n}` });
      delete o.logo;
    };
  Object.values(sh.CO).forEach(swap);
  swap(sh.GROUPS.dg, 'Group');
  swap(sh.NEXTCO, 'Next');
  names.push('Black shirt', 'قميص أسود');
  sh.CO.dana.wear = '';
  sh.MGR.forEach((m, i) => {
    names.push(m.en, m.ar);
    firsts.push(m.en.split(' ')[0], m.ar.split(' ')[0]);
    Object.assign(m, { en: `Doctor${i} Demo`, ar: `طبيب${i} تجريبي` });
  });
  /* students may share a first name with a manager, so a first name counts only where a manager is meant */
  const asManager = new RegExp(`(Ask for|اسأل عن|كتب) (${firsts.join('|')})|(${firsts.join('|')}) wrote`);
  const look = (where) => {
    const text = document.body.innerText;
    names.forEach((n) => text.includes(n) && found.add(`${n} on ${where}`));
    if (asManager.test(text)) found.add(`${asManager.exec(text)[0]} on ${where}`);
  };
  const wait = () => new Promise((r) => setTimeout(r));
  const requests = [...sh.REQS];
  const show = async (fn) => {
    sh.REQS.splice(0, sh.REQS.length, ...requests); // some buttons cancel one
    Object.assign(S, { stack: [], menu: false, palette: false, ok: {}, f: {}, scope: null, as: null, fl: {} });
    Object.assign(S, { q: '', q1: null, qk: '', lost: null, gap: null });
    fn();
    sh.draw();
    await wait();
  };
  window.print = () => {};
  HTMLAnchorElement.prototype.click = () => {};
  S.lang = lang;
  if (!at) {
    for (const v of Object.keys(sh.VIEWS)) {
      await show(() => sh.go(v));
      look(v);
    }
    for (const v of ['today', 'coverage', 'desk']) {
      await show(() => (sh.go(v), sh.open('news')));
      look('updates from ' + v);
    }
  }
  const features = sh.EVERY.flatMap((g) => g[1]),
    buttons = () =>
      S.stack.length
        ? [...document.querySelectorAll('.pane:last-of-type .pin button:not(.backb):not([type=submit])')].slice(0, 16)
        : [];
  let [i, k] = at || [0, -1];
  for (; i < features.length; i++, k = -1) {
    const [label, , run] = features[i];
    for (; ; k++) {
      await show(run);
      let where = label;
      if (k >= 0) {
        const all = buttons(),
          b = all[k];
        if (k >= all.length) break;
        if (b.disabled) continue;
        where += ' > ' + b.innerText.trim().slice(0, 30);
        b.click();
        sh.draw();
        await wait();
      }
      if (S.fresh) return { found: [...found], next: [i, k + 1], done: i };
      look(where);
    }
  }
  return { found: [...found], done: i, total: features.length };
};
await journey('Every request is cancelled, and the features list still opens', { view: 'every' }, async (u) => {
  await u.page.evaluate(() => sh.REQS.splice(0));
  const labels = [
    'Change or cancel a request',
    'Who looks after a request',
    'Invites and answers',
    'Put a job in Find work',
  ];
  for (const label of labels) {
    await u.page.evaluate((l) => {
      sh.S.stack = [];
      sh.EVERY.flatMap((g) => g[1]).find((f) => f[0] === l)[2]();
      sh.draw();
    }, label);
    await u.settle();
    if (!(await u.page.locator('main h1, main h2').count())) throw new Error(`"${label}" leaves a blank page`);
  }
});

for (const lang of ['en', 'ar'])
  await journey(
    `Every company becomes a clinic, and no page or panel remembers the old one (${lang})`,
    {},
    async (u) => {
      await u.page.emulateMedia({ reducedMotion: 'reduce' });
      const left = [];
      let r = {};
      do {
        if (r.next) {
          await u.page.goto(`${base}?check&again=${r.next.join('-')}#today`);
          await u.page.waitForFunction('window.sh && !sh.S.fresh');
          await u.settle();
        }
        r = await u.page.evaluate(asClinics, [lang, r.next]);
        left.push(...r.found);
      } while (r.next);
      if (!r.total || r.done !== r.total) throw new Error(`stopped after ${r.done} of ${r.total} features`);
      if (left.length) throw new Error(`${left.length} left: ${left.slice(0, 12).join(' | ')}`);
      console.log(`      ${r.done} features, and the buttons in them`);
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

await journey(
  'A store you add has a page, a row on the board and a name Maha understands',
  { view: 'company' },
  async (u) => {
    await u.press('Add a store', 'main');
    await u.page.locator('.form input').first().fill('Mahboula');
    await u.page.locator('.form label:has-text("Address") input').fill('Block 1, Coast Road');
    await u.send();
    await u.press('Mahboula', 'main');
    await u.press('Name, address and hours');
    await u.sees('Block 1, Coast Road');
    await u.go('coverage');
    await u.sees('Mahboula');
    await u.go('bills');
    await u.sees('December so far');
    await u.go('staffing');
    await u.page.locator('#brief').fill('6 cashiers for Mahboula, weekday mornings, 2.750 an hour');
    await u.settle();
    await u.sees('Maha has everything she needs');
  },
);

await journey(
  'Six people asked for, one says yes, and the rest can still be picked',
  { view: 'staffing' },
  async (u) => {
    await u.page.locator('#brief').fill('6 cashiers for Kuwait City, weekends 3 to 9 pm, 2.750 an hour');
    await u.press('Send to Maha', 'main');
    await u.settle(7500);
    const cards = await u.page.locator('.short .card').count();
    if (cards < 6) throw new Error(`six places and only ${cards} people to pick from`);
    await u.page.locator('.short .card').first().click();
    await u.press('Invite', 'main');
    await u.settle(2600);
    await u.sees('1 said yes, pick 5 more');
    await u.page.locator('.short .card').nth(1).click();
    await u.press('Invite', 'main');
  },
);

await journey(
  'Someone asked for one shift is not offered another at the same time',
  { view: 'coverage' },
  async (u) => {
    await u.page.evaluate(() => {
      for (const id of ['t1', 't2'])
        sh.BOARD.push({ id, d: 6, st: 'sharq', p: null, s: 17, e: 22, status: 'open', asked: [] });
      sh.up({ day: 6, gap: 't1' });
    });
    await u.settle();
    const who = await u.page.locator('.pane .cand b').nth(1).innerText();
    await u.page.locator('.pane .cand button').nth(1).click();
    await u.page.evaluate(() => sh.up({ gap: 't2' }));
    await u.settle(300);
    if ((await u.page.locator('.pane').innerText()).includes(who)) throw new Error(`${who} is offered both`);
  },
);

await journey('Arabic hours are read as written', { view: 'staffing' }, async (u) => {
  await u.page.locator('#brief').fill('4 كاشير في مدينة الكويت، عطلة نهاية الأسبوع من 3 إلى 9 مساء، 2.750 في الساعة');
  await u.settle();
  await u.sees('12 hours a week');
});

await journey('Changing a person changes them everywhere, and Undo puts it back', { view: 'people' }, async (u) => {
  await u.open('pedit', 40);
  await u.press('Change');
  await u.page.locator('.form input').first().fill('Test Person');
  await u.send();
  await u.page.keyboard.press('Escape');
  await u.page.locator('#q').fill('test person');
  await u.settle();
  await u.sees('1 person');
  await u.page.locator('.toasts button:has-text("Undo")').click();
  await u.settle();
  await u.sees('Nobody matches all of that');
});

await journey('Someone the team adds is in the list', { fresh: true }, async (u) => {
  await u.go('people');
  await u.press('Add a person', 'main');
  for (const [i, v] of ['Lina Test', 'lina@example.com', '+965 5000 0001'].entries())
    await u.page.locator('.form input').nth(i).fill(v);
  await u.send();
  await u.sees('Lina Test');
  await u.press('Lina Test', 'main');
  await u.sees('ID not checked yet');
});

await journey('Looking as someone else leaves nothing behind', { view: 'people' }, async (u) => {
  await u.open('actas', 9);
  await u.page.locator('.form textarea').fill('They asked for help.');
  await u.send();
  await u.go('find');
  await u.press('Apply with your profile', 'main');
  await u.press('Stop', '.asbar');
  const left = await u.page.evaluate(() => sh.S.applied.length);
  if (left) throw new Error('an application made while looking as someone else is still there');
});

await journey('No work fits: a way on, not a broken page', { view: 'find' }, async (u) => {
  await u.page.evaluate(() => sh.AVAIL.clear());
  await u.press('Only what fits', 'main');
  await u.sees('Nothing fits your week right now');
  await u.press('Show all jobs', 'main');
  await u.sees('Highest pay');
});

await journey('Different hours for a missed shift reach the pay (pay)', { view: 'desk' }, async (u) => {
  const pay = () => u.page.evaluate(() => sh.HOURS[31].h);
  const was = await pay();
  await u.press('forgot to clock in', 'main');
  await u.press('Different hours', '.ask1');
  await u.page.locator('.form input').nth(1).fill('15:00');
  await u.page.locator('.form textarea').fill('Left early.');
  await u.send();
  await u.sees('The end must be after the start');
  await u.page.locator('.form input').nth(1).fill('19:30');
  await u.send();
  if ((await pay()) !== was + 3.5) throw new Error('3.5 hours were saved and the sheet does not have them');
});

await journey('A bill is worked out from hours, never from an old bill (pay)', { view: 'moneyin' }, async (u) => {
  /* nobody works at Marsa Market, so there is nothing to wait for either */
  await u.press('Make a bill', 'main');
  await u.press('Marsa Market');
  await u.send();
  await u.sees('has no approved hours in December');
  await u.page.evaluate(() => sh.up({ stack: [], prepared: true }));
  await u.press('Make a bill', 'main');
  await u.press('Dana Fashion');
  await u.send();
  await u.sees('people, ');
  await u.page.evaluate(() => sh.up({ lang: 'ar' }));
  await u.settle();
  await u.gone('people, ');
  await u.page.evaluate(() => sh.up({ lang: 'en' }));
  await u.go('moneyin');
  await u.press('Make a bill', 'main');
  await u.press('Marsa Market');
  await u.send();
  await u.sees('has no approved hours in December');
});

for (const lang of ['en', 'ar'])
  await journey(`A draft bill is owed by nobody until it is sent (pay, ${lang})`, { view: 'moneyin' }, async (u) => {
    const E = lang === 'en',
      state = (id) => u.page.evaluate((x) => sh.S.ok[x], id),
      owed = () => u.page.evaluate(() => document.querySelector('.paytop .roll').ariaLabel.replace(/,/g, '')),
      home = async () => {
        await u.page.evaluate(() => sh.up({ stack: [] }));
        await u.go('moneyin');
        await u.settle(1200);
      },
      match = (text) => u.page.locator('main .ask1 button', { hasText: text });
    await u.page.evaluate((l) => sh.up({ lang: l }), lang);
    await home();
    let made = 0;
    const before = await owed(),
      draft = async () => {
        await u.open('newbill');
        await u.page.locator('.pane .chips button').nth(2).click();
        await u.press(E ? 'From an Excel sheet' : 'Excel', '.pane');
        /* other work each time: the same sheet cannot be billed twice */
        await bringSheet(u, `Work,Hours,Rate\nEvent ${++made},100,24.8`);
        await u.sees('2,480.000');
        await u.sees(E ? 'Draft' : 'مسودة');
        const id = await u.page.evaluate(() => sh.S.stack[0].a);
        await u.gone(E ? 'Money arrived' : 'وصل المبلغ');
        await home();
        return id;
      };
    const first = await draft();
    if ((await owed()) !== before) throw new Error('a draft is counted as money companies owe');
    await u.sees('DEMO-1109');
    /* the payment goes to the bill that was sent */
    await match(E ? 'Match' : 'مطابقة')
      .first()
      .click();
    await u.settle();
    if ((await state('i3')) !== 'paid' || (await state(first))) throw new Error('the payment went to the draft');
    await u.press(E ? 'Undo' : 'تراجع', 'body');
    /* the company does not see it, and the team does */
    const listed = async (view) => {
      await u.go(view);
      await u.open('bills', 'seef');
      const all = await u.page.locator('.pane .lines').first().innerText();
      await u.page.evaluate(() => sh.up({ stack: [] }));
      return all.includes('Draft') || all.includes('مسودة');
    };
    if (await listed('bills')) throw new Error('the company sees a draft');
    if (!(await listed('companies'))) throw new Error('the team does not see its draft');
    await home();
    /* sent, it is owed, and with two that fit a person picks which one */
    await u.open('bill', first);
    await u.press(E ? 'Send the bill' : 'إرسال الفاتورة');
    await home();
    if (+(await owed()) !== +before + 2480) throw new Error('a bill that was sent is not counted');
    await match('DEMO-1109').click();
    await u.settle();
    if ((await state('i3')) !== 'paid' || (await state(first)) !== 'sent') throw new Error('the wrong bill was paid');
    await u.press(E ? 'Undo' : 'تراجع', 'body');
    await match('DEMO-1117').click();
    await u.settle();
    if ((await state('i3')) || (await state(first)) !== 'paid')
      throw new Error('the bill that was picked was not paid');
    /* a draft that is thrown away was never a bill, and nobody sees it again. A bill that was sent and cancelled stays. */
    const no = async (id) => u.page.evaluate((x) => sh.INV.find((i) => i.id === x).no, id),
      word = (text) => u.page.evaluate((x) => sh.t(x), text),
      seen = async (view) => {
        await u.go(view);
        await u.open('bills', 'seef');
        const file = u.page.waitForEvent('download');
        await u.press(await word('Download statement'));
        const text = readFileSync(await (await file).path(), 'utf8'),
          list = await u.page.locator('.pane .lines').first().locator('button').count();
        await u.page.evaluate(() => sh.up({ stack: [] }));
        return [text, list];
      };
    const second = await draft();
    const [, team] = await seen('companies');
    let [, company] = await seen('bills');
    await home();
    await u.open('bill', second);
    await u.press(await word('Throw the draft away'));
    for (const [view, was] of [
      ['companies', team - 1],
      ['bills', company],
    ]) {
      const [text, list] = await seen(view);
      if (text.includes(await no(second)) || list !== was) throw new Error(`a draft thrown away is still in ${view}`);
    }
    await home();
    /* a December bill of another amount does not rewrite November in the year */
    const year = async () => {
      await u.open('year', 'seef');
      const text = await u.page.locator('.pane:last-of-type').innerText();
      await u.page.evaluate(() => sh.up({ stack: [] }));
      return text;
    };
    const wasYear = await year();
    await u.open('newbill');
    await u.page.locator('.pane .chips button').nth(2).click();
    await u.press(E ? 'From an Excel sheet' : 'Excel', '.pane');
    await bringSheet(u, 'Work,Hours,Rate\nEvent host,10,5');
    await u.press(await word('Send the bill'));
    await home();
    if ((await year()) !== wasYear) throw new Error('a December bill changed the months before it');
    company++;
    const third = await draft();
    await u.open('bill', third);
    await u.press(await word('Send the bill'));
    await u.press(await word('Cancel this bill'));
    const [text, list] = await seen('bills');
    if (!text.includes(`"${await no(third)}","2480","Cancelled"`) || list !== company + 1)
      throw new Error('a bill that was sent and cancelled is not in the statement');
  });

for (const lang of ['en', 'ar'])
  await journey(
    `Hours are billed once, after they are checked and sent to finance (pay, ${lang})`,
    { view: 'hours' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        state = (id) => u.page.evaluate((x) => sh.S.ok[x], id),
        bills = () => u.page.evaluate(() => sh.INV.length),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        fill = async (how, company = 'dana') => {
          await close();
          await u.go('moneyin');
          await u.open('newbill');
          const name = await u.page.evaluate((c) => sh.CO[c].en, company);
          await u.page.evaluate(
            ([c, h]) => sh.up({ f: { ...sh.S.f, nb: { Company: c, 'How it is billed': h } } }),
            [name, how],
          );
          await u.press(await word('Make the draft'), '.pane');
        },
        refused = async (says, how = 'From approved hours') => {
          const was = await bills();
          await fill(how);
          if ((await bills()) !== was) throw new Error(`a bill was made although: ${says}`);
          await u.sees(says);
        },
        cannotSend = async (id, says) => {
          await close();
          await u.open('bill', id);
          await u.sees(says);
          await u.gone(await word('Send the bill'));
        },
        made = async (how, company) => {
          const was = await bills();
          await fill(how, company);
          if ((await bills()) !== was + 1) throw new Error('no draft was made');
          return u.page.evaluate(() => sh.S.stack[0].a);
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      await refused(await word("December's hours have not come in yet"));
      await close();
      await u.go('hours');
      await u.press(await word('Load the December sample'), 'main');
      await u.settle(2200);
      const open6 = await word("{n} rows of December's hours still have to be checked", { n: 6 });
      await refused(open6);
      /* Dana Fashion is billed by the hour, so its contract waits for the same hours */
      await refused(open6, 'As in the contract');
      /* a fixed price does not wait for hours */
      await made('Fixed price', 'seef');
      await u.press(await word('Send the bill'));
      await close();
      await u.go('hours');
      for (let i = 0; i < 6; i++) {
        await u.page.keyboard.press('1');
        await u.settle(700);
      }
      await refused(await word("December's hours are checked, but not sent to finance yet"));
      const finance = async () => {
        await close();
        await u.go('hours');
        await u.press(await word('Send to finance'), 'main');
      };
      await finance();
      const first = await made('From approved hours');
      await refused(await word('This is already on bill {n}', { n: 'DEMO-1118' }));
      /* the month is taken back, and then hours change, after the draft was made */
      await u.page.evaluate(() => sh.up({ prepared: false }));
      await cannotSend(first, await word("December's hours are checked, but not sent to finance yet"));
      await u.page.evaluate(() => {
        const r = sh.HOURS.find((x) => sh.ST[sh.P[x.id].store].co === 'dana');
        sh.setHours(r.id, r.h + 1);
      });
      await finance();
      await cannotSend(
        first,
        await word('The hours changed after this draft was made. Throw it away and make a new one.'),
      );
      await u.press(await word('Throw the draft away'));
      const second = await made('From approved hours'),
        [sum, due] = await u.page.evaluate(
          (x) => [
            sh.INV.find((i) => i.id === x).sum,
            sh.HOURS.reduce((a, r) => a + (sh.ST[sh.P[r.id].store].co === 'dana' ? r.h * r.bill : 0), 0),
          ],
          second,
        );
      if (Math.abs(sum - due) > 0.002) throw new Error('the bill is not for the approved hours');
      await u.press(await word('Send the bill'));
      if ((await state(second)) !== 'sent') throw new Error('approved hours could not be billed');
      /* the company sees that bill, not a draft that still follows the hours */
      await close();
      await u.go('bills');
      await u.sees('DEMO-1119' + (lang === 'ar' ? '، ' : ', ') + (await word('Waiting for payment')));
      await u.go('moneyin');
      /* the old draft cannot come back and bill the same hours again */
      await close();
      await u.open('bill', first);
      await u.press(await word('Keep it as a draft'));
      await cannotSend(first, await word('This is already on bill {n}', { n: 'DEMO-1119' }));
    },
  );

for (const lang of ['en', 'ar'])
  await journey(
    `A bill discounted to nothing stays a draft until it is sent, and is never called paid (pay, ${lang})`,
    { view: 'moneyin' },
    async (u) => {
      const word = (text) => u.page.evaluate((x) => sh.t(x), text),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        make = async (discount) => {
          await close();
          await u.go('moneyin');
          await u.open('newbill');
          await u.page.locator('.pane .chips button').nth(2).click();
          await u.press(await word('From an Excel sheet'), '.pane');
          await u.page.locator('.pane input:not([type=file])').last().fill(discount);
          await bringSheet(u, 'Work,Hours,Rate\nEvent host,10,5');
        },
        statement = async () => {
          await close();
          await u.go('bills');
          await u.open('bills', 'seef');
          const file = u.page.waitForEvent('download');
          await u.press(await word('Download statement'));
          return readFileSync(await (await file).path(), 'utf8');
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      await make('1.2345');
      await u.sees(await word('The discount cannot be read'));
      await make('50.001');
      await u.sees(await word('The discount is more than the bill'));
      if (await u.page.evaluate(() => sh.INV[0].draft)) throw new Error('a bill was made with a wrong discount');
      await make('50');
      const id = await u.page.evaluate(() => sh.S.stack[0].a),
        says = async () => (await u.page.locator('.pane:last-of-type .bill').innerText()).trim().split('\n').pop();
      if ((await says()) !== (await word('Draft'))) throw new Error(`a draft of nothing says ${await says()}`);
      if ((await statement()).includes('DEMO-1117')) throw new Error('the company sees a draft of nothing');
      await close();
      await u.go('moneyin');
      await u.open('bill', id);
      await u.press(await word('Send the bill'));
      if ((await says()) !== (await word('No payment due')))
        throw new Error(`a sent bill of nothing says ${await says()}`);
      await u.gone(await word('Money arrived'));
      if (!(await statement()).includes('"DEMO-1117","0","No payment due"'))
        throw new Error('the bill that was sent is not in the statement');
    },
  );

for (const lang of ['en', 'ar'])
  await journey(`The same thing is billed once for a month (pay, ${lang})`, { view: 'moneyin' }, async (u) => {
    const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
      close = () => u.page.evaluate(() => sh.up({ stack: [] })),
      bills = () => u.page.evaluate(() => sh.INV.length),
      ask = async (co, values = {}, sheet) => {
        await close();
        await u.go('moneyin');
        await u.page.evaluate(
          ([c, v]) => sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO[c].en, ...v } } }),
          [co, values],
        );
        await u.open('newbill');
        if (sheet) await bringSheet(u, sheet);
        else await u.send();
      },
      make = async (...a) => {
        const was = await bills();
        await ask(...a);
        if ((await bills()) !== was + 1) throw new Error('no draft was made');
        return u.page.evaluate(() => sh.INV[0]);
      },
      refused = async (no, ...a) => {
        const was = await bills();
        await ask(...a);
        if ((await bills()) !== was) throw new Error(`the same thing as ${no} was billed again`);
        await u.sees(no);
        await u.press(await word('Open it'));
        if ((await u.page.evaluate(() => sh.INV.find((i) => i.id === sh.S.stack.at(-1).a)?.no)) !== no)
          throw new Error('the bill it is on did not open');
      },
      send = async (id) => {
        await close();
        await u.open('bill', id);
        await u.press(await word('Send the bill'));
      };
    await u.page.evaluate((l) => sh.up({ lang: l }), lang);
    /* by the month: a draft already counts, and so does the bill once it is sent */
    const december = await make('failaka');
    await refused(december.no, 'failaka');
    await send(december.id);
    await refused(december.no, 'failaka', { 'How it is billed': 'By the month' });
    await refused(december.no, 'failaka', { 'Discount, KWD': '5' });
    /* another month is another bill */
    const january = await make('failaka', { Month: 'January' });
    await send(january.id);
    /* a fixed price, and the rows of a sheet in any order. Other work is an extra bill. */
    const fixed = await make('seef');
    await refused(fixed.no, 'seef');
    const excel = { 'How it is billed': 'From an Excel sheet' },
      sheet = await make('failaka', excel, 'Work,Hours,Rate\nSetup,10,5\nHost,8,4');
    await refused(sheet.no, 'failaka', excel, 'Work,Hours,Rate\nHost,8,4.000\nSetup,10,5');
    /* one line that was billed is enough, beside new work, with other hours, or written another way */
    await refused(sheet.no, 'failaka', excel, 'Work,Hours,Rate\nSetup,10,5\nCleanup,4,5');
    await refused(sheet.no, 'failaka', excel, 'Work,Hours,Rate\nCleanup,4,5\n  SETUP ,11,5');
    const [job, inArabic] = await u.page.evaluate(() => Object.entries(sh.ROLES)[0]),
      named = await make('seef', excel, `Work,Hours,Rate\n${job},3,5`);
    await refused(named.no, 'seef', excel, `Work,Hours,Rate\n${inArabic},3,5`);
    await ask('failaka', excel, 'Work,Hours,Rate\nCleanup,4,5\ncleanup,4,5');
    await u.sees(
      'leanup ' +
        (
          await word('{a} is in the sheet more than once. Put it on one line, or give other work another name.', {
            a: '',
          })
        ).trim(),
    );
    await send((await make('failaka', excel, 'Work,Hours,Rate\nCleanup,4,5')).id);
    /* a cancelled bill can be made again. A draft that is brought back is looked at again before it is sent. */
    await u.press(await word('Cancel this bill'));
    await make('failaka', excel, 'Work,Hours,Rate\nCleanup,4,5');
    await close();
    await u.open('bill', fixed.id);
    await u.press(await word('Throw the draft away'));
    await send((await make('seef')).id);
    await close();
    await u.open('bill', fixed.id);
    await u.press(await word('Keep it as a draft'));
    await u.sees(await word('This bill cannot be sent yet'));
    await u.gone(await word('Send the bill'));
    /* the same work twice in one sheet, with other hours or another rate, is not two charges */
    for (const row of ['cleanup,5,5', ' CLEANUP ,4,6']) {
      const was = await bills();
      await ask('dana', excel, `Work,Hours,Rate\nCleanup,4,5\n${row}`);
      if ((await bills()) !== was) throw new Error('one sheet billed the same work twice');
    }
    /* what the contract charges for is that same charge in a sheet, in both languages. Other work for the same money is not. */
    const seefBill = (
      await u.page.evaluate(() =>
        sh.INV.find((x) => x.co === 'seef' && x.lines?.[0] === 'fixed' && sh.S.ok[x.id] === 'sent'),
      )
    ).no;
    for (const name of ['Fixed price', 'سعر ثابت'])
      await refused(seefBill, 'seef', excel, `Work,Hours,Rate\n${name},1,2480`);
    await refused(december.no, 'failaka', excel, 'Work,Hours,Rate\n6 people,1,912.75');
    await make('seef', excel, 'Work,Hours,Rate\nStage for the opening,1,2480');
    /* the company */
    await close();
    await u.go('bills');
    await u.open('bills', 'failaka');
    const file = u.page.waitForEvent('download');
    await u.press(await word('Download statement'));
    const text = readFileSync(await (await file).path(), 'utf8');
    if (/"(50|70|82)",/.test(text)) throw new Error(`a line of a sheet was billed again: ${text}`);
    if (text.split('"912.75"').length !== 4) throw new Error(`the company has not one bill a month: ${text}`);
  });

for (const lang of ['en', 'ar'])
  await journey(
    `Each store's hours are billed once, on their own or together (pay, ${lang})`,
    { view: 'hours' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        bills = () => u.page.evaluate(() => sh.INV.length),
        ask = async (how, sheet) => {
          await close();
          await u.go('moneyin');
          await u.page.evaluate(
            (h) => sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO.dana.en, 'How it is billed': h } } }),
            how,
          );
          await u.open('newbill');
          if (sheet) await bringSheet(u, 'Work,Hours,Rate\n' + sheet);
          else await u.press(await word('Make the draft'), '.pane');
        },
        hours = 'From approved hours',
        excel = 'From an Excel sheet',
        make = async (...a) => {
          const was = await bills();
          await ask(...a);
          if ((await bills()) !== was + 1) throw new Error(`no draft was made for ${a}`);
          return u.page.evaluate(() => ({ id: sh.INV[0].id, no: sh.INV[0].no, sum: sh.INV[0].sum }));
        },
        refused = async (says, ...a) => {
          const was = await bills();
          await ask(...a);
          if ((await bills()) !== was) throw new Error(`the same store was billed again: ${a}`);
          await u.sees(says);
        },
        press = async (id, button) => {
          await close();
          await u.open('bill', id);
          await u.press(await word(button));
        },
        /* what the company sees for December: each line and the total */
        december = async () => {
          await close();
          await u.go('bills');
          await u.settle(1200);
          const card = u.page.locator('main .bill').first(),
            total = await card.locator('.roll').getAttribute('aria-label'),
            text = (await card.innerText()).replace(/\s+/g, ' ') + ' = ' + total;
          await u.go('moneyin');
          return text;
        },
        shows = (text, ...parts) => {
          for (const x of parts) if (!text.includes(x)) throw new Error(`December does not show ${x}: ${text}`);
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      const [salmiya, avenues, sharq] = await u.page.evaluate(
          (l) => ['salmiya', 'avenues', 'sharq'].map((k) => sh.ST[k][l]),
          lang,
        ),
        other = await u.page.evaluate((l) => sh.ST.salmiya[l === 'ar' ? 'en' : 'ar'], lang);
      await u.press(await word('Load the December sample'), 'main');
      await u.settle(2200);
      for (let i = 0; i < 6; i++) {
        await u.page.keyboard.press('1');
        await u.settle(700);
      }
      await u.press(await word('Send to finance'), 'main');
      const due = await u.page.evaluate(() =>
          Object.fromEntries(
            ['salmiya', 'avenues', 'sharq'].map((k) => [
              k,
              +sh.HOURS.reduce((a, r) => a + (sh.P[r.id].store === k ? r.h * r.bill : 0), 0).toFixed(3),
            ]),
          ),
        ),
        money = (n) => n.toLocaleString('en', { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
        near = (a, b, what) => {
          if (Math.abs(a - b) > 0.0011) throw new Error(`${what}: ${a}, not ${b}`);
        };
      /* two stores are two charges. One store twice is not, in either language, and all the hours include every store. */
      const both = await make(excel, `${salmiya},10,5\n${avenues},4,5`);
      near(both.sum, 70, 'two stores in one sheet');
      await press(both.id, 'Throw the draft away');
      const twice = (
        await word('{a} is in the sheet more than once. Put it on one line, or give other work another name.', {
          a: '',
        })
      ).trim();
      await refused(twice, excel, `${salmiya},10,5\n${other},4,6`);
      await refused(
        (
          await word(
            'Row {n}: {a} is how a contract is billed, not work. Pick it under "How it is billed" if the contract has it, or give other work another name.',
            { n: 3, a: '' },
          )
        ).split(':')[0],
        excel,
        `${salmiya},10,5\n${await word('From approved hours')},4,5`,
      );
      /* one store is sent: the others stay on the company's page, and can still be billed */
      const one = await make(excel, `${salmiya},10,5`);
      await press(one.id, 'Send the bill');
      await refused(one.no, excel, `${other},4,6`);
      await refused(one.no, excel, `${await word('From approved hours')},4,5`);
      shows(
        await december(),
        await word('Some stores are billed, the others are not yet'),
        one.no,
        salmiya,
        '50.000',
        avenues,
        money(due.avenues),
        sharq,
        money(due.sharq),
        '= ' + money(50 + due.avenues + due.sharq),
      );
      const second = await make(excel, `${avenues},4,5`);
      await press(second.id, 'Throw the draft away');
      /* the approved hours bill the stores that are left, and say which one is on another bill */
      /* a sheet with a part of a store's hours does not make the store done: both numbers are shown first */
      await refused(
        await word('Bill {n} has {a} hours of {s} for {b} KWD. Approved are {c} hours for {d} KWD.', {
          n: one.no,
          a: '10',
          s: salmiya,
          b: '50.000',
          d: money(due.salmiya),
          c: await u.page.evaluate(() =>
            sh.HOURS.reduce((a, r) => a + (sh.P[r.id].store === 'salmiya' ? r.h : 0), 0).toLocaleString('en', {
              maximumFractionDigits: 2,
            }),
          ),
        }),
        hours,
      );
      const drafts = await bills();
      await u.press(await word('The company agreed to this amount'), '.pane .err');
      if ((await bills()) !== drafts + 1) throw new Error('the other stores could not be billed');
      const rest = await u.page.evaluate(() => ({ id: sh.INV[0].id, no: sh.INV[0].no, sum: sh.INV[0].sum }));
      near(rest.sum, due.avenues + due.sharq, 'the stores that are left');
      await u.sees(await word('Not on this bill'));
      await u.sees(await word('Already on bill {n}', { n: one.no }));
      await refused(rest.no, excel, `${sharq},4,5`);
      /* hours that change hold it: its own, and those of a store it leaves out, because what was said was about the hours then */
      const change = (store, by) =>
          u.page.evaluate(
            ([k, n]) => {
              const r = sh.HOURS.find((x) => sh.P[x.id].store === k);
              sh.setHours(r.id, +(r.h + n).toFixed(2));
              sh.up({ prepared: true });
            },
            [store, by],
          ),
        held = await word('This bill cannot be sent yet');
      await change('salmiya', 1);
      await close();
      await u.open('bill', rest.id);
      await u.sees(held);
      await u.gone(await word('Send the bill'));
      await close();
      await change('salmiya', -1);
      await u.open('bill', rest.id);
      await u.gone(held);
      await close();
      await change('avenues', 1);
      await u.open('bill', rest.id);
      await u.sees(held);
      await close();
      await change('avenues', -1);
      await press(rest.id, 'Send the bill');
      await refused(rest.no, excel, `${avenues},4,5`);
      const all = await bills();
      await ask(hours);
      if ((await bills()) !== all) throw new Error('stores that are all billed were billed again');
      shows(
        await december(),
        await word('On {n} bills', { n: 2 }),
        one.no,
        rest.no,
        salmiya,
        avenues,
        sharq,
        '= ' + money(50 + due.avenues + due.sharq),
      );
      /* a store whose bill is cancelled is open again */
      await press(one.id, 'Cancel this bill');
      near((await make(hours)).sum, due.salmiya, 'the store whose bill was cancelled');
    },
  );

for (const lang of ['en', 'ar'])
  await journey(
    `A store is left out of a bill only while another bill answers for all of it (pay, ${lang})`,
    { view: 'hours' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        bills = () => u.page.evaluate(() => sh.INV.length),
        store = (k) => u.page.evaluate((x) => sh.nm(sh.ST[x]), k),
        ask = async (how, sheet) => {
          await close();
          await u.go('moneyin');
          await u.page.evaluate(
            (h) => sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO.dana.en, 'How it is billed': h } } }),
            how,
          );
          await u.open('newbill');
          if (sheet) await bringSheet(u, 'Work,Hours,Rate\n' + sheet);
          else await u.press(await word('Make the draft'), '.pane');
        },
        made = async (n) => {
          if ((await bills()) !== n + 1) throw new Error('no draft was made');
          return u.page.evaluate(() => ({ id: sh.INV[0].id, no: sh.INV[0].no, sum: sh.INV[0].sum }));
        },
        press = async (id, button) => {
          await close();
          await u.open('bill', id);
          await u.press(await word(button));
        },
        hours = 'From approved hours',
        excel = 'From an Excel sheet',
        agreed = 'The company agreed to this amount',
        rest = 'We do not bill the rest',
        /* the approved hours of the stores that are not billed: the question comes first, then the answer makes the draft */
        answered = async (why, ...question) => {
          const n = await bills();
          await ask(hours);
          if ((await bills()) !== n) throw new Error('a store was left out and nobody was asked');
          for (const x of question) await u.sees(x);
          await u.press(await word(why), '.pane .err');
          return made(n);
        },
        takeBack = async (id) => {
          await close();
          await u.open('bill', id);
          await u.page
            .locator('.pane button')
            .filter({ hasText: await word('Press to take this back. You will be asked again.') })
            .click();
          await u.settle();
        },
        held = async (id, says) => {
          await close();
          await u.open('bill', id);
          await u.sees(await word('This bill cannot be sent yet'));
          await u.sees(says);
          await u.gone(await word('Send the bill'));
        },
        free = async (id) => {
          await close();
          await u.open('bill', id);
          await u.gone(await word('This bill cannot be sent yet'));
          await u.sees(await word('Send the bill'));
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      await u.press(await word('Load the December sample'), 'main');
      await u.settle(2200);
      for (let i = 0; i < 6; i++) {
        await u.page.keyboard.press('1');
        await u.settle(700);
      }
      await u.press(await word('Send to finance'), 'main');
      const salmiya = await store('salmiya'),
        [h, k] = await u.page.evaluate(() => {
          const rows = sh.HOURS.filter((r) => sh.P[r.id].store === 'salmiya');
          return [rows.reduce((a, r) => a + r.h, 0).toFixed(2), rows.reduce((a, r) => a + r.h * r.bill, 0)];
        }),
        money = (n) => (+n).toLocaleString('en', { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
        both = (b) => [money(b), money(k), money(k) !== money(b) ? (+h).toLocaleString('en') : ''],
        unlike = (no) =>
          word(
            '{s} is on bill {n} with other hours or another amount than approved. Throw this draft away and make a new one, and you will be asked.',
            { s: salmiya, n: no },
          ),
        nowhere = await word(
          '{s} is not on this bill, and not on another one either. Throw this draft away and make a new one.',
          { s: salmiya },
        );
      /* all the hours, at a price nobody agreed: the hours are the same and the amount is not */
      let n = await bills();
      await ask(excel, `${salmiya},${h},0.001`);
      const cheap = await made(n);
      await u.sees(await word('Not what was approved'));
      await u.sees(money(k));
      /* a draft is owed by nobody, so a store that is only on a draft is not billed: the bill that leaves it out waits */
      const early = await answered(agreed, ...both(h * 0.001)),
        waits = await word(
          '{s} is left out because it is on {n}, and that is still a draft. Send that one first. If it is wrong, throw both away and make a new one.',
          { s: salmiya, n: cheap.no },
        );
      await held(early.id, waits);
      await press(cheap.id, 'Throw the draft away');
      await held(early.id, nowhere);
      await press(cheap.id, 'Keep it as a draft');
      await held(early.id, waits);
      await press(cheap.id, 'Send the bill');
      await free(early.id);
      await takeBack(cheap.id);
      await press(early.id, 'Throw the draft away');
      const first = await answered(agreed, ...both(h * 0.001));
      await u.sees(salmiya);
      await free(first.id);
      /* the bill keeps who said it, why, and what was compared */
      await close();
      await u.open('bill', cheap.id);
      await u.sees(await word(agreed));
      await u.sees(money(k));
      /* taken back: the draft that relied on it waits, and a new one asks again */
      await takeBack(cheap.id);
      await held(first.id, await unlike(cheap.no));
      await press(first.id, 'Throw the draft away');
      const second = await answered(rest, cheap.no);
      await free(second.id);
      /* a price that changes is another basis, also when the hours stay */
      const price = (by) =>
        u.page.evaluate((x) => {
          const r = sh.HOURS.find((y) => sh.P[y.id].store === 'salmiya');
          r.bill = +(r.bill + x).toFixed(3);
          sh.up({});
        }, by);
      await price(0.5);
      await held(second.id, await unlike(cheap.no));
      await price(-0.5);
      await free(second.id);
      /* the bill that had the store is cancelled: the store is on no bill */
      await press(cheap.id, 'Cancel this bill');
      await held(second.id, nowhere);
      await press(second.id, 'Throw the draft away');
      n = await bills();
      await ask(hours);
      const all = await made(n);
      if (Math.abs(all.sum - first.sum - k) > 0.002) throw new Error('the store that came back is not billed in full');
      await press(all.id, 'Send the bill');
      /* sent, and then the other bill is cancelled: this one still says where the store was, and the team is told it is on none */
      const lone = async (sheet) => {
          n = await bills();
          await ask(excel, sheet);
          const x = await made(n);
          await press(x.id, 'Send the bill');
          return x;
        },
        text = async () => (await u.page.locator('.pane').last().innerText()).replace(/\s+/g, ' '),
        none = await word('Approved hours from {s} are on no bill', { s: salmiya });
      await press(all.id, 'Cancel this bill');
      const alone = await lone(`${salmiya},10,5`),
        others = await answered(rest, alone.no);
      await press(others.id, 'Send the bill');
      const then = await word('On bill {n} when this one was sent', { n: alone.no });
      await u.sees(then);
      await close();
      await u.gone(none);
      await press(alone.id, 'Cancel this bill');
      await close();
      await u.sees(none);
      await u.open('bill', others.id);
      const kept = await text();
      for (const x of [then, await word('Cancelled'), await word(rest), none])
        if (!kept.includes(x)) throw new Error(`the sent bill does not say "${x}": ${kept}`);
      /* one press starts the bill that is missing. As a draft it is not enough, sent it is. */
      n = await bills();
      await close();
      await u.page.locator('main button', { hasText: none }).click();
      await u.settle();
      await u.press(await word('Make the draft'), '.pane');
      const last = await made(n);
      if (Math.abs(last.sum - k) > 0.002) throw new Error('the missing store is not billed in full');
      await close();
      await u.sees(await word('Hours from {s} are only on a draft, {n}', { s: salmiya, n: last.no }));
      await press(last.id, 'Send the bill');
      await close();
      await u.gone(await word('Hours from {s} are only on a draft, {n}', { s: salmiya, n: last.no }));
      await u.open('bill', others.id);
      await u.sees(then);
      await u.sees(await word('Hours from {s} are now on bill {n}', { s: salmiya, n: last.no }));
      /* with every bill cancelled, also the last one, no store is forgotten, and one bill for all of them settles it */
      await press(others.id, 'Cancel this bill');
      await press(last.id, 'Cancel this bill');
      const stores = await u.page.evaluate(() => ['salmiya', 'avenues', 'sharq'].map((k) => sh.nm(sh.ST[k]))),
        missing = [];
      for (const s of stores) missing.push(await word('Approved hours from {s} are on no bill', { s }));
      const seen = await text();
      if (missing.some((x) => !seen.includes(x)))
        throw new Error(`the cancelled bill does not say what is not billed: ${seen}`);
      await close();
      for (const x of missing) await u.sees(x);
      /* the hours are opened again: the stores stay, and the way on is to check the hours */
      await u.page.evaluate(() => {
        sh.S.prepared = false;
        sh.up({});
      });
      for (const s of stores) await u.sees(await word('{s} is on no December bill', { s }));
      await u.page.evaluate(() => {
        sh.S.prepared = true;
        sh.up({});
      });
      n = await bills();
      await u.page.locator('main button', { hasText: missing[1] }).click();
      await u.settle();
      await u.press(await word('Make the draft'), '.pane');
      const again = await made(n);
      if (Math.abs(again.sum - last.sum - others.sum) > 0.002) throw new Error('the new bill is not for every store');
      await press(again.id, 'Send the bill');
      await close();
      for (const x of missing) await u.gone(x);
      /* a sent bill from approved hours is looked at in the same way when the hours change later, and stays as it was */
      await price(0.5);
      n = await bills();
      await ask(hours);
      if ((await bills()) !== n) throw new Error('approved hours were billed twice');
      await u.sees(await word(agreed));
      await price(-0.5);
      if ((await u.page.evaluate((x) => sh.INV.find((i) => i.id === x).sum, again.id)) !== again.sum)
        throw new Error('a sent bill changed');
    },
  );

for (const lang of ['en', 'ar'])
  await journey(
    `A new month shows what is ready to bill before its first bill (pay, ${lang})`,
    { view: 'moneyin' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        name = (c) => u.page.evaluate((x) => sh.nm(sh.CO[x]), c),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        last = () => u.page.evaluate(() => ({ n: sh.INV.length, no: sh.INV[0].no, sum: sh.INV[0].sum })),
        /* what is in the part about December, one text for each line */
        lines = async () => {
          const at = u.page.locator('main .tobill', { hasText: await word('To bill for December') });
          return (await at.count())
            ? (await at.locator('.lines > *').allInnerTexts()).map((x) => x.replace(/\s+/g, ' '))
            : [];
        },
        line = async (c) => {
          const n = await name(c);
          return (await lines()).filter((x) => x.includes(n));
        },
        due = (c) =>
          u.page.evaluate((x) => {
            /* each store is a line of its own, rounded by itself */
            const by = {};
            for (const r of sh.HOURS) {
              const k = sh.P[r.id].store;
              if (sh.ST[k].co === x) by[k] = (by[k] || 0) + r.h * r.bill;
            }
            return +Object.values(by)
              .reduce((a, k) => a + +k.toFixed(3), 0)
              .toFixed(3);
          }, c),
        money = (x) => x.toLocaleString('en', { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
        start = async (c) => {
          await u.page.locator('main .tobill button', { hasText: await name(c) }).click();
          await u.settle();
          await u.press(await word('Make the draft'), '.pane');
          return last();
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      /* November is settled. December is still being checked: that is said, and no hours are called ready. */
      await u.page.evaluate(() => {
        sh.INV.forEach((i) => (i.got = i.sum));
        sh.up({});
      });
      await u.sees(await word('No sent bill is left to pay'));
      await u.sees(await word("December's hours have not come in yet"));
      if ((await line('dana')).length) throw new Error('hours that were not checked are called ready to bill');
      await u.page.evaluate(() => sh.up({ sheet: 'ready', prepared: true }));
      /* approved: each company billed by the hour, and the monthly price. A fixed price is for the whole job, not a month. */
      const ready = await word('Ready to bill');
      for (const [c, sum] of [
        ['dana', await due('dana')],
        ['burgan', await due('burgan')],
        ['failaka', 6 * 152.125],
      ]) {
        const at = await line(c);
        if (at.length !== 1 || !at[0].includes(ready) || !at[0].includes(money(sum)))
          throw new Error(`${c} should be ready to bill for ${money(sum)}: ${await lines()}`);
      }
      for (const c of ['seef', 'marsa']) if ((await line(c)).length) throw new Error(`${c} has nothing to bill`);
      /* one press makes the first bill. On a draft it is still not billed, sent it is. */
      for (const [c, sum] of [
        ['dana', await due('dana')],
        ['failaka', 6 * 152.125],
      ]) {
        const { n } = await last(),
          bill = await start(c);
        if (bill.n !== n + 1 || Math.abs(bill.sum - sum) > 0.002)
          throw new Error(`${c}: the first bill is ${bill.sum}`);
        await close();
        const at = await line(c);
        if (at.length !== 1 || !at[0].includes(bill.no) || at[0].includes(ready))
          throw new Error(`${c} is on a draft only, and the page says ${at}`);
        await u.page.locator('main .tobill button', { hasText: await name(c) }).click();
        await u.settle();
        await u.press(await word('Send the bill'));
        await close();
        if ((await line(c)).length) throw new Error(`${c} was billed, and is still listed`);
      }
      /* a contract that changes to a fixed price owes nothing for hours */
      await u.page.evaluate(() => sh.up({ f: { ...sh.S.f, ctburgan: { 'How it is billed': 'Fixed price' } } }));
      if ((await lines()).length) throw new Error(`nothing is left to bill, and the page says ${await lines()}`);
    },
  );

/* Nobody can think of every order in which bills are drafted, sent, thrown away, cancelled and argued about. This tries
   thousands of them, and says what must be true whatever happened. It counts for itself and does not ask the app. */
await journey('No order of drafts, bills and answers bills a store twice or forgets one (pay)', {}, async (u) => {
  const said = await u.page.evaluate(() => {
    const { INV, S, ST, HOURS, P, CO } = sh,
      { basisOf, draftOf, heldBack, makeDraft, readyToBill, sendBill, unbilled } = sh.bills,
      stores = ['salmiya', 'avenues', 'sharq'],
      start = INV.length,
      rows = HOURS.map((r) => ({ ...r })),
      keep = { ok: S.ok, said: S.said, names: ST.avenues.names };
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
      pick = (xs) => xs[Math.floor(rnd() * xs.length)],
      due = (k) => {
        const mine = HOURS.filter((r) => P[r.id].store === k);
        return [+mine.reduce((a, r) => a + r.h, 0).toFixed(2), +mine.reduce((a, r) => a + r.h * r.bill, 0).toFixed(3)];
      },
      live = (i) => ['sent', 'paid'].includes(S.ok[i.id]),
      drafts = () => mine().filter((i) => !S.ok[i.id]),
      mine = () => INV.slice(0, INV.length - start),
      /* the lines of a bill that are this store's hours, as anybody reading the bill would say */
      has = (i, k) =>
        i.parts.filter(
          (p) =>
            new RegExp(`^hours ${k}( |$)`).test(p[3] || '') ||
            (k === 'avenues' && p[3] === 'sheet marina' && S.said?.[i.id + ' avenues'] === 'same'),
        ),
      on = (k) => mine().filter((i) => live(i) && has(i, k).length),
      /* what a sent bill says, with the stores it leaves out */
      saved = (i) => JSON.stringify([i.sum, i.lines, i.parts.map((p) => p[1]), i.apart]),
      form = (how, text) => {
        S.text = { nb: text };
        S.pick = undefined;
        return { Company: CO.dana.en, Month: 'December', 'How it is billed': how, 'Excel sheet': text && 'a.csv' };
      },
      /* answers what the form asks, and only that: why a store is left out, or what older work was */
      answer = (v) => {
        for (let n = 0; n < 9 && draftOf(v).no?.props?.rows; n++)
          for (const x of draftOf(v).no.props.rows)
            S.said = {
              ...S.said,
              ...(x.due
                ? {
                    [`${x.i.id} ${x.k} whole`]: {
                      basis: basisOf(x.i, x.k),
                      why: 'x',
                      by: sh.MAHA,
                      is: x.is,
                      due: due(x.k),
                    },
                  }
                : { [x.i.id + ' ' + x.k]: pick(['same', 'other']) }),
            };
      },
      hoursBill = () => {
        const v = form('From approved hours');
        if (rnd() < 0.7) answer(v);
        if (!draftOf(v).no) makeDraft(v);
      },
      count = { made: 0, sent: 0, held: 0, rest: 0 },
      acts = {
        hours: hoursBill,
        sheet: () => {
          const line = (k) => {
              const [h, sum] = due(k);
              return `${ST[k].en},${pick([h, 10])},${pick([0.001, 5, (sum / h).toFixed(3)])}`;
            },
            v = form(
              'From an Excel sheet',
              'Work,Hours,Rate\n' +
                pick([line(pick(stores)), stores.slice(1).map(line).join('\n'), 'Marina,6,5', 'Setup,2,5']),
            );
          if (rnd() < 0.5) answer(v);
          if (!draftOf(v).no) makeDraft(v);
        },
        send: () => {
          const i = pick(drafts());
          if (!i) return;
          if (heldBack(i)) return count.held++;
          sendBill(i);
          i.was = saved(i);
          count.sent++;
          if (!i.seen) return;
          for (const k of stores.filter((x) => !has(i, x).length && due(x)[1] > 0)) {
            count.rest++;
            const [other] = on(k);
            if (!other) return `a bill was sent without ${k}, and no sent bill has it`;
            if (i.apart.find((x) => x.k === k)?.id !== other.id) return `a sent bill does not say where ${k} was`;
            const ps = has(other, k),
              is = [+ps.reduce((a, p) => a + p[4], 0).toFixed(2), +ps.reduce((a, p) => a + p[1], 0).toFixed(3)],
              why = S.said?.[`${other.id} ${k} whole`];
            if (is.join() !== due(k).join() && why?.due.join() !== due(k).join())
              return `a bill was sent without ${k}: ${is} is billed, ${due(k)} was approved, and nobody said why`;
          }
        },
        toss: () => drafts().length && (S.ok = { ...S.ok, [pick(drafts()).id]: 'tossed' }),
        back: () => {
          const i = pick(mine().filter((x) => S.ok[x.id] === 'tossed'));
          if (i) S.ok = { ...S.ok, [i.id]: undefined };
        },
        cancel: () => {
          const i = pick(mine().filter(live));
          if (i) S.ok = { ...S.ok, [i.id]: 'cancel' };
        },
        unsay: () => {
          const k = pick(Object.keys(S.said || {}).filter((x) => S.ok[x.split(' ')[0]] !== 'cancel'));
          if (k) S.said = { ...S.said, [k]: undefined };
        },
        change: () => {
          const r = pick(HOURS.filter((x) => stores.includes(P[x.id].store)));
          if (rnd() < 0.5) r.h = +(r.h + 1).toFixed(2);
          else r.bill = +(r.bill + 0.5).toFixed(3);
        },
        name: () => (ST.avenues.names = [ST.avenues.en, 'Marina']),
      },
      often = [
        'hours',
        'hours',
        'sheet',
        'sheet',
        'send',
        'send',
        'send',
        'toss',
        'back',
        'cancel',
        'unsay',
        'change',
        'name',
      ];
    let bad = '';
    sh.S.sheet = 'ready';
    sh.S.prepared = true;
    for (let run = 0; run < 1500 && !bad; run++) {
      seed = run + 1;
      for (let i = 0; i < 5; i++) rnd();
      INV.splice(0, INV.length - start);
      S.ok = { ...keep.ok };
      S.said = undefined;
      ST.avenues.names = keep.names;
      HOURS.forEach((r, n) => Object.assign(r, rows[n]));
      const did = [];
      for (let step = 0; step < 30 && !bad; step++) {
        const act = pick(often),
          made = INV.length;
        did.push(act);
        bad = typeof (bad = acts[act]()) === 'string' ? bad : '';
        count.made += INV.length - made;
        /* the team sees every store that is on no sent bill: before the first bill, and when every bill was cancelled */
        const lost = stores.filter((k) => !on(k).length && due(k)[1] > 0),
          ever = mine().some((i) => (live(i) || S.ok[i.id] === 'cancel') && stores.some((k) => has(i, k).length)),
          told = unbilled().filter((x) => stores.includes(x.k));
        if (told.map((x) => x.k).join() !== lost.join())
          bad = `${lost} is on no sent bill, and the team sees ${told.map((x) => x.k)}`;
        const ready = readyToBill().filter((x) => x.co === 'dana'),
          first = ready.flatMap((x) => x.ks);
        if ([...first].sort().join() !== (ever ? [] : [...lost].sort()).join())
          bad = `${lost} is not billed yet, and ready to bill are ${first}`;
        if (Math.abs(ready.reduce((a, x) => a + x.sum, 0) - first.reduce((a, k) => a + due(k)[1], 0)) > 0.005)
          bad = 'what is ready to bill has another amount than the approved hours';
        for (const k of stores) if (on(k).length > 1) bad = `${k} is on ${on(k).length} sent bills`;
        for (const i of mine().filter((x) => x.was)) if (i.was !== saved(i)) bad = 'a sent bill changed';
      }
      /* there is always a way on: with no drafts left and every question answered, what is not billed yet can be */
      if (!bad) {
        for (const i of drafts()) S.ok = { ...S.ok, [i.id]: 'tossed' };
        const v = form('From approved hours');
        answer(v);
        const open = stores.filter((k) => !on(k).length);
        if (open.length) {
          if (draftOf(v).no) bad = `${open} cannot be billed any more`;
          else {
            makeDraft(v);
            const [i] = INV;
            if (heldBack(i)) bad = `the bill for ${open} can never be sent`;
            else if (open.some((k) => !has(i, k).length)) bad = `the last bill forgets one of ${open}`;
          }
        }
      }
      if (bad) bad = `run ${run}: ${bad}, after ${did.join(', ')}`;
    }
    INV.splice(0, INV.length - start);
    HOURS.forEach((r, n) => Object.assign(r, rows[n]));
    Object.assign(S, { ok: keep.ok, said: keep.said, text: {}, pick: undefined });
    ST.avenues.names = keep.names;
    return { bad, count };
  });
  if (said.bad) throw new Error(said.bad);
  /* the orders tried must be ones where something could go wrong */
  for (const [what, n] of Object.entries(said.count)) if (n < 200) throw new Error(`only ${n} ${what}`);
});

for (const lang of ['en', 'ar'])
  await journey(
    `A store that gets another name is still the same store on a bill (pay, ${lang})`,
    { view: 'moneyin' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        close = () => u.page.evaluate(() => sh.up({ stack: [] })),
        bills = () => u.page.evaluate(() => sh.INV.length),
        bring = async (row) => {
          await close();
          await u.go('moneyin');
          await u.page.evaluate(() =>
            sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO.dana.en, 'How it is billed': 'From an Excel sheet' } } }),
          );
          await u.open('newbill');
          await bringSheet(u, `Work,Hours,Rate\n${row}`);
        },
        /* one answer for each row that was asked about */
        choose = async (names) => {
          for (const [i, x] of [names].flat().entries())
            await u.page
              .locator('.pane .err [role=group]')
              .nth(i)
              .locator('button')
              .filter({ hasText: new RegExp('^' + x) })
              .click();
        },
        answer = async (names) => (await choose(names), await u.send()),
        make = async (row, pick) => {
          const was = await bills();
          await bring(row);
          if (pick) {
            if ((await bills()) !== was) throw new Error(`nobody was asked which store ${row} is`);
            await answer(pick);
          }
          if ((await bills()) !== was + 1) throw new Error(`no draft was made for ${row}`);
          const id = await u.page.evaluate(() => sh.INV[0].id);
          await u.press(await word('Send the bill'));
          return u.page.evaluate((x) => sh.INV.find((i) => i.id === x), id);
        },
        refused = async (no, row, pick) => {
          const was = await bills();
          await bring(row);
          if (pick) await answer(pick);
          if ((await bills()) !== was) throw new Error(`${row} was billed again after ${no}`);
          await u.sees(no);
        },
        name = async (key, text) => {
          await close();
          await u.go('company');
          await u.open('storeedit', key);
          const change = u.page.locator('.pane .record .btn');
          if (await change.count()) await change.click();
          await u.page.locator('.pane input').first().fill(text);
          if (key.startsWith('new')) await u.page.locator('.pane input').nth(1).fill('Block 1');
          await u.send();
        },
        called = () => u.page.evaluate(() => sh.ST.salmiya.en);
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      const [en, arabic] = await u.page.evaluate(() => [sh.ST.salmiya.en, sh.ST.salmiya.ar]),
        old = lang === 'ar' ? arabic : en,
        row = `${old},10,5`,
        first = await make(row);
      /* the same file after the store has another name, and the new name itself */
      await name('salmiya', 'Harbour House');
      if ((await called()) !== 'Harbour House') throw new Error('the store was not renamed');
      await refused(first.no, row);
      await refused(first.no, `${lang === 'ar' ? en : arabic},10,5`);
      await refused(first.no, 'harbour house,3,5');
      await name('salmiya', 'Harbour Two');
      await refused(first.no, row);
      await refused(first.no, 'Harbour House,10,5');
      /* a name that only has the store's name in it: the person who brings the sheet says what it is */
      const other = await word('No store, it is other work');
      await refused(first.no, 'Harbour Two branch,10,5', 'Harbour Two');
      const event = await make('Opening party at Harbour Two,4,5', other);
      await refused(event.no, 'Opening party at Harbour Two,4,5', other);
      /* two stores never have one name, but a new one can take a name that is free again. Then the sheet can mean either. */
      await name('new:dana', 'Harbour Two');
      await u.sees(await word('Another store already has this name'));
      await name('new:dana', en);
      await refused(first.no, `${en},10,5`, 'Harbour Two');
      const second = await make(`${en},10,5`, en);
      await refused(second.no, `${en},10,5`, en);
      /* one name on two rows, for two stores: each row is its own question, and a wrong answer can be changed */
      await close();
      for (const x of [first, second]) {
        await u.open('bill', x.id);
        await u.press(await word('Cancel this bill'));
        await close();
      }
      const two = `${en},10,5\n${en},8,5\nParty at Harbour Two,3,6`,
        was = await bills();
      await bring(two);
      await choose(['Harbour Two']);
      await u.send();
      if ((await bills()) !== was) throw new Error('one answer was used for two rows');
      await answer(['Harbour Two', 'Harbour Two', other]);
      if ((await bills()) !== was) throw new Error('two rows for one store were billed');
      await u.sees(
        await word('{a} is in the sheet more than once. Put it on one line, or give other work another name.', {
          a: 'Harbour Two',
        }),
      );
      await choose([en, 'Harbour Two', other]);
      await u.send();
      if ((await bills()) !== was + 1) throw new Error('two stores with one name in the sheet cannot be billed');
      const both = await u.page.evaluate(() => {
        const i = sh.INV[0];
        return { no: i.no, sum: i.sum, parts: i.parts.map((p) => p[0]() + ' ' + p[1]).join() };
      });
      if (both.sum !== 108 || both.parts !== `${en} 50,Harbour Two 40,Party at Harbour Two 18`)
        throw new Error(`the rows are for other stores: ${both.parts}`);
      await u.press(await word('Send the bill'));
      await refused(both.no, two, [en, 'Harbour Two', other]);
      await refused(both.no, two, ['Harbour Two', en, other]);
      await refused(both.no, `${en},8,5`, 'Harbour Two');
      /* work that was billed before a store got its name */
      const work = await make('Marina,6,5');
      await name('avenues', 'Marina');
      await refused(work.no, 'Marina,6,5');
      /* under the store's older name nobody can tell if that work was its hours: it is asked, and the answer can be taken back */
      const avenues = await u.page.evaluate((l) => (l === 'ar' ? 'الأفنيوز' : 'The Avenues'), lang),
        is = await word('Bill {n} already has work called {a}. Is it the hours of the store {s}?', {
          n: work.no,
          a: '\u2068Marina\u2069',
          s: 'Marina',
        });
      await refused(is, `${avenues},6,5`);
      await u.press(await word('Yes, the same hours'), '.pane .err');
      await u.sees(work.no);
      await u.gone(await word('Send the bill'));
      await refused(work.no, `${avenues},6,5`);
      await close();
      await u.open('bill', work.id);
      await u.sees(await word("It has {s}'s hours", { s: 'Marina' }));
      await u.page
        .locator('.pane button')
        .filter({ hasText: await word('Press to take this back. You will be asked again.') })
        .click();
      await u.settle();
      await refused(is, `${avenues},6,5`);
      const n = await bills();
      await u.press(await word('No, that was other work'), '.pane .err');
      if ((await bills()) !== n + 1) throw new Error('the store cannot be billed beside other work of that name');
      const lines = await u.page.evaluate((id) => sh.INV.find((x) => x.id === id).lines.join(), work.id);
      if (lines !== 'sheet marina') throw new Error('a sent bill was rewritten: ' + lines);
    },
  );

for (const lang of ['en', 'ar'])
  await journey(
    `Hours are not billed twice under another word for them (pay, ${lang})`,
    { view: 'moneyin' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        bills = () => u.page.evaluate(() => sh.INV.length),
        bring = async (row, pick) => {
          await u.page.evaluate(() => sh.up({ stack: [] }));
          await u.go('moneyin');
          await u.page.evaluate(() =>
            sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO.dana.en, 'How it is billed': 'From an Excel sheet' } } }),
          );
          await u.open('newbill');
          await bringSheet(u, `Work,Hours,Rate\n${row}`);
          if (!pick) return;
          await u.page
            .locator('.pane .err [role=group] button')
            .filter({ hasText: new RegExp('^' + pick) })
            .click();
          await u.send();
        },
        make = async (row, pick) => {
          const was = await bills();
          await bring(row, pick);
          if ((await bills()) !== was + 1) throw new Error(`no draft was made for ${row}`);
          await u.press(await word('Send the bill'));
          return u.page.evaluate(() => sh.INV[0].no);
        },
        refused = async (says, row, pick) => {
          const was = await bills();
          await bring(row, pick);
          if ((await bills()) !== was) throw new Error(`${JSON.stringify(row)} was billed, not refused with ${says}`);
          await u.sees(says);
        };
      await u.page.evaluate((l) => sh.up({ lang: l }), lang);
      const [salmiya, avenues, sharq] = await u.page.evaluate(
          (l) => ['salmiya', 'avenues', 'sharq'].map((k) => sh.ST[k][l]),
          lang,
        ),
        other = await word('No store, it is other work'),
        first = await make(`${salmiya},10,5`);
      /* the same name as people and programs write it: capitals, a full stop, letters nobody sees, wide letters, Arabic letters */
      for (const name of [
        'SALMIYA.',
        '\u200fSalmiya\u200e',
        '\uff33almiya',
        'السالميه',
        'الســالميّة',
        '\u202bالسالمية\u202c',
        'السالمىة',
        'Sal\u200bmiya',
        'Sal\u00a0miya',
        'السا\u2009لمية',
      ])
        await refused(first, `${name},10,5`);
      /* a job of the contract, or a person who works there, is only a part of a store: it is approved hours, which are billed for
         the whole store, or it is extra work */
      const person = await u.page.evaluate(
          () =>
            sh.P.find(
              (p) => p.store === 'avenues' && sh.HOURS[p.id]?.h && sh.P.filter((x) => x.en === p.en).length === 1,
            ).en,
        ),
        extra = await word('No, it is extra work'),
        approved = await word('Yes, they are approved hours'),
        out = await word(
          'Row {n}: take it out of the sheet. Approved hours are billed for the whole store, under "From approved hours".',
          { n: 2 },
        );
      for (const part of ['Cashier', 'كاشير', person, `${person} evening`, `Cashier at ${salmiya}`]) {
        await refused(await word('Say what each of these rows is, then make the draft.'), `${part},4,5`);
        await refused(out, `${part},4,5`, approved);
      }
      const jobs = await make('Cashier,4,5', extra);
      await refused(jobs, 'كاشير,4,5', extra);
      await make(`${person},4,5`, extra);
      await make(`${avenues},4,5`);
      /* what was other work once is not a store's hours the next time */
      const party = await make(`Party at ${sharq},3,6`, other);
      await refused(party, `PARTY at ${sharq},3,6`, other);
      /* a store of another company, and the row as Excel counts it, with the empty ones */
      const [city, owner] = await u.page.evaluate((l) => [sh.ST.city[l], sh.CO.burgan[l]], lang);
      await refused(owner, `Setup,2,5\n,,\n${city},10,5`);
      await u.sees(await word('Row {n}: {a}, {h}', { n: 4, a: '', h: '' }).then((x) => x.split(':')[0]));
      /* near the name of another company's store it is asked, and there is no way to put that store on this bill */
      const branch = lang === 'ar' ? `${city} فرع` : `${city} branch`;
      await refused(owner, `${branch},10,5`);
      if ((await u.page.locator('.pane .err [role=group] button').count()) !== 1)
        throw new Error('the store of another company can be chosen');
      await make(`${branch},10,5`, other);
      await refused(
        owner,
        `${await u.page.evaluate(() => sh.P.find((p) => p.store === 'shuwaikh' && sh.HOURS[p.id]?.h && sh.P.filter((x) => x.en === p.en).length === 1).en)},4,5`,
      );
      await make('Setup,2,5');
      /* the name of a way to bill is not work, for a company whose contract does not have it */
      for (const name of ['Fixed price', 'سعر ثابت', 'By the month', '6 people']) await refused(name, `${name},10,5`);
      await refused('DEMO-11', 'By the hour,10,5');
      /* a name with a letter wrong is asked about */
      for (const name of ['Salmya', 'السلمية', 'Cashir'])
        await refused(await word('Say what each of these rows is, then make the draft.'), `${name},10,5`);
      await refused(first, 'Salmya,10,5', salmiya);
    },
  );

for (const lang of ['en', 'ar'])
  await journey(`A payment that came in settles one bill (pay, ${lang})`, { view: 'moneyin' }, async (u) => {
    const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
      close = () => u.page.evaluate(() => sh.up({ stack: [] })),
      paid = () => u.page.evaluate(() => sh.INV.filter((i) => sh.S.ok[i.id] === 'paid').map((i) => i.no)),
      home = async () => (await close(), await u.go('moneyin')),
      bill = async (name, rate) => {
        await home();
        await u.page.evaluate(() =>
          sh.up({ f: { ...sh.S.f, nb: { Company: sh.CO.seef.en, 'How it is billed': 'From an Excel sheet' } } }),
        );
        await u.open('newbill');
        await bringSheet(u, `Work,Hours,Rate\n${name},1,${rate}`);
        await u.press(await word('Send the bill'));
        return u.page.evaluate(() => sh.INV[0]);
      },
      arrived = async (id) => {
        await home();
        await u.open('bill', id);
        await u.press(await word('Money arrived'));
      },
      byHand = async (ref, sum) => {
        await u.page.locator('.pane:last-of-type .form input').nth(0).fill(ref);
        await u.page.locator('.pane:last-of-type .form input').nth(1).fill(sum);
        await u.page.locator('.pane:last-of-type .form button[type=submit]').click();
        await u.settle(900);
      };
    await u.page.evaluate((l) => sh.up({ lang: l }), lang);
    const second = await bill('Stage', 2480);
    /* the payment is on the list, so it is picked there. Then it is gone for every other bill. */
    await arrived('i3');
    if ((await paid()).length) throw new Error('a bill was paid without saying by what');
    await byHand('DEMO-IN-1', '2480');
    await u.sees(await word('This payment is in the bank list. Pick it above.'));
    await byHand('NEW-1', '2479');
    if ((await paid()).length) throw new Error('a bill was paid with another amount');
    await u.press(await word('Use this payment'));
    if (String(await paid()) !== 'DEMO-1109') throw new Error(`paid: ${await paid()}`);
    await u.sees('DEMO-IN-1');
    await home();
    if (await u.page.locator('main .ask1', { hasText: '2,480.000' }).count())
      throw new Error('a payment that was used is offered again');
    await arrived(second.id);
    await u.gone(await word('Use this payment'));
    await byHand(' demo-in-1 ', '2480');
    await u.sees(await word('This payment is already on bill {n}', { n: 'DEMO-1109' }));
    /* another payment, with its own reference, is written down by a person and also used once */
    await byHand('HAND-1', '2,480');
    if ((await paid()).length !== 1) throw new Error('a number with a comma was taken');
    await byHand('HAND-1', '2480');
    if ((await paid()).length !== 2) throw new Error('a payment with its own reference was refused');
    await u.sees('HAND-1');
    await u.sees(await word('Written down by {n}', { n: await u.page.evaluate(() => sh.nm(sh.MAHA)) }));
    await arrived((await bill('Lights', 2480)).id);
    await byHand('hand-1', '2480');
    await u.sees(await word('This payment is already on bill {n}', { n: second.no }));
    /* the bank's list names it later: it is the same payment */
    await home();
    const list = await u.page.evaluate(() => sh.S.came.length);
    await u.open('stmt');
    await bringSheet(u, `Reference,From,KWD\nHAND-1,${await u.page.evaluate(() => sh.CO.seef.ar)},2480`);
    if ((await u.page.evaluate(() => sh.S.came.length)) !== list || (await paid()).length !== 2)
      throw new Error('a payment written down by hand came in again');
  });

for (const lang of ['en', 'ar'])
  await journey(
    `No file, no waiting for the bank, and a reply nobody can use changes nothing (pay, ${lang})`,
    { view: 'payout' },
    async (u) => {
      const word = (text, o) => u.page.evaluate(([x, y]) => sh.t(x, y), [text, o]),
        now = () => u.page.evaluate(() => JSON.stringify([sh.S.ok, sh.S.file, sh.S.reply, sh.S.batches])),
        failing = (on) =>
          u.page.evaluate((x) => {
            window.real = window.real || URL.createObjectURL;
            URL.createObjectURL = x
              ? () => {
                  throw new Error('no');
                }
              : window.real;
          }, on);
      await u.page.evaluate((l) => sh.up({ lang: l, prepared: true }), lang);
      const before = await now();
      await failing(true);
      await u.press(await word('Make the bank file'), 'main');
      await u.send();
      if ((await now()) !== before) throw new Error('the month waits for the bank without a file');
      await u.sees(
        await word(
          'The file could not be made, so nobody is waiting for the bank. Try again: it will be the same file.',
        ),
      );
      const tried = await u.page.evaluate(() => JSON.stringify(sh.S.trying.made.map((r) => r.pay)));
      await failing(false);
      const wait = u.page.waitForEvent('download');
      await u.send();
      const text = readFileSync(await (await wait).path(), 'utf8');
      if ((await u.page.evaluate(() => JSON.stringify(sh.S.file.map((r) => r.pay)))) !== tried)
        throw new Error('trying again made another file');
      await u.sees(await word('Waiting for the bank'));
      const second = u.page.waitForEvent('download');
      await u.press(await word('Download the file again'), 'main');
      if (readFileSync(await (await second).path(), 'utf8') !== text) throw new Error('the same file is not the same');
      /* a reply with only a wrong amount */
      const pay = await u.page.evaluate(() => sh.S.file[0].pay),
        waiting = await now();
      await u.press(await word("Bring the bank's reply"), 'main');
      await u.page.locator('.pane input[type=file]').setInputFiles(asFile(`${HEAD}\n${pay},,1.000,Paid,`));
      await u.settle(300);
      await u.send();
      await u.sees(await word('No line in this reply could be used. Nothing was changed.'));
      await u.sees(await word('A different amount'));
      if ((await now()) !== waiting) throw new Error('a reply that was refused changed the month');
      /* one good line beside it is an answer */
      const good = await u.page.evaluate(() => [sh.S.file[1].pay, sh.S.file[1].sum.toFixed(3)]);
      await u.page
        .locator('.pane input[type=file]')
        .setInputFiles(asFile(`${HEAD}\n${pay},,1.000,Paid,\n${good[0]},,${good[1]},Paid,`));
      await u.settle(300);
      await u.send();
      if ((await u.page.evaluate(() => sh.S.reply.paid.length)) !== 1) throw new Error('the good line was not used');
      await u.sees(await word('1 line did not match'));
    },
  );

await journey(
  "Someone else's account is checked first, and whoever was not paid goes in a new file (pay)",
  { view: 'payout' },
  async (u) => {
    await u.page.evaluate(() => sh.up({ prepared: true }));
    await u.open('hold', 'h4');
    await u.press('Pay someone else instead');
    await u.page.locator('.form input').nth(0).fill('Huda Example');
    await u.page.locator('.form input').nth(1).fill('KW00 DEMO 0000 0000 0000 7777');
    await u.send();
    await u.page.evaluate(() => sh.up({ stack: [] }));
    await u.sees('4 payments are on hold');
    for (const [hold, answer] of [
      ['h4', 'Checked, pay this account'],
      ['h1', 'Use the contract rate'],
      ['h3', 'It was not paid twice'],
    ]) {
      await u.open('hold', hold);
      await u.press(answer);
    }
    const made = await madeFile(u);
    if (made.find((r) => r[1] === 'Huda Example')?.[2] !== 'DEMO 7777')
      throw new Error('the file does not pay the account that was checked');
    /* a mark by hand does not outlive the bank saying no */
    const id = await u.page.evaluate((pay) => sh.S.file.find((r) => r.pay === pay).id, made[2][0]);
    await u.open('handpaid', id);
    await u.page.locator('.form input').fill('R1');
    await u.send();
    const reply = answers(made, (i) => ['Rejected', 'Held', 'Rejected'][i] || 'Paid');
    await bringReply(u, reply);
    await u.sees('3 not paid yet');
    /* released after the bank answered: it goes with the two that were sent back, and the one the bank holds is not sent twice */
    await u.page.evaluate(() => (sh.S.ok = { ...sh.S.ok, h2: 'done' }) && sh.draw());
    const again = await madeFile(u, 'Make a file for 3 more payments');
    if (again.length !== 3) throw new Error(`the new file has ${again.length} payments, not 3`);
    if (again.some((r) => made.some((x) => x[0] === r[0]))) throw new Error('a payment ID was used twice');
    if (again.some((r) => r[1] === made[1][1])) throw new Error('a payment the bank is holding was sent again');
    await u.press('Undo the new file', 'main');
    const last = await madeFile(u, 'Make a file for 3 more payments');
    const old = answers(again, () => 'Paid');
    await bringReply(u, old);
    await u.sees('Nobody was marked as paid');
    await u.page.evaluate(() => sh.up({ stack: [] }));
    const rest = answers([...last, made[1]], () => 'Paid');
    await bringReply(u, rest);
    await u.sees('December is paid');
  },
);

await journey('A bank file being read cannot be sent, nor the one before it (pay)', { view: 'payout' }, async (u) => {
  await u.page.evaluate(() => {
    sh.up({ prepared: true });
    const read = File.prototype.text;
    File.prototype.text = async function () {
      if (this.name === 'slow.csv') await new Promise((r) => setTimeout(r, 2500));
      return read.call(this);
    };
  });
  const made = await madeFile(u);
  await u.press('Bring ', 'main .sticky');
  const input = u.page.locator('.pane input[type=file]');
  const paid = answers(made, () => 'Paid'),
    held = answers(made, () => 'Held');
  await input.setInputFiles(asFile(paid));
  await u.settle(300);
  await input.setInputFiles(asFile(held, 'slow.csv'));
  if (!(await u.page.locator('.form button[type=submit]').isDisabled()))
    throw new Error('it can be sent while it is read');
  await u.page.evaluate(() => document.querySelector('.form').requestSubmit());
  await u.settle(3000);
  await u.send();
  await u.sees(`0 of ${made.length + 4} are paid`);
});

await journey(
  'An old reply read again changes nothing, and nobody is paid twice (pay)',
  { view: 'payout' },
  async (u) => {
    await u.page.evaluate(() => {
      ['h1', 'h2', 'h3', 'h4'].forEach((h) => (sh.S.ok[h] = 'done'));
      sh.S.ok.pd9 = true;
      sh.up({ prepared: true });
    });
    const made = await madeFile(u),
      everyone = made.length + 1,
      ids = await u.page.evaluate(() => sh.S.file.map((r) => r.id)),
      first = answers(made, (i) => ['Rejected', 'Held', 'Rejected'][i] || 'Paid');
    await bringReply(u, first);
    await u.sees(`${everyone - 3} of ${everyone} are paid`);
    /* sent back, then paid by hand: the same reply again does not send them a second payment */
    await u.open('handpaid', ids[0]);
    await u.page.locator('.form input').fill('R1');
    await u.send();
    await u.page.evaluate(() => sh.up({ stack: [] }));
    await bringReply(u, first);
    await u.sees('Make a file for 1 more payment');
    /* paid stays paid when an older answer turns up */
    await bringReply(
      u,
      answers([made[5]], () => 'Rejected'),
    );
    await u.sees('The bank already gave another answer');
    /* nothing in it could be used, so the reason is beside the file and the month is as it was */
    await u.page.evaluate(() => sh.up({ stack: [] }));
    await u.sees(`${everyone - 2} of ${everyone} are paid`);
    /* a word about another payment does not take away the way back from a file nobody has answered */
    await madeFile(u, 'Make a file for 1 more payment');
    await bringReply(
      u,
      answers([made[1]], () => 'Paid'),
    );
    await u.sees(`${everyone - 1} of ${everyone} are paid`);
    await u.press('Undo the new file', 'main');
    await u.sees(`${everyone - 1} of ${everyone} are paid`);
    const last = await madeFile(u, 'Make a file for 1 more payment');
    await bringReply(
      u,
      answers(last, () => 'Paid'),
    );
    await u.sees('December is paid');
    await u.gone('Undo the new file');
    /* the bank paid it and sent it back later: it can be paid again */
    await u.open('pay1', ids[9]);
    await u.gone('It was not paid');
    await u.press('The bank returned it');
    await u.page.evaluate(() => sh.up({ stack: [] }));
    const back = await madeFile(u, 'Make a file for 1 more payment');
    await bringReply(
      u,
      answers(back, () => 'Paid'),
    );
    await u.sees('December is paid');
    /* more hours after they were paid: the month is not finished until the difference has a place */
    await u.page.evaluate((x) => sh.up(() => sh.setHours(x, sh.HOURS[x].h + 2)), ids[7]);
    await u.gone('December is paid');
    await u.sees('1 amount changed after it was paid');
    await u.open('pay1', ids[7]);
    await u.press('Settle the difference with January');
    await u.page.evaluate(() => sh.up({ stack: [] }));
    await u.sees('December is paid');
  },
);

await journey('Each bank file can be undone until the bank answers for it (pay)', { view: 'payout' }, async (u) => {
  await u.page.evaluate(() => {
    ['h1', 'h2', 'h3', 'h4'].forEach((h) => (sh.S.ok[h] = 'done'));
    sh.up({ prepared: true });
  });
  const made = await madeFile(u);
  await bringReply(
    u,
    answers(made, (i) => ['Rejected', 'Held'][i] || 'Paid'),
  );
  const second = await madeFile(u, 'Make a file for 1 more payment');
  /* the one on hold is refused while the second file has no answer: it goes in a third */
  await bringReply(
    u,
    answers([made[1]], () => 'Rejected'),
  );
  const third = await madeFile(u, 'Make a file for 1 more payment');
  if (second[0][2] === third[0][2] && second[0][1] === third[0][1]) throw new Error('the same person was sent twice');
  await u.press('Undo the new file', 'main');
  await u.sees('Make a file for 1 more payment');
  await u.press('Undo the new file', 'main');
  await u.sees('Make a file for 2 more payments');
  await u.gone('Undo the new file');
  const last = await madeFile(u, 'Make a file for 2 more payments');
  await bringReply(
    u,
    answers(last, () => 'Paid'),
  );
  await u.sees('December is paid');
});

await journey('Hours added after someone was paid by hand keep the month open (pay)', { view: 'payout' }, async (u) => {
  await u.page.evaluate(() => {
    ['h1', 'h2', 'h3', 'h4'].forEach((h) => (sh.S.ok[h] = 'done'));
    sh.up({ prepared: true });
  });
  /* the person the team is asked about on Today */
  const was = await u.page.evaluate(() => sh.HOURS[31].h * sh.HOURS[31].pay);
  await u.open('handpaid', 31);
  await u.page.locator('.form input').fill('R1');
  await u.send();
  await u.page.evaluate(() => sh.up({ stack: [] }));
  await bringReply(
    u,
    answers(await madeFile(u), () => 'Paid'),
  );
  await u.sees('December is paid');
  await u.go('desk');
  await u.press('forgot to clock in', 'main');
  await u.press('Different hours', '.ask1');
  await u.page.locator('.form input').nth(1).fill('19:30');
  await u.page.locator('.form textarea').fill('Left early.');
  await u.send();
  const more = (await u.page.evaluate(() => sh.HOURS[31].h * sh.HOURS[31].pay)) - was;
  await u.go('payout');
  await u.gone('December is paid');
  await u.sees('1 amount changed after it was paid');
  await u.sees('+' + more.toFixed(3));
  await u.open('pay1', 31);
  await u.press('Settle the difference with January');
  await u.page.evaluate(() => sh.up({ stack: [] }));
  await u.sees('December is paid');
});

await journey(
  'Pasted hours are read cell by cell, and what is unclear is left alone (pay)',
  { view: 'hours' },
  async (u) => {
    await u.press('Load the December sample', 'main');
    await u.settle(2200);
    const [code, name, other, otherName] = await u.page.evaluate(() => [
        sh.P[60].code,
        sh.P[60].en,
        sh.P[61].code,
        sh.P[61].en,
      ]),
      was = await u.page.evaluate(() => sh.HOURS[60].h),
      paste = async (text) => {
        await u.page.evaluate((x) => {
          const d = new DataTransfer();
          d.setData('text', x);
          dispatchEvent(new ClipboardEvent('paste', { clipboardData: d }));
        }, text);
        await u.settle();
        return u.page.evaluate(() => sh.HOURS[60].h);
      };
    for (const [text, want, says, left] of [
      [`${code}\t46,5`, was, 'These hours cannot be read'],
      [`${code};46,5`, was, 'These hours cannot be read'],
      [`${code},46,5`, was, 'These hours cannot be read'],
      [`${code}\t46x`, was, '1 row was not changed'],
      [`${code}\t4650`, was, '1 row was not changed'],
      [`${code}\t40\n${code}\t41`, was, 'Listed more than once'],
      [`${code}\t40\n${code}\t46,5\n${other}\t33`, was, '2 rows were not changed'],
      [`${name}\t\n${code}\t40`, was, 'Listed more than once'],
      [`${code}\t40\n${code}\n${other}\t33`, was, '2 rows were not changed'],
      [`${code}\t40\n${code} 41\n${other}\t33`, was, 'Listed more than once'],
      [`${code}\t40\n${code}: 41`, was, 'Listed more than once'],
      [`${code}\t40\n${name} (late)\t46,5`, was, 'Listed more than once'],
      [code, was, 'There are no hours on this row'],
      [`${code}\t`, was, 'There are no hours on this row'],
      [`${code} ${name}\t40`, was, 'not in a column of its own'],
      [`Nobody Known\t46,5\n${other}\t33`, was, 'Nobody here has this name or ID'],
      [`Name\tHours\n${other}\t33`, was, '1 row updated from your paste'],
      /* headings and blank lines are nobody's hours, in either language and with either line ending */
      [
        `\nStaff ID\tFull name\tHours worked\tNotes\r\n\t\t\r\n${other}\t\t33\t\r\n\n`,
        was,
        '1 row updated from your paste',
        0,
      ],
      [`الاسم\tالساعات\tملاحظات\n${other}\t33\t\n`, was, '1 row updated from your paste', 0],
      /* the hours are the ones under "Hours". What cannot be read there is never replaced by the rate beside it. */
      [`Staff ID\tHours worked\tRate\n${code}\t46,5\t3.250\n${other}\t33\t3.250`, was, 'These hours cannot be read', 1],
      [`الرقم\tالساعات\tالأجر\n${code}\t46,5\t3.250\n${other}\t33\t3.250`, was, 'These hours cannot be read', 1],
      [`Staff ID\tHours worked\tRate\n${code}\t\t3.250`, was, 'There are no hours on this row', 1],
      [`Staff ID\tRate per hour\n${code}\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`Staff ID\tHours\tTotal hours\n${code}\t40\t41`, was, 'It is not clear which number is the hours', 1],
      [`Staff ID\tContract hours\tRate\n${code}\t46,5\t3.250`, was, 'It is not clear which number is the hours', 2],
      [`Staff ID\tSalary\n${code}\t3.250`, was, 'It is not clear which number is the hours', 2],
      [`Staff ID\tHours\tRate\n${code}\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`Name\tHours\n${code}\t46,5\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`Staff ID,Hours,Rate\n${code},46,5,3.250`, was, '1 row was not changed', 1],
      [`Staff ID,Hours,Note\n${code},46,5`, was, '1 row was not changed', 1],
      [`${code}\t46,5\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\t\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\t46x\t3.250`, was, 'It is not clear which number is the hours', 1],
      /* without headings, only an ID or name and the hours are known: any other cell could be the hours that are missing */
      [`${code}\tUnavailable\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\tغير متاح\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\t${name}\t#N/A\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\t-\t3.250`, was, 'It is not clear which number is the hours', 1],
      [`${code}\tShop, first floor\t46.5`, was, 'It is not clear which number is the hours', 1],
      [`Staff ID\tHours\tRate\n${code}\tUnavailable\t3.250`, was, 'These hours cannot be read', 1],
      /* and any other row is somebody's, wherever its number is and also without one */
      [`${other}\t33\nNobody Known\t47.5\tEvening shift`, was, 'Nobody here has this name or ID', 1],
      [`${other}\t33\nNobody Known\t47.5\t`, was, 'Nobody here has this name or ID', 1],
      [`${other}\t33\nNobody Known\t\t`, was, 'Nobody here has this name or ID', 1],
      [`${other}\t33\nNobody Known 47.5`, was, 'Nobody here has this name or ID', 1],
      [`${other}\t33\nNobody Known`, was, 'Nobody here has this name or ID', 1],
      [`${other}\t33\n47.5\t`, was, 'Nobody here has this name or ID', 1],
      [`Nobody Known\t47.5\tEvening shift`, was, 'Nobody here has this name or ID', 1],
      ['a line from somewhere else', was, 'No StudentHub names or IDs in that paste', 0],
      [`${code}\t${other} (evening store)\t47.5`, was, 'This fits more than one person'],
      [`${code}\tcovers for ${otherName}\t47.5`, was, 'This fits more than one person'],
      [`${code}\tC-9999\t47.5`, was, 'One of the IDs on this row is nobody here'],
      [`${code}\t40\t3.250`, was, 'It is not clear which number is the hours'],
      [`${code}\t${otherName}\t40`, was, 'This fits more than one person'],
      [`${code}\t${name}\t${otherName}\t40`, was, 'This fits more than one person'],
      [Array.from({ length: 14 }, (_, i) => `Nobody ${i + 1}\t40`).join('\n'), was, 'Nobody 14'],
      [`Nobody Known\t40`, was, 'Nobody here has this name or ID'],
      [`ID\tStore\tHours\n${code}\tShop, first floor\t46.5`, 46.5, '1 row updated from your paste', 0],
      [`${code}\t${name}\t48.5`, 48.5, '1 row updated from your paste', 0],
      [`${code},47.5`, 47.5, '1 row updated from your paste'],
      [`Staff ID\tHours worked\tRate\n${code}\t45.5\t3.250`, 45.5, '1 row updated from your paste', 0],
      [`الرقم\tالاسم\tساعات العمل\tالأجر\n${code}\t${name}\t44.5\t3.250`, 44.5, '1 row updated from your paste', 0],
      [`Hours\tRate\tStaff ID\n43.5\t3.250\t${code}`, 43.5, '1 row updated from your paste', 0],
    ]) {
      const got = await paste(text);
      if (got !== want) throw new Error(`${JSON.stringify(text)} gave ${got} hours, not ${want}`);
      await u.sees(says);
      if (text.includes(`${other}\t33`) && (await u.page.evaluate(() => sh.HOURS[61].h)) !== 33)
        throw new Error('a clear row was held back by an unclear one');
      const waits = await u.page.evaluate(() => (sh.S.unread || []).length);
      if (left !== undefined && waits !== left)
        throw new Error(`${JSON.stringify(text)} left ${waits} rows to look at, not ${left}`);
      await u.page.evaluate(() => sh.up({ unread: [] }));
    }
    if ((await u.page.evaluate(() => sh.HOURS[61].h)) !== 33)
      throw new Error('a row for two people changed the second');
    /* the whole month at once, by ID and name and then by name alone: nobody is mistaken for somebody else */
    for (const by of ['both', 'name']) {
      const all = await u.page.evaluate(
        (b) =>
          sh.HOURS.map((r) => [...(b === 'both' ? [sh.P[r.id].code] : []), sh.P[r.id].en, r.h].join('\t')).join('\n'),
        by,
      );
      await paste((by === 'both' ? 'ID\tName\tHours\n' : 'Name\tHours\n') + all);
      const [n, odd] = await u.page.evaluate(() => [sh.HOURS.length, sh.S.unread]);
      if (odd.length) throw new Error(`${odd.length} of ${n} rows by ${by} were refused: ${odd[0].join(' ')}`);
    }
    await u.gone('was not changed');
    /* a box left as it was does not round what is under it */
    await u.page.evaluate(() => sh.up(() => sh.setHours(60, 46.555)));
    await u.settle();
    await u.page.evaluate((q) => sh.up({ rowsQ: q }), code);
    await u.settle();
    const box = u.page.locator('td input').first();
    if ((await box.inputValue()) !== '46.56') throw new Error('the row is not on the page');
    await box.focus();
    await box.blur();
    await u.settle();
    if ((await u.page.evaluate(() => sh.HOURS[60].h)) !== 46.555) throw new Error('looking at a row changed its hours');
  },
);

await journey(
  'Hours nobody could work in a month are asked about before finance gets them (pay)',
  { view: 'hours' },
  async (u) => {
    await u.press('Load the December sample', 'main');
    await u.settle(2200);
    for (let i = 0; i < 6; i++) {
      await u.page.keyboard.press('1');
      await u.settle(700);
    }
    await u.sees('Nothing left to check');
    const [code, other] = await u.page.evaluate(() => [sh.P[60].code, sh.P[61].code]),
      h = (id) => u.page.evaluate((x) => sh.HOURS[x].h, id),
      was = await h(60),
      wasOther = await h(61),
      noFinance = async () => {
        await u.gone('Nothing left to check');
        await u.gone('Send to finance');
        if (await u.page.evaluate(() => sh.S.prepared)) throw new Error('finance has hours nobody has looked at');
      },
      paste = async (text) => {
        await u.page.evaluate((x) => {
          const d = new DataTransfer();
          d.setData('text', x);
          dispatchEvent(new ClipboardEvent('paste', { clipboardData: d }));
        }, text);
        await u.settle(700);
      },
      type = async (v) => {
        await u.page.evaluate((q) => sh.up({ rowsQ: q }), code);
        await u.settle();
        const box = u.page.locator('td input').first();
        await box.fill(v);
        await box.blur();
        await u.settle(700);
        return box.inputValue();
      };
    /* pasted: the clear row goes in, the other waits with the hours it had */
    await paste(`${code}\t744\n${other}\t43`);
    if ((await h(60)) !== was || (await h(61)) !== 43) throw new Error('744 hours were taken, or 43 were not');
    await u.sees('hours look too high');
    await noFinance();
    await u.press('Undo', 'body');
    await u.sees('Nothing left to check');
    if ((await h(61)) !== wasOther) throw new Error('Undo left the pasted hours');
    await paste(`${code}\t744\n${other}\t43`);
    /* keys and pastes meant for a panel over the page do not reach the question behind it */
    const waits = async (what) => {
      if ((await h(60)) !== was || (await h(61)) !== 43) throw new Error(`${what} changed hours behind it`);
      await noFinance();
    };
    await u.page.getByRole('button', { name: /^Updates/ }).click();
    await u.settle();
    await u.page.keyboard.press('2');
    await u.settle(700);
    await waits('a key in Updates');
    await paste(`${other}\t50`);
    await waits('a paste in Updates');
    await u.page.keyboard.press('Escape');
    await u.settle();
    /* nor from another button, nor when the question is scrolled away */
    await u.page.keyboard.press('2');
    await u.settle(700);
    await waits('a key on the bell');
    await u.page.evaluate(() => (document.activeElement.blur(), scrollTo(0, 3000)));
    await u.settle();
    await u.page.keyboard.press('2');
    await u.settle(700);
    await waits('a key further down the page');
    await u.page.evaluate(() => scrollTo(0, 0));
    await u.settle();
    await u.page.locator('.fix button').first().focus();
    await u.page.keyboard.press('2');
    await u.settle(700);
    if ((await h(60)) !== 744) throw new Error('the question cannot be answered with its own keys');
    await u.press('Undo', 'body');
    await waits('Undo');
    /* hours approved while the question waits are not lost by saying no to the new ones */
    await u.page.evaluate((x) => sh.up(() => sh.setHours(60, x)), was + 5);
    await u.press(`Leave it at ${was + 5} hours`, '.fix');
    await u.settle(700);
    if ((await h(60)) !== was + 5) throw new Error('saying no changed the hours the row had');
    await u.press('Send to finance', 'main');
    await u.sees('Sent to finance');
    /* typed, also after it was sent: finance waits again */
    if (+(await type('200')) !== was + 5) throw new Error('the row shows hours that were not taken');
    await noFinance();
    await u.go('payout');
    await u.sees('December is still being checked');
    await u.open('mkfile');
    await u.sees('after the hours are sent to finance');
    await u.page.evaluate(() => sh.up({ stack: [] }));
    await u.press('Make the bank file', 'main');
    await u.sees('hours look too high');
    /* right hours typed over it answer the question, and so does a person who says the high ones are right */
    await type('50');
    await u.sees('Nothing left to check');
    await type('200');
    await noFinance();
    await u.press('Keep 200 hours', '.fix');
    await u.settle(700);
    if ((await h(60)) !== 200) throw new Error('hours someone confirmed were not taken');
    await u.press('Send to finance', 'main');
    await u.go('payout');
    await u.sees('Ready to pay');
  },
);

await journey(
  'Pasted rows nobody could read are answered before finance gets the month (pay)',
  { view: 'hours' },
  async (u) => {
    await u.press('Load the December sample', 'main');
    await u.settle(2200);
    for (let i = 0; i < 6; i++) {
      await u.page.keyboard.press('1');
      await u.settle(700);
    }
    await u.sees('Nothing left to check');
    const [code, other] = await u.page.evaluate(() => [sh.P[60].code, sh.P[61].code]),
      h = (id) => u.page.evaluate((x) => sh.HOURS[x].h, id),
      was = await h(60),
      paste = async (text) => {
        await u.page.evaluate((x) => {
          const d = new DataTransfer();
          d.setData('text', x);
          dispatchEvent(new ClipboardEvent('paste', { clipboardData: d }));
        }, text);
        await u.settle(700);
      },
      held = async () => {
        await u.gone('Nothing left to check');
        await u.gone('Send to finance');
        if (await u.page.evaluate(() => sh.S.prepared)) throw new Error('finance has a month with open rows');
      },
      box = u.page.locator('td input').first(),
      type = async (v) => {
        await u.page.evaluate((q) => sh.up({ rowsQ: q }), code);
        await u.settle();
        await box.fill(v);
        await box.blur();
        await u.settle(700);
      };
    await paste(`${code}\t46,5`);
    await u.sees('1 row was not changed');
    await held();
    /* another paste does not make it go away, and corrected hours do */
    await paste(`${other}\t43`);
    await u.sees('1 row was not changed');
    await held();
    await paste(`${code}\t46.5`);
    await u.gone('was not changed');
    if ((await h(60)) !== 46.5) throw new Error('the corrected hours were not taken');
    await u.press('Undo', 'body');
    await u.sees('1 row was not changed');
    if ((await h(60)) !== was) throw new Error('Undo left the corrected hours');
    await paste(`${code}\t46.5`);
    await u.press('Send to finance', 'main');
    await u.sees('Sent to finance');
    /* the same in a box, also after the month was sent */
    await type('46,8');
    await u.sees('1 row was not changed');
    if ((await box.inputValue()) !== '46.5') throw new Error('the box shows hours the row does not have');
    await held();
    await box.focus();
    await box.blur();
    await held();
    await type('46.5');
    await u.press('Send to finance', 'main');
    /* a rate beside hours nobody can read does not become the hours, in either language, with headings or without */
    for (const rows of [
      `Staff ID\tHours worked\tRate\n${code}\t46,5\t3.250`,
      `الرقم\tالساعات\tالأجر\n${code}\t46,5\t3.250`,
      `${code}\tUnavailable\t3.250`,
      `${code}\tغير متاح\t3.250`,
    ]) {
      await paste(rows);
      await u.sees('1 row was not changed');
      if ((await h(60)) !== 46.5) throw new Error('the rate was taken as the hours');
      await held();
      await paste(`${code}\t46.5`);
      await u.gone('was not changed');
      await u.press('Send to finance', 'main');
      await u.sees('Sent to finance');
    }
    /* a row about nobody can only be left out, and with a reason */
    await paste(`Name\tHours\tNote\n\n${other}\t48.5\t\nNobody Known\t47.5\tEvening shift\n`);
    if ((await h(61)) !== 48.5) throw new Error('the clear row beside it was not taken');
    await u.sees('1 row was not changed');
    await held();
    await u.press('Leave them out', 'main');
    await u.send();
    await u.sees('This is needed');
    await u.page.locator('.form textarea').fill('Left in October.');
    await u.send();
    await u.sees('Nothing left to check');
    await u.sees('Left in October.');
    await u.press('Undo', 'body');
    await held();
    await u.press('Leave them out', 'main');
    await u.page.locator('.form textarea').fill('Left in October.');
    await u.send();
    await u.press('Send to finance', 'main');
    await u.go('payout');
    await u.sees('Ready to pay');
    await u.sees('Left in October.');
  },
);

/* every place that takes a sheet reads it: what it says comes from the file, and a file that fits nothing changes nothing */
const JUNK = [
  ['notes.txt', 'plain words, and no rows at all'],
  ['book.xlsx', 'PK\u0003\u0004\u0014 not a csv'],
  ['empty.csv', 'Name,Salary\n'],
  ['cut.csv', 'Name,Salary\nTariq,"835'],
];
for (const lang of ['en', 'ar'])
  await journey(`A salary sheet changes only the salaries it names (pay, ${lang})`, { view: 'costs' }, async (u) => {
    const E = lang === 'en',
      has = async (...want) => {
        const at = await u.page.evaluate(() =>
          [0, 1, 2].map((i) => +sh.val('sl' + i, 'Salary a month, KWD', [850, 820, 900][i])),
        );
        if (at.join() !== want.join()) throw new Error(`salaries are ${at}, not ${want}`);
      };
    await u.page.evaluate((l) => sh.up({ lang: l }), lang);
    await u.settle();
    await u.open('salfile');
    for (const [name, text] of JUNK) {
      await bringSheet(u, text, name);
      await u.sees(E ? 'This sheet cannot be read' : 'تعذرت قراءة هذا الجدول');
      await has(850, 820, 900);
    }
    for (const [text, says] of [
      ['Name,Salary\nTariq,835\nNobody Known,700', E ? 'Row 3: Nobody on the team has this name' : 'الصف 3'],
      ['Name,Salary\nTariq,835\nطارق,840', E ? 'Listed more than once' : 'الصف 2'],
      ['Name,Salary\nTariq,"83,5"', E ? 'The amount cannot be read' : 'الصف 2'],
      ['Name,Salary\nTariq,', E ? 'The amount cannot be read' : 'الصف 2'],
      ['Name,Salary\nTariq,835,9', E ? 'This line is damaged' : 'الصف 2'],
    ]) {
      await bringSheet(u, text);
      await u.sees(says);
      await has(850, 820, 900);
    }
    /* the practice sheet as it is downloaded, brought straight back */
    const file = u.page.waitForEvent('download');
    await u.press(E ? 'Practice sheet' : 'جدول للتجربة', '.pane');
    await bringSheet(u, readFileSync(await (await file).path(), 'utf8'));
    await u.sees(E ? 'People matched: 3. Salaries changed: 1.' : 'الرواتب التي تغيرت: 1');
    await has(850, 835, 900);
    await u.press(E ? 'Undo' : 'تراجع', 'body');
    await has(850, 820, 900);
    await u.open('salfile');
    await bringSheet(u, 'الراتب;الاسم\n1,145.5;رنا');
    await has(850, 820, 1145.5);
  });

await journey(
  'A bank statement, a bill, rates and old data say only what is in the file (pay)',
  { view: 'moneyin' },
  async (u) => {
    const refuses = async (text, says) => {
      await bringSheet(u, text);
      await u.sees(says);
    };
    /* the statement */
    await u.open('stmt');
    await refuses('plain words', 'This sheet cannot be read');
    await refuses('Reference,From,KWD\nX1,Burgan,"3,5"', 'The amount cannot be read');
    await refuses('Reference,From,KWD\nDEMO-IN-1,Somebody,99', 'came before with another amount');
    await u.gone('Nothing new in this file');
    const [seef, burgan, seefAr] = await u.page.evaluate(() => [sh.CO.seef.en, sh.CO.burgan.en, sh.CO.seef.ar]);
    /* a payment seen before is the same one only when who paid it is the same too, whatever language the name is in */
    const ledger = () => u.page.evaluate(() => JSON.stringify([sh.S.came || [], sh.S.ok]));
    const before = await ledger();
    for (const from of ['Other Fictional Employer', burgan, ''])
      await refuses(`Reference,From,KWD\nX9,${burgan},75\nDEMO-IN-1,${from},2480`, 'came before from someone else');
    await u.page.evaluate(() => sh.up({ lang: 'ar' }));
    await refuses('Reference,From,KWD\nDEMO-IN-1,Other Fictional Employer,2480', 'وصل هذا المرجع من قبل من جهة أخرى');
    await u.page.evaluate(() => sh.up({ lang: 'en' }));
    if ((await ledger()) !== before) throw new Error('a refused statement changed the payments or bills');
    await bringSheet(u, `Reference,From,KWD\nDEMO-IN-1,${seefAr},2480`);
    await u.sees('Nothing new in this file');
    await u.open('stmt');
    await bringSheet(u, `Reference,From,KWD\nDEMO-IN-1,${seef},2480`);
    await u.sees('Nothing new in this file');
    await u.open('stmt');
    await bringSheet(u, `Reference,From,KWD\nX1,${burgan},3930.250\nX2,${burgan},75\nDEMO-IN-1,${seef},2480`);
    await u.sees('New payments: 2. Already here: 1.');
    await u.sees('4 bank payments to match');
    await u.sees('No open bill is for this amount');
    await u.press('Not for a bill', 'main');
    await u.sees('3 bank payments to match');
    for (let i = 0; i < 3; i++) await u.press('Match', 'main .ask1');
    await u.sees('No sent bill is left to pay');
    /* the bill */
    const bills = () => u.page.evaluate(() => sh.S.stack[0]?.n);
    await u.open('newbill');
    await u.press('From an Excel sheet', '.pane');
    await u.send();
    await u.sees('Choose the Excel sheet first');
    await refuses('plain words', 'This sheet cannot be read');
    await refuses('Work,Hours,Rate\nSetup,ten,4', 'The hours cannot be read');
    if ((await bills()) !== 'newbill') throw new Error('a bill was made from a sheet that cannot be read');
    await bringSheet(u, 'Work,Hours,Rate\nSetup,10,4.5\nEvent host,20.5,4');
    await u.sees('127.000');
    await u.sees('10 hours at 4.500');
    /* the rates */
    await u.open('rates', 'marsa');
    const rate = (k) => u.page.evaluate((x) => sh.S.f.rtmarsa?.[x], k);
    await refuses('plain words', 'This sheet cannot be read');
    await refuses('Job,Pay,Bill\nPilot,3,4', 'This job is not in the contract');
    if (await rate('Cashier pay')) throw new Error('a refused sheet changed a rate');
    await bringSheet(u, 'Job,Pay,Bill\nCashier,2.75,3.3');
    await u.sees('Jobs taken from the sheet: 1');
    if ((await rate('Cashier pay')) !== 2.75 || +(await rate('Stocker pay')) !== 2.6)
      throw new Error('the rates are not the ones in the sheet');
    /* old data */
    await u.go('setup');
    await u.open('import');
    await refuses('plain words', 'This sheet cannot be read');
    const name = await u.page.evaluate(() => sh.P[5].en);
    await bringSheet(u, `Name\n${name}\nFictional Newcomer\nAnother Newcomer`);
    await u.sees('Not here yet');
    const looked = await u.page.evaluate(() => [sh.S.looked.all, sh.S.looked.here]);
    if (looked.join() !== '3,1') throw new Error(`the file has 3 people, 1 of them here, and it says ${looked}`);
    await refuses('plain words', 'This sheet cannot be read');
    await u.gone('Not here yet');
  },
);

await journey('A rate with a comma is asked again, not replaced', { view: 'requests' }, async (u) => {
  const n = () => u.page.evaluate(() => sh.REQS.length),
    was = await n();
  await u.open('reqedit', null);
  await u.page.getByLabel('Pay an hour, KWD').fill('3,250');
  await u.send();
  await u.sees('Write numbers like 3.250');
  if ((await n()) !== was) throw new Error('the request was made with a rate nobody wrote');
  await u.page.getByLabel('Pay an hour, KWD').fill('3.250');
  await u.send();
  if ((await u.page.evaluate(() => sh.REQS[0].rate)) !== 3.25) throw new Error('3.250 was not kept');
});

await journey('Hours missed on a first day are paid, whatever the sample month had', { fresh: true }, async (u) => {
  const h = () => u.page.evaluate(() => sh.HOURS[0].h),
    was = await h();
  await u.page.evaluate(() => {
    sh.S.f.missed = [{ 'Which day?': '2026-12-03', From: '16:00', To: '21:00', 'Why was it missed?': 'Phone died' }];
    sh.go('desk');
  });
  await u.settle();
  await u.press('Add the hours', '.ask1');
  if (Math.abs((await h()) - was - 5) > 0.001) throw new Error('approved, and the 5 hours are not on the sheet');
  await u.press('Undo', 'body');
  if ((await h()) !== was) throw new Error('Undo left the hours on the sheet');
  const days = await u.page.evaluate(() => {
    sh.setHours(0, 0.05);
    return sh.byDay(0).reduce((a, x) => a + x[1], 0);
  });
  if (Math.abs(days - 0.05) > 0.0001) throw new Error(`0.05 hours show as ${days} day by day`);
});

await journey('Only the sheet on top is printed', { view: 'coverage' }, async (u) => {
  await u.page.evaluate(() => sh.up({ gap: sh.BOARD.find((b) => b.d === sh.S.day && b.p !== null).id }));
  await u.settle();
  await u.open('worker', 5);
  await u.page.emulateMedia({ media: 'print' });
  const n = await u.page.evaluate(() => {
    const all = [...document.querySelectorAll('.pane')];
    return [all.length, all.filter((x) => x.getClientRects().length).length];
  });
  await u.page.emulateMedia({ media: 'screen' });
  if (String(n) !== '2,1') throw new Error(`${n[0]} sheets are open and ${n[1]} would be printed`);
});

await journey('A damaged reply pays nobody (pay)', {}, async (u) => {
  for (const [end, want] of [
    ['p1,,3.250,"Paid"', 1],
    ['p1,,3.250,Paid,"two\nlines, and ""quotes"""', 1],
    ['p1,,3.250,"Paid', null],
    ['p1,,3.250,"Paid"x', null],
    ['p1,,3.250,Pa"id"', null],
    ['p1,,"0,003.250",Paid', 1],
    ['p1,,"3,.250",Paid', 0],
    ['p1,,"0,3.250",Paid', 0],
    ['p1,,3.25x,Paid', 0],
    ['p1,,3,250,Paid,', 0],
    ['p1,,3.250,Paid,,x', 0],
    ['p2,,"1,45.178",Paid\np1,,3.250,Paid', 1],
    ['p1,DEMO 4821,3.250,Paid', 1],
    ['p1,demo4821,3.250,Paid', 1],
    ['p1,DEMO 9999,3.250,Paid', 0],
    ['p1,4821,3.250,Paid', 0],
  ]) {
    const got = await u.page.evaluate(
      (x) =>
        sh.readReply(x, [
          { id: 1, pay: 'p1', sum: 3.25, to: { acct: '4821' } },
          { id: 2, pay: 'p2', sum: 145.178 },
        ])?.paid.length ?? null,
      `${HEAD}\n${end}`,
    );
    if (got !== want) throw new Error(`${JSON.stringify(end)} gave ${got}, not ${want}`);
  }
});

await journey('More hours never pay less, and a file explains its own amounts (pay)', { view: 'payout' }, async (u) => {
  const wrong = await u.page.evaluate(() => {
    const r = sh.HOURS[40];
    Object.assign(r, { h: 26.5, paySplit: [3.25, 10, 15] });
    const dates = () => String(sh.byDay(40).map((x) => x[0]));
    const first = dates();
    let was = 0;
    for (let h = 26.5; h <= 80; h += 0.25) {
      sh.setHours(40, h);
      if (h * r.pay < was) return `${h} hours pay ${h * r.pay}, less than ${was}`;
      if (dates() !== first) return 'the days they worked moved';
      if (Math.abs(sh.byDay(40).reduce((a, x) => a + x[1], 0) - h) > 0.001) return 'the days do not add up';
      was = h * r.pay;
    }
    sh.up({ prepared: true });
  });
  if (wrong) throw new Error(wrong);
  const made = await madeFile(u);
  const id = await u.page.evaluate((pay) => sh.S.file.find((r) => r.pay === pay).id, made[5][0]);
  const was = await u.page.evaluate((x) => sh.HOURS[x].h, id);
  await u.page.evaluate((x) => sh.setHours(x, sh.HOURS[x].h + 7), id);
  await u.open('pay1', id);
  const row = await u.page.locator('.pane .lines > *', { hasText: 'Hours' }).first().innerText();
  if (!row.includes(String(was))) throw new Error('the payment is explained with hours that came later');
  await u.sees('Hours or rate changed after the file');
});

const register = async (u, name) => {
  await u.go('start');
  await u.press('Get people', '.land');
  for (const [label, value] of [
    ['Company name', name],
    ['Your name', 'Sara'],
    ['Email', 's@example.com'],
    ['Licence number', 'D1'],
  ])
    await u.page.getByLabel(label, { exact: true }).fill(value);
  await u.send();
  await u.press('Write who you need');
};
await journey(
  'One approval lets a company in: more is asked, a store is renamed, and the next company waits its own turn',
  { view: 'start' },
  async (u) => {
    await register(u, 'Palm Shoes');
    await u.open('storeedit', 'new:dana');
    await u.page.locator('.form input').first().fill('Mahboula');
    await u.page.locator('.form label:has-text("Address") input').fill('Block 1');
    await u.send();
    await u.page.evaluate(() => sh.go('staffing'));
    await u.settle();
    await u.page.locator('#brief').fill('2 cashiers for Mahboula, weekday mornings, 2.750 an hour');
    await u.press('Keep it ready', 'main');
    await u.page.evaluate(() => sh.open('storeedit', sh.stKeys.at(-1), true));
    await u.settle();
    await u.page.locator('.form input').first().fill('Fahaheel Mall');
    await u.send();
    await u.go('desk');
    await u.sees('One thing needs a decision');
    await u.press('Ask for more', '.ask1');
    await u.page.locator('.form textarea').fill('Which mall is the store in?');
    await u.send();
    await u.sees('Waiting for their answer');
    await u.go('coverage');
    await u.sees('We need one more thing from you');
    await u.sees('Which mall is the store in?');
    await u.press('Answer Maha', 'main');
    await u.page.locator('.form textarea').fill('Next to the cinema.');
    await u.send();
    /* now it is the team's turn, on both sides, and nobody is let in yet */
    await u.sees('Maha has your answer');
    await u.gone('We need one more thing from you');
    await u.go('staffing');
    await u.gone('Send to Maha');
    await u.go('desk');
    await u.sees('They answered. Check it.');
    await u.sees('Next to the cinema.');
    await u.gone('Waiting for their answer');
    await u.press('Approve', '.ask1');
    await u.sees('Nothing is waiting');
    await u.go('coverage');
    await u.sees('You are approved');
    await u.press('Look at your request', 'main');
    await u.sees('Fahaheel Mall');
    await register(u, 'Second Shop');
    await u.page.locator('#brief').fill('2 cashiers for Kuwait City, weekday mornings, 2.750 an hour');
    await u.settle();
    await u.sees('Keep it ready');
    await u.gone('Send to Maha');
    await u.gone('Fahaheel Mall');
    /* what the second wrote is still there, and goes out, after a third one registers */
    await u.press('Keep it ready', 'main');
    await register(u, 'Third Shop');
    await u.go('desk');
    await u.page.locator('main button', { hasText: 'Second Shop' }).first().click();
    await u.settle();
    await u.sees('2 cashiers for Kuwait City');
    await u.press('Approve', '.ask1');
    await u.settle(7000);
    await u.go('requests');
    await u.sees('Second Shop');
    await u.page.locator('.rq', { hasText: 'Second Shop' }).click();
    await u.settle();
    if (!(await u.page.locator('main .btn.hot:has-text("Share shortlist")').count()))
      throw new Error('nobody can share a shortlist with the second company');
    if (await u.page.evaluate(() => sh.REQS.some((r) => r.by?.en === 'Second Shop' && r.shared)))
      throw new Error('its shortlist counts as shared, and nobody was shared');

    await u.sees('Palm Shoes');
    await u.go('staffing');
    await u.gone('Kuwait City');
    await u.sees('Keep it ready');
  },
);

await journey('Renaming a store leaves a longer name that starts the same alone', { fresh: true }, async (u) => {
  const add = async (name) => {
    await u.open('storeedit', 'new:dana');
    await u.page.locator('.form input').first().fill(name);
    await u.page.locator('.form label:has-text("Address") input').fill('Block 1');
    await u.send();
    return u.page.evaluate(() => sh.stKeys.at(-1));
  };
  const short = await add('Mahboula');
  await add('Mahboula North');
  await u.page.evaluate(() => sh.up({ stack: [], brief: '2 cashiers for Mahboula North, weekends' }));
  await u.page.evaluate((k) => sh.open('storeedit', k, true), short);
  await u.settle();
  await u.page.locator('.form input').first().fill('Fahaheel');
  await u.send();
  const brief = await u.page.evaluate(() => sh.S.brief);
  if (!brief.includes('Mahboula North')) throw new Error(`the request now says: ${brief}`);
});

await journey('Undo gives back the name they told us on the first day', { fresh: true }, async (u) => {
  await u.page.evaluate(() => {
    Object.assign(sh.P[0], { en: 'Sara', ar: 'Sara', fe: 'Sara', fa: 'Sara' });
    sh.S.f.hello = { name: 'Sara', at: 9 };
  });
  await u.open('about');
  if (await u.page.locator('.pane .record').count()) await u.press('Change', '.pane .record');
  for (const [i, x] of ['Sara Two', 'سارة', '+965 5000 0001'].entries())
    await u.page.locator('.form input').nth(i).fill(x);
  await u.send();
  const name = () => u.page.evaluate(() => sh.P[0].en);
  if ((await name()) !== 'Sara Two') throw new Error('the new name was not kept');
  await u.press('Undo', 'body');
  if ((await name()) !== 'Sara') throw new Error(`Undo gave them the name ${await name()}`);
});

await journey('Someone added after a shortlist was shared can be shared too', { view: 'requests' }, async (u) => {
  await u.page.evaluate(() => {
    const r = sh.REQS.find((x) => !x.mine && x.n - x.yes.length > 1);
    r.list = [];
    sh.up({ req: r.id });
  });
  await u.settle();
  await u.page.locator('.cand button').first().click();
  await u.press('Share shortlist', 'main');
  await u.page.locator('.cand button[aria-pressed=false]').first().click();
  await u.settle(4500);
  if (await u.page.locator('main .btn.hot:has-text("Share shortlist")').isDisabled())
    throw new Error('someone was added and cannot be shared');
});

await journey('Asking Maha for more people says how many she added', { view: 'staffing' }, async (u) => {
  await u.press('Use this example', 'main');
  await u.press('Send to Maha', 'main');
  await u.settle(7500);
  const list = () => u.page.evaluate(() => sh.REQS.find((r) => r.mine).list.length);
  await u.page.evaluate(() => sh.REQS.find((r) => r.mine).list.splice(1) && sh.draw());
  await u.settle();
  const was = await list();
  await u.press('more', 'main');
  const now = await list();
  if (now <= was) throw new Error('nobody was added');
  await u.sees(`Maha added ${now - was} more`);
});

await journey('Two links never share an address', { view: 'setup' }, async (u) => {
  await u.open('links_');
  for (const x of ['sale 3', 'sale', 'sale', 'sale', 'sale']) {
    await u.page.locator('.form input').fill(x);
    await u.send();
  }
  const urls = await u.page.evaluate(() => sh.S.f.utms.map((x) => x.url));
  if (new Set(urls).size !== 5) throw new Error('two links have the same address: ' + urls.join(' '));
});

await journey('A job opened inside the page prints, and only the job', { view: 'find', width: 390 }, async (u) => {
  await u.page.locator('.job').first().click();
  await u.settle();
  await u.page.emulateMedia({ media: 'print' });
  const { inside, others } = await u.page.evaluate(() => ({
    inside: document.querySelector('.pane h2')?.getBoundingClientRect().height,
    others: [...document.querySelectorAll('.job')].filter((x) => !x.closest('.pane') && x.offsetHeight).length,
  }));
  if (!inside) throw new Error('the job is missing on paper');
  if (others) throw new Error('the page behind is printed too');
});

await stop();
if (!ran) console.log(`\nNo journey has "${only}" in its name. Nothing was checked.`);
else console.log(failed ? `\n${failed} failed.` : '\nAll journeys work.');
process.exit(failed || !ran ? 1 : 0);
