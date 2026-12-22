import { applicationRecord } from './documentStatus';
import { ReviseOffer } from './Job';
import { CertificatePanel } from './Certificate';
import { DocumentReview } from './DocumentReview';
import { useState } from 'react';
import {
  candidateById,
  payTerms,
  storeById,
  workRequests,
  type Candidate,
  type WorkRequest,
} from '../../data/mockData';
import {
  digits,
  eligible,
  fils,
  makePlacement,
  named,
  remaining,
  money,
  useHub,
  when,
  type Placement,
} from './hub';
import { Avatar, Btn, Chip, Field, I, KeyValue, Modal, Note } from './ui';
import { optionLabel } from './filters';

function amount(text: string) {
  const normalized = digits(text);
  return /^\d{1,7}(?:\.\d{1,3})?$/.test(normalized) ? fils(normalized) : 0;
}

function Offer({ person, request, record }: { person: Candidate; request: WorkRequest; record?: Placement }) {
  const { ar, t, data, save, go, focusCase, switchSeat } = useHub();
  const sample = payTerms.find((x) => x.requestId === request.id);
  const existing = record && record.stage !== 'applied';
  const accepted = record?.stage === 'accepted';
  const [editing, setEditing] = useState(false);
  const [worker, setWorker] = useState(
    record?.rate ? (record.rate / 1000).toFixed(3) : sample?.candidateRateKwd || '',
  );
  const [client, setClient] = useState(
    record?.bill ? (record.bill / 1000).toFixed(3) : sample?.companyRateKwd || '',
  );
  const [unit, setUnit] = useState<Placement['unit']>(record?.unit ?? sample?.unit ?? 'hour');
  const rate = amount(worker),
    bill = amount(client);
  const label = { hour: t('Hour', 'ساعة'), project: t('Project', 'مشروع'), month: t('Month', 'شهر') };
  const shiftMatches = request.shifts.some((s) => person.availability.includes(s));
  const spaces = remaining(data, request);
  const canWork = eligible(person) && request.status !== 'Closed' && spaces > 0;
  const pending = record?.stage === 'invited';
  const past = record?.stage === 'expired' || record?.stage === 'declined';
  const canEdit = !existing && canWork;
  const canAssign = accepted && canWork && !!record.rate && !!record.bill;
  const invitation = () => {
    if (!canEdit || !rate || !bill || (!sample && bill < rate)) return;
    const id = record?.id ?? 'INV-W-' + crypto.randomUUID().slice(0, 12);
    const ok = save(
      ['Invited ' + person.nameEn + ' · ' + request.id, 'دعوة ' + person.nameAr + ' · ' + request.id],
      (draft) => {
        const previous = draft.placements.find(
          (p) => p.candidateId === person.id && p.requestId === request.id,
        );
        if (previous) {
          previous.stage = 'invited';
          previous.rate = rate;
          previous.bill = bill;
          previous.unit = unit;
          previous.fee = unit === 'hour' ? Math.round(Number(sample?.transferCostKwd ?? 0) * 1000) : 0;
        } else {
          draft.placements.push(makePlacement(id, person.id, request.id, rate, bill, unit, 'invited'));
        }
        draft.current = id;
      },
      id,
    );
    if (ok) setEditing(false);
  };
  const assign = () => {
    if (!canAssign) return;
    save(
      ['Assigned ' + person.nameEn + ' · ' + request.id, 'تعيين ' + person.nameAr + ' · ' + request.id],
      (draft) => {
        const next = draft.placements.find((p) => p.id === record.id)!;
        next.stage = 'assigned';
        draft.current = next.id;
      },
      record.id,
    );
  };
  const view = () => {
    if (!record) return;
    if (record.id !== data.current) focusCase(record.id);
    go('queue', record.id);
  };
  const visibleUnit = existing ? record.unit : unit;
  const visibleRate = existing ? record.rate : rate;
  const visibleBill = existing ? record.bill : bill;

  return (
    <div className="tight">
      <div className="pg-pay-preview">
        <div className="row">
          <I name="map-pin" size={16} />
          {named(storeById(request.storeId)!, ar)} <bdi>{request.id}</bdi>
        </div>
        <div className="row">
          <I name="calendar-days" size={16} />
          {t('Starts', 'يبدأ في')} {when(request.startDate, ar)} ·{' '}
          {request.shifts.map((s) => optionLabel(s, ar)).join(' · ')}
        </div>
        <div className="pg-pay-rate">
          <span>
            {t('Worker pay', 'أجر العامل')} · {label[visibleUnit]}
            <bdi>{visibleRate ? money(visibleRate) : '—'}</bdi>
          </span>
          <span>
            {t('Client rate', 'تعرفة العميل')} · {label[visibleUnit]}
            <bdi>{visibleBill ? money(visibleBill) : '—'}</bdi>
          </span>
        </div>
      </div>
      {!existing &&
        data.applications.some((a) => a.requestId === request.id && a.candidateId === person.id) && (
          <Note>{t('Applied for this request.', 'تقدّم لهذا الطلب.')}</Note>
        )}
      {existing && (
        <div className="between">
          <bdi>{record.id}</bdi>
          <Chip tone={pending ? 'blue' : past ? 'amber' : 'green'}>
            {record.stage === 'expired'
              ? t('Expired', 'منتهية الصلاحية')
              : record.stage === 'declined'
                ? t('Declined', 'مرفوضة')
                : pending
                  ? t('Awaiting acceptance', 'بانتظار القبول')
                  : accepted
                    ? t('Accepted', 'قُبلت الدعوة')
                    : t('Assigned', 'تم التعيين')}
          </Chip>
        </div>
      )}
      {record && pending && <ReviseOffer placement={record} />}
      {(!existing || accepted || pending) && !canWork && (
        <Note tone="amber">
          {person.assigned
            ? t('Already on assignment.', 'يوجد تعيين حالي.')
            : person.idCardStatus !== 'Verified'
              ? t('A verified civil ID is required.', 'يجب توثيق البطاقة المدنية أولًا.')
              : t('No openings left on this request.', 'لا توجد شواغر في هذا الطلب.')}
        </Note>
      )}
      {canEdit && editing ? (
        <div className="tight">
          <Field label={t('Pay unit', 'وحدة الأجر')}>
            <select
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value as Placement['unit']);
                setWorker('');
                setClient('');
              }}
            >
              {Object.entries(label).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <div className="pg-inputs">
            <Field label={t('Worker pay (KWD)', 'أجر العامل (د.ك)')}>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={worker}
                onChange={(e) => setWorker(e.target.value)}
              />
            </Field>
            <Field label={t('Client rate (KWD)', 'تعرفة العميل (د.ك)')}>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={client}
                onChange={(e) => setClient(e.target.value)}
              />
            </Field>
          </div>
          {!sample && rate > bill && (
            <Note tone="amber">
              {t(
                'Manual billing must cover worker pay. Check the client rate.',
                'تحقق من أن سعر العميل يغطي أجر العامل عند الإدخال اليدوي.',
              )}
            </Note>
          )}
          {!rate || !bill ? (
            <Note tone="amber">
              {t(
                'Use positive amounts with up to three decimal places.',
                'أدخل مبلغًا موجبًا حتى ثلاث منازل عشرية.',
              )}
            </Note>
          ) : (
            <p className="small muted">
              {t(
                'The candidate sees worker pay only. Assignment requires acceptance.',
                'تُظهر الدعوة أجر العامل فقط. يلزم قبول الدعوة قبل التعيين.',
              )}
            </p>
          )}
          {!shiftMatches && (
            <Note tone="amber">
              {t(
                'Shift differs from listed availability. Check with the candidate.',
                'توقيت الوردية لا يطابق أوقات التفرّغ المسجّلة. تحقّق مع المرشح.',
              )}
            </Note>
          )}
          <div className="row">
            <Btn disabled={!rate || !bill || (!sample && bill < rate)} icon="check" onClick={invitation}>
              {t('Confirm invitation', 'تأكيد الدعوة')}
            </Btn>
            <Btn kind="quiet" onClick={() => setEditing(false)}>
              {t('Cancel', 'إلغاء')}
            </Btn>
          </div>
        </div>
      ) : canEdit ? (
        <Btn icon="plus" onClick={() => setEditing(true)}>
          {t('Invite with terms', 'دعوة بشروط العمل')}
        </Btn>
      ) : null}
      {canAssign && (
        <Btn icon="user-check" onClick={assign}>
          {t('Assign to request', 'تعيين لهذا الطلب')}
        </Btn>
      )}
      {accepted && canWork && !canAssign && (
        <Note tone="amber">
          {t(
            'Pay terms are missing. Review the case before assigning.',
            'شروط الأجر غير مكتملة. راجع الحالة قبل التعيين.',
          )}
        </Note>
      )}
      {record?.stage === 'assigned' && (
        <Note tone="green">
          {t('The employer can now confirm this placement.', 'يمكن لصاحب العمل الآن تأكيد التعيين.')}
        </Note>
      )}
      {record?.stage === 'assigned' && request.companyId === workRequests[0].companyId && (
        <Btn icon="arrow-right" onClick={() => switchSeat('employer', 'shortlist', record.id)}>
          {t('View as employer', 'عرض كصاحب عمل')}
        </Btn>
      )}
      {existing && (
        <Btn kind="line" icon="arrow-up-right" onClick={view}>
          {t('Open assignment queue', 'فتح قائمة التعيينات')}
        </Btn>
      )}
    </div>
  );
}

