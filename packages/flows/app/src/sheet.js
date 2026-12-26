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
  return state === 'quoted' ? null : rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
};

/* An amount as a bank or a sheet writes it: 1145.178 or 1,145.178. Anything else, like 1,45.178, is not an amount and is never tidied into one. */
export const amount = (x) => (/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,3})?$/.test(x || '') ? +x.replace(/,/g, '') : NaN);

export const same = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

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
  return lines.slice(1).map((l, i) => ({
    n: i + 2,
    bad: l.length > head.length,
    ...Object.fromEntries(at.map(([k, [x]]) => [k, l[x] || ''])),
  }));
};
