#!/usr/bin/env node
// The pull request scan. Read-only, no network, no secrets, no dependencies.
//
//   node tools/scan.mjs --base <sha> --head <sha> [--repo <dir>] [--config <file>] [--event <path>]
//   node tools/scan.mjs --all [--head <sha>]        scan the whole history up to head
//
// What it reads: every file and every earlier version of a file that is new in the pull request (so content
// "removed later" is still found), every commit message and author line, every file name, links, pictures and
// their hidden details, and (with --event) the pull request title, description and branch name.
// What it cannot read: the pixels of a picture. See docs/ci.md.
//
// Exit code 1 when anything is blocked. Matches are never printed in full: the log of a public run is public.

import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { newObjects, readBlob, readCommit, changedPaths, blobAtHead, gitText } from './scan/gitwalk.mjs';
import { scanText, redact, fingerprint } from './scan/text.mjs';
import { scanBinary, scanSvg, decodeReferences, sniff } from './scan/binary.mjs';
import { annotationData, annotationValue } from './scan/annotations.mjs';
export { annotationData, annotationValue };
import { BLOCKED_NAME_PATTERNS, SENSITIVE_PROTECTED_PATHS, SAFE_EMAIL_ADDRESSES, SAFE_EMAIL_DOMAINS } from './scan/rules.mjs';
import { fileURLToPath } from 'node:url';

const MAX_FILE = 25 * 1024 * 1024;
const MAX_TOTAL = 250 * 1024 * 1024;

export function loadConfig(file) {
  if (!file || !existsSync(file)) return { allow_emails: [], allow: [] };
  const c = JSON.parse(readFileSync(file, 'utf8'));
  for (const a of c.allow ?? []) {
    if (!a.rule || !a.fingerprint || typeof a.reason !== 'string' || a.reason.trim().length < 10) throw new Error('.uxscan.json: every "allow" entry needs rule, fingerprint and a reason of at least 10 characters');
  }
  return { allow_emails: c.allow_emails ?? [], allow: c.allow ?? [] };
}

// SVG files made by common design tools carry namespace names (xmlns attributes, any host) and DOCTYPE identifiers that
// begin with the plain-http scheme. Those are names, not links anyone follows. Only the scheme of such a name is changed
// to https before the text is judged, so every other rule still reads the rest of the value, and any link elsewhere in
// the file (a description, a href, a script) still counts. Patterns are assembled from parts so this file does not
// contain the link text the scan looks for.
const PLAIN = ['ht', 'tp:'].join('');
const XMLNS = new RegExp(`(\\bxmlns(?::[\\w.-]+)?\\s*=\\s*["'])${PLAIN}`, 'gi');
const upgradeScheme = (s) => s.split(PLAIN).join('https:');

// A DOCTYPE runs from its opening to the first ">" that is not inside a [ ... ] subset. It is found by walking the text once
// (no backtracking pattern), so a file full of unclosed DOCTYPE openings cannot make the scan slow.
function upgradeDoctypes(text) {
  const opening = /<!doctype/gi; // searched in the text itself: lower-casing can change a string's length and shift every position
  let out = '';
  let at = 0;
  for (;;) {
    opening.lastIndex = at;
    const found = opening.exec(text);
    if (!found) break;
    const open = found.index;
    let i = open + 9;
    let inSubset = false;
    let quote = null; // a [ ] or > inside a quoted value or a comment does not count
    while (i < text.length && (quote || inSubset || text[i] !== '>')) {
      const c = text[i];
      if (quote) { if (c === quote) quote = null; }
      else if (c === '"' || c === "'") quote = c;
      else if (inSubset && text.startsWith('<!--', i)) {
        const end = text.indexOf('-->', i + 4);
        if (end === -1) { i = text.length; break; }
        i = end + 2;
      } else if (c === '[') inSubset = true;
      else if (c === ']') inSubset = false;
      i += 1;
    }
    if (i >= text.length) break; // never closed: leave the rest as it is, so it is judged in full
    out += text.slice(at, open) + upgradeScheme(text.slice(open, i + 1));
    at = i + 1;
  }
  return out + text.slice(at);
}

