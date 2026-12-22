// Pictures, recordings and fonts. Every kind we accept is read piece by piece, so hidden details are found:
// text chunks, camera and location data, comments, XMP, and bytes tucked after the end of the picture.
// What this cannot do: read the pixels. A screenshot that shows a key on screen is not caught here.

import { createHash } from 'node:crypto';
import { scanText, fingerprint } from './text.mjs';

const f = (rule, message, severity = 'block') => ({ severity, rule, message, line: null, redacted: '', fingerprint: rule });

// A finding that only knows its rule gets a fingerprint tied to this exact file content and its message, so allowing one
// finding in one file never allows the same kind of finding in another file.
const tie = (findings, buf) => {
  const sum = createHash('sha256').update(buf).digest('hex');
  return findings.map((x) => (x.fingerprint === x.rule ? { ...x, fingerprint: fingerprint(x.rule, `${x.message}\0${sum}`) } : x));
};

export function sniff(buf) {
  const h = (hex, off = 0) => buf.length >= off + hex.length / 2 && buf.subarray(off, off + hex.length / 2).toString('hex') === hex;
  if (h('89504e470d0a1a0a')) return 'png';
  if (h('ffd8ff')) return 'jpeg';
  if (buf.subarray(0, 6).toString('latin1') === 'GIF87a' || buf.subarray(0, 6).toString('latin1') === 'GIF89a') return 'gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return 'mp4';
  if (h('1a45dfa3')) return 'webm';
  if (buf.subarray(0, 4).toString('latin1') === 'wOF2') return 'woff2';
  if (buf.subarray(0, 4).toString('latin1') === 'wOFF') return 'woff';
  if (h('00010000') || buf.subarray(0, 4).toString('latin1') === 'true') return 'ttf';
  if (buf.subarray(0, 4).toString('latin1') === 'OTTO') return 'otf';
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (h('504b0304') || h('504b0506')) return 'zip';
  if (h('1f8b')) return 'gzip';
  if (buf.subarray(0, 15).toString('latin1') === 'SQLite format 3') return 'sqlite';
  if (h('7f454c46') || buf.subarray(0, 2).toString('latin1') === 'MZ') return 'program';
  return 'unknown';
}

export const EXT_TYPES = { png: ['png'], jpg: ['jpeg'], jpeg: ['jpeg'], gif: ['gif'], webp: ['webp'], mp4: ['mp4'], m4v: ['mp4'], mov: ['mp4'], woff: ['woff'], woff2: ['woff2'], ttf: ['ttf'], otf: ['otf'] };
export const ACCEPTED_BINARY = Object.keys(EXT_TYPES).join(', ');

const PNG_OK = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'bKGD', 'pHYs', 'acTL', 'fcTL', 'fdAT', 'cICP', 'mDCV', 'cLLI', 'hIST', 'sPLT']);
function checkPng(buf) {
  const out = []; let pos = 8; let sawEnd = false;
  while (pos + 12 <= buf.length) {
    const len = buf.readUInt32BE(pos); const type = buf.toString('latin1', pos + 4, pos + 8);
    if (!/^[A-Za-z]{4}$/.test(type) || pos + 12 + len > buf.length) { out.push(f('picture-corrupt', 'the PNG is damaged or has data that is not a picture chunk')); return out; }
    if (['tEXt', 'zTXt', 'iTXt'].includes(type)) out.push(f('picture-metadata', `the PNG has a hidden text chunk (${type}). Remove all metadata before committing`));
    else if (type === 'eXIf') out.push(f('picture-metadata', 'the PNG has camera or location data (eXIf). Remove all metadata before committing'));
    else if (type === 'tIME') out.push(f('picture-metadata', 'the PNG records a modification time (tIME). Remove it before committing', 'warn'));
    else if (!PNG_OK.has(type)) out.push(f('picture-metadata', `the PNG has an unknown chunk (${type}) that could carry hidden data`));
    pos += 12 + len;
    if (type === 'IEND') { sawEnd = true; break; }
  }
  if (!sawEnd) out.push(f('picture-corrupt', 'the PNG has no end chunk'));
  else if (pos < buf.length) out.push(f('picture-trailing-data', `${buf.length - pos} byte(s) follow the end of the PNG. Hidden data can sit there`));
  return out;
}

