import { useState } from 'react';
import { named, useHub, when } from './hub';
import { Btn, Chip, Modal, Note, Page, I, KeyValue } from './ui';
import { managed, companyName, myHistory, teamHours } from './day';
import { PeriodCertificate } from './Certificate';
import { stateOf, display, windows, approveLine, type Allocation } from './period';
import { branchArea } from './JobModel';

export function NoAccess() {
  const { close, t } = useHub();
  return (
    <Modal close={close} title={t('Access denied', 'الوصول غير مسموح')}>
      <Note tone="red">
        {t(
          'This link is outside your access. No changes were made.',
          'هذا الرابط خارج نطاق صلاحيتك. لم تُجرَ أي تغييرات.',
        )}
      </Note>
    </Modal>
  );
}

export function HistoryLink() {
  const { role, ar, t, detail, person, data, close } = useHub();
  const a = myHistory(data, person.id, detail);
  if (role !== 'worker' || !a) return <NoAccess />;
  return (
    <Modal title={t('My work history', 'سجل عملي')} close={close}>
      <strong>{named(person, ar)}</strong>
      <p>
        {named(a.site, ar)} · <bdi>{a.id}</bdi>
      </p>
      <PeriodCertificate id={a.id} preview />
    </Modal>
  );
}

export function storeTitle(ar: boolean) {
  return companyName(managed, ar) + ' · ' + branchArea(managed, ar);
}
export function TeamReview({ a }: { a: Allocation }) {
  const { ar, t, save, person, role, personalSeat, detail, data, close } = useHub();
  const [checked, check] = useState(false);
  const row = stateOf(data).cells[a.id];
  if (!personalSeat || role !== 'employer' || detail !== a.id || !teamHours(data).includes(a))
    return <NoAccess />;
  const locked = stateOf(data).bills[managed.companyId] || stateOf(data).prepared.includes(managed.companyId);
  const store = storeTitle(ar),
    hours = display(row.early + row.late);
  const approve = () => {
    if (row.approved || locked || !checked) return;
    save(
      [
        'Hours approved · ' + named(person, false) + ' · ' + storeTitle(false) + ' · ' + a.id,
        'اعتماد الدوام · ' + named(person, true) + ' · ' + storeTitle(true) + ' · ' + a.id,
      ],
      (draft) => {
        approveLine(draft.ledger!, a, [managed], row.version);
      },
      a.id,
    );
  };
  return (
    <Modal
      title={row.approved ? t('Hours approved', 'تم اعتماد الدوام') : t('Review hours', 'مراجعة الساعات')}
      close={close}
      footer={
        <div className="day-commit">
          <div>
            <strong>{store}</strong>
            <small>
              {t('Acting as', 'بصفتك')} {named(person, ar)} · {managed.id}
            </small>
          </div>
          {row.approved || locked ? (
            <Btn onClick={close}>{t('Done', 'تم')}</Btn>
          ) : (
            <Btn disabled={!checked} onClick={approve} icon="check">
              {t('Approve hours', 'اعتماد الساعات')} ·{' '}
              <bdi>
                {hours} {t('h', 'س')}
              </bdi>
            </Btn>
          )}
        </div>
      }
    >
      <div className="day-scope">
        <I name="building" />
        <div>
          <small>{t('Store manager', 'مسؤول الفرع')}</small>
          <h3>{store}</h3>
        </div>
        <bdi>{managed.id}</bdi>
      </div>
      <div className="between">
        <strong>{named(a, ar)}</strong>
        <bdi>{a.id}</bdi>
      </div>
      <div>
        {(['early', 'late'] as const).map((b) => (
          <KeyValue
            key={b}
            label={when(windows[b][0], ar) + ' – ' + when(windows[b][1], ar)}
            value={
              <bdi>
                {display(row[b])} {t('hours', 'ساعات')}
              </bdi>
            }
          />
        ))}
        <KeyValue label={t('Total hours', 'إجمالي الساعات')} value={<bdi>{hours}</bdi>} />
      </div>
      {row.approved ? (
        <Note tone="green">
          {t('Approved for', 'اعتُمد لصالح')} {store} · <bdi>{a.id}</bdi>
        </Note>
      ) : locked ? (
        <Note>{t('Locked for payroll or invoicing.', 'مقفل للرواتب أو الفوترة.')}</Note>
      ) : (
        <label className="day-agree">
          <input type="checkbox" checked={checked} onChange={(e) => check(e.target.checked)} />
          {t('I checked these hours for ', 'راجعت الساعات لصالح ')}
          {store}
        </label>
      )}
    </Modal>
  );
}
export function StoreHours() {
  const { ar, t, open, detail, data, person } = useHub();
  const list = teamHours(data),
    active = list.find((a) => a.id === detail);
  return (
    <Page
      eyebrow={named(person, ar) + ' · ' + t('Store manager', 'مسؤول الفرع') + ' · ' + managed.id}
      title={storeTitle(ar)}
    >
      <section className="sg-card stack">
        <h2>{t('Timesheets', 'سجلات الدوام')}</h2>
        {list.map((a) => {
          const r = stateOf(data).cells[a.id];
          return (
            <div className="between" key={a.id}>
              <div>
                <h3>{named(a, ar)}</h3>
                <p className="muted">
                  <bdi>{a.id}</bdi> · {t('January 2027', 'يناير 2027')}
                </p>
              </div>
              <Chip tone={r.approved ? 'green' : 'amber'}>
                {r.approved ? t('Approved', 'معتمد') : t('Pending', 'بانتظار الاعتماد')}
              </Chip>
              <Btn kind={r.approved ? 'line' : 'main'} onClick={() => open(a.id)}>
                {r.approved ? t('View timesheet', 'عرض السجل') : t('Review hours', 'مراجعة الساعات')} ·{' '}
                <bdi>
                  {display(r.early + r.late)} {t('h', 'س')}
                </bdi>
              </Btn>
            </div>
          );
        })}
        {!list.length && (
          <Note>{t('No submitted hours at this store.', 'لا توجد ساعات مرسلة لهذا الفرع.')}</Note>
        )}
      </section>
      {detail && (active ? <TeamReview key={active.id} a={active} /> : <NoAccess />)}
    </Page>
  );
}
