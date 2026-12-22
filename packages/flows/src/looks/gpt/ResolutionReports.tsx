import { useHub, named, money } from './hub';
import { useSpace } from './space';
import { allocations, amounts, branches, members, csv, display, summary, stateOf } from './period';
import { firm, held, statuses, status, reasonRequired, useScratch } from './ResolutionModel';
import { Btn, Note, I, Chip } from './ui';

export function Reports() {
  const { data, t, ar, role } = useHub();
  const { navigate } = useSpace();
  const [filter, change] = useScratch('sh-next:reports:' + data.epoch + ':' + role, {
    scope: '',
    attention: false,
    q: '',
  });
  const [from, skip] = useScratch('sh-next:reports:page:' + data.epoch + ':' + role, 0);
  const admin = role === 'admin',
    staff = role === 'staff';
  const book = stateOf(data);
  const labels = statuses(t);
  const patch = (p: Partial<typeof filter>) => {
    change({ ...filter, ...p });
    skip(0);
  };
  const rows = allocations.filter(
    (a) =>
      (!filter.scope || filter.scope === a.site.companyId || filter.scope === a.site.id) &&
      (!filter.attention || reasonRequired(data, a)) &&
      [
        a.id,
        a.site.id,
        a.site.companyId,
        firm(a.site.companyId, ar),
        a.site.nameEn,
        a.site.nameAr,
        ...(admin ? [] : [a.personId, a.nameEn, a.nameAr]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(filter.q.toLowerCase().trim()),
  );
  const total = summary(rows, book);
  const missing = rows.length - total.count,
    disputed = rows.filter((a) => held(data, a.id)).length;
  const amount = (n: number) => (n / 1000).toFixed(3);
  function exportView() {
    csv('studenthub-january-demo', [
      [
        'DEMO',
        'Assignment',
        'Store',
        'Company',
        'Status',
        'Hours',
        ...(admin ? [] : ['Pay KWD', 'Labour KWD', 'Fee KWD', 'Client KWD']),
      ],
      ...rows.map((a) => {
        const row = book.cells[a.id],
          s = amounts(a, row);
        return [
          '2027-01',
          a.id,
          a.site.id,
          a.site.companyId,
          status(data, a),
          row ? display(row.early + row.late) : '',
          ...(admin
            ? []
            : row
              ? [amount(s.pay), amount(s.labor), amount(s.fee), amount(s.total)]
              : ['', '', '', '']),
        ];
      }),
    ]);
  }
  const view = (id: string) => navigate((staff ? 'staff/exceptions/' : 'finance/period/') + id);
  const start = from >= rows.length ? 0 : from;
  return (
    <div className="rs-reports">
      <div className="between">
        <div>
          <p className="rs-date">
            {t('January 2027 · Approved and submitted', 'يناير 2027 · المعتمد والمقدم')}
          </p>
          <h1>{t('Period review', 'مراجعة الفترة')}</h1>
        </div>
        <Btn disabled={!rows.length} kind="line" icon="download" onClick={exportView}>
          {t('Export view', 'تصدير العرض')} · {rows.length}
        </Btn>
      </div>
      <section className="rs-totals">
        <div>
          <small>{t('Unique workers', 'العمال دون تكرار')}</small>
          <strong>{new Set(rows.map((a) => a.personId)).size}</strong>
          <small>
            {rows.length} {t('assignments', 'تعيينًا')}
          </small>
        </div>
        <div>
          <small>{t('Hours recorded', 'الساعات المسجلة')}</small>
          <strong>{display(total.seconds)}</strong>
          <small>
            {total.approved} {t('approved rows', 'سطرًا معتمدًا')}
          </small>
        </div>
        {admin ? (
          <>
            <div>
              <small>{t('No time entered', 'دون إدخال ساعات')}</small>
              <strong>{missing}</strong>
            </div>
            <div>
              <small>{t('Open disputes', 'اعتراضات مفتوحة')}</small>
              <strong>{disputed}</strong>
            </div>
          </>
        ) : (
          <>
            <div>
              <small>{t('Estimated worker pay', 'الأجر التقديري')}</small>
              <strong>
                <bdi>{money(total.pay)}</bdi>
              </strong>
            </div>
            <div>
              <small>{t('Client lines incl. fees', 'بنود العميل مع الرسوم')}</small>
              <strong>
                <bdi>{money(total.total)}</bdi>
              </strong>
            </div>
          </>
        )}
      </section>
      <p className="muted">
        {t(
          'Filters update roster estimates. Payments and recognized revenue are excluded.',
          'تتبع الإجماليات عوامل التصفية. هذه تقديرات للسجل ولا تمثل مدفوعات أو إيرادات محققة.',
        )}
      </p>
      <div className="rs-rep-filters">
        <select
          value={filter.scope}
          aria-label={t('Reporting scope', 'نطاق التقرير')}
          onChange={(e) => patch({ scope: e.target.value })}
        >
          <option value="">{t('All companies', 'كل الشركات')}</option>
          {members.map((c) => (
            <optgroup key={c.id} label={firm(c.id, ar)}>
              <option value={c.id}>
                {firm(c.id, ar)} · {c.id}
              </option>
              {branches
                .filter((s) => s.companyId === c.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {named(s, ar)} · {s.id}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <input
          data-search=""
          type="search"
          aria-label={t('Find a record', 'البحث عن سجل')}
          value={filter.q}
          placeholder={t('Assignment or store', 'التعيين أو الفرع')}
          onChange={(e) => patch({ q: e.target.value })}
        />
        <label className="rs-agree">
          <input
            type="checkbox"
            checked={filter.attention}
            onChange={(e) => patch({ attention: e.target.checked })}
          />
          {t('Needs review', 'بحاجة للمراجعة')}
        </label>
      </div>
      {(missing > 0 || disputed > 0) && (
        <Note tone="amber">
          {t('Missing', 'ناقص')} {missing} · {t('Disputed', 'اعتراض')} {disputed} ·{' '}
          {t('Check these lines before close.', 'راجع هذه البنود قبل الإقفال.')}
        </Note>
      )}
      {!rows.length ? (
        <Btn kind="line" onClick={() => patch({ scope: '', q: '', attention: false })}>
          {t('No matches · clear filters', 'لا توجد نتائج · مسح التصفية')}
        </Btn>
      ) : (
        <div className="rs-ledger">
          {rows.slice(start, start + 12).map((a) => {
            const r = book.cells[a.id],
              s = amounts(a, r);
            return (
              <button
                data-item=""
                type="button"
                className="rs-report"
                key={a.id}
                onClick={() => (admin ? navigate('admin/company/' + a.site.id) : view(a.id))}
              >
                <span>
                  <strong>{admin ? a.id : named(a, ar)}</strong>
                  <small>
                    <bdi>{a.id}</bdi> · {named(a.site, ar)}
                  </small>
                </span>
                <span>
                  <Chip tone={reasonRequired(data, a) ? 'amber' : 'green'}>{labels[status(data, a)]}</Chip>
                </span>
                <span>
                  <bdi>{r ? display(r.early + r.late) : '—'}</bdi> {t('h', 'س')}
                </span>
                {!admin && (
                  <span>
                    <strong>
                      <bdi>{r ? money(s.total) : '—'}</bdi>
                    </strong>
                    <small>{t('Client line', 'بند العميل')}</small>
                  </span>
                )}
                <I name="chevron-right" />
              </button>
            );
          })}
          <div className="between">
            <Btn small kind="line" disabled={!start} onClick={() => skip(start - 12)}>
              {t('Previous', 'السابق')}
            </Btn>
            <bdi>
              {start + 1}–{Math.min(start + 12, rows.length)} / {rows.length}
            </bdi>
            <Btn small kind="line" disabled={start + 12 >= rows.length} onClick={() => skip(start + 12)}>
              {t('Next', 'التالي')}
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
