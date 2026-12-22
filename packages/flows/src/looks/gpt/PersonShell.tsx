import { type ReactNode } from 'react';
import { useHub, roleLabels, named, money, when } from './hub';
import { Btn, I, Avatar } from './ui';
import { Coast } from './Coast';
import { jobInfo, unitName } from './JobModel';
import { PeriodCertificate } from './Certificate';
import { storeTitle } from './StoreHours';
import { teamHours, managed, workHistory, myHistory } from './day';
import { display, stateOf } from './period';
import wordmark from './studenthub.svg';
import './person.css';

export function PersonShell({
  children,
  compare,
  tools,
  language,
  theme,
  extraNav,
}: {
  children: ReactNode;
  compare: ReactNode;
  tools: (kind: 'switch' | 'preview' | 'find' | 'brick' | 'more') => void;
  language: ReactNode;
  theme: ReactNode;
  extraNav: ReactNode;
}) {
  const { t, person, screen, role, personalSeat, switchSeat: jump } = useHub();
  const home = () => (personalSeat ? jump('worker', 'home') : jump(role));
  const items = [
    ['home', t('Home', 'الرئيسية'), 'home'],
    ['discover', t('Jobs', 'الوظائف'), 'compass'],
    ['shifts', t('My work', 'عملي'), 'calendar-days'],
    ['hours', t('Store', 'الفرع'), 'building'],
    ['profile', t('Profile', 'ملفي'), 'user'],
  ];
  const nav = (
    <nav className="day-nav" aria-label={t('Main', 'الرئيسية')}>
      {personalSeat
        ? items.map(([name, label, icon]) => (
            <button
              key={name}
              data-nav={name}
              aria-current={
                screen === name || (name === 'shifts' && ['pay', 'invites', 'today'].includes(screen))
                  ? 'page'
                  : undefined
              }
              onClick={() => jump(name === 'hours' ? 'employer' : 'worker', name)}
            >
              <I name={icon} />
              <span>{label}</span>
            </button>
          ))
        : extraNav}
    </nav>
  );
  return (
    <div className="sg-shell day-shell">
      <header className="day-top">
        <button className="sg-brand" aria-label={t('StudentHub home', 'الرئيسية')} onClick={home}>
          <img src={wordmark} alt="StudentHub" />
        </button>
        {nav}
        <div className="day-tools">
          <button className="day-search" onClick={() => tools('find')} aria-label={t('Search', 'البحث')}>
            <I name="search" />
            <span>{t('Search', 'البحث')}</span>
            <kbd>⌘ / Ctrl K</kbd>
          </button>
          {compare}
          {language}
          <span className="day-desktop">{theme}</span>
          {personalSeat ? (
            <button
              className="day-options"
              aria-label={t('More options', 'خيارات أخرى')}
              onClick={() => tools('more')}
            >
              <Avatar candidate={person} size={33} />
              <I name="chevron-down" size={14} />
            </button>
          ) : (
            <button className="day-account" onClick={() => tools('switch')}>
              <I name="layers" />
              <span>
                <small>{t('Demo', 'تجريبي')}</small> {t(...roleLabels[role])}
              </span>
              <I name="chevron-down" size={13} />
            </button>
          )}
        </div>
      </header>
      {children}
      {nav}
    </div>
  );
}

function StoreArt() {
  return (
    <svg className="day-art" viewBox="0 0 156 106" fill="none" aria-hidden="true">
      <path fill="#72ccb1" opacity=".4" d="M0 106a66 66 0 0 1 66-66 95 95 0 0 1 90-40v106Z" />
      <circle fill="#ffb062" cx="108" cy="36" r="26" />
      <path fill="#275d54" d="M123 106c2-28 14-49 25-53-2 18-4 22-10 30 6-5 14-8 18-8v31" />
      <path d="M30 100V48h90v52" fill="#fff9e8" />
      <path fill="#89dbc6" d="M30 48h90v22L30 52" />
      <path fill="#1c4c51" d="M39 64h27v36H39zm34 0h38v27H73z" />
      <path d="M42 67h21v30H42zm33 0h33v21H75z" fill="#57ae9e" />
      <path d="m42 73 7-6h10L42 84Zm33 2 9-8h16L78 88h-3Z" fill="#95dcca" />
      <path stroke="#244a50" strokeWidth="3" d="M92 64v26m-52-9h24" />
      <path
        d="M38 30h74l12 18v5a7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0v-5Z"
        fill="#fff9e8"
      />
      {[0, 2, 4, 6].map((i) => (
        <path
          key={i}
          fill="#05866e"
          d={'M' + (38 + (i * 74) / 7) + ' 30h10.58L' + (40 + 14 * i) + ' 48v5a7 7 0 0 1-14 0v-5Z'}
        />
      ))}
      <path d="M38 29h74" stroke="#12574b" strokeWidth="5" strokeLinecap="round" />
      <path d="M23 104h106" stroke="#277365" strokeWidth="9" strokeLinecap="round" />
      <path d="M23 17q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" fill="#139078" />
    </svg>
  );
}

