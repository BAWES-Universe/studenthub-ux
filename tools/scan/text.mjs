import { createHash } from 'node:crypto';
import {
  SECRET_RULES, WALKED_RULES, DATABASE_SCHEMES, GENERIC_ASSIGNMENT, EMAIL_RE, FILE_LIKE_TLDS, SAFE_EMAIL_DOMAINS, SAFE_EMAIL_ADDRESSES, PHONE_RE,
  LOCAL_PATH_RE, SAFE_LOCAL_USERS, IPV4_RE, URL_RE, SENSITIVE_PARAMS, WEAK_PARAMS, DANGEROUS_SCHEME_RE,
} from './rules.mjs';

export function entropy(s) {
  const n = s.length; if (!n) return 0;
  const freq = new Map(); for (const ch of s) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  let h = 0; for (const c of freq.values()) { const p = c / n; h -= p * Math.log2(p); }
  return h;
}

/** Never print a match in full: the log of a public run is public. */
export function redact(s) {
  const t = String(s);
  if (t.length <= 8) return `${t[0] ?? ''}…(${t.length} chars)`;
  return `${t.slice(0, 4)}…(${t.length} chars)`;
}
export const fingerprint = (rule, match) => createHash('sha256').update(`${rule}\0${match}`).digest('hex').slice(0, 12);

function finding(severity, rule, message, line, match) {
  return { severity, rule, message, line, redacted: redact(match), fingerprint: fingerprint(rule, match) };
}

// Private by name, or by address. The ranges apply only to a whole IPv4 address: a public name that merely starts with digits
// (10.example.com) is not private.
const isPrivateHost = (h) => /^(localhost|.*\.local|.*\.internal|.*\.lan|.*\.corp|.*\.intranet)$/i.test(h)
  || (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) && /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0$)/.test(h))
  || h === '[::1]';

// A long line is read in full, in overlapping pieces, so padding in front of a key cannot hide it.
// The overlap is longer than any token the rules look for.
const PIECE = 20000;
const OVERLAP = 2000;
function probesOf(line) {
  if (line.length <= PIECE) return [line];
  const pieces = [];
  for (let start = 0; ; start += PIECE - OVERLAP) {
    pieces.push(line.slice(start, start + PIECE));
    if (start + PIECE >= line.length) break;
  }
  return pieces;
}

// Every provider rule is read for all of its matches on a line, not only the first, so allowing one key never hides another.
const EVERY_MATCH = SECRET_RULES.map((r) => ({ ...r, all: new RegExp(r.re.source, r.re.flags.includes('g') ? r.re.flags : `${r.re.flags}g`) }));

