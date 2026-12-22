import { CertificatePanel } from './Certificate';
import { DocumentReview, ExpiryQueue } from './DocumentReview';
import { Interview } from './Interview';
import { OwnHours } from './PeriodView';
import { Onboarding } from './Operations';
import { useState } from 'react';
import { candidateById, storeById } from '../../data/mockData';
import { useHub, roleLabels, labels, named, when, hoursPay, money, placed, type Placement } from './hub';
import { Avatar, Btn, Card, Chip, I, KeyValue, Modal, Note, Page } from './ui';
import { Mark, shiftName, unitName } from './Discover';
import { HistoryLink } from './StoreHours';
import { Case, canSee, Timeline, Progress, payStatus, badge, Difference } from './Case';
import { optionLabel } from './filters';
import Employer from './Employer';
import './work.css';

function Applications() {
  const { data, t, ar, role, person, go, save } = useHub();
  const applications = data.applications.filter((a) => role === 'staff' || a.candidateId === person.id);
  return (
    <Card title={t('Applications', 'طلبات التوظيف')} actions={<Chip>{applications.length}</Chip>}>
      {!applications.length && (
        <div className="between">
          <p className="muted">{t('No applications yet.', 'لا توجد طلبات بعد.')}</p>
          {role === 'worker' && (
            <Btn small kind="line" onClick={() => go('discover')}>
              {t('Browse roles', 'تصفّح الفرص')}
            </Btn>
          )}
        </div>
      )}
      {applications.map((a) => {
        const r = data.requests.find((r) => r.id === a.requestId)!,
          p = data.placements.find((p) => p.requestId === a.requestId && p.candidateId === a.candidateId);
        return (
          <div className="sg-logrow between" key={r.id + a.candidateId}>
            <div>
              <strong>
                {role === 'staff' ? named(candidateById(a.candidateId)!, ar) : ar ? r.titleAr : r.titleEn}
              </strong>
              <div className="muted small">
                <bdi>{r.id}</bdi> · {named(storeById(r.storeId)!, ar)}
              </div>
            </div>
            <Chip tone="blue">
              {p
                ? t(...labels[p.stage])
                : a.status === 'shortlisted'
                  ? t('Shortlisted', 'ضمن القائمة المختصرة')
                  : a.status === 'rejected'
                    ? t('Rejected', 'مرفوض')
                    : t(...labels.applied)}
            </Chip>
            {role === 'worker' && (
              <Btn kind="line" small onClick={() => go('discover', r.id)}>
                {t('Job details', 'تفاصيل الوظيفة')}
              </Btn>
            )}
            <Interview request={r} who={a.candidateId} />
            {a.profile && (
              <details className="nx-appeal">
                <summary>
                  {t('Submitted profile', 'الملف المقدّم')} · {a.profile.name}
                </summary>
                <p>
                  {a.profile.area} · {a.profile.availability.map((s) => shiftName(s, t)).join(' · ')}
                </p>
                <p>
                  {[a.profile.education, a.profile.skill, a.profile.experience].filter(Boolean).join(' · ')}
                </p>
                <small>
                  {t(
                    'Profile at submission. The work record keeps its verified identity.',
                    'الملف وقت التقديم. يحتفظ سجل العمل بهوية مستقلة للتحقق.',
                  )}
                </small>
              </details>
            )}
            {role === 'staff' && a.note && <p className="small muted">{a.note}</p>}
            {role === 'staff' &&
              !p &&
              (['shortlisted', 'rejected'] as const).map((status) => (
                <Btn
                  key={status}
                  small
                  kind="line"
                  disabled={a.status === status}
                  onClick={() =>
                    save(
                      [
                        status === 'shortlisted' ? 'Application shortlisted' : 'Application rejected',
                        status === 'shortlisted' ? 'اختير الطلب' : 'رُفض الطلب',
                      ],
                      (d) => {
                        d.applications.find(
                          (q) => q.candidateId === a.candidateId && q.requestId === r.id,
                        )!.status = status;
                        if (r.id === d.requests[0].id) {
                          d.shortlist = d.shortlist.filter((id) => id !== a.candidateId);
                          if (status === 'shortlisted') d.shortlist.push(a.candidateId);
                        }
                      },
                      r.id,
                    )
                  }
                >
                  {status === 'shortlisted' ? t('Shortlist', 'ترشيح') : t('Reject', 'رفض')}
                </Btn>
              ))}
            {role === 'staff' ? (
              <Btn
                kind="line"
                small
                onClick={() => {
                  go('people', a.candidateId + '~' + r.id);
                }}
              >
                {t('Review', 'مراجعة')}
              </Btn>
            ) : (
              !p && (
                <Btn
                  small
                  kind="quiet"
                  onClick={() =>
                    save(
                      ['Application withdrawn', 'تم سحب الطلب'],
                      (d) => {
                        const key = r.id + '~' + person.id,
                          log = d.interviews?.[key];
                        if (log?.length && log[0].status !== 'cancelled')
                          log.unshift({ ...log[0], status: 'cancelled', by: 'worker' });
                        if (r.id === d.requests[0].id && a.status === 'shortlisted')
                          d.shortlist = d.shortlist.filter((x) => x !== person.id);
                        d.applications = d.applications.filter(
                          (x) => x.requestId !== r.id || x.candidateId !== person.id,
                        );
                      },
                      r.id,
                    )
                  }
                >
                  {t('Withdraw', 'سحب الطلب')}
                </Btn>
              )
            )}
          </div>
        );
      })}
    </Card>
  );
}
function Worker() {
  const { ar, t, screen, primary: p, request: r, person: c, data, open, go } = useHub();
  const status = t(...labels[p.stage]);
  const profile = screen === 'profile',
    pay = screen === 'pay',
    invites = screen === 'invites',
    today = screen === 'today';
  const title = profile
    ? t('My profile', 'ملفي')
    : pay
      ? t('My pay', 'الأجور')
      : invites
        ? t('Invitations', 'الدعوات')
        : today
          ? t('Today', 'اليوم')
          : t('Shifts & hours', 'الورديات والساعات');
  const titleRow = (
    <div className="row">
      <Mark r={r} />
      <div>
        <h3>{ar ? r.titleAr : r.titleEn}</h3>
        <p className="muted small">
          {named(storeById(r.storeId)!, ar)} · <bdi>{r.id}</bdi>
        </p>
      </div>
    </div>
  );
  const action =
    p.stage === 'invited'
      ? t('Review invitation', 'مراجعة الدعوة')
      : p.stage === 'confirmed'
        ? t('Log hours', 'تسجيل الساعات')
        : p.stage === 'disputed'
          ? t('Review dispute', 'مراجعة الاعتراض')
          : t('View placement', 'عرض التعيين');
  const next = (
    <Btn onClick={() => (p.stage === 'invited' ? go('discover') : open(p.id))}>
      {action}
      <I name="arrow-right" />
    </Btn>
  );
  if (profile) {
    const docs = [
      [t('Civil ID', 'البطاقة المدنية'), c.idCardStatus === 'Verified', optionLabel(c.idCardStatus, ar)],
      [t('Résumé', 'السيرة الذاتية'), c.hasResume],
      [t('Intro video', 'الفيديو التعريفي'), c.hasVideo],
      [t('Bank details', 'البيانات المصرفية'), !!c.bankName],
    ] as const;
    return (
      <Page title={title}>
        <div className="grid2">
          <Card className="stack">
            <div className="row">
              <Avatar candidate={c} size={64} />
              <div>
                <h2>{named(c, ar)}</h2>
                <span className="muted">
                  {ar ? c.homeAreaAr : c.homeArea} · <bdi>{c.id}</bdi>
                </span>
              </div>
            </div>
            <Chip tone={c.profileComplete ? 'green' : 'amber'}>
              {c.profileComplete
                ? t('Profile complete', 'الملف مكتمل')
                : t('Incomplete profile', 'ملف غير مكتمل')}
            </Chip>
            <h3>{t('Skills', 'المهارات')}</h3>
            <div className="row">
              {c.skills.map((s) => (
                <Chip key={s} tone="blue">
                  {optionLabel(s, ar)}
                </Chip>
              ))}
            </div>
            <KeyValue
              label={t('Available', 'التوفر')}
              value={c.availability.map((x) => shiftName(x, t)).join(' · ')}
            />
          </Card>
          <Card title={t('Documents & verification', 'المستندات والتحقق')}>
            <div className="stack">
              {docs.map(([label, ok, status]) => (
                <KeyValue
                  label={label}
                  key={label}
                  value={
                    <Chip tone={ok ? 'green' : 'amber'}>
                      {status || (ok ? t('On file', 'متوفر') : t('Missing', 'غير متوفر'))}
                    </Chip>
                  }
                />
              ))}
              {c.idCardStatus !== 'Verified' ? (
                <Note tone="amber">
                  {t(
                    'A verified civil ID is required to accept work. Ask support to check your document status.',
                    'يتطلب قبول العمل توثيق البطاقة المدنية. اطلب من الدعم مراجعة حالة المستندات.',
                  )}
                </Note>
              ) : (
                <Note tone="green">{t('Your civil ID is verified.', 'بطاقتك المدنية موثّقة.')}</Note>
              )}
            </div>
          </Card>
        </div>
        <Onboarding />
        <DocumentReview candidateId={c.id} />
        <CertificatePanel candidateId={c.id} />
      </Page>
    );
  }
  return (
    <Page
      title={title}
      eyebrow={today ? named(c, ar) : undefined}
      actions={
        invites ? (
          <Btn kind="line" icon="compass" onClick={() => go('discover')}>
            {t('Discover', 'اكتشف')}
          </Btn>
        ) : undefined
      }
    >
      {invites ? (
        <>
          <Card title={t('Work invitations', 'دعوات العمل')}>
            {data.placements
              .filter((x) => x.candidateId === c.id)
              .map((x) => (
                <div key={x.id}>
                  <Row p={x} />
                  <Btn small kind="line" onClick={() => go('discover', x.requestId)}>
                    {t('Job details', 'تفاصيل الوظيفة')}
                  </Btn>
                </div>
              ))}
          </Card>
          <Applications />
        </>
      ) : (
        <>
          {pay && <OwnHours />}
          <div className="sg-work-split">
            <div className="stack">
              <Card className="stack">
                <div className="between">
                  {titleRow}
                  <Chip tone={badge(p)}>{status}</Chip>
                </div>
                <Progress p={p} />
                {pay ? (
                  <div className="sg-balance">
                    <div>{payStatus(p, t)}</div>
                    <strong dir="ltr">{money(p.hours ? hoursPay(p) : 0)}</strong>
                    <div>
                      {p.hours > 0 && (
                        <bdi>
                          {p.hours} {t('h', 'س')} ·{' '}
                        </bdi>
                      )}
                      {p.rate ? (
                        <>
                          <bdi>{money(p.rate)}</bdi> {unitName(p, t)}
                        </>
                      ) : (
                        t('Rate pending', 'بانتظار الأجر')
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="sg-slip tight">
                    <strong>
                      {p.stage === 'confirmed'
                        ? t('Your confirmed shift', 'ورديتك المؤكدة')
                        : p.hours
                          ? t('Timesheet', 'كشف الساعات')
                          : t('Requested shift', 'الوردية المطلوبة')}
                    </strong>
                    <KeyValue
                      label={r.shifts.map((x) => shiftName(x, t)).join(' · ')}
                      value={when(p.shiftDate || r.startDate, ar)}
                    />
                    {p.hours > 0 ? (
                      <KeyValue
                        label={t('Reported hours', 'الساعات المسجّلة')}
                        value={
                          <bdi>
                            {p.hours} {t('h', 'س')}
                          </bdi>
                        }
                      />
                    ) : (
                      <KeyValue label={t('Ends', 'تنتهي')} value={when(r.endDate, ar)} />
                    )}
                  </div>
                )}
                {p.reason && <Difference p={p} />}
                {pay && p.adjustment !== 0 && (
                  <KeyValue
                    label={t('Payroll adjustment', 'تعديل الراتب')}
                    value={<bdi>{money(p.adjustment)}</bdi>}
                  />
                )}
                {!placed(p) && !pay && (
                  <Note>
                    {p.stage === 'accepted'
                      ? t(
                          'Invitation accepted. Staff assignment and employer confirmation are next.',
                          'تم قبول الدعوة. الخطوة التالية إسناد الوردية ثم تأكيد صاحب العمل.',
                        )
                      : t(
                          'No confirmed shift. Check the invitation status before travelling.',
                          'لا توجد وردية مؤكدة. راجع حالة الدعوة قبل التوجه للعمل.',
                        )}
                  </Note>
                )}
                <div className="between">
                  {next}
                  {!pay && (
                    <Btn kind="quiet" icon="wallet" onClick={() => go('pay')}>
                      {t('My pay', 'الأجور')}
                    </Btn>
                  )}
                </div>
              </Card>
              {today && <Applications />}
            </div>
            <Card>
              <Timeline p={p} />
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
function Row({ p }: { p: Placement }) {
  const { role, data, t, ar, open } = useHub(),
    c = candidateById(p.candidateId)!,
    r = data.requests.find((x) => x.id === p.requestId)!;
  const handoff = data.contacts.find(
    (x) => x.placementId === p.id && x.action === 'handoff' && x.stage === p.stage,
  );
  return (
    <button data-item={p.id} className="sg-work-row" onClick={() => open(p.id)}>
      {role === 'worker' ? <Mark r={r} /> : <Avatar candidate={c} />}
      <div>
        <b>{role === 'worker' ? (ar ? r.titleAr : r.titleEn) : named(c, ar)}</b>
        <p className="small muted">
          <bdi>{r.id}</bdi> · {named(storeById(r.storeId)!, ar)}
        </p>
        {handoff && role === 'staff' && (
          <span className="small">
            {t('Support handoff', 'إحالة من الدعم')} · {handoff.note}
          </span>
        )}
      </div>
      <div className="sg-row-q">
        {p.hours > 0 ? (
          <bdi>
            {p.correction ? p.firstHours + ' → ' : ''}
            {p.hours} {t('h', 'س')}
          </bdi>
        ) : (
          <span className="muted small">{when(r.startDate, ar)}</span>
        )}
      </div>
      <Chip tone={badge(p)}>
        {p.appeals?.some((a) => a.status !== 'resolved')
          ? t('Open appeal', 'تظلّم مفتوح')
          : t(...labels[p.stage])}
      </Chip>
      <I name="chevron-right" />
    </button>
  );
}
function Queue() {
  const { t, data, ar } = useHub(),
    [q, query] = useState(''),
    [selected, select] = useState('all');
  const rows = data.placements
    .filter((p) => {
      const c = candidateById(p.candidateId)!,
        r = data.requests.find((r) => r.id === p.requestId)!;
      const include =
        selected === 'all' ||
        (selected === 'review' && ['disputed', 'rejected', 'corrected', 'accepted'].includes(p.stage)) ||
        (selected === 'handoff' &&
          data.contacts.some((l) => l.placementId === p.id && l.action === 'handoff' && l.stage === p.stage));
      return (
        include &&
        [
          p.id,
          p.candidateId,
          p.requestId,
          c.nameEn,
          c.nameAr,
          r.titleEn,
          r.titleAr,
          t(...labels[p.stage]),
          named(storeById(r.storeId)!, ar),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase().trim())
      );
    })
    .sort((a, b) => Number(b.id === data.current) - Number(a.id === data.current));
  return (
    <Page
      title={t('Assignments', 'التعيينات')}
      hint={t(
        'Review acceptances, resolve disputed hours and follow up with support.',
        'راجع الدعوات المقبولة واعتراضات الساعات وتابع إحالات الدعم.',
      )}
    >
      <Card>
        <div className="tight">
          <input
            data-search=""
            type="search"
            placeholder={t('Search by worker, request or invitation', 'ابحث باسم العامل أو الطلب أو الدعوة')}
            aria-label={t('Search assignments', 'بحث في التعيينات')}
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          <div className="row">
            {[
              ['all', t('All cases', 'الكل')],
              ['review', t('Needs review', 'للمراجعة')],
              ['handoff', t('Handoffs', 'الإحالات')],
            ].map(([value, label]) => (
              <Btn
                key={value}
                small
                kind={selected === value ? 'main' : 'quiet'}
                aria-pressed={selected === value}
                onClick={() => select(value)}
              >
                {label}
              </Btn>
            ))}
            <b className="muted small">{rows.length}</b>
          </div>
        </div>
        {rows.map((p) => (
          <Row key={p.id} p={p} />
        ))}
        {!rows.length && <p className="sg-logrow muted">{t('No matching cases.', 'لا حالات مطابقة.')}</p>}
      </Card>
      <Applications />
      <ExpiryQueue />
    </Page>
  );
}
export function Brick({ dismiss }: { dismiss: () => void }) {
  const hub = useHub(),
    { role, t, primary: p, inspect, go } = hub;
  const allowed = canSee(p, hub) || (role === 'finance' && p.hours > 0) || role === 'support';
  const prepare = allowed && p.stage === 'disputed' && (role === 'staff' || role === 'worker');
  return (
    <Modal title="Reply Card / Brick Artifact" close={dismiss}>
      <div className="row">
        <Chip tone="blue">
          <I name="sparkles" size={15} /> {t('Brick', 'بريك')}
        </Chip>
        <span className="muted small">
          Agent-only · {t('Local simulation', 'محاكاة محلية')} · {t(...roleLabels[role])}
        </span>
      </div>
      {!allowed ? (
        <Note>
          {t(
            'No active placement in this scope. Brick can only see records available to your role.',
            'لا يوجد تعيين نشط ضمن هذه الصلاحية. يعرض بريك السجلات المتاحة لدورك فقط.',
          )}
        </Note>
      ) : (
        <>
          <div className="between">
            <h3>
              <bdi>
                {p.requestId} · {p.id}
              </bdi>
            </h3>
            <Chip tone={badge(p)}>{t(...labels[p.stage])}</Chip>
          </div>
          {p.reason ? (
            <>
              <Difference p={p} />
              <p>
                {p.correction
                  ? t(
                      'The correction is recorded once. Payroll and invoicing read the same hours.',
                      'سُجّل التصحيح مرة واحدة. تستند الرواتب والفوترة إلى الساعات نفسها.',
                    )
                  : t(
                      'The employer questioned the submitted hours. Pay and billing stay on hold until the correction is approved.',
                      'اعترض صاحب العمل على الساعات المرسلة. يتوقف الصرف وإصدار الفاتورة حتى اعتماد التصحيح.',
                    )}
              </p>
            </>
          ) : (
            <p>
              {t(
                'Review the latest action and the next step in this case.',
                'راجع آخر إجراء والخطوة التالية في هذه الحالة.',
              )}
            </p>
          )}
          {role === 'delegate' && (
            <Note tone="amber">
              {t(
                'Only the employer can approve. Brick cannot approve on your behalf.',
                'الاعتماد لصاحب العمل فقط. لا يمكن لبريك الاعتماد نيابة عنك.',
              )}
            </Note>
          )}
          {prepare ? (
            <Btn icon="pen-line" onClick={() => go(role === 'staff' ? 'queue' : 'invites', p.id + '~review')}>
              {t('Prepare correction for review', 'تجهيز التصحيح للمراجعة')}
            </Btn>
          ) : (
            <Btn kind="line" onClick={() => inspect(p)}>
              {t('Open record', 'عرض السجل')}
            </Btn>
          )}
        </>
      )}
    </Modal>
  );
}
export default function Work() {
  const hub = useHub(),
    { role, t, detail, data, close } = hub,
    [id, mode] = detail.split('~');
  const p = data.placements.find((x) => x.id === id);
  return (
    <>
      {role === 'worker' ? <Worker /> : role === 'staff' ? <Queue /> : <Employer />}
      {detail && hub.personalSeat && role === 'worker' && hub.screen === 'profile' ? (
        <HistoryLink />
      ) : (
        detail &&
        (p && canSee(p, hub) ? (
          <Case
            key={detail}
            p={p}
            prepared={mode === 'review' && p.stage === 'disputed' && (role === 'worker' || role === 'staff')}
          />
        ) : (
          <Modal title={t('Unavailable', 'غير متاح')} close={close}>
            <Note tone="amber">
              {p?.stage === 'expired'
                ? t(
                    'This invitation link expired. It can no longer be accepted.',
                    'انتهت صلاحية رابط الدعوة ولم يعد القبول متاحًا.',
                  )
                : t(
                    'This link is outside your current access or has expired.',
                    'انتهت صلاحية الرابط أو أنه خارج نطاق صلاحيتك.',
                  )}
            </Note>
          </Modal>
        ))
      )}
    </>
  );
}