function exifHasGps(app1) {
  try {
    const t = app1.subarray(6); const le = t.toString('latin1', 0, 2) === 'II';
    const r16 = (o) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o)); const r32 = (o) => (le ? t.readUInt32LE(o) : t.readUInt32BE(o));
    const ifd = r32(4); const n = r16(ifd);
    for (let i = 0; i < n; i++) if (r16(ifd + 2 + i * 12) === 0x8825) return true;
  } catch { /* unreadable: treated as plain metadata */ }
  return false;
}
function checkJpeg(buf) {
  const out = []; let pos = 2;
  while (pos + 2 <= buf.length) {
    if (buf[pos] !== 0xff) { out.push(f('picture-corrupt', 'the JPEG is damaged')); return out; }
    const m = buf[pos + 1];
    if (m === 0xff) { pos++; continue; }
    if (m === 0xd9) { pos += 2; break; }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { pos += 2; continue; }
    if (pos + 4 > buf.length) { out.push(f('picture-corrupt', 'the JPEG is damaged')); return out; }
    const len = buf.readUInt16BE(pos + 2);
    if (len < 2 || pos + 2 + len > buf.length) { out.push(f('picture-corrupt', 'the JPEG is damaged')); return out; }
    const seg = buf.subarray(pos + 4, pos + 2 + len);
    if (m === 0xe0) { /* JFIF */ }
    else if (m === 0xe1) {
      const head = seg.toString('latin1', 0, 28);
      if (head.startsWith('Exif')) out.push(f('picture-metadata', exifHasGps(seg) ? 'the JPEG carries camera data including a GPS location (Exif). Remove all metadata before committing' : 'the JPEG carries camera data (Exif). Remove all metadata before committing'));
      else out.push(f('picture-metadata', 'the JPEG carries XMP or other hidden metadata (APP1). Remove all metadata before committing'));
    } else if (m === 0xe2 && seg.toString('latin1', 0, 11) === 'ICC_PROFILE') { /* colour profile */ }
    else if (m === 0xee) { /* Adobe colour flag */ }
    else if (m >= 0xe0 && m <= 0xef) out.push(f('picture-metadata', `the JPEG has an application segment (APP${m - 0xe0}) that can carry hidden data`));
    else if (m === 0xfe) out.push(f('picture-metadata', 'the JPEG has a comment. Remove it before committing'));
    pos += 2 + len;
    if (m === 0xda) { // entropy-coded data until the next real marker
      while (pos + 1 < buf.length) { if (buf[pos] === 0xff && buf[pos + 1] !== 0 && !(buf[pos + 1] >= 0xd0 && buf[pos + 1] <= 0xd7) && buf[pos + 1] !== 0xff) break; pos++; }
    }
  }
  if (pos < buf.length) out.push(f('picture-trailing-data', `${buf.length - pos} byte(s) follow the end of the JPEG. Hidden data can sit there`));
  return out;
}

function checkGif(buf) {
  const out = []; let pos = 13; const flags = buf[10];
  if (flags & 0x80) pos += 3 * (1 << ((flags & 7) + 1));
  const skipSub = () => { while (pos < buf.length && buf[pos] !== 0) pos += buf[pos] + 1; pos++; };
  while (pos < buf.length) {
    const b = buf[pos++];
    if (b === 0x3b) { if (pos < buf.length) out.push(f('picture-trailing-data', `${buf.length - pos} byte(s) follow the end of the GIF`)); return out; }
    if (b === 0x21) {
      const label = buf[pos++];
      if (label === 0xfe) out.push(f('picture-metadata', 'the GIF has a comment. Remove it before committing'));
      else if (label === 0x01) out.push(f('picture-metadata', 'the GIF has a plain-text block'));
      else if (label === 0xff) { const app = buf.toString('latin1', pos + 1, pos + 12); if (!/^NETSCAPE2\.0|^ANIMEXTS1\.0/.test(app)) out.push(f('picture-metadata', 'the GIF has an application block (it can carry XMP or other hidden data)')); }
      skipSub();
    } else if (b === 0x2c) {
      pos += 8; const lf = buf[pos++]; if (lf & 0x80) pos += 3 * (1 << ((lf & 7) + 1));
      pos++; skipSub();
    } else { out.push(f('picture-corrupt', 'the GIF is damaged')); return out; }
  }
  out.push(f('picture-corrupt', 'the GIF has no end marker'));
  return out;
}

const WEBP_OK = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);
function checkWebp(buf) {
  const out = []; const riff = buf.readUInt32LE(4) + 8; let pos = 12;
  while (pos + 8 <= Math.min(riff, buf.length)) {
    const type = buf.toString('latin1', pos, pos + 4); const len = buf.readUInt32LE(pos + 4);
    if (type === 'EXIF') out.push(f('picture-metadata', 'the WebP has camera or location data (EXIF). Remove all metadata before committing'));
    else if (type === 'XMP ') out.push(f('picture-metadata', 'the WebP has XMP metadata. Remove all metadata before committing'));
    else if (!WEBP_OK.has(type)) out.push(f('picture-metadata', `the WebP has an unknown chunk (${type})`));
    pos += 8 + len + (len & 1);
  }
  if (riff < buf.length) out.push(f('picture-trailing-data', `${buf.length - riff} byte(s) follow the end of the WebP`));
  return out;
}