export const withoutXmlNamespaces = (text) => upgradeDoctypes(text.replace(XMLNS, '$1https:'));

// A file with no zero byte near its start can still be a picture, a PDF or an archive (a PDF can be plain bytes). A file that
// starts with the signature of a known binary format is handled as binary, whatever its name says. The weak signatures
// (a program's two-letter header, the word "true" that starts some fonts) are left out: ordinary text can begin that way.
const STRONG_SIGNATURES = new Set(['png', 'jpeg', 'gif', 'webp', 'mp4', 'webm', 'woff', 'woff2', 'otf', 'pdf', 'zip', 'gzip', 'sqlite']);
// Appends one item at a time: a spread of a very long list into a call can overflow the argument limit.
const pushAll = (target, items) => { for (const x of items) target.push(x); };

const isBinary = (buf) => buf.subarray(0, 8000).includes(0) || STRONG_SIGNATURES.has(sniff(buf));

function scanBlob(blob, buf, cfg) {
  const out = [];
  const path = blob.paths[0] ?? '';
  const ext = extname(path).slice(1).toLowerCase();
  if (blob.size > MAX_FILE) return [{ severity: 'block', rule: 'too-large', message: `the file is ${(blob.size / 1048576).toFixed(1)} MB. Files over 25 MB cannot be scanned, so they are not accepted`, line: null, redacted: '', fingerprint: 'too-large' }];
  if (isBinary(buf)) return scanBinary(buf, ext, { allowEmails: cfg.allow_emails });
  const text = buf.toString('utf8');
  // An SVG is read as an XML reader would read it: character references turned back into characters.
  pushAll(out, scanText(ext === 'svg' ? withoutXmlNamespaces(decodeReferences(text)) : text, { allowEmails: cfg.allow_emails }));
  if (ext === 'svg') pushAll(out, scanSvg(text));
  else if (EXT_BINARY_EXPECTED.has(ext)) out.push({ severity: 'block', rule: 'file-type', message: `the file is named .${/^[a-z0-9]{1,8}$/.test(ext) ? ext : '(unusual)'} but is not a matching picture or font`, line: null, redacted: '', fingerprint: 'file-type' });
  return out;
}
const EXT_BINARY_EXPECTED = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'webm', 'mov', 'woff', 'woff2', 'ttf', 'otf']);

function scanCommit(text, sha, cfg) {
  const out = [];
  const [head, ...rest] = text.split('\n\n');
  const message = rest.join('\n\n');
  for (const line of head.split('\n')) {
    const m = /^(author|committer) .*<([^>]*)>/.exec(line);
    if (!m) continue;
    const email = m[2];
    if (!SAFE_EMAIL_ADDRESSES.some((re) => re.test(email)) && !SAFE_EMAIL_DOMAINS.some((re) => re.test(email.split('@')[1] ?? '')) && !cfg.allow_emails.includes(email)) {
      out.push({ severity: 'warn', rule: 'author-email', message: `a commit ${m[1]} email is a personal-looking address. Commit history is public for good; use a no-reply address`, line: null, redacted: redact(email), fingerprint: fingerprint('author-email', email) });
    }
  }
  pushAll(out, scanText(message, { allowEmails: cfg.allow_emails }));
  // The whole header is read for secrets, author and committer lines included (a token in a name is still a token).
  // Personal-looking addresses in those lines are judged above, as warnings, so email checks are off here.
  pushAll(out, scanText(head, { pii: false }));
  return out.map((x) => ({ ...x, where: { commit: sha.slice(0, 8) } }));
}

