import { useEffect, useMemo, useRef, useState } from 'react';
import { candidates } from '../../data/mockData';
import { t } from './i18n';
import { go, roleHome } from './route';
import { LOOP_CASE_ID } from './seed';
import { useStore } from './store';
import type { Role } from './types';

interface Cmd {
  id: string;
  label: string;
  run: () => void;
}

export function CommandPalette() {
  const { state, patch, reset } = useStore();
  const { lang } = state;
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Cmd[]>(() => {
    const roles: Role[] = ['worker', 'employer', 'staff', 'admin', 'finance'];
    const list: Cmd[] = [
      { id: 'discover', label: t(lang, 'discover'), run: () => go({ name: 'discover' }) },
      { id: 'search', label: t(lang, 'staff') + ' · ' + t(lang, 'search'), run: () => go({ name: 'staff', page: 'search' }) },
      { id: 'case', label: `${t(lang, 'reopenCase')} ${LOOP_CASE_ID}`, run: () => go({ name: 'case', caseId: LOOP_CASE_ID }) },
      { id: 'expired', label: t(lang, 'expiredLink'), run: () => go({ name: 'invite', inviteId: 'INV-W-007' }) },
      { id: 'theme', label: state.theme === 'light' ? t(lang, 'dark') : t(lang, 'light'), run: () => patch({ theme: state.theme === 'light' ? 'dark' : 'light' }) },
      { id: 'lang', label: lang === 'en' ? t(lang, 'arabic') : t(lang, 'english'), run: () => patch({ lang: lang === 'en' ? 'ar' : 'en' }) },
      { id: 'panel', label: t(lang, 'panel'), run: () => patch({ panel: !state.panel }) },
      { id: 'brick', label: t(lang, 'brick'), run: () => patch({ brickOpen: !state.brickOpen }) },
      { id: 'reset', label: t(lang, 'reset'), run: () => reset() },
    ];
    for (const role of roles) {
      list.push({
        id: `role-${role}`,
        label: `${t(lang, role)}`,
        run: () => {
          patch({ role });
          go(roleHome(role));
        },
      });
    }
    for (const c of candidates) {
      list.push({
        id: c.id,
        label: `${c.id} · ${lang === 'ar' ? c.nameAr : c.nameEn}`,
        run: () => {
          patch({ role: 'staff', openCandidateId: c.id });
          go({ name: 'staff', page: 'search', candidateId: c.id });
        },
      });
    }
    return list;
  }, [lang, patch, reset, state.brickOpen, state.panel, state.theme]);

  const filtered = useMemo(() => {
    const t0 = performance.now();
    const needle = q.trim().toLowerCase();
    const hits = !needle ? commands.slice(0, 12) : commands.filter((c) => c.label.toLowerCase().includes(needle) || c.id.toLowerCase().includes(needle)).slice(0, 12);
    const ms = performance.now() - t0;
    queueMicrotask(() => patch({ lastPaletteMs: ms }));
    (window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ = {
      ...((window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ ?? {}),
      paletteMs: ms,
    };
    return hits;
  }, [commands, q, patch]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setHi(0);
  }, [q]);

  const run = (cmd: Cmd) => {
    cmd.run();
    patch({ paletteOpen: false });
  };

  return (
    <div className="gb-palette" role="dialog" aria-modal="true" onClick={() => patch({ paletteOpen: false })}>
      <div className="box" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(lang, 'commandPlaceholder')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') patch({ paletteOpen: false });
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHi((n) => Math.min(filtered.length - 1, n + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((n) => Math.max(0, n - 1));
            }
            if (e.key === 'Enter' && filtered[hi]) run(filtered[hi]);
          }}
        />
        <ul>
          {filtered.length === 0 && <li className="gb-muted">{t(lang, 'noCommands')}</li>}
          {filtered.map((cmd, i) => (
            <li key={cmd.id}>
              <button type="button" className={i === hi ? 'is-on' : ''} onClick={() => run(cmd)}>
                {cmd.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
