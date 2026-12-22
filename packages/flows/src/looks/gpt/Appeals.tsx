import { useHub, type Placement, type Pair } from './hub';
import { Btn, Field, Note } from './ui';
import { useScratch } from './space';
type Stage = 'submitted' | 'awaiting_review' | 'in_progress' | 'resolved';
export type Appeal = {
  reason: string;
  status: Stage;
  updates: { title: string; body: string; read: boolean }[];
};

export function Appeals({ p }: { p: Placement }) {
  const { role, person, t, save, data, switchSeat } = useHub();
  const owner = role === 'worker' && person.id === p.candidateId;
  const manager =
    role === 'employer' &&
    data.requests.some((r) => r.id === p.requestId && r.companyId === data.requests[0].companyId);
  const staff = role === 'staff';
  const [draft, change, clear] = useScratch(data, 'appeal:' + role + ':' + p.id, {
    body: '',
    title: '',
    decision: '',
  });
  const clean = draft.body.trim();
  const labels: Record<Stage, string> = {
    submitted: t('Submitted', 'أُرسل'),
    awaiting_review: t('Awaiting review', 'بانتظار المراجعة'),
    in_progress: t('In progress', 'قيد المتابعة'),
    resolved: t('Resolved', 'تم الحل'),
  };
  function write(message: Pair, update: (record: Placement) => void, reset = false) {
    if (
      save(
        message,
        (d) => {
          const record = d.placements.find((x) => x.id === p.id);
          if (record) update(record);
        },
        p.id,
      ) &&
      reset
    ) {
      change({ body: '', title: '', decision: '' });
      clear();
    }
  }
  if (!p.shiftDate || !p.hours || (!manager && !staff && !owner)) return null;
  const records = p.appeals || [],
    active = records.findIndex((r) => r.status !== 'resolved');
  const rejected = p.stage === 'rejected';
  if (manager) {
    if (p.stage === 'submitted' && !p.correction)
      return (
        <details className="nx-appeal">
          <summary>{t('Reject this shift', 'رفض هذه الوردية')}</summary>
          <div className="tight">
            <Note tone="amber">
              {t(
                'Rejecting excludes this shift from pay and the draft invoice. Use Dispute hours for a proposed time change.',
                'الرفض يستبعد الوردية من الأجر ومسودة الفاتورة. استخدم الاعتراض لاقتراح تغيير الوقت.',
              )}
            </Note>
            <Field label={t('Reason visible to worker (optional)', 'السبب الظاهر للعامل (اختياري)')}>
              <input
                maxLength={255}
                value={draft.decision}
                onChange={(e) => change({ ...draft, decision: e.target.value })}
              />
            </Field>
            <Btn
              kind="bad"
              onClick={() =>
                write(
                  ['Rejected submitted shift', 'رفض الوردية'],
                  (x) => {
                    x.stage = 'rejected';
                    x.rejection = draft.decision.trim();
                  },
                  true,
                )
              }
            >
              {t('Confirm rejection', 'تأكيد رفض الوردية')}
            </Btn>
          </div>
        </details>
      );
    if (!rejected) return null;
    return (
      <div className="tight">
        <Note tone="amber">
          {p.rejection || t('Shift excluded from billing', 'الوردية مستبعدة من الفاتورة')}
        </Note>
        <div className="row">
          <Btn
            kind="line"
            onClick={() =>
              write(['Restored pending shift', 'إعادة الوردية للمراجعة'], (x) => {
                x.stage = 'submitted';
              })
            }
          >
            {t('Undo rejection', 'التراجع عن الرفض')}
          </Btn>
          {person.id === p.candidateId && (
            <Btn kind="line" onClick={() => switchSeat('worker', 'shifts', p.id)}>
              {t('View as worker', 'عرض كعامل')}
            </Btn>
          )}
        </div>
      </div>
    );
  }
  if (!rejected && !records.length) return null;
  return (
    <div className="stack nx-appeal">
      {rejected && (
        <Note tone="amber">
          {t('Shift rejected. Excluded from pay and billing.', 'رُفضت الوردية واستُبعدت من الأجر والفاتورة.')}{' '}
          {p.rejection}
        </Note>
      )}
      {records.map((a, i) => (
        <div key={i} className="tight">
          <strong>
            {t('Appeal', 'تظلّم')} {i + 1} · {labels[a.status]}
          </strong>
          <p>{a.reason}</p>
          {a.updates.map((u, k) => (
            <div key={k} className="tight">
              <b>{u.title}</b>
              <p>{u.body}</p>
              {owner && !u.read && (
                <Btn
                  small
                  kind="line"
                  onClick={() =>
                    write(['Appeal update read', 'قراءة تحديث التظلّم'], (x) => {
                      x.appeals![i].updates[k].read = true;
                    })
                  }
                >
                  {t('Mark read', 'تحديد كمقروء')}
                </Btn>
              )}
            </div>
          ))}
          {staff && (
            <>
              <Field label={t('Appeal status', 'حالة التظلّم')}>
                <select
                  value={a.status}
                  disabled={a.status === 'resolved' && active >= 0}
                  onChange={(e) => {
                    const status = e.target.value as Stage;
                    if (status !== 'resolved' && active >= 0 && active !== i) return;
                    write(['Appeal status · ' + status, 'حالة التظلّم · ' + labels[status]], (x) => {
                      x.appeals![i].status = status;
                    });
                  }}
                >
                  {Object.entries(labels).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              {active === i && (
                <>
                  <Field label={t('Response title', 'عنوان الرد')}>
                    <input
                      value={draft.title}
                      maxLength={255}
                      onChange={(e) => change({ ...draft, title: e.target.value })}
                    />
                  </Field>
                  <Field label={t('Response to worker', 'الرد على العامل')}>
                    <textarea
                      value={draft.body}
                      maxLength={5000}
                      onChange={(e) => change({ ...draft, body: e.target.value })}
                    />
                  </Field>
                  <Btn
                    disabled={!clean || !draft.title.trim()}
                    onClick={() =>
                      write(
                        ['Appeal response posted', 'إضافة رد على التظلّم'],
                        (x) => {
                          x.appeals![i].updates.push({ title: draft.title.trim(), body: clean, read: false });
                        },
                        true,
                      )
                    }
                  >
                    {t('Add reply', 'إضافة الرد')}
                  </Btn>
                </>
              )}
              <small>
                {t(
                  'Changing appeal status does not approve or correct hours.',
                  'تغيير حالة التظلّم لا يعتمد أو يعدّل الدوام.',
                )}
              </small>
            </>
          )}
        </div>
      ))}
      {owner && rejected && active === -1 && (
        <>
          <Field label={t('Why are you appealing?', 'ما سبب التظلّم؟')}>
            <textarea
              value={draft.body}
              maxLength={2000}
              onChange={(e) => change({ ...draft, body: e.target.value })}
            />
          </Field>
          <Btn
            disabled={!clean}
            onClick={() =>
              write(
                ['Appeal submitted', 'إرسال التظلّم'],
                (x) => {
                  if (x.stage === 'rejected' && !x.appeals?.some((a) => a.status !== 'resolved'))
                    (x.appeals ??= []).push({ reason: clean, status: 'submitted', updates: [] });
                },
                true,
              )
            }
          >
            {t('Submit appeal', 'إرسال التظلّم')}
          </Btn>
        </>
      )}
      <div className="row">
        {owner && records.length > 0 && (
          <Btn small kind="line" onClick={() => switchSeat('staff', 'queue', p.id)}>
            {t('Open in Staff', 'فتح في التوظيف')}
          </Btn>
        )}
        {staff && person.id === p.candidateId && (
          <Btn small kind="line" onClick={() => switchSeat('worker', 'shifts', p.id)}>
            {t('View as worker', 'عرض كعامل')}
          </Btn>
        )}
      </div>
    </div>
  );
}