export function PeopleDetail({ person: entry, toggle }: { person: Candidate; toggle: () => void }) {
  const { data, ar, t, close, save, detail } = useHub();
  const [page, setPage] = useState(detail.endsWith('~docs') ? 'documents' : 'work');
  const [target, setTarget] = useState(
    detail.endsWith('~docs') ? workRequests[0].id : detail.split('~')[1] || workRequests[0].id,
  );
  const [note, setNote] = useState('');
  const request = data.requests.find((r) => r.id === target) ?? data.requests[0];
  const base = candidateById(entry.id)!;
  const person = applicationRecord(
    data,
    {
      ...base,
      idCardStatus: entry.idCardStatus,
      assigned: entry.assigned,
      assignedCompanyId: entry.assignedCompanyId,
      assignedStoreId: entry.assignedStoreId,
      assignedStart: entry.assignedStart,
      certificates: entry.certificates,
    },
    request.id,
  );
  const record = data.placements.find((p) => p.candidateId === person.id && p.requestId === request.id);
  const marked = data.shortlist.includes(person.id);
  const reviewed = data.reviewed.includes(person.id);
  const logs = data.contacts.filter((c) => c.candidateId === person.id);
  const log = () => {
    if (!note.trim()) return;
    if (
      save(
        ['Recorded a contact note · ' + person.id, 'تم تسجيل ملاحظة تواصل · ' + person.id],
        (d) => d.contacts.unshift({ candidateId: person.id, note: note.trim() }),
        record?.id ?? person.id,
      )
    )
      setNote('');
  };
  const review = () => {
    if (reviewed) return;
    save(
      ['Reviewed document status · ' + person.id, 'تمت مراجعة حالة المستندات · ' + person.id],
      (d) => d.reviewed.push(person.id),
      record?.id ?? person.id,
    );
  };
  const yes = (value: boolean) => (value ? t('On file', 'مرفوع') : t('Missing', 'غير مرفوع'));
  const tabs = [
    ['work', t('Assignment', 'التعيين')],
    ['documents', t('Documents', 'المستندات')],
    ['contact', t('Contact log', 'سجل التواصل')],
  ];
  return (
    <Modal close={close} title={named(person, ar)}>
      <div className="stack">
        <div className="between">
          <div className="row">
            <Avatar candidate={person} size={47} />
            <div>
              <bdi>{person.id}</bdi>
              <p className="small muted">
                {t(person.homeArea, person.homeAreaAr)} · {optionLabel(person.university, ar)}
              </p>
            </div>
          </div>
          <Btn
            small
            kind="line"
            icon={marked ? 'bookmark-check' : 'bookmark'}
            onClick={toggle}
            aria-pressed={marked}
            title={workRequests[0].id}
          >
            {marked ? t('Shortlisted', 'في القائمة المختصرة') : t('Shortlist', 'ترشيح')} ·{' '}
            <bdi>{workRequests[0].id}</bdi>
          </Btn>
        </div>
        <div className="pg-tabs">
          {tabs.map(([key, label]) => (
            <button type="button" key={key} aria-pressed={page === key} onClick={() => setPage(key)}>
              {label}
            </button>
          ))}
        </div>
        {page === 'work' ? (
          <>
            <Field label={t('Work request', 'طلب التوظيف')}>
              <select value={request.id} onChange={(event) => setTarget(event.target.value)}>
                {data.requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {t(r.titleEn, r.titleAr)}
                  </option>
                ))}
              </select>
            </Field>
            {request.id === workRequests[0].id && data.picked.includes(person.id) && (
              <Note>{t('Preferred by the employer.', 'من المفضّلين لدى صاحب العمل.')}</Note>
            )}
            <Offer key={request.id} person={person} request={request} record={record} />
            <div className="tight">
              <KeyValue
                label={t('Available', 'أوقات التفرّغ')}
                value={person.availability.map((a) => optionLabel(a, ar)).join(' · ')}
              />
              <KeyValue
                label={t('Skills', 'المهارات')}
                value={person.skills.map((a) => optionLabel(a, ar)).join(' · ')}
              />
              <KeyValue
                label={t('Experience', 'الخبرة')}
                value={person.experience.map((a) => optionLabel(a, ar)).join(' · ') || '—'}
              />
              <KeyValue
                label={t('Education', 'الدراسة')}
                value={
                  data.applications.find((a) => a.candidateId === person.id && a.requestId === request.id)
                    ?.profile?.education ??
                  [person.degree, person.fieldOfStudy].map((a) => optionLabel(a, ar)).join(' · ')
                }
              />
            </div>
          </>
        ) : page === 'documents' ? (
          <div className="stack">
            <KeyValue
              label={t('Civil ID', 'البطاقة المدنية')}
              value={
                <Chip tone={person.idCardStatus === 'Verified' ? 'green' : 'amber'}>
                  {optionLabel(person.idCardStatus, ar)}
                </Chip>
              }
            />
            <KeyValue label={t('Résumé', 'السيرة الذاتية')} value={yes(person.hasResume)} />
            <KeyValue label={t('Video', 'الفيديو')} value={yes(person.hasVideo)} />
            <KeyValue
              label={t('Certificates', 'الشهادات')}
              value={person.certificates.map((a) => optionLabel(a, ar)).join(' · ') || '—'}
            />
            <DocumentReview candidateId={person.id} />
            <CertificatePanel candidateId={person.id} />
            {reviewed ? (
              <Note tone="green">
                {t(
                  'Review recorded. Document status is unchanged.',
                  'سُجّلت المراجعة دون تغيير حالة المستندات.',
                )}
              </Note>
            ) : (
              <Btn kind="line" icon="file-check" onClick={review}>
                {t('Record status review', 'تسجيل مراجعة الحالة')}
              </Btn>
            )}
          </div>
        ) : (
          <div className="stack">
            <Field label={t('Contact attempt and outcome', 'محاولة التواصل ونتيجتها')}>
              <textarea
                rows={3}
                dir="auto"
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('Use fictional notes only', 'استخدم ملاحظات خيالية فقط')}
              />
            </Field>
            <p className="small muted">
              {t('Internal history only. No message will be sent.', 'للسجل الداخلي فقط. لن تُرسَل أي رسالة.')}
            </p>
            <Btn icon="phone" disabled={!note.trim()} onClick={log}>
              {t('Log contact', 'تسجيل التواصل')}
            </Btn>
            {!logs.length ? (
              <p className="muted">{t('No attempts recorded', 'لا توجد محاولات مسجّلة')}</p>
            ) : (
              logs.map((l, i) => (
                <div key={i} className="pg-log">
                  <bdi>{logs.length - i}</bdi>
                  <p dir="auto">{l.note}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
