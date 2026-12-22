import { useState, type KeyboardEvent } from 'react';
import { useHub, money, named, when } from './hub';
import { Avatar, Btn, Chip, Field, I, KeyValue, Modal, Note } from './ui';
import {
  canPrepare,
  decimal,
  holdText,
  parseKwd,
  recordInput,
  sourceLabel,
  unitName,
  type Line,
} from './FinanceBook';

function Person({ line }: { line: Line }) {
  const { ar, t } = useHub();
  return (
    <div className="mf-person">
      <Avatar candidate={line.who} />
      <div>
        <strong>{named(line.who, ar)}</strong>
        <div className="muted small">
          {named(line.org, ar)} · <bdi>{line.id}</bdi>
        </div>
      </div>
      <Chip tone="blue">{unitName(line.unit, t)}</Chip>
    </div>
  );
}

export function PayDetail({ line, next }: { line: Line; next?: Line }) {
  const { ar, t, save, close, open, go } = useHub();
  const [manual, setManual] = useState(line.source === 'manual');
  const [raw, setRaw] = useState(decimal(manual ? line.total : line.adjustment));
  const [reason, setReason] = useState(line.reason);
  const [decision, decide] = useState<'use' | 'decline'>();
  const proposed = line.placement?.suggested;
  const entry = parseKwd(raw);
  const adjustment = entry === null ? null : entry - (manual ? line.base : 0);
  const total = adjustment === null ? null : line.base + adjustment;
  const needsDecision = proposed !== undefined && !decision;
  const editable = canPrepare(line) || (!line.prepared && line.hold === 'suggestion');
  const invalid = total === null || total <= 0 || needsDecision || (adjustment !== 0 && !reason.trim());
  const reviewed =
    !!line.source &&
    proposed === undefined &&
    adjustment === line.adjustment &&
    reason.trim() === line.reason &&
    manual === (line.source === 'manual');
  const commit = (advance = false) => {
    if (!editable || invalid || adjustment === null) return;
    const changed =
      reviewed ||
      save(
        [
          decision === 'decline' ? 'Employer proposal declined' : 'Salary input reviewed',
          decision === 'decline' ? 'رُفض مقترح صاحب العمل' : 'تمت مراجعة بند الراتب',
        ],
        (d) => {
          recordInput(d, line, { source: manual ? 'manual' : 'review', adjustment, reason: reason.trim() });
        },
        line.id,
      );
    if (changed) {
      if (advance && next) open(next.id);
      else close();
    }
  };
  const toggle = (mode: boolean) => {
    if (manual === mode) return;
    setManual(mode);
    const value = mode ? total : adjustment;
    if (value !== null) setRaw(decimal(value));
  };
  const choose = (action: 'use' | 'decline') => {
    decide(action);
    setManual(false);
    setRaw(decimal(action === 'use' ? proposed! : line.adjustment));
    setReason(
      action === 'use'
        ? line.placement?.suggestedNote || t('Employer proposal', 'مقترح صاحب العمل')
        : line.reason,
    );
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.target instanceof HTMLButtonElement)
      return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      commit(true);
      return;
    }
    if (event.target instanceof HTMLInputElement && event.target.name === 'amount') {
      event.currentTarget.querySelector<HTMLElement>('[name=provenance]')?.focus();
    } else commit();
  };
  const p = line.placement;
  return (
    <Modal
      title={t('Review salary', 'مراجعة الراتب')}
      close={close}
      footer={
        editable ? (
          <div className="row">
            {next && (
              <Btn kind="line" onClick={() => commit(true)} disabled={invalid}>
                {reviewed ? t('Next line', 'البند التالي') : t('Save & next', 'حفظ والتالي')}
              </Btn>
            )}
            <Btn icon="check" onClick={() => commit()} disabled={invalid}>
              {reviewed ? t('Done', 'تم') : t('Save input', 'حفظ البند')}
            </Btn>
          </div>
        ) : (
          <Btn kind="line" onClick={close}>
            {t('Done', 'تم')}
          </Btn>
        )
      }
    >
      <div className="tight mf-detail" onKeyDown={keys}>
        <Person line={line} />
        {line.prepared && (
          <Note tone="green">
            {t('Export prepared. No payment has been sent.', 'تم تجهيز ملف التصدير. لم تُرسل أي دفعة.')}
          </Note>
        )}
        {line.hold && line.hold !== 'suggestion' && (
          <Note tone="amber">
            {holdText(line.hold, t)} · {t('Excluded from export', 'مستبعد من التصدير')}
          </Note>
        )}
        {p && p.firstHours > 0 && p.firstHours !== p.hours && (
          <Note tone="blue">
            {t('Corrected hours', 'الساعات المصحّحة')}{' '}
            <bdi>
              {p.firstHours} → {p.hours}
            </bdi>
            {p.reason && (
              <>
                {' '}
                · <span dir="auto">{p.reason}</span>
              </>
            )}
          </Note>
        )}
        <div className="mf-calculation tight">
          <KeyValue
            label={
              line.unit === 'hour'
                ? t('Hours × rate', 'الساعات × الأجر')
                : t('Agreed amount', 'المبلغ المتفق عليه')
            }
            value={
              <bdi>
                {line.unit === 'hour' && line.hours + ' × '}
                {money(line.rate)}
              </bdi>
            }
          />
          {line.unit === 'month' && (
            <Note>
              {t(
                'One payout shown. The fixture has no payout count or override. Confirm the schedule before real payroll.',
                'دفعة واحدة في المثال. لا تتضمن البيانات عدد الدفعات أو تعديلها. راجع جدول الصرف.',
              )}
            </Note>
          )}
          <KeyValue label={t('Base', 'الأساس')} value={<bdi>{money(line.base)}</bdi>} />
          <div className="between mf-total">
            <strong>
              {line.hold && !editable
                ? t('Estimate', 'المبلغ التقديري')
                : t('Worker total', 'إجمالي المستحق')}
            </strong>
            <bdi>{total === null ? '—' : money(total)}</bdi>
          </div>
        </div>
        {proposed !== undefined && (
          <div className="mf-proposal tight">
            <strong>
              {t('Employer adjustment', 'تعديل مقترح من صاحب العمل')} · <bdi>{money(proposed)}</bdi>
              <p>{line.placement?.suggestedNote}</p>
            </strong>
            {editable && (
              <div className="row">
                <Btn
                  small
                  kind={decision === 'use' ? 'main' : 'line'}
                  aria-pressed={decision === 'use'}
                  onClick={() => choose('use')}
                >
                  {t('Use proposal', 'استخدام المقترح')}
                </Btn>
                <Btn
                  small
                  kind={decision === 'decline' ? 'main' : 'line'}
                  aria-pressed={decision === 'decline'}
                  onClick={() => choose('decline')}
                >
                  {t('Decline', 'رفض')}
                </Btn>
              </div>
            )}
          </div>
        )}
        {editable && !needsDecision ? (
          <div className="tight">
            <div className="mf-options">
              <button aria-pressed={!manual} onClick={() => toggle(false)}>
                {t('Adjustment', 'تعديل')}
              </button>
              <button aria-pressed={manual} onClick={() => toggle(true)}>
                {t('Manual total', 'إجمالي يدوي')}
              </button>
            </div>
            <Field
              label={
                manual
                  ? t('Manual total (KWD)', 'الإجمالي اليدوي (KWD)')
                  : t('Adjustment ± (KWD)', 'التعديل ± (KWD)')
              }
            >
              <input
                data-first=""
                name="amount"
                dir="ltr"
                autoComplete="off"
                inputMode="decimal"
                value={raw}
                aria-invalid={total === null || total <= 0}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setRaw(e.target.value)}
              />
            </Field>
            {total === null || total <= 0 ? (
              <div role="alert" className="mf-error">
                {t(
                  'Use up to three decimals. The total must be positive.',
                  'أدخل حتى ثلاث منازل عشرية. يجب أن يكون الإجمالي موجباً.',
                )}
              </div>
            ) : (
              manual && (
                <div className="muted small">
                  {t('Adjustment', 'التعديل')} · <bdi>{money(adjustment!)}</bdi>
                </div>
              )
            )}
            <Field
              label={
                adjustment !== 0
                  ? t('Reason for the change · required', 'سبب التعديل · مطلوب')
                  : t('Reason for the change', 'سبب التعديل')
              }
            >
              <input
                value={reason}
                dir="auto"
                name="provenance"
                maxLength={180}
                required={adjustment !== 0}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            {next && (
              <span className="small muted mf-key">
                {t(
                  'Ctrl / ⌘ + Enter saves and opens the next line.',
                  'للحفظ وفتح البند التالي اضغط Ctrl / ⌘ + Enter.',
                )}
              </span>
            )}
          </div>
        ) : (
          !editable && (
            <KeyValue label={t('Adjustment', 'التعديل')} value={<bdi>{money(line.adjustment)}</bdi>} />
          )
        )}
        {!editable && line.reason && <span dir="auto">{line.reason}</span>}
        <section className="mf-proof tight">
          <div className="between">
            <strong>{t('Source', 'المصدر')}</strong>
            <Chip>{sourceLabel(line.source, t)}</Chip>
          </div>
          {line.terms && (
            <KeyValue label={t('Contract starts', 'بداية العقد')} value={when(line.terms.startDate, ar)} />
          )}
          {line.terms && (
            <KeyValue
              label={t('Transfer cost · separate', 'تكلفة التحويل · منفصلة')}
              value={<bdi>{line.terms.transferCostKwd} KWD</bdi>}
            />
          )}
          {line.terms?.salaryDay && (
            <KeyValue label={t('Salary day', 'يوم الصرف')} value={<bdi>{line.terms.salaryDay}</bdi>} />
          )}
          {line.logs.map((log) => (
            <div className="between small" key={log.id}>
              <span>
                <bdi>{log.id}</bdi> · {when(log.date, ar)}
              </span>
              <span>
                <bdi>{log.hours}</bdi> {t('h', 'س')} ·{' '}
                {log.status === 'Approved'
                  ? t('Approved', 'معتمدة')
                  : log.status === 'Pending'
                    ? t('Pending', 'قيد الانتظار')
                    : t('Rejected', 'مرفوضة')}
              </span>
            </div>
          ))}
          {p?.shiftDate && <KeyValue label={t('Work date', 'تاريخ الدوام')} value={when(p.shiftDate, ar)} />}
          {p && <KeyValue label={t('Work request', 'طلب العمل')} value={<bdi>{p.requestId}</bdi>} />}
          {p && ['submitted', 'disputed', 'corrected', 'approved'].includes(p.stage) && (
            <Btn small kind="line" icon="receipt-text" onClick={() => go('billing', p.id)}>
              {t('View client invoice', 'عرض فاتورة العميل')}
            </Btn>
          )}
        </section>
      </div>
    </Modal>
  );
}

