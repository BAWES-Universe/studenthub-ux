import { useMemo, useState, useEffect, useRef } from 'react';
import { staffSearchFilters, type Candidate, type StaffSearchFilter } from '../../data/mockData';
import { filterPeople, normalize, optionLabel, validBounds, values, type Facets } from './filters';

type T = (en: string, ar: string) => string;
type Field = StaffSearchFilter;
const groups = [...new Set(staffSearchFilters.map((f) => f.group))];
const groupAr: Record<Field['group'], string> = {
  Profile: 'الملف الشخصي',
  Education: 'التعليم',
  'Current Assignment': 'التعيين الحالي',
  Certificates: 'الشهادات',
};

export const activeFacets = (facets: Facets) =>
  staffSearchFilters.filter((f) => facets[f.position]?.some(Boolean));
export function facetTitle(field: Field, t: T) {
  if (field.position === 4) return t('Created date', field.labelAr);
  if (field.position === 5) return t('Updated date', field.labelAr);
  return t(field.labelEn, field.labelAr);
}
export function facetSummary(field: Field, choice: string[], ar: boolean) {
  if (field.control.endsWith('range')) return [choice[0] || '…', choice[1] || '…'].join(' – ');
  return choice.map((item) => optionLabel(item, ar)).join(ar ? '، ' : ', ');
}

