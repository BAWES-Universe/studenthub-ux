import { useState, type KeyboardEvent } from 'react';
import { useHub, money, named, when } from './hub';
import { Avatar, Btn, Chip, Field, I, KeyValue, Modal, Note, Page } from './ui';
import {
  bills,
  canPrepare,
  holdText,
  parseKwd,
  payLines,
  sourceLabel,
  unitName,
  type Bill,
  type Line,
  type Translate,
} from './FinanceBook';
import { Excel, PayDetail } from './FinanceInput';
import { allocations, stateOf, summary } from './period';
import { hoursEntries } from '../../data/mockData';
import { held } from './ResolutionModel';
import './finance.css';
export type { FinanceState } from './FinanceBook';

const sum = (lines: Line[]) => lines.reduce((n, line) => n + line.total, 0);

function Metric({
  label,
  total,
  items,
}: {
  label: string;
  total: number;
  items: { name: string; count: number; tone: string }[];
}) {
  return (
    <div className="mf-metric">
      <div>
        <div className="muted small">{label}</div>
        <bdi className="mf-figure">{money(total)}</bdi>
      </div>
      <div className="mf-rail">
        <div className="mf-track" aria-hidden="true">
          {items.flatMap(({ count, tone }) =>
            Array.from({ length: count }, (_, i) => <span key={tone + i} className={tone} />),
          )}
        </div>
        <div className="row">
          {items.map((item) => (
            <span key={item.name} className="mf-summary">
              <i className={item.tone} />
              {item.name} <bdi>{item.count}</bdi>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Search({ query, change }: { query: string; change: (s: string) => void }) {
  const { t } = useHub();
  const label = t('Name, company or reference', 'الاسم أو الشركة أو المرجع');
  return (
    <label className="mf-search">
      <I name="search" size={16} />
      <input
        type="search"
        data-search=""
        aria-label={label}
        value={query}
        placeholder={label}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
function Filters({
  names,
  current,
  change,
}: {
  names: string[];
  current: number;
  change: (n: number) => void;
}) {
  return (
    <div className="mf-options">
      {names.map((name, i) => (
        <button key={name} aria-pressed={current === i} onClick={() => change(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}
function matches(s: string, ...fields: string[]) {
  const norm = (value: string) =>
    value
      .toLowerCase()
      .replace(/[٠-٩]/g, (n) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(n)))
      .replace(/[\s\-ـ\u064b-\u065f]/gu, '')
      .replace(/[إأآ]/gu, 'ا');
  return fields.some((field) => norm(field).includes(norm(s)));
}
function moveBetweenLines(event: KeyboardEvent<HTMLDivElement>) {
  const { target, key } = event;
  if (
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey ||
    !(target instanceof HTMLButtonElement) ||
    !target.hasAttribute('data-item')
  )
    return;
  if (key === ' ') {
    const checkbox = target.parentElement?.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (checkbox) {
      event.preventDefault();
      checkbox.click();
    }
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
  const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-item]'));
  const step = key === 'ArrowDown' ? 1 : -1;
  const index = key === 'Home' ? 0 : key === 'End' ? rows.length - 1 : rows.indexOf(target) + step;
  event.preventDefault();
  rows[index]?.focus();
}
function Missing() {
  const { close, t } = useHub();
  return (
    <Modal title={t('Line unavailable', 'البند غير متاح')} close={close}>
      <Note>{t('Return to the queue and check the reference.', 'ارجع إلى القائمة وتحقق من المرجع.')}</Note>
    </Modal>
  );
}

function ExportReview({ lines, close, done }: { lines: Line[]; close: () => void; done: () => void }) {
  const { save, t, ar } = useHub();
  function prepare() {
    if (!lines.length || !lines.every(canPrepare)) return;
    const ids = lines.map((l) => l.id).join(' · ');
    if (
      save(
        ['Export prepared · ' + ids, 'تم تجهيز التصدير · ' + ids],
        (d) => {
          for (const line of lines) {
            const p = d.placements.find((x) => x.id === line.id);
            if (p) p.exportReady = true;
            else ((d.finance ??= {}).prepared ??= []).push(line.id);
          }
        },
        lines.find((l) => l.placement)?.id ?? lines[0].id,
      )
    )
      done();
  }
  return (
    <Modal
      title={t('Review payroll export', 'مراجعة تصدير الرواتب')}
      close={close}
      footer={
        <Btn icon="file-check" onClick={prepare} disabled={!lines.length}>
          {t('Prepare export', 'تجهيز التصدير')}
        </Btn>
      }
    >
      <div className="mf-detail tight">
        <Note tone="amber">
          {t(
            'This locks the selected inputs and prepares a local preview. No bank file is transmitted and no money moves.',
            'سيتم تثبيت البنود المحددة وتجهيز معاينة محلية فقط. لن يُرسل ملف إلى البنك ولن تُحوّل أي مبالغ.',
          )}
        </Note>
        {lines.map((l) => (
          <div key={l.id} className="between mf-proof">
            <div>
              <strong>{named(l.who, ar)}</strong>
              <div className="muted small">
                <bdi>{l.id}</bdi> · {sourceLabel(l.source, t)}
              </div>
            </div>
            <bdi>{money(l.total)}</bdi>
          </div>
        ))}
        <div className="between mf-total">
          <strong>{t('Worker total', 'إجمالي مستحقات العاملين')}</strong>
          <bdi>{money(sum(lines))}</bdi>
        </div>
      </div>
    </Modal>
  );
}

function PayQueue() {
  const { t, ar, go, open, detail, screen, data } = useHub();
  const exporting = screen === 'export';
  const [query, change] = useState('');
  const [filter, setFilter] = useState(0);
  const [importing, showImport] = useState(false);
  const [confirm, review] = useState(false);
  const [picked, pick] = useState<string[]>([]);
  const lines = payLines(data);
  const ready = lines.filter(canPrepare),
    held = lines.filter((l) => l.hold),
    prepared = lines.filter((l) => l.prepared);
  const shown = [lines, ready, held, prepared][filter].filter((l) =>
    matches(
      query,
      l.id,
      l.who.nameEn,
      l.who.nameAr,
      l.org.nameEn,
      l.org.nameAr,
      l.placement?.requestId ?? '',
    ),
  );
  const eligible = shown.filter(canPrepare);
  const selected = ready.filter((l) => picked.includes(l.id));
  const shownSelected = eligible.filter((l) => picked.includes(l.id));
  const active = lines.find((line) => line.id === detail);
  const next = active
    ? shown.slice(shown.indexOf(active) + 1).find((line) => canPrepare(line) || line.hold === 'suggestion')
    : undefined;
  const action = exporting ? (
    <Btn icon="file-check" disabled={!selected.length} onClick={() => review(true)}>
      {t('Review export', 'مراجعة التصدير')} · {selected.length}
    </Btn>
  ) : (
    <>
      <Btn icon="file-spreadsheet" kind="line" disabled={!ready.length} onClick={() => showImport(true)}>
        {t('Import Excel', 'استيراد Excel')}
      </Btn>
      <Btn icon="arrow-right" onClick={() => go('export')}>
        {t('Payroll export', 'تصدير الرواتب')}
      </Btn>
    </>
  );
  function toggle(id: string) {
    pick((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  }
  function toggleAll() {
    const keys = eligible.map((l) => l.id);
    pick((old) =>
      shownSelected.length === keys.length
        ? old.filter((x) => !keys.includes(x))
        : [...new Set([...old, ...keys])],
    );
  }
  return (
    <Page
      title={exporting ? t('Payroll export', 'تصدير الرواتب') : t('Salary review', 'مراجعة الرواتب')}
      hint={
        exporting
          ? t(
              'Prepare a review copy. Sending payments is separate.',
              'جهّز نسخة للمراجعة فقط. إرسال الحوالات خطوة مستقلة.',
            )
          : t(
              'Review hours, terms and adjustments before export.',
              'راجع الساعات وشروط الأجر والتعديلات قبل التصدير.',
            )
      }
      actions={action}
    >
      <div className="stack mf">
        <Metric
          label={
            exporting ? t('Selected for preparation', 'محدد للتجهيز') : t('Ready for export', 'جاهز للتصدير')
          }
          total={sum(exporting ? selected : ready)}
          items={[
            { name: t('Ready', 'جاهز'), count: ready.length, tone: 'mf-blue' },
            { name: t('Held', 'موقوف'), count: held.length, tone: 'mf-gold' },
            { name: t('Prepared', 'مجهز'), count: prepared.length, tone: 'mf-green' },
          ]}
        />
        <div className="mf-grid" onKeyDown={moveBetweenLines}>
          <div className="mf-toolbar">
            <Filters
              names={[t('All', 'الكل'), t('Ready', 'جاهز'), t('Held', 'موقوف'), t('Prepared', 'مجهز')]}
              current={filter}
              change={setFilter}
            />
            <span className="small muted mf-keys">
              {exporting
                ? t('↑ ↓ Move · Space selects', 'للتنقل ↑ ↓ · مسافة للتحديد')
                : t('↑ ↓ Move · Enter to review', 'للتنقل ↑ ↓ · للمراجعة Enter')}
            </span>
            <Search query={query} change={change} />
          </div>
          {exporting && (
            <div className="between mf-select">
              <label>
                <input
                  type="checkbox"
                  checked={!!eligible.length && shownSelected.length === eligible.length}
                  disabled={!eligible.length}
                  onChange={toggleAll}
                />
                {t('Select visible ready lines', 'تحديد البنود الجاهزة الظاهرة')} · {eligible.length}
              </label>
              {selected.length > 0 && (
                <Btn small kind="quiet" onClick={() => pick([])}>
                  {t('Clear selection', 'مسح التحديد')} · {selected.length}
                </Btn>
              )}
            </div>
          )}
          <div className={'mf-columns mf-head' + (exporting ? ' mf-indent' : '')} aria-hidden="true">
            <span>{t('Worker', 'العامل')}</span>
            <span>{t('Source', 'المصدر')}</span>
            <span>{t('Adjustment', 'التعديل')}</span>
            <span>{t('Total', 'المستحق')}</span>
            <span>{t('Status', 'الحالة')}</span>
            <span />
          </div>
          {shown.map((l) => (
            <div className={'mf-row' + (l.id === data.current ? ' mf-current' : '')} key={l.id}>
              {exporting && (
                <input
                  aria-label={t('Select ', 'تحديد ') + named(l.who, ar)}
                  type="checkbox"
                  checked={selected.includes(l)}
                  disabled={!canPrepare(l)}
                  onChange={() => toggle(l.id)}
                />
              )}
              <button type="button" data-item={l.id} className="mf-columns" onClick={() => open(l.id)}>
                <span className="mf-identity">
                  <Avatar candidate={l.who} size={34} />
                  <span>
                    <strong>{named(l.who, ar)}</strong>
                    <small>
                      <bdi>{l.id}</bdi> · {named(l.org, ar)}
                    </small>
                  </span>
                </span>
                <span className="mf-basis">
                  <span>{unitName(l.unit, t)}</span>
                  <small>
                    <bdi>
                      {l.unit === 'hour' && l.hours + ' × '}
                      {money(l.rate)}
                    </bdi>
                  </small>
                </span>
                <span className="mf-delta">
                  {l.adjustment !== 0 ? (
                    <bdi>
                      {l.adjustment > 0 ? '+' : ''}
                      {money(l.adjustment)}
                    </bdi>
                  ) : (
                    '—'
                  )}
                </span>
                <span className="mf-pay">
                  <bdi>{money(l.total)}</bdi>
                  {l.source && <small>{sourceLabel(l.source, t)}</small>}
                </span>
                <span className="mf-state">
                  <Chip tone={l.prepared ? 'green' : l.hold ? 'amber' : 'blue'}>
                    {l.prepared ? t('Prepared', 'مجهز') : l.hold ? holdText(l.hold, t) : t('Ready', 'جاهز')}
                  </Chip>
                </span>
                <I name="chevron-right" size={14} />
              </button>
            </div>
          ))}
          {!shown.length && (
            <div className="mf-none">
              <span>{t('No matching lines', 'لا توجد بنود مطابقة')}</span>
              <Btn
                small
                kind="line"
                onClick={() => {
                  change('');
                  setFilter(0);
                }}
              >
                {t('Reset', 'إعادة الضبط')}
              </Btn>
            </div>
          )}
          <div className="between mf-footer muted small">
            <span>
              {shown.length} {t('lines', 'بنود')} · {t('Held amounts excluded', 'المبالغ الموقوفة مستبعدة')}
            </span>
            <span className="mf-key">
              {t('J / K to move · Enter to review', 'للتنقل J / K · للمراجعة Enter')}
            </span>
          </div>
        </div>
        {exporting && !!prepared.length && (
          <Note tone="green">
            {t('Prepared for review only. No transfers sent.', 'تم التجهيز للمراجعة فقط. لم تُرسل أي حوالة.')}{' '}
            · <bdi>{money(sum(prepared))}</bdi>
          </Note>
        )}
        {importing && <Excel lines={lines} close={() => showImport(false)} />}
        {confirm && (
          <ExportReview
            lines={selected}
            close={() => review(false)}
            done={() => {
              pick([]);
              review(false);
            }}
          />
        )}
        {active ? <PayDetail key={active.id} line={active} next={next} /> : detail && <Missing />}
      </div>
    </Page>
  );
}

function stageName(stage: Bill['stage'], t: Translate) {
  return {
    draft: t('Draft', 'مسوّدة'),
    issued: t('Issued', 'صادرة'),
    overdue: t('Overdue', 'متأخرة'),
    paid: t('Paid', 'مدفوعة'),
    reconciled: t('Reconciled', 'تمت المطابقة'),
  }[stage];
}
function BillStatus({ bill }: { bill: Bill }) {
  const { t } = useHub();
  return (
    <Chip
      tone={
        bill.stage === 'reconciled' || bill.stage === 'paid'
          ? 'green'
          : bill.stage === 'overdue'
            ? 'red'
            : bill.stage === 'issued'
              ? 'blue'
              : 'gray'
      }
    >
      {stageName(bill.stage, t)}
    </Chip>
  );
}
function Statement({ bill }: { bill: Bill }) {
  const { t, ar, save, close, go, next } = useHub();
  const [raw, setRaw] = useState('');
  const [reviewed, review] = useState(false);
  const p = bill.placement;
  const draft = bill.stage === 'draft';
  const paid = bill.stage === 'reconciled' || bill.stage === 'paid';
  const matched = parseKwd(raw) === bill.amount;
  const blocked = draft && p?.stage !== 'approved';
  const sourced = bill.lines.reduce((n, l) => n + l.amount, 0) === bill.amount && bill.amount > 0;
  function commit() {
    if (!sourced || paid || blocked || !reviewed || (!draft && !matched)) return;
    if (
      save(
        draft ? ['Invoice issued', 'صدرت الفاتورة'] : ['Invoice reconciled', 'تمت مطابقة الفاتورة'],
        (d) => {
          const placement = d.placements.find((item) => item.id === bill.id);
          if (placement) placement.invoice = draft ? 'issued' : 'reconciled';
          else ((d.finance ??= {}).matched ??= []).push(bill.id);
        },
        bill.id,
      )
    ) {
      review(false);
      setRaw('');
    }
  }
  return (
    <Modal
      title={t('Client invoice', 'فاتورة العميل')}
      close={close}
      footer={
        paid || blocked ? (
          <Btn onClick={close} kind="line">
            {t('Done', 'تم')}
          </Btn>
        ) : (
          <Btn icon="check" onClick={commit} disabled={!sourced || !reviewed || (!draft && !matched)}>
            {draft ? t('Issue invoice', 'إصدار الفاتورة') : t('Reconcile invoice', 'مطابقة الفاتورة')}
          </Btn>
        )
      }
    >
      <div className="tight mf-detail">
        <div className="between">
          <strong>{named(bill.org, ar)}</strong>
          <BillStatus bill={bill} />
        </div>
        <KeyValue
          label={p ? t('Assignment', 'التعيين') : t('Invoice', 'الفاتورة')}
          value={<bdi>{bill.id}</bdi>}
        />
        {bill.issuedAt && <KeyValue label={t('Issued', 'الإصدار')} value={when(bill.issuedAt, ar)} />}
        {bill.dueAt && <KeyValue label={t('Due', 'الاستحقاق')} value={when(bill.dueAt, ar)} />}
        {p && p.firstHours > 0 && p.firstHours !== p.hours && (
          <Note>
            {t('Corrected hours', 'الساعات المصحّحة')} ·{' '}
            <bdi>
              {p.firstHours} → {p.hours}
            </bdi>
          </Note>
        )}
        {next &&
          bill.issuedAt &&
          bill.lines.some((row) =>
            row.sourceIds.some((id) => hoursEntries.some((h) => h.id === id && h.date > bill.issuedAt!)),
          ) && (
            <Note tone="amber">
              {t(
                'Source mismatch in the sample. A linked shift follows issue and another line lacks an approved log. Matching the receipt only reconciles the issued amount. The time records still need review.',
                'تعارض في بيانات المثال. وردية لاحقة للإصدار وبند دون سجل معتمد. مطابقة الإيصال تخص المبلغ فقط وتبقى الساعات للمراجعة.',
              )}
            </Note>
          )}
        {bill.lines.map((row) => (
          <section key={row.sourceIds.join(' ')} className="mf-calculation tight">
            {row.sourceIds.includes('FEE') && (
              <strong>{t('Proposed transfer fee', 'رسم التحويل المقترح')}</strong>
            )}
            {row.who && <strong>{named(row.who, ar)}</strong>}
            <span className="muted small">
              <bdi>{row.sourceIds.join(' · ')}</bdi>
            </span>
            <div className="between">
              <bdi>
                {row.quantity} × {money(row.price)}
              </bdi>
              <strong>
                <bdi>{money(row.amount)}</bdi>
              </strong>
            </div>
          </section>
        ))}
        <div className="mf-total between">
          <span>{t('Client total', 'إجمالي الفاتورة')}</span>
          <bdi>{money(bill.amount)}</bdi>
        </div>
        {p && (
          <div className="mf-proof between">
            <div>
              <strong>{t('Worker pay', 'أجر العامل')}</strong>
              <div className="muted small">
                {p.exportReady ? t('Export prepared only', 'جهز التصدير فقط') : t('Not exported', 'لم يُصدّر')}
              </div>
            </div>
            <Btn small kind="line" onClick={() => go('salary', p.id)}>
              {t('Review pay', 'مراجعة الأجر')}
            </Btn>
          </div>
        )}
        {!sourced && (
          <Note tone="red">{t('Invoice lines do not balance.', 'مجموع البنود لا يطابق الفاتورة.')}</Note>
        )}
        {blocked ? (
          <Note tone="amber">
            {t(
              'Awaiting employer approval. This draft updates with the correction.',
              'بانتظار اعتماد صاحب العمل. تتحدّث المسوّدة مع تصحيح الساعات.',
            )}
          </Note>
        ) : paid ? (
          <Note tone="green">
            {t(
              'Client balance settled. Worker pay remains separate.',
              'تمت تسوية رصيد العميل. أجر العامل مستقل.',
            )}
          </Note>
        ) : (
          <>
            {!draft && (
              <Field label={t('Amount on the statement (KWD)', 'المبلغ في كشف الحساب (KWD)')}>
                <input
                  name="statement"
                  dir="ltr"
                  inputMode="decimal"
                  autoComplete="off"
                  value={raw}
                  onChange={(e) => {
                    setRaw(e.target.value);
                    review(false);
                  }}
                />
              </Field>
            )}
            {!draft && raw && !matched && (
              <div role="alert" className="mf-error">
                {t('Enter the exact invoice amount to reconcile.', 'أدخل مبلغ الفاتورة بالكامل للمطابقة.')}
              </div>
            )}
            <label className="mf-check">
              <input
                type="checkbox"
                checked={reviewed}
                disabled={!draft && !matched}
                onChange={(e) => review(e.target.checked)}
              />
              {draft
                ? t('I checked the source lines and client total.', 'راجعت البنود وإجمالي الفاتورة.')
                : t('I matched this receipt to the invoice.', 'طابقت الإيصال مع الفاتورة.')}
            </label>
          </>
        )}
      </div>
    </Modal>
  );
}
function Billing() {
  const { t, ar, data, open, detail } = useHub();
  const [query, change] = useState('');
  const [filter, setFilter] = useState(0);
  const all = bills(data);
  const due = all.filter((b) => b.stage === 'issued' || b.stage === 'overdue');
  const drafts = all.filter((b) => b.stage === 'draft');
  const done = all.filter((b) => b.stage === 'reconciled' || b.stage === 'paid');
  const shown = [all, drafts, due, done][filter].filter((b) =>
    matches(
      query,
      b.org.nameEn,
      b.org.nameAr,
      b.id,
      ...b.lines.flatMap((l) => [...l.sourceIds, l.who?.nameEn ?? '', l.who?.nameAr ?? '']),
    ),
  );
  const current = all.find((b) => b.id === detail);
  return (
    <Page
      title={t('Client invoices', 'فواتير العملاء')}
      hint={t(
        'Follow billable work through issue and reconciliation.',
        'تابع الأعمال القابلة للفوترة حتى الإصدار والمطابقة.',
      )}
    >
      <div className="stack mf">
        <Metric
          label={t('Outstanding', 'الرصيد المستحق')}
          total={due.reduce((n, b) => n + b.amount, 0)}
          items={[
            { name: t('Draft', 'مسوّدة'), count: drafts.length, tone: 'mf-gold' },
            { name: t('Outstanding', 'مستحقة'), count: due.length, tone: 'mf-blue' },
            { name: t('Settled', 'مسددة'), count: done.length, tone: 'mf-green' },
          ]}
        />
        <div className="mf-grid" onKeyDown={moveBetweenLines}>
          <div className="mf-toolbar">
            <Filters
              names={[
                t('All', 'الكل'),
                t('Drafts', 'المسوّدات'),
                t('Open', 'المستحقة'),
                t('Settled', 'المسدّدة'),
              ]}
              current={filter}
              change={setFilter}
            />
            <Search query={query} change={change} />
          </div>
          {shown.map((b) => (
            <button
              type="button"
              data-item={b.id}
              key={b.id}
              className={'mf-invoice' + (b.id === data.current ? ' mf-current' : '')}
              onClick={() => open(b.id)}
            >
              <span>
                <strong>{named(b.org, ar)}</strong>
                <small>
                  <bdi>{b.id}</bdi> ·{' '}
                  {b.dueAt
                    ? t('Due ', 'الاستحقاق ') + when(b.dueAt, ar)
                    : b.lines[0].who && named(b.lines[0].who, ar)}
                </small>
              </span>
              <span>
                {b.placement
                  ? b.placement.exportReady
                    ? t('Payroll prepared', 'تم تجهيز الرواتب')
                    : t('Payroll pending', 'الرواتب معلّقة')
                  : b.lines.length + ' ' + t('items', 'بند')}
              </span>
              <bdi className="mf-pay">{money(b.amount)}</bdi>
              <BillStatus bill={b} />
              <I name="chevron-right" size={15} />
            </button>
          ))}
          {!shown.length && (
            <div className="mf-none">
              <span>{t('No matching invoices', 'لا توجد فواتير مطابقة')}</span>
              <Btn
                small
                kind="line"
                onClick={() => {
                  change('');
                  setFilter(0);
                }}
              >
                {t('Reset', 'إعادة الضبط')}
              </Btn>
            </div>
          )}
        </div>
        {current ? <Statement key={current.id} bill={current} /> : detail && <Missing />}
      </div>
    </Page>
  );
}
export default function Finance() {
  const { screen, next, t, go, data } = useHub();
  const book = stateOf(data);
  return (
    <>
      {next && (
        <div className="nx-period-switch">
          <div className="between">
            <strong>{t('January 2027 · allocated roster', 'يناير 2027 · التعيينات')}</strong>
            <Btn kind="line" small onClick={() => go('period')}>
              {t('Review roster', 'مراجعة الدوام')}
            </Btn>
          </div>
          {Object.keys(book.cells).length > 0 && (
            <div className="row">
              {Array.from(new Set(allocations.map((a) => a.site.companyId))).map((co) => {
                const lines = allocations.filter((a) => a.site.companyId === co),
                  bill = book.bills[co],
                  totals = summary(lines, book);
                return (
                  <Btn key={co} kind="line" small onClick={() => go('period', co)}>
                    <bdi>
                      {co} · {money(bill?.amount ?? totals.total)}
                    </bdi>
                    {lines.some((a) => held(data, a.id))
                      ? t('On hold', 'معلّق')
                      : bill?.paid
                        ? t('Reconciled', 'مطابقة')
                        : bill
                          ? t('Issued', 'صادرة')
                          : t('Draft', 'مسوّدة')}
                    {book.prepared.includes(co) && t(' · Payroll prepared', ' · ملف الرواتب جاهز')}
                  </Btn>
                );
              })}
            </div>
          )}
          <small>
            {t(
              'Below · individual contracts and placements, separate from the January roster.',
              'أدناه العقود والتعيينات الفردية، منفصلة عن جدول يناير.',
            )}
          </small>
        </div>
      )}
      {screen === 'billing' ? <Billing /> : <PayQueue key={screen} />}
    </>
  );
}
