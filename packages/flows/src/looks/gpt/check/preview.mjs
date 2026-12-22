// Run against a static local checkout. Install Playwright outside the product package.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const url = new URL(process.env.STUDENTHUB_URL);
assert.equal(url.hostname, '127.0.0.1');
assert.equal(url.hash, '#/gpt/next');
const suites = [
  'candidate-journey',
  'appeals',
  'company-journey',
  'money-journey',
  'company-files',
  'certificate',
  'filters-new',
  'ux-polish',
  'continuity',
  'responsiveness',
];
for (const suite of process.argv.length > 2 ? process.argv.slice(2) : suites) {
  assert.ok(suites.includes(suite));
  const file = suite === 'appeals' ? 'candidate-journey' : suite;
  console.log('Running', suite);
  const child = spawnSync(process.execPath, [fileURLToPath(new URL(file + '.mjs', import.meta.url))], {
    stdio: 'inherit',
    env: { ...process.env, APPEAL: suite === 'appeals' ? '1' : '0' },
  });
  if (child.status !== 0) throw Error('Failed ' + suite + ' · ' + (child.signal || child.status));
  console.log('Passed', suite);
}