export function scanRepo({ repo, base, head, event, config }) {
  const cfg = loadConfig(config);
  const findings = [];
  const add = (list, where) => { for (const x of list) findings.push({ ...x, where: { ...(x.where ?? {}), ...where } }); };
  const { blobs, commits, paths } = newObjects(repo, base, head);

  // Commits in the pull request: messages and author lines.
  for (const sha of commits) add(scanCommit(readCommit(repo, sha), sha, cfg), {});

  // File names, in every commit.
  for (const p of paths) {
    for (const [re, what] of BLOCKED_NAME_PATTERNS) if (re.test(p)) findings.push({ severity: 'block', rule: 'file-name', message: `${what} cannot be committed`, line: null, redacted: '', fingerprint: fingerprint('file-name', p), where: { path: p } });
    add(scanText(p, { pii: false, longLines: false }), { path: p });
  }

  // Every new file version.
  let total = 0;
  for (const blob of blobs) {
    total += blob.size;
    const path = blob.paths[0] ?? `(blob ${blob.sha.slice(0, 8)})`;
    if (total > MAX_TOTAL) { findings.push({ severity: 'block', rule: 'too-large', message: 'the pull request adds more than 250 MB of files; split it', line: null, redacted: '', fingerprint: 'too-large', where: { path } }); break; }
    // A blocked file name is reported on its own, and the content is still read: allowing the name finding must never
    // leave the same content unread under another name.
    const buf = blob.size > MAX_FILE ? Buffer.alloc(0) : readBlob(repo, blob.sha);
    const final = blob.paths.some((p) => blobAtHead(repo, head, p) === blob.sha);
    // The same content can sit under several names. Judge it once per kind of file name, so a harmless name never hides it.
    const seenExt = new Set();
    for (const p of blob.paths.length ? blob.paths : ['']) {
      const e = extname(p).slice(1).toLowerCase();
      if (seenExt.has(e)) continue;
      seenExt.add(e);
      add(scanBlob({ ...blob, paths: [p] }, buf, cfg), { path: p || path, blob: blob.sha.slice(0, 8), inFinalFiles: final });
    }
  }

  // Pull request title, description and branch name.
  if (event && existsSync(event)) {
    const e = JSON.parse(readFileSync(event, 'utf8'));
    const pr = e.pull_request;
    if (pr) {
      for (const [k, v] of [['title', pr.title], ['description', pr.body], ['branch name', pr.head?.ref]]) if (v) add(scanText(String(v), { allowEmails: cfg.allow_emails }), { pr: k });
    }
  }

  // Which findings the config lets through (by exact fingerprint, with a reason on file).
  const allowed = new Set((cfg.allow ?? []).map((a) => `${a.rule}:${a.fingerprint}`));
  const kept = [];
  const suppressed = [];
  for (const f of findings) (allowed.has(`${f.rule}:${f.fingerprint}`) ? suppressed : kept).push(f);

  const changed = base ? (() => { try { return changedPaths(repo, base, head); } catch { return []; } })() : [];
  const protectedChanged = changed.filter((p) => SENSITIVE_PROTECTED_PATHS.some((re) => re.test(p)));
  return { findings: kept, suppressed, scanned: { commits: commits.length, files: blobs.length, bytes: total }, protectedChanged };
}

// A file name can itself hold a secret. Logs and the summary of a public run are public, so such a name is never printed.
export function safePath(p) {
  const path = String(p ?? '');
  if (!path) return { text: '', safe: true };
  const hit = scanText(path, { pii: false, longLines: false }).length > 0;
  return hit ? { text: `(a file name hidden because it looks like it holds a secret; fingerprint ${fingerprint('path', path)})`, safe: false } : { text: path, safe: true };
}

function where(f) {
  const w = f.where ?? {};
  if (w.pr) return `the pull request ${w.pr}`;
  if (w.commit) return `commit ${w.commit}`;
  return `${safePath(w.path).text}${f.line ? ':' + f.line : ''}${w.inFinalFiles === false ? ' (in an earlier commit only: removed or changed later, but still in the history)' : ''}`;
}

