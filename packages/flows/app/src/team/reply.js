/* Reading the bank's reply. A payment counts as paid only when the reply names it, with the right amount, and says so.
   No screen code here: it takes text and the rows of the file that was made, and says what the bank decided. */
export const HEAD = ['Payment ID', 'Account', 'KWD', 'Result', 'Reason'];

/* How the file writes the account a payment goes to, and so how a reply about it must write it. Spaces and capitals do not matter. */
export const toAccount = (row) => 'DEMO ' + row.to.acct;
const plain = (x) => x.replace(/\s/g, '').toLowerCase();

/* A csv as rows of cells, or null when its quotes do not add up: a file cut short or damaged is not evidence of anything. */
const table = (text) => {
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
    } else if (c === ',') {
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

/* An amount as a bank writes it: 1145.178 or 1,145.178. Anything else, like 1,45.178, is not an amount and is never tidied into one. */
const amount = (x) => (/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,3})?$/.test(x || '') ? +x.replace(/,/g, '') : NaN);

/* rows: [{ id, sum, pay, to }]. known: what the bank already answered, { paid: [id], back: { id: reason } }. Paid and rejected are final for
   a payment, so an old reply read again changes nothing, and one that says otherwise is for a person to look at. Gives back { paid: [id], back: { id: reason }, held: [id], odd: [[payment, why]] },
   or null when the text is damaged or nothing in it belongs to this file. */
export const readReply = (text, rows, known) => {
  const lines = table(String(text || '').replace(/^\ufeff/, ''));
  if (!lines) return null;
  const head = (lines.shift() || []).map((x) => x.toLowerCase()),
    [pay, acct, kwd, result, reason] = HEAD.map((h) => head.indexOf(h.toLowerCase()));
  if (
    pay < 0 ||
    kwd < 0 ||
    result < 0 ||
    HEAD.some((h) => head.indexOf(h.toLowerCase()) !== head.lastIndexOf(h.toLowerCase()))
  )
    return null;
  const times = {},
    out = { paid: [], back: {}, held: [], odd: [] };
  lines.forEach((l) => (times[l[pay]] = (times[l[pay]] || 0) + 1));
  let ours = 0;
  lines.forEach((l) => {
    const row = rows.find((r) => r.pay === l[pay]),
      said = (l[result] || '').toLowerCase(),
      sum = amount(l[kwd]);
    if (!row) return out.odd.push([l[pay] || '–', 'Not in the file we made']);
    ours++;
    if (times[l[pay]] > 1) return out.odd.push([l[pay], 'Listed more than once']);
    /* more cells than the heading: something in the line has moved, so no cell can be trusted */
    if (l.length > head.length) return out.odd.push([l[pay], 'This line is damaged']);
    if (Number.isNaN(sum)) return out.odd.push([l[pay], 'The amount cannot be read']);
    if (!(Math.abs(sum - row.sum) < 0.0005)) return out.odd.push([l[pay], 'A different amount']);
    /* a bank may leave the account out, but one it names must be the one this payment was made for */
    if (l[acct] && plain(l[acct]) !== plain(toAccount(row))) return out.odd.push([l[pay], 'A different account']);
    const was = known?.paid.includes(row.id) ? 'paid' : known?.back[row.id] ? 'rejected' : '';
    if (was && was === said) return;
    if (was) return out.odd.push([l[pay], 'The bank already gave another answer. Ask them.']);
    if (said === 'paid') return out.paid.push(row.id);
    if (said === 'rejected') return (out.back[row.id] = l[reason] || 'No reason given');
    if (said === 'held') return out.held.push(row.id);
    out.odd.push([l[pay], 'No clear answer']);
  });
  return ours ? out : null;
};
