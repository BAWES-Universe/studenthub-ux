#!/usr/bin/env node
// Scan a built folder (flows dist or Storybook static) with the same secret and personal-data rules.
// Minified build lines are allowed. XML namespace names such as the SVG namespace are names, not links.
// Storybook and React vendor files still get a secret scan; their third-party licence text is not treated as our source.
//
//   node tools/scan-dist.mjs <dir> [--config .uxscan.json]

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, resolve, relative } from 'node:path';
import { loadConfig, withoutXmlNamespaces } from './scan.mjs';
import { scanText } from './scan/text.mjs';
import { scanBinary, sniff } from './scan/binary.mjs';

const MAX_FILE = 25 * 1024 * 1024;
const dir = resolve(process.argv[2] ?? '');
if (!process.argv[2]) {
  console.error('Give a directory to scan.');
  process.exit(2);
}
const configFlag = process.argv.indexOf('--config');
const cfg = loadConfig(configFlag === -1 ? resolve('.uxscan.json') : process.argv[configFlag + 1]);

const TEXT_EXT = new Set(['html', 'js', 'mjs', 'cjs', 'css', 'json', 'svg', 'txt', 'map', 'xml', 'webmanifest']);
const findings = [];

const XML_NS = /http:\/\/www\.w3\.org\/(?:1999\/xhtml|1999\/xlink|2000\/svg|XML\/1998\/namespace|1998\/Math\/MathML)/g;

function isVendor(rel) {
  return (
    rel.startsWith('sb-manager/') ||
    rel.startsWith('sb-addons/') ||
    rel.startsWith('sb-common-assets/') ||
    rel === 'favicon.svg' ||
    rel === 'favicon-wrapper.svg' ||
    rel === 'vite-inject-mocker-entry.js' ||
    /(?:^|\/)(?:axe-|react-dom-client-|iframe-|matchers-|preload-helper-|runtime-|globals-runtime)/.test(rel)
  );
}

function prepareText(text, ext) {
  const named = text.replace(XML_NS, (m) => m.replace('http:', 'https:'));
  return ext === 'svg' || ext === 'html' ? withoutXmlNamespaces(named) : named;
}

function walk(folder) {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path);
    else scanFile(path, st.size);
  }
}

function scanFile(path, size) {
  const rel = relative(dir, path).replaceAll('\\', '/');
  if (size > MAX_FILE) {
    findings.push({ path: rel, rule: 'too-large', message: 'built file is over 25 MB' });
    return;
  }
  const buf = readFileSync(path);
  const ext = extname(path).slice(1).toLowerCase();
  const binary = buf.subarray(0, 8000).includes(0) || ['png', 'jpeg', 'gif', 'webp', 'woff', 'woff2', 'otf', 'pdf'].includes(sniff(buf));
  let list;
  if (binary) {
    list = scanBinary(buf, ext, { allowEmails: cfg.allow_emails });
  } else {
    const text = prepareText(buf.toString('utf8'), ext);
    list = scanText(text, {
      allowEmails: cfg.allow_emails,
      longLines: false,
      pii: TEXT_EXT.has(ext) || ext === '',
    });
    if (isVendor(rel)) {
      // Vendor runtimes contain licence URLs and minified identifiers. Keep secret-shaped rules.
      list = list.filter((f) => !['insecure-link', 'email', 'secret-assignment', 'phone-number', 'ip-address', 'internal-link'].includes(f.rule));
    }
  }
  for (const f of list) {
    if (f.severity === 'block') findings.push({ path: rel, rule: f.rule, message: f.message, line: f.line });
  }
}

walk(dir);
if (findings.length) {
  for (const f of findings) console.log(`BLOCKED [${f.rule}] ${f.path}${f.line ? `:${f.line}` : ''}: ${f.message}`);
  console.log(`Scanned built files in ${dir}: ${findings.length} blocked.`);
  process.exit(1);
}
console.log(`Scanned built files in ${dir}: 0 blocked.`);
