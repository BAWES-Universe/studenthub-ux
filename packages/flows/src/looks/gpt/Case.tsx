import { Appeals } from './Appeals';
import { CertificatePanel } from './Certificate';
import { withDocumentStatus } from './documentStatus';
import { labor, feeFor } from './hub';
import { useState } from 'react';
import { candidateById, storeById, workInvitations } from '../../data/mockData';
import {
  useHub,
  named,
  money,
  labels,
  roleLabels,
  eligible,
  remaining,
  charge,
  hoursPay,
  placed,
  when,
  digits,
  fils,
  type T,
  type Role,
  type Placement,
  type Pair,
} from './hub';
import { shiftName, unitName } from './Discover';
import { Avatar, Btn, Chip, Field, I, KeyValue, Modal, Note } from './ui';

export const badge = (p: Placement) =>
  p.stage === 'disputed'
    ? 'red'
    : p.stage === 'approved' || p.stage === 'confirmed'
      ? 'green'
      : p.stage === 'expired' || p.stage === 'declined'
        ? 'gray'
        : 'blue';
export function canSee(p: Placement, h: ReturnType<typeof useHub>) {
  const { role, person, data, screen } = h;
  if (role === 'staff') return true;
  if (role === 'worker') return p.candidateId === person.id;
  const req = data.requests.find((r) => r.id === p.requestId)!;
  return (
    (placed(p) || p.stage === 'accepted') &&
    req.companyId === data.requests[0].companyId &&
    (role === 'employer' ||
      (role === 'delegate' &&
        data.delegate &&
        req.storeId === data.requests[0].storeId &&
        screen !== 'statements'))
  );
}
function qty(v: string) {
  const n = Number(digits(v));
  return /^\d{1,2}(?:\.\d{1,2})?$/.test(digits(v)) && n > 0 && n <= 24 && Number.isInteger(n * 4) ? n : 0;
}
export function payStatus(p: Placement, t: T) {
  if (p.stage === 'rejected') return t('Rejected · excluded from pay', 'مرفوضة · مستبعدة من الأجر');
  if (p.exportReady) return t('Export prepared · payment pending', 'تم إعداد ملف الرواتب · الدفع معلّق');
  if (p.stage === 'approved') return t('Approved · awaiting payroll', 'معتمد · بانتظار تجهيز الراتب');
  if (p.stage === 'disputed') return t('On hold · check hours', 'معلّق · راجع الساعات');
  return p.hours
    ? t('Estimate · awaiting approval', 'تقديري · بانتظار الاعتماد')
    : t('No hours yet', 'لم تُسجّل ساعات بعد');
}
export function Difference({ p }: { p: Placement }) {
  const { t, role } = useHub();
  const value = p.correction ? p.hours : p.proposed;
  if (!value) return null;
  const total = role === 'employer' ? charge : hoursPay;
  const amount = total({ ...p, hours: value }) - total({ ...p, hours: p.firstHours });
  return (
    <div className="sg-gap tight">
      <div className="between">
        <strong>
          {p.correction ? t('Hours corrected', 'تعديل الساعات') : t('Proposed change', 'التغيير المقترح')}
        </strong>
        <strong dir="ltr">
          {p.firstHours} {t('h', 'س')} → {value} {t('h', 'س')}
        </strong>
      </div>
      <p>{p.reason}</p>
      {p.correction && role !== 'delegate' && (
        <p>
          <b>{t('Correction', 'التصحيح')}</b> · {p.correction}
        </p>
      )}
      {(role === 'worker' || role === 'employer' || role === 'staff') && p.unit === 'hour' && (
        <div className="between small">
          <span>
            {role === 'employer' ? t('Invoice change', 'فرق الفاتورة') : t('Pay change', 'فرق الأجر')}
          </span>
          <bdi>
            {amount > 0 ? '+' : ''}
            {money(amount)}
          </bdi>
        </div>
      )}
    </div>
  );
}
export function Progress({ p }: { p: Placement }) {
  const { t } = useHub();
  const steps = [
    t('Invitation', 'الدعوة'),
    t('Placement', 'التعيين'),
    t('Shift', 'الوردية'),
    t('Hours', 'الساعات'),
    t('Payroll', 'الراتب'),
  ];
  if (p.stage === 'expired' || p.stage === 'declined') return null;
  const step =
    p.stage === 'approved'
      ? 4
      : p.hours
        ? 3
        : p.stage === 'confirmed'
          ? 2
          : ['accepted', 'assigned'].includes(p.stage)
            ? 1
            : 0;
  return (
    <ol className="sg-steps" aria-label={t('Placement progress', 'تقدم التعيين')}>
      {steps.map((label, i) => (
        <li
          key={i}
          aria-current={i === step ? 'step' : undefined}
          className={
            i < step ? 'is-past' : i === step ? (p.stage === 'disputed' ? 'is-hold' : 'is-here') : ''
          }
        >
          <span>
            {i < step ? <I name="check" size={13} /> : i === step && p.stage === 'disputed' ? '!' : i + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}
export function Timeline({ p }: { p: Placement }) {
  const { t, ar, data, role } = useHub();
  const invitation = workInvitations.find((i) => i.id === p.id);
  const events = data.events.filter((e) => {
    if (e.subject !== p.id) return false;
    if (e.message[0].startsWith('Appeal') && role !== 'worker' && role !== 'staff') return false;
    if (e.role === 'finance')
      return (
        (role === 'employer' && e.message[0].startsWith('Invoice ')) ||
        (role === 'worker' && e.message[0].startsWith('Export prepared'))
      );
    return (
      role === 'staff' ||
      (e.role !== 'support' && !/contact|document|adjustment|salary|shortlist/i.test(e.message[0]))
    );
  });
  return (
    <div className="tight">
      <h3>{t('Case history', 'سجل الحالة')}</h3>
      <ol className="sg-track">
        {events.map((e) => (
          <li key={e.id}>
            <span>{t(...roleLabels[e.role])}</span>
            <b>
              {e.role === 'finance' && role === 'worker'
                ? t('Export prepared · payment pending', 'ملف الرواتب جاهز · الدفع معلّق')
                : t(...e.message)}
            </b>
          </li>
        ))}
        {invitation && invitation.respondedAt && (
          <li>
            <span>{when(invitation.respondedAt, ar)}</span>
            <b>
              {t(...labels[invitation.status === 'Accepted' ? 'accepted' : 'declined'])} ·{' '}
              {t(...roleLabels.worker)}
            </b>
          </li>
        )}
        {invitation && (
          <li>
            <span>{when(invitation.sentAt, ar)}</span>
            <b>{t('Staff sent the invitation', 'أرسل فريق التوظيف الدعوة')}</b>
          </li>
        )}
      </ol>
    </div>
  );
}
function Next({ p }: { p: Placement }) {
  const { role, t, switchSeat, go, focusCase, data } = useHub();
  const inScope = data.requests.some(
    (r) => r.id === p.requestId && r.companyId === data.requests[0].companyId,
  );
  function link(next: Role, route: string, id: string, text: string) {
    return (
      <Btn
        kind="line"
        data-next={next}
        onClick={() => {
          if (next === 'worker') focusCase(p.id);
          switchSeat(next, route, id);
        }}
      >
        {text}
        <I name="arrow-right" size={16} />
      </Btn>
    );
  }
  if (role === 'delegate') return link('employer', 'hours', p.id, t('View as employer', 'عرض كصاحب عمل'));
  if (role === 'worker' && p.stage === 'invited')
    return (
      <Btn
        onClick={() => {
          focusCase(p.id);
          go('discover');
        }}
      >
        {t('Review invitation', 'عرض الدعوة')}
      </Btn>
    );
  if (p.stage === 'accepted' && role !== 'employer')
    return link('staff', 'people', p.candidateId + '~' + p.requestId, t('Open in Staff', 'عرض في التوظيف'));
  if (
    inScope &&
    (p.stage === 'assigned' || p.stage === 'submitted' || p.stage === 'corrected') &&
    role !== 'employer'
  )
    return link(
      'employer',
      p.stage === 'assigned' ? 'shortlist' : 'hours',
      p.id,
      t('View as employer', 'عرض كصاحب عمل'),
    );
  if ((p.stage === 'confirmed' || p.stage === 'invited') && role !== 'worker')
    return link('worker', 'shifts', p.id, t('View as worker', 'عرض كعامل'));
  if (p.stage === 'disputed' && role === 'employer')
    return link('staff', 'queue', p.id, t('Review as staff', 'مراجعة كموظف توظيف'));
  if (p.stage === 'approved') return link('finance', 'salary', p.id, t('Open in Finance', 'عرض في المالية'));
  return null;
}
export function Case({ p, prepared }: { p: Placement; prepared?: boolean }) {
  const { t, ar, data, role, save, close, screen, go, next } = useHub();
  const r = data.requests.find((r) => r.id === p.requestId)!,
    c = candidateById(p.candidateId)!;
  const worker = role === 'worker',
    staff = role === 'staff',
    owner = role === 'employer',
    delegate = role === 'delegate';
  const [hours, enter] = useState(prepared && p.proposed ? String(p.proposed) : ''),
    [date, setDate] = useState(r.startDate);
  const [mode, setMode] = useState(prepared ? 'correct' : ''),
    [note, setNote] = useState(prepared ? p.reason : ''),
    [copied, copy] = useState('');
  const submitted = p.stage === 'submitted',
    corrected = p.stage === 'corrected',
    approved = p.stage === 'approved';
  const dispute = owner && submitted && mode === 'dispute',
    correction = (staff || worker) && p.stage === 'disputed' && mode === 'correct',
    submit = worker && p.stage === 'confirmed';
  const adjustment = owner && approved && !p.exportReady && mode === 'salary';
  const n = qty(hours),
    valid = n > 0 && n !== p.hours && note.trim().length > 0;
  const canSubmit = n > 0 && date >= r.startDate && date <= r.endDate;
  const canAdjust = /^-?\d{1,7}(?:\.\d{1,3})?$/.test(digits(hours)) && fils(hours) !== 0 && !!note.trim();
  function write(msg: Pair, apply: (target: Placement) => void) {
    if (
      save(
        msg,
        (d) => {
          apply(d.placements.find((x) => x.id === p.id)!);
          d.current = p.id;
        },
        p.id,
      )
    ) {
      setMode('');
      enter('');
      setNote('');
      copy('');
      document.querySelector('.sg-case')?.parentElement?.scrollTo(0, 0);
    }
  }
  function commit() {
    if (submit && canSubmit)
      write(['Submitted ' + n + ' h', 'تم إرسال ' + n + ' ساعات'], (x) => {
        x.shiftDate = date;
        x.firstHours = x.hours = n;
        x.stage = 'submitted';
      });
    if (dispute && valid)
      write(
        [
          'Disputed ' + p.hours + ' h · requested ' + n + ' h',
          'اعتراض على ' + p.hours + ' س · المطلوب ' + n + ' س',
        ],
        (x) => {
          x.stage = 'disputed';
          x.proposed = n;
          x.reason = note.trim();
        },
      );
    if (correction && valid && !p.correction)
      write(
        [
          'Corrected ' + p.hours + ' h → ' + n + ' h' + (staff ? ' · approved' : ' · awaiting employer'),
          'عُدلت الساعات من ' + p.hours + ' إلى ' + n + (staff ? ' · تم الاعتماد' : ' · بانتظار صاحب العمل'),
        ],
        (x) => {
          x.stage = staff ? 'approved' : 'corrected';
          x.hours = n;
          x.correction = note.trim();
        },
      );
    if (adjustment && canAdjust)
      write(['Sent salary adjustment for review', 'أُرسل تعديل للأجر للمراجعة'], (x) => {
        x.suggested = fils(hours);
        x.suggestedNote = note.trim();
      });
  }
  const assignable =
    eligible(withDocumentStatus(data, c)) &&
    remaining(data, r) > 0 &&
    r.status !== 'Closed' &&
    p.rate > 0 &&
    p.bill > 0 &&
    !data.placements.some((other) => other.candidateId === c.id && placed(other));
  const form = submit || dispute || correction || adjustment;
  const footer = (
    <>
      {form ? (
        <>
          {!submit && (
            <Btn
              kind="quiet"
              onClick={() => {
                setMode('');
                setNote('');
                enter('');
              }}
            >
              {t('Cancel', 'إلغاء')}
            </Btn>
          )}
          <Btn
            data-action="commit"
            disabled={!(submit ? canSubmit : adjustment ? canAdjust : valid)}
            onClick={commit}
          >
            {submit
              ? t('Submit hours', 'إرسال الساعات')
              : dispute
                ? t('Send dispute', 'إرسال الاعتراض')
                : adjustment
                  ? t('Send to Finance', 'إرسال للمالية')
                  : t('Save correction', 'حفظ التصحيح')}
          </Btn>
        </>
      ) : (
        <>
          {staff && p.stage === 'accepted' ? (
            <Btn
              disabled={!assignable}
              onClick={() => {
                if (assignable)
                  write(['Assigned to ' + r.id, 'تم الإسناد إلى ' + r.id], (x) => {
                    x.stage = 'assigned';
                  });
              }}
            >
              {t('Assign to request', 'إسناد للطلب')}
            </Btn>
          ) : (
            <Next p={p} />
          )}
          {owner && p.stage === 'assigned' && (
            <Btn
              onClick={() =>
                write(['Placement confirmed', 'تم تأكيد التعيين'], (x) => {
                  x.stage = 'confirmed';
                })
              }
            >
              {t('Confirm placement', 'تأكيد التعيين')}
            </Btn>
          )}
          {owner && (submitted || corrected) && (
            <>
              {submitted && (
                <Btn kind="line" onClick={() => setMode('dispute')}>
                  {t('Dispute hours', 'اعتراض على الساعات')}
                </Btn>
              )}
              <Btn
                kind="ok"
                onClick={() =>
                  write(['Approved ' + p.hours + ' h', 'تم اعتماد ' + p.hours + ' س'], (x) => {
                    x.stage = 'approved';
                  })
                }
              >
                {t('Approve hours', 'اعتماد الساعات')}
              </Btn>
            </>
          )}
          {delegate && (
            <Btn kind="line" icon="lock" onClick={() => setMode('denied')}>
              {p.stage === 'assigned'
                ? t('Confirm placement', 'تأكيد التعيين')
                : t('Approve hours', 'اعتماد الساعات')}
            </Btn>
          )}
          {(staff || worker) && p.stage === 'disputed' && (
            <Btn
              onClick={() => {
                setMode('correct');
                enter(String(p.proposed));
              }}
            >
              {t('Correct hours', 'تعديل الساعات')}
            </Btn>
          )}
        </>
      )}
    </>
  );
  return (
    <Modal close={close} title={t('Placement', 'التعيين') + ' · ' + p.id} footer={footer}>
      <div className="sg-case stack" aria-live="polite">
        <div className="between">
          <div className="row">
            <Avatar candidate={c} />
            <div>
              <h3>{named(c, ar)}</h3>
              <div className="muted small">
                <bdi>{r.id}</bdi> · {named(storeById(r.storeId)!, ar)}
              </div>
            </div>
          </div>
          <Chip tone={badge(p)}>{t(...labels[p.stage])}</Chip>
        </div>
        {next && <Appeals p={p} />}
        {p.stage === 'expired' && (
          <Note tone="amber">
            {t(
              'This invitation link expired. It can no longer be accepted.',
              'انتهت صلاحية رابط الدعوة ولم يعد القبول متاحًا.',
            )}
          </Note>
        )}
        {mode === 'denied' && (
          <Note tone="red">
            {t(
              'Access denied. This grant only lets you prepare requests and review shifts for this store. Ask the employer to approve.',
              'تعذّر تنفيذ الإجراء. الصلاحية تتيح تجهيز الطلبات ومراجعة ورديات هذا الفرع فقط. يتولى صاحب العمل الاعتماد.',
            )}
          </Note>
        )}
        {!form && (worker || staff) && <Progress p={p} />}
        <div className="sg-slip tight">
          <strong>{ar ? r.titleAr : r.titleEn}</strong>
          <KeyValue
            label={r.shifts.map((s) => shiftName(s, t)).join(' · ')}
            value={p.shiftDate ? when(p.shiftDate, ar) : when(r.startDate, ar) + ' – ' + when(r.endDate, ar)}
          />
          {(worker || staff) && !!p.rate && (
            <KeyValue
              label={placed(p) ? t('Worker rate', 'أجر العامل') : t('Proposed pay', 'الأجر المقترح')}
              value={
                <>
                  <bdi>{money(p.rate)}</bdi> {unitName(p, t)}
                </>
              }
            />
          )}
          {(owner || staff) && !!p.bill && (
            <KeyValue
              label={t('Client rate', 'سعر العميل')}
              value={
                <>
                  <bdi>{money(p.bill)}</bdi> {unitName(p, t)}
                </>
              }
            />
          )}
          {!!p.hours && (
            <KeyValue
              label={t('Recorded hours', 'الساعات المُسجلة')}
              value={
                <bdi>
                  {p.hours} {t('h', 'س')}
                </bdi>
              }
            />
          )}
          {!!p.hours && owner && p.stage !== 'rejected' && (
            <KeyValue
              label={
                p.invoice === 'draft'
                  ? t('Draft invoice', 'مسودة الفاتورة')
                  : p.invoice === 'issued'
                    ? t('Invoiced', 'صدرت الفاتورة')
                    : t('Reconciled', 'تمت المطابقة')
              }
              value={<bdi>{money(charge(p))}</bdi>}
            />
          )}
          {!!p.hours && (worker || staff) && (
            <KeyValue label={payStatus(p, t)} value={<bdi>{money(hoursPay(p))}</bdi>} />
          )}
        </div>
        {p.reason && <Difference p={p} />}
        {p.stage === 'disputed' && !correction && (worker || staff) && (
          <Btn small icon="sparkles" kind="line" onClick={() => go(screen, p.id + '~review')}>
            {t('Let Brick draft the correction', 'تجهيز مسودة التصحيح مع بريك')}
          </Btn>
        )}
        {form && (
          <div className="tight">
            {submit && (
              <Field label={t('Shift date', 'تاريخ الوردية')}>
                <input
                  type="date"
                  value={date}
                  min={r.startDate}
                  max={r.endDate}
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
            )}
            {correction && (
              <Note tone={staff ? 'amber' : 'blue'}>
                {staff
                  ? t(
                      'Saving replaces the work record and approves it immediately. The original hours and your reason stay in history.',
                      'عند الحفظ يُستبدل سجل الدوام ويُعتمد فورًا. تبقى الساعات الأصلية وسبب التصحيح في السجل.',
                    )
                  : t(
                      'Your employer reviews the corrected hours before approval.',
                      'يراجع صاحب العمل الساعات المصححة قبل اعتمادها.',
                    )}
              </Note>
            )}
            {correction && prepared && (
              <Chip tone="blue">
                {t('Brick draft · review before saving', 'مسودة بريك · راجع قبل الحفظ')}
              </Chip>
            )}
            <Field
              label={
                adjustment
                  ? t('Proposed adjustment · KWD', 'تعديل مقترح · د.ك')
                  : submit
                    ? t('Hours worked', 'ساعات العمل')
                    : t('Correct hours', 'الساعات الصحيحة')
              }
            >
              <input
                name="quantity"
                autoComplete="off"
                inputMode={adjustment ? 'text' : 'decimal'}
                dir="ltr"
                placeholder={adjustment ? '0.000' : '0.00'}
                value={hours}
                onChange={(e) => enter(e.target.value)}
              />
            </Field>
            {!adjustment && (
              <span className="muted small">
                {t('Enter up to 24 hours in quarter-hour steps.', 'أدخل حتى 24 ساعة بمضاعفات ربع ساعة.')}
                {!submit && n === p.hours && t(' Enter a different value.', ' غيّر عدد الساعات.')}
              </span>
            )}
            {!submit && (
              <Field
                label={
                  adjustment
                    ? t('Reason · fictional details only', 'السبب · بيانات تجريبية فقط')
                    : t(
                        'Reason shared with worker and employer · fictional only',
                        'السبب يظهر للعامل وصاحب العمل · بيانات تجريبية فقط',
                      )
                }
              >
                <input name="reason" value={note} maxLength={180} onChange={(e) => setNote(e.target.value)} />
              </Field>
            )}
            {!!n && (dispute || (correction && staff)) && p.unit === 'hour' && (
              <KeyValue
                label={t('Labour + transfer fee', 'العمل ورسم التحويل')}
                value={
                  <bdi>
                    {money(charge({ ...p, hours: n }) - (p.fee ?? 0))} + {money(p.fee ?? 0)}
                  </bdi>
                }
              />
            )}
            {!!n && !adjustment && p.unit === 'hour' && (
              <KeyValue
                label={
                  owner ? t('Revised draft', 'المسودة بعد التعديل') : t('Estimated pay', 'الأجر التقديري')
                }
                value={<bdi>{money(owner ? charge({ ...p, hours: n }) : hoursPay({ ...p, hours: n }))}</bdi>}
              />
            )}
          </div>
        )}
        {staff && p.stage === 'accepted' && !assignable && (
          <Note tone="amber">
            {t(
              'Check eligibility, rates and remaining places before assigning.',
              'تحقق من الأهلية والأجر والشواغر قبل الإسناد.',
            )}
          </Note>
        )}
        {owner && approved && !p.exportReady && !adjustment && (
          <div className="between">
            <span className="muted small">
              {p.suggested !== undefined ? (
                <>
                  {t('Pending review', 'قيد المراجعة')} · <bdi>{money(p.suggested)}</bdi>
                </>
              ) : (
                t('Finance reviews adjustments before payroll.', 'تراجع المالية التعديلات قبل تجهيز الرواتب.')
              )}
            </span>
            <Btn small kind="line" onClick={() => setMode('salary')}>
              {t('Suggest adjustment', 'اقتراح تعديل')}
            </Btn>
          </div>
        )}
        {owner && p.stage !== 'rejected' && !!p.hours && screen !== 'statements' && (
          <Btn kind="line" icon="receipt-text" onClick={() => go('statements')}>
            {t('Track invoice', 'متابعة الفاتورة')}
          </Btn>
        )}
        {staff && (
          <Btn kind="line" icon="user" onClick={() => go('people', c.id + '~' + r.id)}>
            {t('Candidate & contact history', 'سجل المرشح والتواصل')}
          </Btn>
        )}
        {worker && (
          <Btn kind="line" onClick={() => go('discover', r.id)}>
            {t('Job & company', 'الوظيفة والشركة')}
          </Btn>
        )}
        {staff && p.response && <Note>{p.response}</Note>}
        {owner && p.stage !== 'rejected' && feeFor(p) > 0 && (
          <KeyValue
            label={t('Labour + proposed transfer fee', 'قيمة العمل + رسم التحويل المقترح')}
            value={
              <bdi>
                {money(labor(p))} + {money(feeFor(p))}
              </bdi>
            }
          />
        )}
        {approved && (worker || staff) && <CertificatePanel candidateId={p.candidateId} placementId={p.id} />}
        <Timeline p={p} />
        <div className="between">
          <Btn
            small
            icon="link"
            kind="line"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                copy('done');
              } catch {
                copy('manual');
              }
            }}
          >
            {copied === 'done' ? t('Link copied', 'تم نسخ الرابط') : t('Copy case link', 'نسخ رابط الحالة')}
          </Btn>
          <span className="small muted">
            {t('Local changes stay in this browser.', 'التعديلات المحلية محفوظة في هذا المتصفح.')}
          </span>
        </div>
        {copied === 'manual' && (
          <input
            aria-label={t('Case link', 'رابط الحالة')}
            readOnly
            onFocus={(e) => e.target.select()}
            value={location.href}
          />
        )}
      </div>
    </Modal>
  );
}
