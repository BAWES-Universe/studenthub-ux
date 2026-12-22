// Reads git without a shell: every call passes an argument list, never a command line.
import { execFileSync } from 'node:child_process';

export function git(repo, args, opts = {}) {
  return execFileSync('git', ['-c', 'core.quotepath=off', ...args], { cwd: repo, maxBuffer: 256 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'], ...opts });
}
export const gitText = (repo, args) => git(repo, args, { encoding: 'utf8' }).trim();

const ZERO = /^0+$/;

/** Every object new in `head` compared with `base`: all history in the PR, including content removed later. */
export function newObjects(repo, base, head) {
  // No object names: rev-list prints them one per line, so a file name with a line break would split into two
  // bogus entries. File names come from the NUL-separated listings in blobPaths instead.
  const args = ['rev-list', '--objects', '--no-object-names', head];
  if (base && !ZERO.test(base)) args.push('--not', base);
  const lines = git(repo, args, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const blobs = new Map();
  const shas = lines.map((l) => l.trim());
  if (!shas.length) return { blobs: [], commits: [], paths: [] };
  const info = git(repo, ['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], { input: shas.join('\n') + '\n', encoding: 'utf8' }).split('\n').filter(Boolean);
  const paths = new Set();
  const commits = [];
  // `rev-list --objects` names a blob once, even when many files hold the same content. Ask git for every
  // (blob, path) pair in the pull request's commits and in the final tree, so no file name is skipped.
  const { map: pairs, touched } = blobPaths(repo, base, head);
  info.forEach((row) => {
    const [sha, type, size] = row.split(' ');
    if (type === 'commit') commits.push(sha);
    else if (type === 'blob' && !blobs.has(sha)) blobs.set(sha, { sha, size: Number(size), paths: [] });
  });
  // `rev-list` leaves out a blob the base branch already holds. When the pull request puts such content under a
  // NEW name (a script copied into image.svg, a text file copied to .env), the name decides which checks apply,
  // so that blob is read again under that name.
  const missing = [...touched].filter((sha) => !blobs.has(sha));
  if (missing.length) {
    const rows = git(repo, ['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], { input: missing.join('\n') + '\n', encoding: 'utf8' }).split('\n').filter(Boolean);
    for (const row of rows) { const [sha, type, size] = row.split(' '); if (type === 'blob') blobs.set(sha, { sha, size: Number(size), paths: [] }); }
  }
  for (const [sha, list] of pairs) {
    if (!blobs.has(sha)) continue;
    for (const p of list) {
      if (!blobs.get(sha).paths.includes(p)) blobs.get(sha).paths.push(p);
      paths.add(p);
      for (let i = p.indexOf('/'); i !== -1; i = p.indexOf('/', i + 1)) paths.add(p.slice(0, i)); // folder names too
    }
  }
  return { blobs: [...blobs.values()], commits, paths: [...paths] };
}

function blobPaths(repo, base, head) {
  const map = new Map();
  const touched = new Set(); // blobs that one of the pull request's own commits put under a path
  const put = (sha, path) => { if (!map.has(sha)) map.set(sha, []); const l = map.get(sha); if (!l.includes(path)) l.push(path); };
  const logArgs = (mergeFlags) => ['log', '--format=', '--raw', '--no-abbrev', '--no-renames', ...mergeFlags, '-z', head, ...(base && !ZERO.test(base) ? ['--not', base] : [])];
  // A pull request that merges the base branch back in lists, for the merge commit, every file the base branch changed.
  // Those files are already on the base branch under the same name, so they are not the pull request's own content.
  const onBase = new Map();
  if (base && !ZERO.test(base)) {
    for (const row of git(repo, ['ls-tree', '-r', '-z', base], { encoding: 'utf8' }).split('\0').filter(Boolean)) {
      const t = /^\d+ blob ([0-9a-f]+)\t(.*)$/s.exec(row);
      if (t) onBase.set(t[2], t[1]);
    }
  }
  // Ordinary commits are the pull request's own work, always kept. For a merge commit (shown against each parent), the
  // files that the base branch already holds under the same name came in with the merge and are not the pull request's.
  const read = (flags, skipBase) => {
    const raw = git(repo, logArgs(flags), { encoding: 'utf8' }).split('\0').filter((x) => x !== '');
    for (let i = 0; i < raw.length; i++) {
      const m = /^:\d+ \d+ [0-9a-f]+ ([0-9a-f]+) ([A-Z])/.exec(raw[i]);
      if (!m) continue;
      const path = raw[++i];
      if (m[2] !== 'D' && !(skipBase && onBase.get(path) === m[1])) { put(m[1], path); touched.add(m[1]); }
    }
  };
  read(['--no-merges'], false);
  read(['--merges', '-m'], true);
  const tree = git(repo, ['ls-tree', '-r', '-z', head], { encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const row of tree) { const t = /^\d+ blob ([0-9a-f]+)\t(.*)$/s.exec(row); if (t) put(t[1], t[2]); }
  return { map, touched };
}

export const readBlob = (repo, sha) => git(repo, ['cat-file', 'blob', sha]);
export const readCommit = (repo, sha) => git(repo, ['cat-file', 'commit', sha], { encoding: 'utf8' });

/** Paths (at the end) that differ between base and head. */
export function changedPaths(repo, base, head) {
  if (!base || ZERO.test(base)) return gitText(repo, ['ls-tree', '-r', '--name-only', head]).split('\n').filter(Boolean);
  return git(repo, ['diff', '--name-only', '--no-renames', '-z', `${base}...${head}`], { encoding: 'utf8' }).split('\0').filter(Boolean);
}

/** Does `path` at `head` still hold this blob? Tells "in the final files" from "only in an earlier commit". */
export function blobAtHead(repo, head, path) {
  try { return gitText(repo, ['rev-parse', `${head}:${path}`]); } catch { return null; }
}