const isTokenChar = (c) => (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c === '_' || c === '-';
const runEnd = (line, from) => { let i = from; while (i < line.length && isTokenChar(line[i])) i += 1; return i; };

/** Signed tokens (three dot-separated parts, the first two starting eyJ), of any length, found in one pass along the line. */
export function jwtsIn(line) {
  const found = [];
  let at = 0;
  for (;;) {
    const i = line.indexOf('eyJ', at);
    if (i === -1) break;
    // No boundary is required before "eyJ": a token glued to what precedes it (%20, \\n, a prefix) is still a token.
    const e1 = runEnd(line, i);
    // Later starts inside the same run would be judged the same way and are never stronger, so the walk moves past it.
    at = Math.max(e1, i + 3);
    if (e1 - i < 13 || line[e1] !== '.' || !line.startsWith('eyJ', e1 + 1)) continue;
    const e2 = runEnd(line, e1 + 1);
    if (e2 - e1 - 1 < 13 || line[e2] !== '.') continue;
    const e3 = runEnd(line, e2 + 1);
    if (e3 - e2 - 1 < 10) continue;
    found.push(line.slice(i, e3));
    at = e3;
  }
  return found;
}

/** Links with a name and password in the address (a name, a colon and a password before the host), found in one pass.
 * The password may hold "@" or "/" (the last "@" of the address ends the login). A database link also counts. */
export function credentialLinksIn(line) {
  const found = [];
  let at = 0;
  let tokenEnd = -1; let lastAt = -1; // one address is measured once, however many "://" sit inside it
  for (;;) {
    const k = line.indexOf('://', at);
    if (k === -1) break;
    at = k + 3;
    let s = k;
    while (s > 0 && k - s < 21 && /[A-Za-z0-9+.-]/.test(line[s - 1])) s -= 1;
    while (s < k && !/[A-Za-z]/.test(line[s])) s += 1;
    const scheme = line.slice(s, k);
    if (scheme.length < 2) continue;
    if (k + 3 > tokenEnd) {
      tokenEnd = k + 3; lastAt = -1;
      while (tokenEnd < line.length && !/[\s'"<>]/.test(line[tokenEnd])) { if (line[tokenEnd] === '@') lastAt = tokenEnd; tokenEnd += 1; }
    }
    if (lastAt < k + 3 || lastAt + 1 >= tokenEnd) continue;
    const userinfo = line.slice(k + 3, lastAt);
    const colon = userinfo.indexOf(':');
    if (colon < 1 || colon > 80 || userinfo.slice(0, colon).includes('/') || userinfo.length - colon - 1 < 3) continue;
    if (/^\d{1,5}\//.test(userinfo.slice(colon + 1))) continue; // host:port, then a path that has an "@" in it (/@scope/pkg)
    found.push({ match: line.slice(s, tokenEnd), scheme: scheme.toLowerCase() });
    at = tokenEnd;
  }
  return found;
}

/**
 * Scan text. `opts.kind` is 'text' (default) or 'link-only'. Returns a list of findings with 1-based line numbers.
 * `opts.allowEmails` is an array of exact addresses (already reviewed).
 */
export function scanText(text, opts = {}) {
  const out = [];
  const allowEmails = new Set((opts.allowEmails ?? []).map((e) => e.toLowerCase()));
  // Names set to long random-looking values. Read over the whole text, so a value on the line after its name is still seen.
  let starts = null; // offsets of each "\n", made once, only if a finding needs its line number
  const lineAt = (offset) => {
    if (!starts) { starts = []; for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i); }
    let lo = 0; let hi = starts.length; // number of newlines before offset
    while (lo < hi) { const mid = (lo + hi) >> 1; if (starts[mid] < offset) lo = mid + 1; else hi = mid; }
    return lo + 1;
  };
  GENERIC_ASSIGNMENT.re.lastIndex = 0;
  for (let m; (m = GENERIC_ASSIGNMENT.re.exec(text));) {
    if (!GENERIC_ASSIGNMENT.keyword.test(m[1])) continue;
    const value = m[2];
    if (GENERIC_ASSIGNMENT.placeholder.test(value)) continue;
    if (/^[./~]/.test(value) && /[/]/.test(value)) continue; // a path
    if (!/["']$/.test(m[0])) { // an unquoted value followed by "(" (with or without a space) is a function call, not a value
      let j = m.index + m[0].length;
      while (text[j] === ' ' || text[j] === '\t') j += 1;
      if (text[j] === '(') continue;
    }
    if (/^[A-Za-z]+(?:\.[A-Za-z]+)+$/.test(value)) continue; // words joined by dots (a design token name, a property path)
    if (entropy(value) < GENERIC_ASSIGNMENT.minEntropy) continue;
    const classes = [/[a-z]/, /[A-Z]/, /\d/, /[_\-+/=.~]/].filter((re) => re.test(value)).length;
    if (classes < 2) continue;
    // The name is not printed: a name can itself hold a secret.
    out.push(finding('block', 'secret-assignment', 'a name that suggests a secret is set to a long random-looking value', lineAt(m.index), value));
  }
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    const ln = i + 1;
    if (line.length > 20000 && opts.longLines !== false) { out.push(finding('block', 'line-too-long', 'a line is longer than 20,000 characters (a minified or encoded blob cannot be reviewed; commit the readable source)', ln, line.slice(0, 40))); }
    for (const tok of jwtsIn(line)) out.push(finding('block', 'jwt', `looks like ${WALKED_RULES.jwt}`, ln, tok));
    for (const { match, scheme } of credentialLinksIn(line)) {
      out.push(finding('block', 'credential-url', `looks like ${WALKED_RULES['credential-url']}`, ln, match));
      if (DATABASE_SCHEMES.has(scheme)) out.push(finding('block', 'database-url', `looks like ${WALKED_RULES['database-url']}`, ln, match));
    }
    for (const probe of probesOf(line)) {
    for (const r of EVERY_MATCH) for (const m of probe.matchAll(r.all)) out.push(finding('block', r.id, `looks like ${r.what}`, ln, m[0]));
    // Personal data (skipped for fonts and other files where an address in the metadata is normal)
    EMAIL_RE.lastIndex = 0;
    for (let m; opts.pii !== false && (m = EMAIL_RE.exec(probe));) {
      const addr = m[0]; const domain = m[1]; const tld = m[2].toLowerCase();
      if (FILE_LIKE_TLDS.has(tld)) continue;
      if (allowEmails.has(addr.toLowerCase())) continue;
      if (SAFE_EMAIL_ADDRESSES.some((re) => re.test(addr)) || SAFE_EMAIL_DOMAINS.some((re) => re.test(domain))) continue;
      out.push(finding('block', 'email', 'an email address that is not a made-up one (use name@example.com). Other people\'s personal data does not belong here', ln, addr));
    }
    PHONE_RE.lastIndex = 0;
    for (let m; opts.pii !== false && (m = PHONE_RE.exec(probe));) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length < 9 || digits.length > 15) continue;
      out.push(finding('warn', 'phone-number', 'looks like a phone number: check it is made up', ln, m[0]));
    }
    LOCAL_PATH_RE.lastIndex = 0;
    for (let m; opts.pii !== false && (m = LOCAL_PATH_RE.exec(probe));) {
      if (SAFE_LOCAL_USERS.has(m[1].toLowerCase())) continue;
      out.push(finding('warn', 'local-path', 'a path with a real-looking user name in it', ln, m[0]));
    }
    IPV4_RE.lastIndex = 0;
    for (let m; opts.pii !== false && (m = IPV4_RE.exec(probe));) {
      const ip = m[1];
      if (/^(0\.|127\.|255\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/.test(ip) || /^\d+\.\d+\.\d+\.\d+$/.test(ip) && ip.split('.').every((p) => p.length <= 3) && /^(1\.2\.3\.4|1\.0\.0\.\d|0\.0\.0\.0)$/.test(ip)) continue;
      // Looks like a version number such as 0.5.4.1? Those usually have small parts.
      if (ip.split('.').every((p) => Number(p) < 30)) continue;
      out.push(finding('warn', 'ip-address', 'a server address: confirm it is meant to be public', ln, ip));
    }
    // Links
    URL_RE.lastIndex = 0;
    for (let m; (m = URL_RE.exec(probe));) {
      const raw = m[0].replace(/[.,;:!?]+$/, '');
      let u;
      try { u = new URL(raw); } catch { continue; }
      if (u.protocol === 'http:' || u.protocol === 'ftp:' || u.protocol === 'ws:') {
        if (!isPrivateHost(u.hostname)) out.push(finding('block', 'insecure-link', 'a link that is not https', ln, raw));
      }
      if (u.username || u.password) out.push(finding('block', 'link-with-login', 'a link with a name or password in it', ln, raw));
      for (const [k, v] of u.searchParams) {
        if (!SENSITIVE_PARAMS.test(k)) continue;
        const weak = WEAK_PARAMS.has(k.toLowerCase());
        if (v.length < (weak ? 16 : 6)) continue;
        out.push(finding('block', 'link-with-token', `a link carries "${k}" in its address (signed or secret links must not be committed)`, ln, raw));
        break;
      }
      if (u.hash.length > 1 && /(?:access_token|id_token|token)=/i.test(u.hash)) out.push(finding('block', 'link-with-token', 'a link carries a token after the #', ln, raw));
      if (isPrivateHost(u.hostname)) out.push(finding('warn', 'internal-link', 'a link to an internal or local address', ln, raw));
    }
    if (DANGEROUS_SCHEME_RE.test(probe)) out.push(finding('block', 'dangerous-link', 'a link that runs code (javascript:, vbscript:, data:text/html)', ln, probe.trim().slice(0, 60)));
    }
  });
  // Overlapping pieces of a long line can report the same match twice.
  const seen = new Set();
  return out.filter((x) => { const k = `${x.rule}:${x.line}:${x.fingerprint}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
