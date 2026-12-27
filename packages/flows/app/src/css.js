/* 'top:4px;--x:2' as a React style object. Used only where the text is built at run time. */
export const css = (text) => {
  const out = {};
  for (const rule of (text || '').split(';')) {
    const at = rule.indexOf(':');
    if (at < 0) continue;
    const key = rule.slice(0, at).trim();
    out[key.startsWith('--') ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = rule.slice(at + 1).trim();
  }
  return out;
};