export function Excel({ lines, close }: { lines: Line[]; close: () => void }) {
  const { t, ar, save } = useHub();
  const ready = lines.filter(canPrepare);
  const [rows, setRows] = useState(() =>
    ready.map((line, i) => ({ id: line.id, amount: i === 0 ? '' : decimal(line.total) })),
  );
  const [paste, setPaste] = useState('');
  const [badPaste, setBadPaste] = useState(false);
  const preview = rows.map((row) => {
    const line = ready.find((l) => l.id === row.id);
    const amount = parseKwd(row.amount);
    const duplicate = rows.filter((r) => r.id === row.id).length > 1;
    const error = !line
      ? t('Unknown or held line', 'بند موقوف أو غير معروف')
      : duplicate
        ? t('Duplicate line', 'بند مكرر')
        : amount === null
          ? t('Missing or invalid amount', 'المبلغ ناقص أو غير صالح')
          : amount !== line.total
            ? t('Does not match reviewed pay', 'المبلغ لا يطابق المستحق')
            : undefined;
    return { ...row, line, error, duplicate };
  });
  const bad = preview.filter((row) => row.error).length;
  const reviewed = preview.every((row) => row.line?.source === 'excel');
  function update(i: number, value: string) {
    setRows((old) => old.map((r, j) => (i === j ? { ...r, amount: value } : r)));
  }
  function readPaste() {
    const cells = paste
      .trim()
      .split(/\r?\n/)
      .map((row) => row.split('\t'));
    if (cells.length > lines.length || cells.some((pair) => pair.length !== 2)) {
      setBadPaste(true);
      return;
    }
    setRows(cells.map(([id, amount]) => ({ id: id.trim(), amount: amount.trim() })));
    setPaste('');
    setBadPaste(false);
  }
  function commit() {
    if (bad || !rows.length || paste.trim()) return;
    if (
      reviewed ||
      save(
        ['Excel inputs matched · ' + rows.length, 'تمت مطابقة بنود Excel · ' + rows.length],
        (d) => {
          for (const r of preview)
            if (r.line)
              recordInput(d, r.line, {
                source: 'excel',
                adjustment: r.line.adjustment,
                reason: r.line.reason,
              });
        },
        preview[0].id,
      )
    )
      close();
  }
  return (
    <Modal
      title={t('Review Excel import', 'مراجعة استيراد Excel')}
      close={close}
      footer={
        <Btn disabled={!!bad || !rows.length || !!paste.trim()} onClick={commit} icon="file-check">
          {!bad && rows.length > 0 && reviewed
            ? t('Already matched · done', 'تمت المطابقة سابقًا · تم')
            : t('Apply reviewed rows', 'اعتماد الصفوف المراجعة')}
        </Btn>
      }
    >
      <div className="tight mf-detail">
        <Note>
          {t(
            'Simulated workbook. Correct the missing cell or paste two columns of fictional values from Excel.',
            'جدول تجريبي. أكمل الخانة الناقصة أو الصق عمودين من بيانات وهمية من Excel.',
          )}
        </Note>
        <details>
          <summary>{t('Paste from Excel', 'لصق من Excel')}</summary>
          <div className="tight">
            <Field
              label={t(
                'Line ID and total (KWD), separated by a tab',
                'رقم البند والإجمالي (KWD) مفصولان بعلامة جدولة',
              )}
            >
              <textarea
                dir="ltr"
                value={paste}
                rows={3}
                onChange={(e) => {
                  setPaste(e.target.value);
                  setBadPaste(false);
                }}
              />
            </Field>
            {badPaste && (
              <span role="alert" className="mf-error">
                {t('Paste two columns, up to one row per line.', 'الصق عمودين بحد أقصى صف واحد لكل بند.')}
              </span>
            )}
            <Btn kind="line" small disabled={!paste.trim()} onClick={readPaste}>
              {t('Preview pasted rows', 'معاينة الصفوف')}
            </Btn>
          </div>
        </details>
        <div className="between">
          <strong>
            {t('Matched subtotal', 'إجمالي الصفوف المطابقة')} ·{' '}
            <bdi>{money(preview.reduce((sum, r) => sum + (r.error ? 0 : r.line!.total), 0))}</bdi>
          </strong>
          <Chip tone={bad ? 'red' : 'green'}>
            {bad ? bad + ' ' + t('to fix', 'للمراجعة') : t('Matched', 'مطابق')}
          </Chip>
        </div>
        {preview.map((row, i) => (
          <div className="mf-sheet-row" key={i}>
            <div className="tight">
              <strong>
                <bdi>{i + 1}</bdi> ·{' '}
                {row.line ? named(row.line.who, ar) : t('Check reference', 'راجع المرجع')}
              </strong>
              <small className="muted">
                <bdi>{row.id}</bdi>
              </small>
            </div>
            <input
              aria-label={t('Total for row ', 'إجمالي الصف ') + (i + 1)}
              dir="ltr"
              inputMode="decimal"
              value={row.amount}
              aria-invalid={!!row.error}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.parentElement?.nextElementSibling?.querySelector('input')?.focus();
                }
              }}
              onChange={(e) => update(i, e.target.value)}
            />
            {row.error ? (
              <div className="between small mf-error">
                <span role="alert">{row.error}</span>
                {row.line && !row.duplicate ? (
                  <Btn small kind="line" onClick={() => update(i, decimal(row.line!.total))}>
                    {t('Use', 'اعتماد')} <bdi>{money(row.line.total)}</bdi>
                  </Btn>
                ) : (
                  <Btn
                    small
                    kind="line"
                    onClick={() => setRows((old) => old.filter((_, index) => i !== index))}
                  >
                    {t('Remove row', 'حذف الصف')}
                  </Btn>
                )}
              </div>
            ) : (
              <I name="circle-check" size={17} />
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
