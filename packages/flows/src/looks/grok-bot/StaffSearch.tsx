import { useEffect, useMemo, useRef, useState } from 'react';
import { candidates, staffSearchFilters, workRequests } from '../../data/mockData';
import { activeFilterCount, applyFilters, emptyFilters, optionLabel, optionsFor, QUICK_CHIPS } from './filters';
import { t } from './i18n';
import { formatKwd } from './money';
import { go } from './route';
import { OFFER_RATES } from './seed';
import { useStore } from './store';
import { label } from './labels';
import { Banner, PageHead, nameOf } from './ui';

export function StaffSearch({ candidateId }: { candidateId?: string }) {
  const { state, patch, toggleSelect, toggleShortlist, assign } = useStore();
  const { lang, filters } = state;
  const searchRef = useRef<HTMLInputElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const narrow = state.panel || (typeof window !== 'undefined' && window.innerWidth < 900);
  const touch = state.panel || narrow ? 'CoWebsite' : 'Standalone Web';

  const results = useMemo(() => {
    const t0 = performance.now();
    const hits = applyFilters(candidates, filters);
    const ms = performance.now() - t0;
    queueMicrotask(() => patch({ lastSearchMs: ms }));
    (window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ = {
      ...((window as unknown as { __GB_TIMINGS__?: Record<string, number> }).__GB_TIMINGS__ ?? {}),
      searchMs: ms,
    };
    return hits;
  }, [filters, patch]);

  useEffect(() => {
    (window as unknown as { __GB_FOCUS_SEARCH__?: () => void }).__GB_FOCUS_SEARCH__ = () => searchRef.current?.focus();
  }, []);

  const openId = candidateId ?? state.openCandidateId;
  const open = openId ? candidates.find((c) => c.id === openId) : null;
  const requestId = 'R-1042';
  const rates = OFFER_RATES[requestId];

  const setQuery = (query: string) => patch({ filters: { ...filters, query } });

  if (open) {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={nameOf(open.id, lang)} touch={touch} />
        <Banner tone="ok">{t(lang, 'preserve')}</Banner>
        <button
          type="button"
          className="gb-btn"
          onClick={() => {
            patch({ openCandidateId: null });
            go({ name: 'staff', page: 'search' });
          }}
        >
          {t(lang, 'backToResults')}
        </button>
        <article className="gb-card gb-stack">
          <div className="gb-id">{open.id}</div>
          <p>
            {lang === 'ar' ? open.homeAreaAr : open.homeArea} · {open.university} · {open.age}
          </p>
          <p>{open.skills.join(lang === 'ar' ? '، ' : ', ')}</p>
          <p>
            {t(lang, 'idStatus')}: {label(lang, open.idCardStatus)}
          </p>
          <div className="gb-meta">
            <div>
              <span>{t(lang, 'candidateRate')}</span>
              <strong className="gb-money">{formatKwd(rates.candidate, lang)} / {t(lang, 'unitHour')}</strong>
            </div>
            <div>
              <span>{t(lang, 'companyRate')}</span>
              <strong className="gb-money">{formatKwd(rates.company, lang)} / {t(lang, 'unitHour')}</strong>
            </div>
          </div>
          <div className="gb-row">
            <button type="button" className="gb-btn" onClick={() => toggleShortlist(open.id)}>
              {t(lang, 'shortlist')}
            </button>
            <button type="button" className="gb-btn primary" onClick={() => assign(open.id, requestId)}>
              {t(lang, 'assign')} · {workRequests[0].id}
            </button>
          </div>
          {state.demoNote && <Banner tone="ok">{state.demoNote}</Banner>}
        </article>
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={`${t(lang, 'staff')} · ${t(lang, 'search')}`} touch={touch} />
      <div className="gb-search">
        <input
          ref={searchRef}
          data-gb-search="1"
          type="search"
          value={filters.query}
          placeholder={t(lang, 'searchHint')}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="gb-chips">
          {QUICK_CHIPS.map((chip) => (
            <button key={chip.id} type="button" className="gb-chip" onClick={() => patch({ filters: chip.apply(filters) })}>
              {lang === 'ar' ? chip.ar : chip.en}
            </button>
          ))}
          <button type="button" className="gb-chip" onClick={() => patch({ filters: emptyFilters() })}>
            {t(lang, 'clear')}
          </button>
          {narrow && (
            <button type="button" className="gb-btn" onClick={() => setFiltersOpen((v) => !v)}>
              {t(lang, 'allFilters')} ({activeFilterCount(filters)})
            </button>
          )}
        </div>
        <p className="gb-muted">
          {t(lang, 'results')}: {results.length} · {t(lang, 'filters')}: {activeFilterCount(filters)} ·{' '}
          <span className="gb-mono">{state.lastSearchMs.toFixed(1)} ms</span>
        </p>
      </div>

      <div className="gb-layout staff">
        {(!narrow || filtersOpen) && (
          <aside className="gb-card gb-filters">
            <strong>{t(lang, 'allFilters')}</strong>
            {(['Profile', 'Education', 'Current Assignment', 'Certificates'] as const).map((group) => (
              <div key={group} className="gb-group">
                <h3>{label(lang, group)}</h3>
                {staffSearchFilters
                  .filter((f) => f.group === group)
                  .map((f) => (
                    <div key={f.position} className="gb-filter">
                      <label>
                        {f.position}. {lang === 'ar' ? f.labelAr : f.labelEn}
                      </label>
                      {f.control === 'multi-select' && (
                        <div className="gb-opts">
                          {optionsFor(f).map((opt) => {
                            const on = (filters.multi[f.position] ?? []).includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={`gb-chip ${on ? 'is-on' : ''}`}
                                onClick={() => {
                                  const cur = filters.multi[f.position] ?? [];
                                  const next = on ? cur.filter((x) => x !== opt) : [...cur, opt];
                                  patch({ filters: { ...filters, multi: { ...filters.multi, [f.position]: next } } });
                                }}
                              >
                                {optionLabel(f, opt, lang)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {f.control === 'yes-no' && (
                        <div className="gb-row">
                          {(['', 'yes', 'no'] as const).map((yn) => (
                            <button
                              key={yn || 'any'}
                              type="button"
                              className={`gb-chip ${(filters.yesNo[f.position] ?? '') === yn ? 'is-on' : ''}`}
                              onClick={() => patch({ filters: { ...filters, yesNo: { ...filters.yesNo, [f.position]: yn } } })}
                            >
                              {yn === '' ? t(lang, 'any') : yn === 'yes' ? t(lang, 'yes') : t(lang, 'no')}
                            </button>
                          ))}
                        </div>
                      )}
                      {f.control === 'number-range' && (
                        <div className="gb-row">
                          <input
                            placeholder={t(lang, 'min')}
                            value={filters.num[f.position]?.min ?? ''}
                            onChange={(e) =>
                              patch({
                                filters: {
                                  ...filters,
                                  num: { ...filters.num, [f.position]: { min: e.target.value, max: filters.num[f.position]?.max ?? '' } },
                                },
                              })
                            }
                          />
                          <input
                            placeholder={t(lang, 'max')}
                            value={filters.num[f.position]?.max ?? ''}
                            onChange={(e) =>
                              patch({
                                filters: {
                                  ...filters,
                                  num: { ...filters.num, [f.position]: { min: filters.num[f.position]?.min ?? '', max: e.target.value } },
                                },
                              })
                            }
                          />
                        </div>
                      )}
                      {f.control === 'date-range' && (
                        <div className="gb-row">
                          <input
                            type="date"
                            value={filters.dates[f.position]?.from ?? ''}
                            onChange={(e) =>
                              patch({
                                filters: {
                                  ...filters,
                                  dates: {
                                    ...filters.dates,
                                    [f.position]: { from: e.target.value, to: filters.dates[f.position]?.to ?? '' },
                                  },
                                },
                              })
                            }
                          />
                          <input
                            type="date"
                            value={filters.dates[f.position]?.to ?? ''}
                            onChange={(e) =>
                              patch({
                                filters: {
                                  ...filters,
                                  dates: {
                                    ...filters.dates,
                                    [f.position]: { from: filters.dates[f.position]?.from ?? '', to: e.target.value },
                                  },
                                },
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </aside>
        )}

        <section className="gb-result">
          {results.length === 0 && <Banner tone="warn">{t(lang, 'noResults')}</Banner>}
          {results.map((c) => (
            <article key={c.id} className={`gb-person ${state.selectedIds.includes(c.id) ? 'is-on' : ''}`}>
              <span className="gb-avatar">{(lang === 'ar' ? c.nameAr : c.nameEn).slice(0, 1)}</span>
              <div>
                <strong>{lang === 'ar' ? c.nameAr : c.nameEn}</strong>
                <div className="gb-id">{c.id}</div>
                <div className="gb-muted">
                  {lang === 'ar' ? c.homeAreaAr : c.homeArea} · {c.skills.slice(0, 3).join(lang === 'ar' ? '، ' : ', ')}
                </div>
              </div>
              <div className="gb-side gb-row">
                <button type="button" className="gb-chip" onClick={() => toggleSelect(c.id)}>
                  {state.selectedIds.includes(c.id) ? t(lang, 'selected') : t(lang, 'compare')}
                </button>
                <button
                  type="button"
                  className="gb-btn"
                  onClick={() => {
                    patch({
                      openCandidateId: c.id,
                      queueReturn: { hash: window.location.hash, scrollY: window.scrollY },
                    });
                    go({ name: 'staff', page: 'search', candidateId: c.id });
                  }}
                >
                  {t(lang, 'openDetail')}
                </button>
              </div>
            </article>
          ))}
        </section>

        <aside className="gb-card gb-stack">
          <h2>{t(lang, 'shortlist')}</h2>
          {state.shortlist.length === 0 && <p className="gb-muted">{t(lang, 'compare')}</p>}
          <div className={`gb-compare ${state.shortlist.length > 1 ? 'cols' : ''}`}>
            {state.shortlist.map((id) => {
              const c = candidates.find((x) => x.id === id)!;
              return (
                <div key={id} className="gb-group">
                  <strong>{nameOf(id, lang)}</strong>
                  <div className="gb-muted">{c.university}</div>
                  <div>{c.availability.map((a) => label(lang, a)).join(lang === 'ar' ? '، ' : ', ')}</div>
                  <div className="gb-money">{formatKwd(rates.candidate, lang)}</div>
                </div>
              );
            })}
          </div>
          {state.selectedIds.length > 0 && (
            <p className="gb-muted">
              {t(lang, 'selected')}: {state.selectedIds.join(', ')}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
