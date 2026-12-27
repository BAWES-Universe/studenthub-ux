/* Reading a sheet somebody saved from Excel as CSV. No screen code here: text goes in, rows or a reason come out.
   What a file is said to hold always comes from the file: one that cannot be read, or has a row that fits nothing, changes nothing. */

/* A csv as rows of cells, or null when its quotes do not add up: a file cut short or damaged is not evidence of anything. */
export const table = (text, mark = ',') => {
  const rows = [['']];
  let state = 'plain'; /* plain, quoted, closed */
  for (let i = 0; i < text.length; i++) {
    const c = text[i],
      row = rows[rows.length - 1],
      at = row.length - 1;
    if (state === 'quoted') {
      if (c !== '"') row[at] += c;
      else if (text[i + 1] === '"') row[at] += text[++i];
      else state = 'closed';
    } else if (c === mark) {
      row.push('');
      state = 'plain';
    } else if (c === '\n') {
      rows.push(['']);
      state = 'plain';
    } else if (c === '"') {
      if (state === 'closed' || row[at].trim()) return null;
      row[at] = '';
      state = 'quoted';
    } else if (state === 'plain') row[at] += c;
    else if (c.trim()) return null;
  }
  return state === 'quoted'
    ? null
    : rows
        .map((r, i) =>
          Object.assign(
            r.map((x) => x.replace(/\p{Cf}/gu, '').trim()),
            { at: i + 1 },
          ),
        )
        .filter((r) => r.some(Boolean));
};

/* An amount as a bank or a sheet writes it: 1145.178 or 1,145.178. Anything else, like 1,45.178, is not an amount and is never tidied into one. */
export const amount = (x) => (/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,3})?$/.test(x || '') ? +x.replace(/,/g, '') : NaN);

export const same = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/* The words of a name, however it is written: capitals, punctuation, marks nobody sees, and the Arabic letters people type either way. */
export const words = (w) => {
  const x = w
    .normalize('NFKC')
    .replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}\u2800\u0640\u064b-\u065f\u0670]/gu, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x660)
    .toLowerCase();
  return x.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || x.trim();
};
/* the same name is the same text here: a space more or less changes nothing, except between two numbers */
export const plain = (w) => words(w).replace(/(?<!\d) | (?!\d)/g, '');
/* one or two letters wrong: close enough to ask about, never enough to decide */
export const close = (a, b) => {
  const [x, y] = [plain(a), plain(b)],
    may = Math.min(x.length, y.length) < 5 ? 0 : Math.min(x.length, y.length) < 8 ? 1 : 2;
  if (Math.abs(x.length - y.length) > may) return false;
  let row = [...y, ''].map((_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const next = [i];
    for (let k = 1; k <= y.length; k++)
      next[k] = Math.min(row[k] + 1, next[k - 1] + 1, row[k - 1] + (x[i - 1] === y[k - 1] ? 0 : 1));
    row = next;
  }
  return row[y.length] <= may;
};

/* cols: { key: [heading, heading in Arabic, other ways to write it] }. Every one has to be there, once. Gives back the rows below
   the headings as { n: the row in the sheet, key: cell }, or null when this is not such a sheet. A row with more cells than
   headings has moved, so it says bad and none of its cells can be trusted. */
export const readSheet = (text, cols) => {
  const clean = String(text || '').replace(/^\ufeff/, ''),
    first = clean.trimStart().split('\n')[0],
    lines = table(clean, first.includes(';') && !first.includes(',') ? ';' : ',');
  if (!lines || lines.length < 2) return null;
  const head = lines[0],
    at = Object.entries(cols).map(([k, names]) => [
      k,
      head.flatMap((x, i) => (names.some((y) => same(x, y)) ? [i] : [])),
    ]);
  if (at.some(([, i]) => i.length !== 1)) return null;
  return lines.slice(1).map((l) => ({
    n: l.at,
    bad: l.length > head.length,
    ...Object.fromEntries(at.map(([k, [x]]) => [k, l[x] || ''])),
  }));
};
