import { candidateById, requestById, storeById } from '../../data/mockData';
import { t } from './i18n';
import { formatRate } from './money';
import { go } from './route';
import {
  ACCEPTED_INVITE_ID,
  DEMO_WORKER_ID,
  EXPIRED_INVITE_ID,
  INELIGIBLE_INVITE_ID,
  LOOP_INVITE_ID,
  OFFER_RATES,
  eligibility,
} from './seed';
import { useStore } from './store';
import type { InviteView } from './types';
import { joinLabels, label } from './labels';
import { Banner, MockBar, PageHead, Touch, companyName, nameOf, storeName } from './ui';

const PERSONAS: { inviteId: string; workerId: string; view: InviteView }[] = [
  { inviteId: LOOP_INVITE_ID, workerId: 'C-1013', view: 'active' },
  { inviteId: ACCEPTED_INVITE_ID, workerId: 'C-1001', view: 'accepted' },
  { inviteId: EXPIRED_INVITE_ID, workerId: 'C-1012', view: 'expired' },
  { inviteId: INELIGIBLE_INVITE_ID, workerId: 'C-1005', view: 'ineligible' },
];

export function Discover({ inviteId, expiredPage }: { inviteId?: string; expiredPage?: boolean }) {
  const { state, patch, acceptInvite, declineInvite } = useStore();
  const { lang } = state;
  const chosen =
    state.invitations.find((i) => i.id === inviteId) ??
    state.invitations.find((i) => i.candidateId === state.workerId && (i.view === 'active' || i.status === 'Seen' || i.status === 'Sent')) ??
    state.invitations.find((i) => i.candidateId === state.workerId) ??
    state.invitations.find((i) => i.id === LOOP_INVITE_ID)!;

  const req = requestById(chosen.requestId);
  const store = req ? storeById(req.storeId) : undefined;
  const worker = candidateById(chosen.candidateId);
  const rates = OFFER_RATES[chosen.requestId] ?? { candidate: '3.000', company: '4.500', unit: 'hour' as const };
  const el = worker && req ? eligibility(worker, req) : { ok: false, en: '', ar: '' };
  const view = chosen.view;
  const touch = state.panel ? 'CoWebsite' : 'Standalone Web';

  if (expiredPage || (inviteId && chosen.view === 'expired' && chosen.status === 'Expired')) {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'invitations')} touch={touch} />
        <Banner tone="warn">{t(lang, 'expiredLink')}</Banner>
        <p className="gb-muted">
          {chosen.id} · {nameOf(chosen.candidateId, lang)}
        </p>
        <button type="button" className="gb-btn" onClick={() => go({ name: 'discover' })}>
          {t(lang, 'discover')}
        </button>
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead
        lang={lang}
        title={t(lang, 'discover')}
        touch={touch}
        extra={
          <label className="gb-muted">
            {t(lang, 'persona')}{' '}
            <select
              className="gb-field"
              value={state.workerId}
              onChange={(e) => {
                const workerId = e.target.value;
                const persona = PERSONAS.find((p) => p.workerId === workerId);
                patch({ workerId, role: 'worker' });
                go({ name: 'discover', inviteId: persona?.inviteId });
              }}
            >
              {PERSONAS.map((p) => (
                <option key={p.workerId} value={p.workerId}>
                  {nameOf(p.workerId, lang)} · {t(lang, p.view)}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="gb-chips">
        <span className="gb-muted">{t(lang, 'inspectState')}</span>
        {PERSONAS.map((p) => (
          <button
            key={p.inviteId}
            type="button"
            className={`gb-chip ${chosen.id === p.inviteId ? 'is-on' : ''}`}
            onClick={() => {
              patch({ workerId: p.workerId });
              go({ name: 'discover', inviteId: p.inviteId });
            }}
          >
            {t(lang, p.view)}
          </button>
        ))}
      </div>

      <article className="gb-card gb-hero split">
        <div className="gb-stack">
          <div className="gb-row">
            <span className={`gb-status ${view}`}>{t(lang, view)}</span>
            <span className="gb-id">{chosen.id}</span>
            <MockBar lang={lang} />
          </div>
          <h1>{req ? (lang === 'ar' ? req.titleAr : req.titleEn) : chosen.requestId}</h1>
          <p className="gb-muted">{t(lang, 'acceptFirst')}</p>
          <div className="gb-pay">{formatRate(rates.candidate, rates.unit, lang)}</div>
          <div className="gb-meta">
            <div>
              <span>{t(lang, 'location')}</span>
              <strong>
                {store ? storeName(store.id, lang) : '—'} · {store?.area}
              </strong>
            </div>
            <div>
              <span>{t(lang, 'shift')}</span>
              <strong>{req ? joinLabels(lang, req.shifts) : '—'}</strong>
            </div>
            <div>
              <span>{t(lang, 'eligibility')}</span>
              <strong>{view === 'ineligible' ? t(lang, 'notEligible') : t(lang, 'eligible')}</strong>
            </div>
            <div>
              <span>{t(lang, 'nextAction')}</span>
              <strong>
                {view === 'active'
                  ? t(lang, 'accept')
                  : view === 'accepted'
                    ? t(lang, 'accepted')
                    : view === 'expired'
                      ? t(lang, 'expired')
                      : t(lang, 'ineligible')}
              </strong>
            </div>
          </div>
          <p>
            {companyName(req?.companyId ?? '', lang)} · {req?.startDate} → {req?.endDate}
          </p>
          {view === 'ineligible' && (
            <Banner tone="bad">{lang === 'ar' ? chosen.ineligibleReasonAr : chosen.ineligibleReasonEn}</Banner>
          )}
          {view === 'expired' && <Banner tone="warn">{t(lang, 'expiredLink')}</Banner>}
          {view === 'accepted' && <Banner tone="ok">{t(lang, 'accepted')} · {nameOf(chosen.candidateId, lang)}</Banner>}
          <div className="gb-row">
            <button
              type="button"
              className="gb-btn primary"
              disabled={view !== 'active'}
              onClick={() => acceptInvite(chosen.id)}
            >
              {t(lang, 'accept')}
            </button>
            <button type="button" className="gb-btn" disabled={view !== 'active'} onClick={() => declineInvite(chosen.id)}>
              {t(lang, 'decline')}
            </button>
          </div>
        </div>
        <aside className="gb-card" style={{ boxShadow: 'none' }}>
          <h2>{t(lang, 'eligibility')}</h2>
          <ul>
            <li>
              {t(lang, 'idStatus')}: {worker ? label(lang, worker.idCardStatus) : '—'}
            </li>
            <li>
              {t(lang, 'profile')}: {worker?.profileComplete ? t(lang, 'yes') : t(lang, 'no')}
            </li>
            <li>{lang === 'ar' ? el.ar : el.en}</li>
          </ul>
          <p className="gb-muted">
            {t(lang, 'companyRate')}: {formatRate(rates.company, rates.unit, lang)}
          </p>
          <Touch lang={lang} kind={touch} />
        </aside>
      </article>

      <section className="gb-card">
        <h2>{t(lang, 'openings')}</h2>
        <div className="gb-stack">
          {state.invitations
            .filter((i) => i.candidateId === (worker?.id ?? DEMO_WORKER_ID) || PERSONAS.some((p) => p.inviteId === i.id))
            .map((inv) => {
              const r = requestById(inv.requestId);
              return (
                <button
                  key={inv.id}
                  type="button"
                  className="gb-person"
                  onClick={() => go({ name: 'discover', inviteId: inv.id })}
                >
                  <span className="gb-avatar">{inv.id.slice(-1)}</span>
                  <span>
                    <strong>{r ? (lang === 'ar' ? r.titleAr : r.titleEn) : inv.requestId}</strong>
                    <div className="gb-muted">
                      {inv.id} · {nameOf(inv.candidateId, lang)}
                    </div>
                  </span>
                  <span className={`gb-status ${inv.view}`}>{t(lang, inv.view)}</span>
                </button>
              );
            })}
        </div>
      </section>
    </div>
  );
}