export function report(result, { summaryFile, github } = {}) {
  const { findings, scanned, protectedChanged, suppressed } = result;
  const blocks = findings.filter((f) => f.severity === 'block');
  const warns = findings.filter((f) => f.severity === 'warn');
  for (const f of findings) {
    const loc = where(f);
    const tail = `${f.redacted ? ` Match: ${f.redacted}.` : ''} Fingerprint ${f.rule}:${f.fingerprint}`;
    if (github) {
      const params = [];
      if (f.where?.path && f.where.inFinalFiles !== false && safePath(f.where.path).safe) { params.push(`file=${annotationValue(f.where.path)}`); if (f.line) params.push(`line=${f.line}`); }
      params.push(`title=${annotationValue(`Scan ${f.severity === 'block' ? 'blocked' : 'warning'} (${f.rule})`)}`);
      console.log(`::${f.severity === 'block' ? 'error' : 'warning'} ${params.join(',')}::${annotationData(`${loc}: ${f.message}.${tail}`)}`);
    } else console.log(`${f.severity === 'block' ? 'BLOCKED' : 'warning'} [${f.rule}] ${loc}: ${f.message}.${tail}`);
  }
  if (protectedChanged.length) {
    const shownPaths = protectedChanged.map((p) => safePath(p).text);
    const msg = `This pull request changes the checks themselves (${shownPaths.join(', ')}). Its own changes are not judged by the checks they change, so a named reviewer other than the author must approve it.`;
    console.log(github ? `::warning title=Checks changed::${annotationData(msg)}` : `NOTE: ${msg}`);
  }
  const line = `Scanned ${scanned.commits} commit(s) and ${scanned.files} file version(s) (${(scanned.bytes / 1024).toFixed(0)} KB): ${blocks.length} blocked, ${warns.length} warning(s)${suppressed.length ? `, ${suppressed.length} allowed by .uxscan.json` : ''}.`;
  console.log(line);
  if (summaryFile) {
    const md = [`### Secret and privacy scan: ${blocks.length ? '❌ blocked' : '✅ passed'}`, '', line, ''];
    if (protectedChanged.length) md.push(`> **The checks themselves changed** (${protectedChanged.map((p) => safePath(p).text).join(', ')}). Its own changes are not judged by the checks they change. A reviewer other than the author must approve.`, '');
    if (findings.length) {
      md.push('| Result | Rule | Where | What |', '|---|---|---|---|');
      for (const f of findings) md.push(`| ${f.severity === 'block' ? '❌ blocked' : '⚠️ warning'} | \`${f.rule}\` | ${where(f).replace(/\|/g, '\\|')} | ${f.message.replace(/\|/g, '\\|')}${f.redacted ? ` (${f.redacted})` : ''} |`);
      md.push('', 'If a blocked item is a real credential: revoke it first, then remove it **from the history** (squash or rewrite the commits); deleting the file is not enough.');
    }
    md.push('', 'Not covered: the pixels of a picture (a screenshot that shows a key on screen), and details of an unfixed security problem written in plain words. Look at every picture before you commit it.');
    appendFileSync(summaryFile, md.join('\n') + '\n');
  }
  return blocks.length;
}

// ---- command line --------------------------------------------------------------------------------------------

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const flag = (n) => { const i = args.indexOf(n); return i === -1 ? null : args[i + 1]; };
  const repo = resolve(flag('--repo') ?? process.cwd());
  const head = flag('--head') ?? gitText(repo, ['rev-parse', 'HEAD']);
  const base = args.includes('--all') ? null : flag('--base');
  if (!args.includes('--all') && !base) { console.error('Give --base <sha> and --head <sha>, or --all.'); process.exit(2); }
  const github = !!process.env.GITHUB_ACTIONS;
  const result = scanRepo({ repo, base, head, event: flag('--event'), config: flag('--config') ?? resolve(repo, '.uxscan.json') });
  const blocks = report(result, { summaryFile: flag('--summary') ?? process.env.GITHUB_STEP_SUMMARY, github });
  process.exit(blocks ? 1 : 0);
}
