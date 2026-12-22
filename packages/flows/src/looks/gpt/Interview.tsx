import { useState } from 'react';
import { candidateById, storeById, type WorkRequest } from '../../data/mockData';
import { useHub, named, roleLabels, when } from './hub';
import { Btn, Modal, Note, Field, Chip } from './ui';

// A local appointment is separate from the placement and every offer decision.
export function Interview({ request: r, who }: { request: WorkRequest; who: string }) {
  const { role, data, t, ar, person, save } = useHub();
  const worker = role === 'worker',
    k = r.id + '~' + who,
    history = data.interviews?.[k] ?? [],
    last = history[0];
  const [open, show] = useState(false),
    [date, day] = useState(last?.date ?? ''),
    [time, clock] = useState(last?.time ?? '');
  const app = data.applications.find((a) => a.requestId === r.id && a.candidateId === who);
  const placement = data.placements.find((p) => p.requestId === r.id && p.candidateId === who);
  const ended = r.status === 'Closed' || r.status === 'Filled' || app?.status === 'rejected' || !!placement;
  if (
    !app ||
    (worker && (person.id !== who || !last)) ||
    (role === 'employer' && (r.companyId !== data.requests[0].companyId || app.status !== 'shortlisted')) ||
    (!worker && role !== 'employer' && role !== 'staff') ||
    (ended && !last)
  )
    return null;
  const status = {
    scheduled: t('Awaiting reply', 'بانتظار الرد'),
    confirmed: t('Confirmed', 'مؤكدة'),
    unavailable: t('New time requested', 'طلب وقت بديل'),
    cancelled: t('Cancelled', 'ملغاة'),
  };
  const valid =
    !!date &&
    date >= '2026-12-22' &&
    !!time &&
    (!last || date !== last.date || time !== last.time || last.status === 'cancelled');
  function act(action: keyof typeof status) {
    if (
      ended ||
      worker !== (action === 'confirmed' || action === 'unavailable') ||
      (action === 'scheduled' ? !valid : !last || last.status === 'cancelled')
    )
      return;
    const entry = {
      date: action === 'scheduled' ? date : last.date,
      time: action === 'scheduled' ? time : last.time,
      by: role,
      status: action,
    };
    if (
      save(
        ['Interview · ' + action, 'مقابلة · ' + status[action]],
        (d) => {
          ((d.interviews ??= {})[k] ??= []).unshift(entry);
        },
        k,
      )
    )
      show(false);
  }
  return (
    <>
      <Btn
        small
        kind="line"
        onClick={() => {
          day(last?.date ?? '');
          clock(last?.time ?? '');
          show(true);
        }}
      >
        {last
          ? t('Interview', 'المقابلة') + ' · ' + (ended ? t('Closed', 'مغلقة') : status[last.status])
          : t('Schedule interview', 'جدولة مقابلة')}
      </Btn>
      {last && !ended && last.status !== 'cancelled' && (
        <bdi className="small">
          {when(last.date, ar)} · {last.time}
        </bdi>
      )}
      {open && (
        <Modal title={t('Interview', 'مقابلة') + ' · ' + r.id} close={() => show(false)}>
          <h3>
            {named(candidateById(who)!, ar)} · {ar ? r.titleAr : r.titleEn}
          </h3>
          <p>
            {named(storeById(r.storeId)!, ar)} · {t('Kuwait time', 'بتوقيت الكويت')}
          </p>
          <Note>
            {t(
              'Demo appointment at the store. No message is sent. The interview does not change your application status.',
              'موعد تجريبي في الفرع دون إرسال رسالة. لا تغيّر المقابلة حالة الطلب.',
            )}
          </Note>
          {last && (
            <div className="between">
              <bdi>
                {when(last.date, ar)} · {last.time}
              </bdi>
              <Chip>{ended ? t('Closed', 'مغلقة') : status[last.status]}</Chip>
            </div>
          )}
          {!ended &&
            (worker ? (
              last.status === 'scheduled' && (
                <div className="row">
                  <Btn onClick={() => act('confirmed')}>{t('Confirm interview', 'تأكيد المقابلة')}</Btn>
                  <Btn kind="line" onClick={() => act('unavailable')}>
                    {t('Request another time', 'طلب وقت آخر')}
                  </Btn>
                </div>
              )
            ) : (
              <>
                <Field label={t('Date', 'التاريخ')}>
                  <input type="date" value={date} min="2026-12-22" onChange={(e) => day(e.target.value)} />
                </Field>
                <Field label={t('Start time', 'وقت البدء')}>
                  <input type="time" value={time} onChange={(e) => clock(e.target.value)} />
                </Field>
                <div className="row">
                  <Btn disabled={!valid} onClick={() => act('scheduled')}>
                    {t('Save appointment', 'حفظ الموعد')}
                  </Btn>
                  {last && last.status !== 'cancelled' && (
                    <Btn kind="line" onClick={() => act('cancelled')}>
                      {t('Cancel interview', 'إلغاء المقابلة')}
                    </Btn>
                  )}
                </div>
              </>
            ))}
          {history.map((x, i) => (
            <div className="sg-logrow between small" key={i}>
              <bdi>
                {when(x.date, ar)} · {x.time}
              </bdi>
              <b>
                {t(...roleLabels[x.by])} · {status[x.status]}
              </b>
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
