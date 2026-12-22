import { useState } from 'react';
import { candidateById, candidates, type Candidate } from '../../data/mockData';
import { useHub, named, placed, when, type T, type Pair } from './hub';
import { Avatar, Btn, Chip, Field, KeyValue, Modal, Note } from './ui';
import { optionLabel } from './filters';
import { withDocumentStatus, type FileKind, type ReviewAction, type ReviewStep } from './documentStatus';
import './documentReview.css';

const documentLabel = (kind: FileKind, t: T) =>
  kind === 'civil' ? t('Civil ID', 'البطاقة المدنية') : t('Profile photo', 'الصورة الشخصية');
function verb(action: ReviewAction, t: T) {
  const words: Record<ReviewAction, Pair> = {
    request: ['Update requested', 'طُلب التحديث'],
    expire: ['Marked expired', 'سُجّل انتهاء الصلاحية'],
    upload: ['Demo uploaded', 'رُفعت نسخة تجريبية'],
    verify: ['Verified', 'تم التوثيق'],
    return: ['New copy needed', 'مطلوب نسخة جديدة'],
  };
  return t(...words[action]);
}

function FileReview({ person, kind }: { person: Candidate; kind: FileKind }) {
  const { t, data, role, save, ar } = useHub(),
    staff = role === 'staff',
    civil = kind === 'civil';
  const [edit, setEdit] = useState<ReviewAction>(),
    [front, setFront] = useState(false),
    [back, setBack] = useState(false),
    [date, setDate] = useState('');
  const steps = (data.documents?.[person.id] || []).filter((x) => x.kind === kind);
  const latest = steps[0],
    original = civil && candidateById(person.id)?.idCardStatus !== 'Not uploaded' ? 1 : 0;
  const revision = latest?.version ?? original;
  const pending = civil ? person.idCardStatus === 'Pending review' : latest?.action === 'upload';
  const expired = civil && person.idCardStatus === 'Expired';
  const requested = latest?.action === 'request' || latest?.action === 'return';
  const label = documentLabel(kind, t);
  const current = requested
    ? verb(latest.action, t)
    : civil
      ? optionLabel(person.idCardStatus, ar)
      : pending
        ? t('Pending review', 'قيد المراجعة')
        : latest
          ? verb(latest.action, t)
          : t('Status unknown', 'الحالة غير متوفرة');
  const canRequest = staff && !requested && !pending;
  const validDate = !civil || (date > '2026-12-22' && date <= '2036-12-22');
  const canSubmit = !staff && front && (!civil || back) && validDate;
  function commit(action: ReviewAction) {
    if (action === 'verify' && latest?.action !== 'upload') return;
    if (
      action === 'request'
        ? !canRequest
        : action === 'upload'
          ? !canSubmit
          : action === 'expire'
            ? !staff || !civil || expired || pending
            : !staff || !pending
    )
      return;
    const item: ReviewStep = { kind, action, version: revision + (action === 'upload' ? 1 : 0) };
    if (civil && action === 'upload') item.expiry = date;
    const en = (e: string) => e,
      arabic = (_e: string, a: string) => a;
    const message: Pair = [
      documentLabel(kind, en) + ' · ' + verb(action, en),
      documentLabel(kind, arabic) + ' · ' + verb(action, arabic),
    ];
    if (
      save(
        message,
        (d) => {
          const log = (d.documents ??= {});
          (log[person.id] ??= []).unshift(item);
          if (civil) {
            d.reviewed = d.reviewed.filter((id) => id !== person.id);
            if (action === 'verify') d.reviewed.push(person.id);
          }
        },
        person.id,
      )
    ) {
      setEdit(undefined);
      setFront(false);
      setBack(false);
      setDate('');
    }
  }
  const submitted = steps.find((x) => x.action === 'upload');
  return (
    <section className="sg-dfile tight">
      <div className="between">
        <strong>
          {label} {revision > 0 && <bdi className="small muted">v{revision}</bdi>}
        </strong>
        <Chip
          tone={
            requested || expired || pending
              ? 'amber'
              : (civil ? person.idCardStatus === 'Not uploaded' : !latest)
                ? 'gray'
                : 'green'
          }
        >
          {current}
        </Chip>
      </div>
      {civil && submitted?.expiry && (
        <KeyValue label={t('Expiry', 'انتهاء الصلاحية')} value={when(submitted.expiry, ar)} />
      )}
      {pending && staff && (
        <p className="small muted">
          {submitted
            ? civil
              ? t('Demo front and back received.', 'تم استلام الوجهين التجريبيين.')
              : t('Demo photo received.', 'تم استلام الصورة التجريبية.')
            : t(
                'Demo status only. No images on file in this preview.',
                'حالة تجريبية فقط. لا تتوفر صور في هذه المعاينة.',
              )}
        </p>
      )}
      <div className="row">
        {canRequest && (
          <Btn small kind="line" onClick={() => commit('request')}>
            {civil ? t('Request new ID', 'طلب بطاقة جديدة') : t('Request photo', 'طلب صورة')}
          </Btn>
        )}
        {staff && civil && !expired && !pending && person.idCardStatus === 'Verified' && (
          <Btn small kind="quiet" onClick={() => setEdit('expire')}>
            {t('Mark expired', 'تسجيل انتهاء الصلاحية')}
          </Btn>
        )}
        {staff && pending && (
          <>
            {latest?.action === 'upload' && (
              <Btn small onClick={() => commit('verify')}>
                {t('Verify demo copy', 'توثيق النسخة التجريبية')}
              </Btn>
            )}
            <Btn small kind="line" onClick={() => commit('return')}>
              {t('Request clearer copy', 'طلب نسخة أوضح')}
            </Btn>
          </>
        )}
        {!staff && (!pending || !submitted) && (
          <Btn
            small
            kind={requested || expired ? 'main' : 'line'}
            icon="upload"
            onClick={() => setEdit('upload')}
          >
            {civil ? t('Update ID', 'تحديث البطاقة') : t('Update photo', 'تحديث الصورة')}
          </Btn>
        )}
      </div>
      {steps.length > 0 && (
        <details className="sg-dlog">
          <summary>
            {t('Verification history', 'سجل التحقق')} · {steps.length}
          </summary>
          <ol>
            {steps.map((step, i) => (
              <li key={steps.length - i}>
                <span>
                  {step.action === 'upload' ? t('Worker', 'العامل') : t('Staff', 'التوظيف')} ·{' '}
                  {verb(step.action, t)}
                </span>
                {step.version > 0 && <bdi>v{step.version}</bdi>}
              </li>
            ))}
          </ol>
        </details>
      )}
      {edit && (
        <Modal
          title={label}
          close={() => setEdit(undefined)}
          footer={
            edit === 'expire' ? (
              <Btn kind="bad" onClick={() => commit('expire')}>
                {t('Confirm expiry', 'تأكيد انتهاء الصلاحية')}
              </Btn>
            ) : (
              <Btn disabled={!canSubmit} onClick={() => commit('upload')}>
                {t('Submit for review', 'إرسال للمراجعة')}
              </Btn>
            )
          }
        >
          {edit === 'expire' ? (
            <Note tone="amber">
              {t(
                'This flags the ID in search and stops new assignments until a new copy is verified. Existing work stays on record.',
                'سيظهر التنبيه في البحث ويتوقف التعيين الجديد حتى توثيق نسخة جديدة. يبقى العمل الحالي في السجل.',
              )}
            </Note>
          ) : (
            <>
              <Note>
                {t(
                  'Only synthetic files in this preview. Nothing leaves this browser.',
                  'الملفات التجريبية فقط. لا تغادر البيانات هذا المتصفح.',
                )}
              </Note>
              <label className="row sg-proof">
                <input type="checkbox" checked={front} onChange={(e) => setFront(e.target.checked)} />
                {civil
                  ? t('Attach sample front', 'إرفاق نموذج الوجه الأمامي')
                  : t('Attach sample photo', 'إرفاق صورة تجريبية')}
              </label>
              {civil && (
                <>
                  <label className="row sg-proof">
                    <input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} />
                    {t('Attach sample back', 'إرفاق نموذج الوجه الخلفي')}
                  </label>
                  <Field label={t('Sample expiry date', 'تاريخ انتهاء تجريبي')}>
                    <input
                      type="date"
                      min="2026-12-23"
                      max="2036-12-22"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </Field>
                  {date && !validDate && (
                    <Note tone="red">
                      {t(
                        'Choose a future date within ten years of 22 Dec 2026.',
                        'اختر تاريخًا لاحقًا خلال عشر سنوات من 22 ديسمبر 2026.',
                      )}
                    </Note>
                  )}
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </section>
  );
}

export function DocumentReview({ candidateId }: { candidateId: string }) {
  const { data, role, person, t } = useHub(),
    c = candidateById(candidateId);
  if (!c || !(role === 'staff' || (role === 'worker' && candidateId === person.id))) return null;
  const who = withDocumentStatus(data, c);
  return (
    <div className="sg-dreview tight">
      <div className="between">
        <h3>{t('File updates', 'تحديث المستندات')}</h3>
        <Chip>{t('Proposed review flow', 'مراجعة مقترحة')}</Chip>
      </div>
      {(['civil', 'photo'] as const).map((k) => (
        <FileReview key={candidateId + k} kind={k} person={who} />
      ))}
    </div>
  );
}

export function ExpiryQueue() {
  const { t, data, role, ar, go } = useHub(),
    [q, setQ] = useState('');
  if (role !== 'staff') return null;
  const assigned = new Set(data.placements.filter(placed).map((p) => p.candidateId));
  const exceptions = candidates
    .map((c) => withDocumentStatus(data, c))
    .filter((c) => (c.assigned || assigned.has(c.id)) && c.idCardStatus === 'Expired');
  const rows = exceptions.filter((c) =>
    [c.id, c.nameEn, c.nameAr].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  function download() {
    // Fixed columns and shared fixture IDs only. No ID numbers, contact details, or free text.
    const csv = [
      'Candidate reference,Store reference,Civil ID status',
      ...rows.map((c) => {
        const assigned = data.placements.find((p) => p.candidateId === c.id && placed(p));
        const storeId =
          data.requests.find((r) => r.id === assigned?.requestId)?.storeId ?? c.assignedStoreId ?? '';
        return [c.id, storeId, 'Expired'].map((v) => (/^[A-Za-z0-9-]+$/.test(v) ? v : '')).join(',');
      }),
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'assigned-expired-demo.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <section className="sg-card tight sg-expiry">
      <div className="between">
        <h3>
          {t('Assigned workers with expired IDs', 'العاملون ببطاقات منتهية')} · {exceptions.length}
        </h3>
        <Btn small kind="line" icon="download" disabled={!rows.length} onClick={download}>
          {t('Export CSV', 'تصدير CSV')} · {rows.length}
        </Btn>
      </div>
      {exceptions.length > 0 && (
        <input
          type="search"
          aria-label={t('Search expired IDs', 'بحث في البطاقات المنتهية')}
          placeholder={t('Search workers', 'بحث عن عامل')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}
      {rows.map((c) => (
        <button className="row" key={c.id} onClick={() => go('people', c.id + '~docs')}>
          <Avatar candidate={c} />
          <strong>{named(c, ar)}</strong>
          <bdi className="small muted">{c.id}</bdi>
          <Chip tone="amber">{t('Review', 'مراجعة')}</Chip>
        </button>
      ))}
      {!rows.length && (
        <span className="small muted">
          {exceptions.length
            ? t('No matches', 'لا نتائج')
            : t('No expired IDs in the candidate roster.', 'لا بطاقات منتهية ضمن قائمة المرشحين.')}
        </span>
      )}
    </section>
  );
}
