import { useState } from 'react';
import { useHub, named } from './hub';
import { companies, stores } from '../../data/mockData';
import { useScratch, useSpace } from './space';
import { describe, canVisit, isBusiness } from './routesNext';
import { Btn, Modal, I, Note, Field, Chip } from './ui';
import { normalize } from './filters';

export function SupportForm() {
  const { t, data, save, role, detail } = useHub(),
    { navigate } = useSpace();
  const staff = role === 'support';
  const [q, set, clear] = useScratch(data, 'help:' + role, {
    topic: ['profile', 'access', 'pay'].includes(detail) ? detail : 'certificate',
    message: '',
  });
  const [reply, write, remove] = useScratch<Record<number, string>>(data, 'reply', {});
  const rows = data.journey?.support || [];
  const topics: Record<string, string> = {
    certificate: t('Certificate', 'شهادة'),
    profile: t('My profile', 'ملفي'),
    pay: t('Pay or hours', 'الأجور أو الساعات'),
    access: t('Company access', 'صلاحيات الشركة'),
  };
  return (
    <div className="nx-flow">
      <h1>{staff ? t('Support inbox', 'صندوق الدعم') : t('Get support', 'التواصل مع الدعم')}</h1>
      <div className="nx-split">
        {!staff && (
          <div className="nx-list stack">
            <Field label={t('What needs attention?', 'كيف نساعدك؟')}>
              <select value={q.topic} onChange={(e) => set({ ...q, topic: e.target.value })}>
                {Object.entries(topics).map(([key, title]) => (
                  <option key={key} value={key}>
                    {title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('Fictional details only', 'بيانات تجريبية فقط')}>
              <textarea
                rows={4}
                value={q.message}
                maxLength={360}
                onChange={(e) => set({ ...q, message: e.target.value })}
              />
            </Field>
            <Btn
              disabled={!q.message.trim()}
              onClick={() => {
                if (
                  save(
                    ['Support request opened', 'فتح طلب دعم'],
                    (d) => {
                      (d.journey!.support ??= []).push({ ...q, by: role });
                    },
                    'T-' + (rows.length + 1),
                  )
                ) {
                  clear();
                  set({ ...q, message: '' });
                }
              }}
            >
              {t('Open demo ticket', 'فتح تذكرة تجريبية')}
            </Btn>
            <button
              className="nx-link"
              onClick={() =>
                navigate(
                  q.topic === 'access'
                    ? 'worker/access'
                    : q.topic === 'pay'
                      ? 'worker/pay'
                      : q.topic === 'profile'
                        ? 'worker/account'
                        : 'worker/history',
                )
              }
            >
              {q.topic === 'access'
                ? t('Review my access', 'مراجعة صلاحياتي')
                : q.topic === 'pay'
                  ? t('Open my pay', 'عرض أجري')
                  : q.topic === 'profile'
                    ? t('Edit profile', 'تعديل الملف')
                    : t('Open my certificates', 'عرض شهاداتي')}
            </button>
          </div>
        )}
        <div className="nx-list stack">
          <h2>{staff ? t('Requests', 'الطلبات') : t('My tickets', 'تذاكري')}</h2>
          {!rows.length && <p>{t('No tickets yet.', 'لا توجد تذاكر بعد.')}</p>}
          {rows
            .map((r, i) => (
              <div className="tight" key={i}>
                <div className="between">
                  <strong>
                    T-{i + 1} · {topics[r.topic]}
                  </strong>
                  <Chip>
                    {r.closed
                      ? t('Closed', 'مغلقة')
                      : r.handoff
                        ? t('With support', 'لدى الدعم')
                        : t('Open', 'مفتوحة')}
                  </Chip>
                </div>
                <p>{r.message}</p>
                {r.response && <Note>{r.response}</Note>}
                {!r.closed && staff && (
                  <>
                    <Btn
                      small
                      kind="line"
                      disabled={r.handoff}
                      onClick={() =>
                        save(
                          ['Support took ownership', 'استلام تذكرة الدعم'],
                          (d) => {
                            d.journey!.support![i].handoff = true;
                          },
                          'T-' + (i + 1),
                        )
                      }
                    >
                      {t('Take ownership', 'استلام التذكرة')}
                    </Btn>
                    <Field label={t('Response to requester', 'الرد على مقدم الطلب')}>
                      <textarea
                        value={reply[i] || ''}
                        onChange={(e) => write({ ...reply, [i]: e.target.value })}
                      />
                    </Field>
                    <Btn
                      disabled={!r.handoff || !reply[i]?.trim()}
                      onClick={() => {
                        if (
                          save(
                            ['Support response recorded', 'توثيق رد الدعم'],
                            (d) => {
                              Object.assign(d.journey!.support![i], { closed: true, response: reply[i] });
                            },
                            'T-' + (i + 1),
                          )
                        ) {
                          remove();
                          write({ ...reply, [i]: '' });
                        }
                      }}
                    >
                      {t('Reply and close', 'الرد والإغلاق')}
                    </Btn>
                  </>
                )}
                {!staff && r.closed && (
                  <Btn
                    kind="line"
                    onClick={() =>
                      save(
                        ['Ticket reopened', 'إعادة فتح التذكرة'],
                        (d) => {
                          d.journey!.support![i].closed = false;
                        },
                        'T-' + (i + 1),
                      )
                    }
                  >
                    {t('Reopen', 'إعادة فتح')}
                  </Btn>
                )}
              </div>
            ))
            .reverse()}
        </div>
        {staff && (
          <div className="stack">
            <Btn kind="line" onClick={() => navigate('support/cases')}>
              {t('Placement handoffs', 'تحويلات التعيين')}
            </Btn>
            <Note>
              {t(
                'Support can reply and hand off a case. Issuance and financial edits require separate access.',
                'يمكن للدعم الرد وتحويل الحالة. تتطلب الشهادات والحسابات صلاحية منفصلة.',
              )}
            </Note>
          </div>
        )}
      </div>
    </div>
  );
}

export function Utilities() {
  const { t, ar, data, screen, detail, open, close, go, role, save } = useHub();
  const { navigate } = useSpace();
  const member = data.business?.membership;
  const site = stores.find((s) => s.id === (data.business?.pending || member?.site));
  function decide(status: 'approved' | 'declined' | 'revoked') {
    if (!site || role !== 'admin' || screen !== 'permissions') return;
    save(
      [
        'Schedule access · ' + status,
        'وصول الجدول · ' +
          t(status, status === 'approved' ? 'موافقة' : status === 'revoked' ? 'إلغاء' : 'رفض'),
      ],
      (d) => {
        const b = d.business;
        if (
          !b ||
          (status === 'revoked'
            ? b.membership?.site !== site!.id || b.membership.status !== 'approved'
            : b.pending !== site!.id)
        )
          return;
        b.membership = { site: site!.id, status };
        delete b.pending;
      },
      site.id,
    );
  }
  const [q, query] = useScratch(data, 'contexts', '');
  if (screen === 'inbox' && role === 'support') return <SupportForm />;
  if (role !== 'admin') return <Note tone="red">{t('No access', 'لا صلاحية')}</Note>;
  if (screen === 'permissions')
    return (
      <div className="nx-focus stack">
        <h1>{t('Team access', 'صلاحيات الفريق')}</h1>
        {site && (
          <div className="nx-list stack">
            <Chip tone="blue">{t('Proposal · store schedule only', 'اقتراح · جدول الفرع فقط')}</Chip>
            <strong>
              {named(
                companies.find((c) => c.id === site.companyId)!,
                ar,
              )}{' '}
              · {named(site, ar)} · {site.id}
            </strong>
            <p>
              {data.journey?.profile?.name || t('Demo account', 'حساب تجريبي')} ·{' '}
              {t(
                'Read work dates only. No roster, files, approvals or billing.',
                'قراءة تواريخ العمل فقط. دون العمال والملفات والموافقات والفواتير.',
              )}
            </p>
            {data.business?.pending ? (
              <div className="row">
                <Btn onClick={() => decide('approved')}>
                  {t('Allow schedule access', 'السماح بعرض الجدول')}
                </Btn>
                <Btn kind="line" onClick={() => decide('declined')}>
                  {t('Decline request', 'رفض الطلب')}
                </Btn>
              </div>
            ) : member?.status === 'approved' ? (
              <Btn kind="line" onClick={() => decide('revoked')}>
                {t('Revoke schedule access', 'إلغاء صلاحية الجدول')}
              </Btn>
            ) : (
              <Note>{t('No schedule access', 'لا صلاحية للجدول')}</Note>
            )}
            <Btn kind="line" onClick={() => navigate('employer/setup/join')}>
              {t('View as member', 'عرض كعضو')}
            </Btn>
          </div>
        )}
        <p>
          {named(stores[0], ar)} · {data.delegate ? t('Delegate active', 'مندوب فعّال') : t('Revoked', 'ملغى')}
        </p>
        <Btn onClick={() => go('orgs', stores[0].id)}>
          {t('Review grant & history', 'مراجعة التفويض والسجل')}
        </Btn>
        <Btn kind="line" onClick={() => go('audit')}>
          {t('Audit history', 'سجل الأحداث')}
        </Btn>
      </div>
    );
  const orgs = Array.from({ length: 535 }, (_, i) => {
    const c = companies[i % companies.length];
    return { c, ref: 'W-' + String(i + 1).padStart(3, '0') };
  });
  const matches = orgs.filter(({ c, ref }) =>
    normalize([c.nameEn, c.nameAr, c.id, ref].join(' ')).includes(normalize(q)),
  );
  const active = orgs.find((x) => x.ref === detail);
  return (
    <div className="nx-flow">
      <div className="between">
        <h1>{t('Find a workspace', 'بحث عن مساحة')}</h1>
        <Btn kind="line" onClick={() => go('orgs')}>
          {t('Organizations', 'المؤسسات')}
        </Btn>
      </div>
      <p className="muted">
        {t(
          '535 search contexts repeat five sample companies. Each opens its source organization with the same permissions.',
          '535 سياق بحث تكرر خمس شركات تجريبية. يفتح كل سياق الشركة الأصلية بنفس الصلاحيات.',
        )}
      </p>
      <div className="nx-list stack">
        <input
          type="search"
          data-search=""
          aria-label={t('Search contexts', 'البحث في المساحات')}
          value={q}
          placeholder={t('Company or reference · W-535', 'الشركة أو المرجع · W-535')}
          onChange={(e) => query(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && matches[0]) {
              e.preventDefault();
              e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[data-item]')?.focus();
            }
            if (e.key === 'Enter' && matches[0]) open(matches[0].ref);
          }}
        />
        <small>
          {t('Showing', 'عرض')} {Math.min(matches.length, 8)} / {matches.length}
        </small>
        {matches.slice(0, 8).map(({ ref, c }) => (
          <button
            key={ref}
            className="nx-jump"
            data-item={ref}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                const el = e.currentTarget;
                const sibling = e.key === 'ArrowUp' ? el.previousElementSibling : el.nextElementSibling;
                if (sibling instanceof HTMLButtonElement) sibling.focus();
                else if (e.key === 'ArrowUp') el.parentElement?.querySelector('input')?.focus();
              }
            }}
            onClick={() => open(ref)}
          >
            <I name="building" />
            <strong>{named(c, ar)}</strong>
            <bdi>{ref}</bdi>
            <I name="chevron-right" />
          </button>
        ))}
      </div>
      {detail && (
        <Modal title={detail} close={close}>
          {active ? (
            <>
              <h2>{named(active.c, ar)}</h2>
              <Note>
                {t(
                  'Admin · read organization records. No new grant.',
                  'الإدارة · قراءة السجلات دون تفويض جديد.',
                )}
              </Note>
              <Btn onClick={() => go('orgs', active.c.id)}>
                {t('Open organization', 'فتح المؤسسة')} · {active.c.id}
              </Btn>
            </>
          ) : (
            <Note>{t('No matching workspace', 'لا توجد مساحة مطابقة')}</Note>
          )}
        </Modal>
      )}
    </div>
  );
}