function FacetOptions({
  field,
  choice,
  pool,
  all,
  change,
  t,
  ar,
}: {
  field: Field;
  choice: string[];
  pool: Candidate[];
  all: Candidate[];
  change: (values: string[]) => void;
  t: T;
  ar: boolean;
}) {
  const [term, setTerm] = useState('');
  const range = field.control.endsWith('range');
  const title = facetTitle(field, t);
  const options = useMemo(() => {
    if (range) return [];
    const counts = new Map<string, number>();
    for (const person of pool) {
      for (const value of new Set(values(person, field))) counts.set(value, (counts.get(value) || 0) + 1);
    }
    const available = new Set([...choice, ...all.flatMap((person) => values(person, field))]);
    return [...available]
      .map((value) => ({ value, label: optionLabel(value, ar), count: counts.get(value) || 0 }))
      .sort((a, b) => a.label.localeCompare(b.label, ar ? 'ar' : 'en', { numeric: true }));
  }, [pool, all, field, ar, range, choice]);
  if (range) {
    const type = field.control === 'number-range' ? 'number' : 'date';
    return (
      <div className="pg-bounds">
        {[t('From', 'من'), t('To', 'إلى')].map((bound, index) => (
          <label key={bound}>
            {bound}
            <input
              type={type}
              min={type === 'number' ? 0 : undefined}
              dir="ltr"
              value={choice[index] || ''}
              aria-label={title + ' · ' + bound}
              onChange={(event) => {
                const next = [choice[0] || '', choice[1] || ''];
                next[index] = event.target.value;
                change(next);
              }}
            />
          </label>
        ))}
        {!validBounds(field, choice) && (
          <p role="alert">
            {type === 'number'
              ? t('Use whole ages, from youngest to oldest.', 'استخدم أعمارًا صحيحة من الأصغر إلى الأكبر.')
              : t('The end must be at least the start.', 'يجب أن تكون النهاية مساوية للبداية أو بعدها.')}
          </p>
        )}
      </div>
    );
  }
  const shown = options.filter((option) =>
    normalize(option.label + ' ' + optionLabel(option.value, !ar)).includes(normalize(term)),
  );
  return (
    <>
      {field.searchable && (
        <input
          className="pg-option-search"
          type="search"
          aria-label={t('Search options', 'ابحث في الخيارات')}
          placeholder={t('Search options', 'ابحث في الخيارات')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      )}
      <div className="pg-options">
        {!shown.length ? (
          <p>{t('No matching options', 'لا توجد خيارات مطابقة')}</p>
        ) : (
          shown.map(({ value, label, count }) => {
            const active = choice.includes(value);
            return (
              <button
                type="button"
                key={value}
                aria-pressed={active}
                data-value={value}
                onClick={() =>
                  change(
                    active
                      ? choice.filter((x) => x !== value)
                      : field.control === 'yes-no'
                        ? [value]
                        : [...choice, value],
                  )
                }
              >
                <span aria-hidden="true">{active ? '✓' : ''}</span>
                <bdi>{label}</bdi>
                <bdi>{count}</bdi>
              </button>
            );
          })
        )}
      </div>
    </>
  );
}

export function FiltersBody({
  people,
  all,
  seed,
  initial,
  t,
  ar,
  apply,
}: {
  people: Candidate[];
  all: Candidate[];
  seed: Facets;
  initial?: number;
  t: T;
  ar: boolean;
  apply: (selection: Facets) => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!initial) return;
    const first = scroll.current?.querySelector<HTMLElement>('[data-filter="' + initial + '"]');
    first?.focus();
    first?.scrollIntoView({ block: 'start' });
  }, [initial]);
  const [selection, setSelection] = useState<Facets>(seed);
  const [open, setOpen] = useState<number | undefined>(initial);
  const [term, setTerm] = useState('');
  const active = activeFacets(selection);
  const invalid = active.find((f) => f.control.endsWith('range') && !validBounds(f, selection[f.position]!));
  const matches = filterPeople(people, selection).length;
  const visible = staffSearchFilters.filter((f) =>
    normalize([f.labelEn, f.labelAr, facetTitle(f, t), f.group, groupAr[f.group]].join(' ')).includes(
      normalize(term),
    ),
  );
  const sample = useMemo(
    () => (open ? filterPeople(people, { ...selection, [open]: undefined }) : []),
    [open, people, selection],
  );
  return (
    <div className="pg-facets">
      <div className="pg-facet-tools">
        <input
          type="search"
          placeholder={t('Find a filter', 'ابحث عن عامل تصفية')}
          aria-label={t('Find a filter', 'ابحث عن عامل تصفية')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            setSelection({});
            setTerm('');
          }}
        >
          {t('Clear all', 'مسح الكل')}
        </button>
      </div>
      <div className="pg-facet-body" ref={scroll}>
        {!visible.length && <p>{t('No matching filters', 'لا توجد عوامل مطابقة')}</p>}
        {groups.map((group) => {
          const fields = visible.filter((f) => f.group === group);
          if (!fields.length) return null;
          return (
            <section key={group}>
              <h3>
                {t(group, groupAr[group])}
                <bdi>{fields.length}</bdi>
              </h3>
              {fields.map((field) => {
                const id = field.position,
                  choice = selection[id] || [],
                  current = id === open;
                return (
                  <div className="pg-facet" key={id}>
                    <button
                      type="button"
                      aria-expanded={current}
                      aria-label={facetTitle(field, t)}
                      data-filter={id}
                      onClick={(e) => {
                        setOpen(current ? undefined : id);
                        const trigger = e.currentTarget;
                        if (!current) requestAnimationFrame(() => trigger.scrollIntoView({ block: 'start' }));
                      }}
                    >
                      <span>{facetTitle(field, t)}</span>
                      {choice.some(Boolean) && <bdi>{facetSummary(field, choice, ar)}</bdi>}
                      <span aria-hidden="true">{current ? '−' : '+'}</span>
                    </button>
                    {current && (
                      <FacetOptions
                        field={field}
                        pool={sample}
                        all={all}
                        choice={choice}
                        change={(v) => setSelection({ ...selection, [id]: v })}
                        t={t}
                        ar={ar}
                      />
                    )}
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
      <div className="pg-facet-foot">
        {invalid ? (
          <button
            type="button"
            onClick={() => {
              setOpen(invalid.position);
              setTerm('');
              requestAnimationFrame(() =>
                scroll.current
                  ?.querySelector<HTMLElement>('[data-filter="' + invalid.position + '"]')
                  ?.scrollIntoView({ block: 'start' }),
              );
            }}
          >
            {t('Check', 'راجع')} {facetTitle(invalid, t)}
          </button>
        ) : (
          <span>
            {t('Active', 'المفعّلة')} · {active.length}
          </span>
        )}
        <button
          type="button"
          disabled={!!invalid}
          onClick={() => apply(Object.fromEntries(active.map((f) => [f.position, selection[f.position]])))}
        >
          {t('Show results', 'عرض النتائج')} <bdi aria-live="polite"> · {matches}</bdi>
        </button>
      </div>
    </div>
  );
}