function checkMp4(buf) {
  const out = [];
  const latin = buf.toString('latin1');
  if (latin.includes('©xyz') || latin.includes('\xa9xyz')) out.push(f('video-location', 'the video carries a GPS location (©xyz). Remove it before committing'));
  if (/\bloci\b/.test(latin)) out.push(f('video-location', 'the video carries a location box (loci). Remove it before committing'));
  for (const tag of ['\xa9nam', '\xa9ART', '\xa9aut', '\xa9cmt', '\xa9mak', '\xa9mod']) if (latin.includes(tag)) out.push(f('video-metadata', `the video carries descriptive tags (${tag.replace('\xa9', '©')}): check they hold nothing private`, 'warn'));
  return out;
}

/** Extract readable runs from binary data (ASCII and UTF-16LE), as text lines. */
export function stringsOf(buf, min = 8) {
  const runs = [];
  let cur = '';
  for (let i = 0; i < buf.length; i++) { const c = buf[i]; if (c >= 32 && c < 127) cur += String.fromCharCode(c); else { if (cur.length >= min) runs.push(cur); cur = ''; } }
  if (cur.length >= min) runs.push(cur);
  // UTF-16LE text can start at an even or an odd byte, so read both alignments.
  for (const start of [0, 1]) {
    cur = '';
    for (let i = start; i + 1 < buf.length; i += 2) { const c = buf[i]; if (c >= 32 && c < 127 && buf[i + 1] === 0) cur += String.fromCharCode(c); else { if (cur.length >= min) runs.push(cur); cur = ''; } }
    if (cur.length >= min) runs.push(cur);
  }
  return runs;
}

/** Scan a binary file. `ext` is its lowercase extension without the dot. */
export function scanBinary(buf, ext, opts = {}) { return tie(scanBinaryRaw(buf, ext, opts), buf); }
function scanBinaryRaw(buf, ext, opts) {
  const out = [];
  const type = sniff(buf);
  const allowed = Object.hasOwn(EXT_TYPES, ext) ? EXT_TYPES[ext] : undefined; // not an inherited name such as "constructor"
  const shown = /^[a-z0-9]{1,8}$/.test(ext) ? ext : '(unusual)'; // a name can hold a secret; never print a long one
  if (!allowed) { out.push(f('file-type', `a .${shown || '(no extension)'} binary file is not accepted. Accepted: ${ACCEPTED_BINARY}`)); return out; }
  if (!allowed.includes(type)) { out.push(f('file-type', `the file is named .${shown} but its content is ${type === 'unknown' ? 'not a recognised ' + shown + ' file' : type}. A disguised file is not accepted`)); return out; }
  const more = (list) => { for (const x of list) out.push(x); };
  if (type === 'png') more(checkPng(buf));
  else if (type === 'jpeg') more(checkJpeg(buf));
  else if (type === 'gif') more(checkGif(buf));
  else if (type === 'webp') more(checkWebp(buf));
  else if (type === 'mp4') more(checkMp4(buf));
  const isFont = ['woff', 'woff2', 'ttf', 'otf'].includes(type);
  const strings = stringsOf(buf).join('\n');
  // Inside binary data, http addresses are usually format namespaces (XMP and the like), so plain-http links are not judged here.
  const NOISE = new Set(['insecure-link', 'internal-link', 'ip-address', 'phone-number', 'local-path']);
  for (const x of scanText(strings, { ...opts, pii: !isFont, longLines: false })) if (!NOISE.has(x.rule)) out.push({ ...x, line: null, message: `${x.message} (found inside the file's bytes)` });
  return out;
}

const SVG_RISKS = [
  [/<script\b/i, 'the SVG contains a script'],
  [/\son[a-z]+\s*=/i, 'the SVG has an event handler (onclick, onload, …)'],
  [/<foreignObject\b/i, 'the SVG embeds a foreignObject (arbitrary HTML)'],
  [/(?:xlink:)?href\s*=\s*["']\s*(?:https?:)?\/\//i, 'the SVG loads something from another address'],
  [/<!ENTITY\b/i, 'the SVG defines an entity (it can read other files)'],
  [/url\(\s*["']?\s*(?:https?:)?\/\//i, 'the SVG loads something from another address'],
];
// XML lets any character in an attribute be written as a reference (&#104; is "h"), and a reader turns it back into the
// character before it acts on the address. So the checks run on the text as a reader would see it, as well as on the raw text.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const decodeReferences = (text) => text.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|(amp|lt|gt|quot|apos));/g, (all, dec, hex, name) => {
  if (name) return NAMED[name];
  const code = dec !== undefined ? Number(dec) : parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
});

export function scanSvg(text) {
  const out = [];
  const decoded = decodeReferences(text);
  const sum = createHash('sha256').update(text).digest('hex');
  for (const [re, msg] of SVG_RISKS) {
    if (!(re.test(text) || re.test(decoded))) continue;
    const message = `${msg}. A picture must not run code or load from elsewhere`;
    out.push({ ...f('svg-active-content', message), fingerprint: fingerprint('svg-active-content', `${message}\0${sum}`) });
  }
  return out;
}
