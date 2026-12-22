#!/usr/bin/env node
// A deliberate test of the scan, run in CI on every pull request and runnable by hand:
//   1. plant a fake API key in a new commit            -> the scan must BLOCK it (exit 1)
//   2. delete the file in a later commit               -> the scan must STILL block (the history holds the key)
//   3. rewrite the branch so the key was never in it   -> the scan must PASS (exit 0)
// The fake key is built from pieces at run time, in a throwaway repository. It is never committed anywhere real.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCAN = join(dirname(fileURLToPath(import.meta.url)), 'scan.mjs');
const planted = ['sk', 'ant', 'api03', 'Zk3pQ8vLm2XwR7nB4tYh9sD1fGaJ'].join('-');
const dir = mkdtempSync(join(tmpdir(), 'ux-selftest-'));
const git = (...a) => execFileSync('git', ['-c', 'user.name=selftest', '-c', 'user.email=selftest@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const commit = (msg) => { git('add', '-A'); git('commit', '-q', '-m', msg); return git('rev-parse', 'HEAD'); };
const scan = (base, head) => spawnSync('node', [SCAN, '--repo', dir, '--base', base, '--head', head, '--config', join(dir, 'no-config.json')], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', GITHUB_STEP_SUMMARY: '' } });

let failures = 0;
const expect = (label, got, want, out) => {
  const ok = got === want;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: scan exited ${got}, expected ${want}${out ? '\n        ' + out.trim().split('\n')[0] : ''}`);
  if (!ok) failures++;
};

try {
  git('init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'README.md'), '# A made-up repository\n');
  const base = commit('base');
  git('checkout', '-q', '-b', 'pr');

  mkdirSync(join(dir, 'notes'));
  writeFileSync(join(dir, 'notes', 'idea.md'), `Try this key: ${planted}\n`);
  const planted1 = commit('add notes with a planted fake key');
  const r1 = scan(base, planted1);
  expect('1. planted fake key is blocked', r1.status, 1, r1.stdout);
  if ((r1.stdout + r1.stderr).includes(planted.slice(8))) { console.log('FAIL  the log printed the key'); failures++; }

  rmSync(join(dir, 'notes', 'idea.md'));
  const removed = commit('delete the file');
  const r2 = scan(base, removed);
  expect('2. deleting the file is not enough: the history still holds the key, still blocked', r2.status, 1, r2.stdout);

  git('checkout', '-q', '-B', 'pr', base);
  mkdirSync(join(dir, 'notes'), { recursive: true });
  writeFileSync(join(dir, 'notes', 'idea.md'), 'Use the key from your own settings.\n');
  const clean = commit('add notes, clean');
  const r3 = scan(base, clean);
  expect('3. key removed from the history: passes', r3.status, 0, r3.stdout);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(failures ? `\nSELF-TEST FAILED (${failures})` : '\nSelf-test passed: the scan blocks a planted key, still blocks it after the file is deleted, and passes once it is gone from the history.');
process.exit(failures ? 1 : 0);