export function Assistance({ close }: { close: () => void }) {
  const { role, screen, detail, data, ar, t, save } = useHub();
  const { navigate, signed } = useSpace();
  const [draft, prepare] = useState(false);
  const scope = role + '/' + screen + (detail ? '/' + detail : '');
  const a = data.journey?.assistant;
  // Hire, Team and Files all show setup until the person creates a company.
  const setup = isBusiness(role, screen) && (screen === 'setup' || !data.business?.company);
  const ok =
    signed &&
    !setup &&
    canVisit(role, screen, data) &&
    !(role === 'delegate' && screen === 'statements');
  const current = ok && a?.scope === scope;
  const hours = role === 'staff' && screen === 'exceptions';
  const dispute = hours ? data.resolution?.disputes?.[detail] : undefined;
  const topic = ['letters', 'history'].includes(screen)
    ? 'certificate'
    : ['salary', 'export', 'billing', 'exceptions', 'shifts', 'hours', 'period', 'pay', 'clock'].includes(
          screen,
        )
      ? 'pay'
      : role !== 'worker' || screen === 'access'
        ? 'access'
        : 'profile';
  const label = (k: string) => (k === 'brick' ? 'Universe Brick' : t('External assistant', 'مساعد خارجي'));
  return (
    <Modal title={t('Get help with this', 'مساعدة في هذه الصفحة')} close={close}>
      <Btn kind="line" onClick={() => navigate('worker/help/' + topic)}>
        {t('Contact support', 'التواصل مع الدعم')}
      </Btn>
      <h3>{t('Optional assistant · simulation', 'مساعد اختياري · محاكاة')}</h3>
      <Note>
        {t(
          'Manual actions always work. No connection or message leaves this browser.',
          'يمكن دائمًا تنفيذ العمل يدويًا. لا اتصالات ولا رسائل خارج المتصفح.',
        )}
      </Note>
      {ok && (
        <>
          <strong>
            {isBusiness(role, screen)
              ? data.business?.company || t('My business', 'شركتي')
              : describe(role, ar, t)}{' '}
            · <bdi>{scope}</bdi>
          </strong>
          <p>
            {t(
              'Share this view’s title and status only. No files, other stores, approvals, issuing or money actions.',
              'مشاركة عنوان هذه الصفحة وحالتها فقط. لا ملفات أو فروع أخرى أو موافقات أو إصدار أو عمليات مالية.',
            )}
          </p>
          {a ? (
            <>
              <Chip>
                {label(a.kind)} ·{' '}
                {current ? t('This record only', 'هذا السجل فقط') : t('No access here', 'لا وصول هنا')}
              </Chip>
              {current && (
                <>
                  <small>
                    {a.kind === 'brick' ? 'Reply Card / Brick Artifact' : 'Agent-only'} ·{' '}
                    {t('Local preview', 'معاينة محلية')}
                  </small>
                  <Btn onClick={() => prepare(true)}>
                    {t('Prepare a review note', 'إعداد ملاحظة للمراجعة')}
                  </Btn>
                  {draft && (
                    <Note>
                      {dispute ? (
                        <>
                          <bdi>
                            {detail} · v{dispute.version || dispute.base}
                          </bdi>{' '}
                          ·{' '}
                          {dispute.outcome
                            ? t('Reviewed. No further change to prepare.', 'تمت المراجعة. لا تعديل آخر.')
                            : t(
                                'Time is disputed. Check the break against the store log. Keep the invoice on hold until a person reviews the correction.',
                                'الدوام محل اعتراض. راجع الاستراحة في سجل الفرع. تبقى الفاتورة معلقة حتى يراجع شخص التصحيح.',
                              )}
                        </>
                      ) : hours ? (
                        t(
                          'Compare the original hours to the break record. Confirm the pay and invoice changes before you save the correction.',
                          'قارن الدوام الأصلي بسجل الاستراحة. تأكد من الأجر والفاتورة قبل حفظ التصحيح.',
                        )
                      ) : (
                        t(
                          'Check the acting account and scope on this record, then review missing fields before saving.',
                          'تحقق من الحساب والصلاحيات في السجل وراجع الحقول الناقصة قبل الحفظ.',
                        )
                      )}
                    </Note>
                  )}
                </>
              )}
              <Btn
                kind="line"
                onClick={() => {
                  if (
                    save(
                      ['Assistant disconnected', 'فصل المساعد'],
                      (d) => {
                        delete d.journey!.assistant;
                      },
                      scope,
                    )
                  )
                    prepare(false);
                }}
              >
                {t('Disconnect', 'قطع الاتصال')}
              </Btn>
            </>
          ) : (
            <div className="row">
              {(['brick', 'external'] as const).map((k) => (
                <Btn
                  kind="line"
                  key={k}
                  onClick={() =>
                    save(
                      ['Demo assistant authorized · ' + k, 'تفويض المساعد التجريبي'],
                      (d) => {
                        d.journey!.assistant = { kind: k, scope };
                      },
                      scope,
                    )
                  }
                >
                  {t('Connect', 'ربط')} · {label(k)}
                </Btn>
              ))}
            </div>
          )}
        </>
      )}
      <Btn kind="quiet" onClick={close}>
        {t('Continue manually', 'المتابعة يدويًا')}
      </Btn>
    </Modal>
  );
}