export function Home() {
  const h = useHub();
  const { ar, t, person, request: r, primary: p, data, switchSeat: jump, go, inspect } = h;
  const j = jobInfo(r, h),
    canAccept = j.canAccept && !j.changed;
  const roster = teamHours(data),
    row = roster[0],
    hours = row && stateOf(data).cells[row.id];
  const history = myHistory(data, person.id, workHistory.id);
  const first = named(person, ar).split(' ')[0];
  return (
    <div className="day-wrap">
      <div className="day-greeting">
        <h1>
          {t('Hello, ', 'أهلًا، ')}
          {first}
          <span>.</span>
        </h1>
        <span>
          {t('January 2027', 'يناير 2027')} <i /> {t('Demo', 'تجريبي')}
        </span>
      </div>
      <div className="day-tasks">
        <article className="day-card day-offer">
          <div className="day-picture">
            <Coast />
            <div className="day-tag">
              <div className="day-owner">
                <I name="user" size={15} />
                {t('Personal', 'شخصي')}
              </div>
              <p className="day-kind">
                {j.changed
                  ? t('Pay changed', 'تغيّر الأجر')
                  : j.invited && !j.closed
                    ? t('Work invitation', 'دعوة للعمل')
                    : j.status}
              </p>
            </div>
            <h2>{j.title}</h2>
            <div className="day-where">
              <I name="map-pin" size={16} />
              {j.store}
            </div>
          </div>
          <div className="day-terms">
            <div>
              <bdi>{money(p.rate)}</bdi> {unitName(p, t)}
            </div>
            <div>
              {when(r.startDate, ar)} <span>·</span> <bdi>{j.window}</bdi>
            </div>
          </div>
          <div className="day-inset">
            <p className="day-note">
              {j.changed
                ? t('Review both amounts before accepting.', 'راجع المبلغين قبل القبول.')
                : canAccept
                  ? j.example
                    ? t(
                        'Eligible · Example shift. The employer confirms placement.',
                        'مؤهل · وقت الوردية مثال. يؤكّد صاحب العمل التعيين.',
                      )
                    : j.next
                  : j.next}
            </p>
            {canAccept && (
              <button data-return-to="message" className="day-message" onClick={() => go('discover', r.id)}>
                {t('Message', 'الرسالة')} · “{j.suggested}” <I name="pen-line" size={12} />
              </button>
            )}
            <div className="day-buttons">
              <Btn kind="line" data-return-to="invitation" onClick={() => go('discover', r.id)}>
                {t('Details', 'التفاصيل')}
              </Btn>
              {canAccept ? (
                <Btn onClick={() => j.respond(true, j.suggested)}>
                  {t('Accept invitation', 'قبول الدعوة')}
                  <I name="arrow-right" size={16} />
                </Btn>
              ) : j.invited ? (
                <Btn data-return-to="review" onClick={() => go('discover', r.id)}>
                  {t('Review invitation', 'مراجعة الدعوة')}
                </Btn>
              ) : (
                <Btn data-return-to="track" onClick={() => inspect(p)}>
                  {t('Track progress', 'متابعة الطلب')}
                  <I name="arrow-right" size={16} />
                </Btn>
              )}
            </div>
          </div>
        </article>
        <article className="day-card day-shop">
          <div className="day-picture">
            <StoreArt />
            <div className="day-tag">
              <div className="day-owner">
                <I name="building" size={15} />
                {t('Store manager', 'مسؤول الفرع')}
              </div>
              <p className="day-kind">
                {t('Timesheet', 'سجل الدوام')} · <bdi>{managed.id}</bdi>
              </p>
            </div>
            <h2>
              {storeTitle(ar)
                .split(' · ')
                .map((s) => (
                  <span key={s}>{s}</span>
                ))}
            </h2>
          </div>
          {row && hours ? (
            <>
              <div className="day-worker">
                <div>
                  <b>{named(row, ar)}</b>
                  <small>
                    {t('Assignment', 'تعيين')} <bdi>{row.id}</bdi>
                  </small>
                </div>
                <strong>
                  <bdi>{display(hours.early + hours.late)}</bdi> {t('h', 'س')}
                </strong>
              </div>
              <div className="day-inset">
                <p className="day-note">
                  {hours.approved
                    ? t('Hours approved', 'تم اعتماد الدوام')
                    : t('Waiting for your approval', 'بانتظار اعتمادك')}
                </p>
                <Btn
                  data-return-to="hours"
                  className="day-review"
                  onClick={() => jump('employer', 'hours', row.id)}
                >
                  {hours.approved ? t('View timesheet', 'عرض السجل') : t('Review hours', 'مراجعة الساعات')}
                  <I name="arrow-right" size={16} />
                </Btn>
              </div>
            </>
          ) : (
            <div className="day-inset">
              {t('No timesheets awaiting approval.', 'لا توجد سجلات بانتظار الاعتماد.')}
            </div>
          )}
        </article>
      </div>
      {history && (
        <article className="day-card day-history">
          <span className="day-paper">
            <I name="file-check" size={25} />
          </span>
          <button data-return-to="history" onClick={() => go('profile', history.id)}>
            <small>{t('Personal', 'شخصي')}</small>
            <h2>{t('My work-history certificate', 'شهادة سجل عملي')}</h2>
            <p>
              {named(history.site, ar)} · <bdi>{history.id}</bdi>
            </p>
          </button>
          <PeriodCertificate compact />
        </article>
      )}
      <div className="day-shortcuts">
        {[
          ['invites', 'mail', t('Invitations', 'الدعوات')],
          ['pay', 'wallet', t('My pay', 'الأجور')],
          ['today', 'calendar-days', t('Today', 'اليوم')],
        ].map(([s, icon, label]) => (
          <button key={s} onClick={() => go(s)}>
            <I name={icon} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
