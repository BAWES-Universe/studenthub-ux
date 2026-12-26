/* Reading the bank's reply. A payment counts as paid only when the reply names it, with the right amount, and says so.
   No screen code here: it takes text and the rows of the file that was made, and says what the bank decided. */
export const HEAD = ['Payment ID', 'Account', 'KWD', 'Result', 'Reason'];

const cells = (line) => {
  const out = [''];
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') out[out.length - 1] += line[++i];
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
};

/* rows: [{ id, sum, pay }]. Gives back { paid: [id], back: { id: reason }, held: [id], odd: [[payment, why]] },
   or null when nothing in the text belongs to this file. */
export const readReply = (text, rows) => {
  const lines = String(text || '')
      .replace(/^\ufeff/, '')
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map(cells),
    head = (lines.shift() || []).map((x) => x.toLowerCase()),
    [pay, , kwd, result, reason] = HEAD.map((h) => head.indexOf(h.toLowerCase()));
  if (pay < 0 || kwd < 0 || result < 0) return null;
  const times = {},
    out = { paid: [], back: {}, held: [], odd: [] };
  lines.forEach((l) => (times[l[pay]] = (times[l[pay]] || 0) + 1));
  let ours = 0;
  lines.forEach((l) => {
    const row = rows.find((r) => r.pay === l[pay]),
      said = (l[result] || '').toLowerCase(),
      sum = (l[kwd] || '').replace(/,/g, '');
    if (!row) return out.odd.push([l[pay] || '–', 'Not in the file we made']);
    ours++;
    if (times[l[pay]] > 1) return out.odd.push([l[pay], 'Listed more than once']);
    if (!sum || !(Math.abs(Number(sum) - row.sum) < 0.0005)) return out.odd.push([l[pay], 'A different amount']);
    if (said === 'paid') return out.paid.push(row.id);
    if (said === 'rejected') return (out.back[row.id] = l[reason] || 'No reason given');
    if (said === 'held') return out.held.push(row.id);
    out.odd.push([l[pay], 'No clear answer']);
  });
  return ours ? out : null;
};
