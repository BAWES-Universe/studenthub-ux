import { useState } from 'react';
import { storeById } from '../../data/mockData';
import { useHub, named, roleLabels, type State, type Role } from './hub';
import { useSpace } from './space';
import { allocations, inScope, windows, type Allocation } from './period';
import { firm, useScratch, type Move } from './ResolutionModel';
import { Btn, Field, Note, Chip } from './ui';

export const moveFor = (a: Allocation, d: State) => d.resolution?.moves?.find((x) => x.assignment === a.id);
const originalEnd = windows.late[1];
const dateOk = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const destination = (role: Role, d: State, a: Allocation, to: string) => {
  const allowed = inScope(role, d);
  return (
    allowed.some((s) => s.id === a.site.id) &&
    allowed.some((s) => s.id === to && s.companyId === a.site.companyId && s.id !== a.site.id)
  );
};
const endOf = (d: State, a: Allocation) => d.resolution?.ends?.[a.id] ?? originalEnd;
function overlapping(d: State, a: Allocation, from: string, extra?: { id: string; until: string }) {
  const related = allocations.filter((b) => b.personId === a.personId);
  if (related.some((b) => endOf(d, b) >= from)) return true;
  return d.resolution?.moves?.some(
    (x) =>
      x.status === 'accepted' &&
      x.id !== extra?.id &&
      related.some((b) => b.id === x.assignment) &&
      (!extra || extra.until >= x.from) &&
      (!x.until || x.until >= from),
  );
}
export function Changes({ a }: { a: Allocation }) {
  const { data, role, save, ar, t, switchSeat } = useHub();
  const { profile } = useSpace();
  const staff = role === 'staff',
    self = role === 'worker';
  const actor = profile?.name || t(...roleLabels[role]);
  const all = (data.resolution?.moves || []).filter((m) => m.assignment === a.id);
  const pending = all.find((m) => m.status === 'pending');
  const accepted = all.find((m) => m.status === 'accepted');
  const sites = inScope(role, data).filter((s) => destination(role, data, a, s.id));
  const end = endOf(data, a);
  const blank = { to: '', from: '2027-02-01', note: '', reason: '', end: '', until: '' };
  const [f, set, clear, error] = useScratch('sh-next:move:' + data.epoch + ':' + role + ':' + a.id, blank);
  const [checked, check] = useState(false);
  const update = (p: Partial<typeof f>) => {
    set({ ...f, ...p });
    check(false);
  };
  const patch = (d: State) => (d.resolution ??= {});
  const status = {
    pending: t('Waiting for staff', 'بانتظار الفريق'),
    accepted: t('Scheduled', 'مجدول'),
    cancelled: t('Cancelled', 'ملغى'),
    rejected: t('Declined', 'مرفوض'),
  };
  const scope = firm(a.site.companyId, ar);
  const context = (
    <div className="rs-date">
      {actor} · {t(...roleLabels[role])} · {scope} · <bdi>{a.id}</bdi>
    </div>
  );
  const source = (
    <div className="rs-fact">
      <div className="between">
        <strong>{t('Source assignment', 'التعيين الأصلي')}</strong>
        <bdi>{a.site.id}</bdi>
      </div>
      <p>{named(a.site, ar)}</p>
      <bdi>
        {windows.early[0]} → {end}
      </bdi>
    </div>
  );
  const conflict = overlapping(data, a, pending?.from || f.from);
  function send() {
    if (
      staff ||
      self ||
      !destination(role, data, a, f.to) ||
      !dateOk(f.from) ||
      f.from <= originalEnd ||
      pending ||
      accepted
    )
      return;
    if (
      save(
        ['Requested assignment · ' + f.to, 'طُلب التعيين · ' + f.to],
        (d) => {
          const rec = patch(d),
            rows = (rec.moves ??= []);
          if (
            !destination(role, d, a, f.to) ||
            rows.some((m) => m.assignment === a.id && ['pending', 'accepted'].includes(m.status))
          )
            return;
          rows.unshift({
            id: 'MOVE-' + (rows.length + 1),
            assignment: a.id,
            store: f.to,
            from: f.from,
            requestedBy: role,
            requester: actor,
            reason: f.note.trim(),
            status: 'pending',
          });
        },
        a.id,
      )
    )
      clear();
  }
  function decide(m: Move, status: 'accepted' | 'rejected' | 'cancelled') {
    if (!destination(role, data, a, m.store) || m.status !== 'pending' || self) return;
    if (status === 'cancelled' ? !staff && role !== 'employer' && role !== 'group' : !staff) return;
    if (status === 'accepted' && (!checked || overlapping(data, a, m.from))) return;
    if (status === 'rejected' && !f.reason.trim()) return;
    const label =
      status === 'accepted'
        ? ['Scheduled successor assignment', 'جُدوِل التعيين التالي']
        : status === 'rejected'
          ? ['Declined change request', 'رُفض طلب التغيير']
          : ['Cancelled change request', 'أُلغي طلب التغيير'];
    if (
      save(
        [label[0] + ' · ' + m.id, label[1] + ' · ' + m.id],
        (d) => {
          const record = d.resolution?.moves?.find(
            (x) => x.id === m.id && x.assignment === a.id && x.status === 'pending',
          );
          if (!record || record.store !== m.store || !destination(role, d, a, record.store)) return;
          if (status === 'accepted' && overlapping(d, a, m.from)) return;
          record.status = status;
          record.reviewer = actor;
          if (f.reason.trim()) record.decision = f.reason.trim();
        },
        a.id,
      )
    ) {
      clear();
      check(false);
    }
  }
  const changeEnd = (slot?: Move) => {
    const v = slot ? f.until : f.end;
    const old = slot ? slot.until : end;
    const allowed =
      dateOk(v) &&
      v >= (slot?.from || originalEnd) &&
      v !== old &&
      (slot
        ? !overlapping(data, a, slot.from, { id: slot.id, until: v })
        : !data.resolution?.moves?.some(
            (m) =>
              m.status === 'accepted' &&
              m.from <= v &&
              allocations.some((b) => b.personId === a.personId && b.id === m.assignment),
          ));
    return (
      <details className="rs-source">
        <summary>
          {t('End or extend assignment', 'إنهاء التعيين أو تمديده')} · <bdi>{slot?.id || a.id}</bdi>
        </summary>
        <Field label={t('New end date', 'تاريخ الانتهاء الجديد')}>
          <input
            type="date"
            min={slot?.from || originalEnd}
            value={v}
            onChange={(e) => update(slot ? { until: e.target.value } : { end: e.target.value })}
          />
        </Field>
        <p>
          {t(
            'January is historical. Overlapping dates or an end before worked hours are blocked.',
            'يناير فترة سابقة. يمنع التداخل أو إنهاء التعيين قبل الساعات المسجلة.',
          )}
        </p>
        {v && !allowed && (
          <Note tone="amber">
            {t(
              'Choose a different valid date outside any other placement.',
              'اختر تاريخًا صالحًا غير متداخل مع تعيين آخر.',
            )}
          </Note>
        )}
        {context}
        <Btn
          kind="line"
          disabled={!allowed}
          onClick={() => {
            if (!allowed || !staff) return;
            const v0 = old || t('open', 'مفتوح');
            if (
              save(
                [
                  'Assignment end · ' + (slot?.id || a.id) + ' · ' + v0 + ' → ' + v,
                  'نهاية التعيين · ' + (slot?.id || a.id) + ' · ' + v0 + ' → ' + v,
                ],
                (d) => {
                  const rec = patch(d);
                  if (slot) {
                    const current = rec.moves?.find((m) => m.id === slot.id && m.status === 'accepted');
                    if (current && current.until === old) current.until = v;
                  } else if (endOf(d, a) === old) (rec.ends ??= {})[a.id] = v;
                },
                a.id,
              )
            )
              clear();
          }}
        >
          {t('Save end date', 'حفظ تاريخ الانتهاء')}
        </Btn>
      </details>
    );
  };
  return (
    <>
      {source}
      {staff && changeEnd()}
      {error && (
        <Note tone="amber">
          {t('Draft recovery unavailable. Keep this page open.', 'تعذّر حفظ المسودة. أبقِ الصفحة مفتوحة.')}
        </Note>
      )}
      {all
        .filter((x) => !self || x.status === 'accepted')
        .map((m) => {
          const site = storeById(m.store);
          if (!site || site.companyId !== a.site.companyId) return null;
          return (
            <div className="rs-route" key={m.id}>
              <div className="between">
                <strong>{named(site, ar)}</strong>
                <Chip tone={m.status === 'accepted' ? 'green' : m.status === 'pending' ? 'amber' : 'gray'}>
                  {status[m.status]}
                </Chip>
              </div>
              <div className="between">
                <span>
                  <bdi>
                    {m.store} · {m.id}
                  </bdi>
                </span>
                <bdi>
                  {m.from} → {m.until || t('Open end', 'مفتوح')}
                </bdi>
              </div>
              {!self && (
                <small>
                  {m.requester} · {t(...roleLabels[m.requestedBy])} {m.reason && ' · ' + m.reason}
                </small>
              )}
              {!self && m.reviewer && (
                <small>
                  {m.reviewer} · {status[m.status]} {m.decision && ' · ' + m.decision}
                </small>
              )}
              {m.status === 'accepted' && (
                <>
                  <Note>
                    {t(
                      'A new placement is scheduled. Prior hours stay at the original store. No contract was created.',
                      'جُدول التعيين الجديد. تبقى الساعات السابقة في الفرع الأصلي. لم يُنشأ عقد.',
                    )}
                  </Note>
                  {staff && changeEnd(m)}
                </>
              )}
              {m.status === 'pending' && !self && (
                <>
                  {staff && (
                    <>
                      {conflict ? (
                        <Note tone="red">
                          {t(
                            'Another assignment overlaps. Review end dates or decline this request.',
                            'تداخل مع تعيين آخر. راجع التواريخ أو ارفض الطلب.',
                          )}
                        </Note>
                      ) : (
                        <Note tone="amber">
                          {t(
                            'No verified successor contract or ID evidence for these dates. The demo schedules placement only. No pay is calculated.',
                            'لا يوجد عقد موثّق أو إثبات للهوية للفترة التالية. تُجدول المعاينة التعيين فقط بلا احتساب للأجور.',
                          )}
                        </Note>
                      )}
                      <Field
                        label={t(
                          'Shared decision note · required to decline',
                          'ملاحظة مشتركة · مطلوبة للرفض',
                        )}
                      >
                        <input
                          value={f.reason}
                          onChange={(e) => update({ reason: e.target.value })}
                          maxLength={175}
                        />
                      </Field>
                      {!conflict && (
                        <label className="rs-agree">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => check(e.target.checked)}
                          />
                          {t('I reviewed the dates and warnings', 'راجعت التواريخ والتنبيهات')}
                        </label>
                      )}
                    </>
                  )}
                  {context}
                  <div className="row">
                    {staff ? (
                      <>
                        <Btn disabled={!checked || !!conflict} onClick={() => decide(m, 'accepted')}>
                          {t('Accept and schedule', 'قبول وجدولة')}
                        </Btn>
                        <Btn kind="line" disabled={!f.reason.trim()} onClick={() => decide(m, 'rejected')}>
                          {t('Decline', 'رفض')}
                        </Btn>
                      </>
                    ) : (
                      <>
                        <Btn kind="line" onClick={() => decide(m, 'cancelled')}>
                          {t('Cancel request', 'إلغاء الطلب')}
                        </Btn>
                        <Btn kind="quiet" onClick={() => switchSeat('staff', 'transfers', a.id)}>
                          {t('Open staff review', 'فتح مراجعة الفريق')}
                        </Btn>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      {!self &&
        !pending &&
        !accepted &&
        (staff ? (
          <Btn kind="line" icon="building" onClick={() => switchSeat('group', 'transfers', a.id)}>
            {t('Request from group workspace', 'طلب من مساحة المجموعة')}
          </Btn>
        ) : sites.length ? (
          <div className="rs-route">
            <h3>{t('Request a new store', 'طلب فرع جديد')}</h3>
            <p>
              {t(
                'Next period at the same company. Historical hours stay where they were worked.',
                'الفترة التالية لدى الشركة نفسها. تبقى الساعات السابقة في فرع العمل الأصلي.',
              )}
            </p>
            <Field label={t('Destination store', 'الفرع المطلوب')}>
              <select value={f.to} onChange={(e) => update({ to: e.target.value })}>
                <option value="">{t('Select store', 'اختر الفرع')}</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {named(s, ar)} · {s.id}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('From', 'من')}>
              <input
                type="date"
                min="2027-02-01"
                value={f.from}
                onChange={(e) => update({ from: e.target.value })}
              />
            </Field>
            <Field label={t('Note to staff', 'ملاحظة للفريق')}>
              <input maxLength={175} value={f.note} onChange={(e) => update({ note: e.target.value })} />
            </Field>
            {conflict && (
              <Note tone="amber">
                {t(
                  'Overlapping dates need review before acceptance.',
                  'التواريخ المتداخلة تتطلب مراجعة قبل الموافقة.',
                )}
              </Note>
            )}
            {context}
            <Btn disabled={!f.to || !dateOk(f.from) || f.from <= originalEnd} onClick={send}>
              {t('Request change', 'طلب التغيير')}
            </Btn>
          </div>
        ) : (
          <Note>
            {t(
              'There is no other authorized store for this company.',
              'لا يوجد فرع آخر مصرح به لهذه الشركة.',
            )}
          </Note>
        ))}
    </>
  );
}
