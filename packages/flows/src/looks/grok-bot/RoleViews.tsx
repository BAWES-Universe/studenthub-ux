import { useMemo, useState } from 'react';
import { candidates, clientInvoices, payTerms, workRequests } from '../../data/mockData';
import { t } from './i18n';
import { addKwd, formatKwd, mulKwd } from './money';
import { searchOrgs } from './orgs';
import { go } from './route';
import { GRANTS, IMPORT_ROWS, LOOP_CASE_ID, LOOP_WORKER_ID } from './seed';
import { liveWorkerPay, useStore } from './store';
import { label } from './labels';
import { Banner, PageHead, companyName, nameOf, storeName } from './ui';

function touchOf(panel: boolean) {
  return panel ? ('CoWebsite' as const) : ('Standalone Web' as const);
}

export function WorkerPages({ page }: { page: string }) {
  const { state } = useStore();
  const { lang } = state;
  const me = candidates.find((c) => c.id === state.workerId) ?? candidates[0];
  const pay = liveWorkerPay(state.hours, state.pay, me.id);
  const mineInv = state.invitations.filter((i) => i.candidateId === me.id);
  const mineHours = state.hours.filter((h) => h.candidateId === me.id);
  const touch = touchOf(state.panel);

  if (page === 'today') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'today')} touch={touch} />
        <article className="gb-card">
          <h2>{nameOf(me.id, lang)}</h2>
          <p className="gb-muted">{me.id}</p>
          <p>
            {t(lang, 'pay')}: <span className="gb-money">{formatKwd(pay.amountKwd, lang)}</span>
          </p>
          <button type="button" className="gb-btn primary" onClick={() => go({ name: 'discover' })}>
            {t(lang, 'discover')}
          </button>
        </article>
      </div>
    );
  }

  if (page === 'invitations') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'invitations')} touch={touch} />
        {mineInv.map((inv) => (
          <button key={inv.id} type="button" className="gb-person" onClick={() => go({ name: 'discover', inviteId: inv.id })}>
            <span className="gb-avatar">{inv.id.slice(-1)}</span>
            <span>
              <strong>{inv.id}</strong>
              <div className="gb-muted">{inv.requestId}</div>
            </span>
            <span className={`gb-status ${inv.view}`}>{t(lang, inv.view)}</span>
          </button>
        ))}
      </div>
    );
  }

  if (page === 'profile') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'profile')} touch={touch} />
        <article className="gb-card">
          <h2>{nameOf(me.id, lang)}</h2>
          <p>
            {t(lang, 'idStatus')}: {label(lang, me.idCardStatus)}
          </p>
          <p>
            {t(lang, 'profile')}: {me.profileComplete ? t(lang, 'yes') : t(lang, 'no')}
          </p>
          <p className="gb-muted">{t(lang, 'documentsNote')}</p>
        </article>
      </div>
    );
  }

  if (page === 'applications') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'applications')} touch={touch} />
        {mineInv.map((inv) => (
          <div key={inv.id} className="gb-card">
            {inv.id} · {inv.status}
          </div>
        ))}
      </div>
    );
  }

  if (page === 'shifts') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'shifts')} touch={touch} />
        {workRequests.map((r) => (
          <div key={r.id} className="gb-card">
            <strong>{lang === 'ar' ? r.titleAr : r.titleEn}</strong>
            <div className="gb-muted">
              {storeName(r.storeId, lang)} · {r.shifts.join(', ')}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (page === 'hours') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'hours')} touch={touch} />
        {mineHours.map((h) => (
          <button key={h.id} type="button" className="gb-card" onClick={() => go({ name: 'case', caseId: h.id })}>
            <span className="gb-id">{h.id}</span> · {h.date} · {h.hours.toFixed(3)} · {h.status}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={t(lang, 'pay')} touch={touch} />
      <article className="gb-card">
        <div className="gb-pay">{formatKwd(pay.amountKwd, lang)}</div>
        <p>
          {t(lang, 'approve')}: {pay.approvedHours.toFixed(3)} · {t(lang, 'hours')}: {pay.pendingHours.toFixed(3)}
        </p>
        <p className="gb-muted">{t(lang, 'workerPay')}</p>
      </article>
    </div>
  );
}

export function EmployerPages({ page }: { page: string }) {
  const { state, patch, confirmPlacement, approveHours, disputeHours, tryIssueInvoice } = useStore();
  const { lang } = state;
  const touch = touchOf(state.panel);
  const companyId = state.employerCompanyId;
  const reqs = workRequests.filter((r) => r.companyId === companyId);
  const draft = state.invoices.find((i) => i.companyId === companyId);

  return (
    <div className="gb-stack">
      <PageHead
        lang={lang}
        title={`${t(lang, 'employer')} · ${page}`}
        touch={touch}
        extra={
          <button type="button" className={`gb-chip ${state.delegateMode ? 'is-on' : ''}`} onClick={() => patch({ delegateMode: !state.delegateMode })}>
            {t(lang, 'scopedDelegate')}
          </button>
        }
      />
      {state.denied && <Banner tone="bad">{t(lang, 'denied')}: {t(lang, 'deniedBody')}</Banner>}
      {page === 'requests' &&
        reqs.map((r) => (
          <article key={r.id} className="gb-card">
            <strong>{lang === 'ar' ? r.titleAr : r.titleEn}</strong>
            <p className="gb-muted">
              {r.id} · {storeName(r.storeId, lang)} · {r.filled}/{r.headcount}
            </p>
            <button type="button" className="gb-btn">
              {t(lang, 'requestWorkers')}
            </button>
          </article>
        ))}
      {page === 'shortlist' && (
        <article className="gb-card">
          <h2>{t(lang, 'shortlist')}</h2>
          {state.shortlist.map((id) => (
            <div key={id}>{nameOf(id, lang)}</div>
          ))}
          {state.shortlist.length === 0 && <p className="gb-muted">C-1013 · C-1020 · C-1025</p>}
        </article>
      )}
      {page === 'placements' &&
        state.pay
          .filter((p) => p.companyId === companyId)
          .map((p) => (
            <article key={p.id} className="gb-card">
              <div className="gb-id">{p.id}</div>
              <p>
                {nameOf(p.candidateId, lang)} · {p.status}
              </p>
              <p>
                {t(lang, 'candidateRate')} {formatKwd(p.candidateRateKwd, lang)} · {t(lang, 'companyRate')}{' '}
                {formatKwd(p.companyRateKwd, lang)}
              </p>
              {p.status === 'Draft' && (
                <button type="button" className="gb-btn primary" onClick={() => confirmPlacement(p.id)}>
                  {t(lang, 'confirmPlacement')}
                </button>
              )}
            </article>
          ))}
      {page === 'hours' &&
        state.hours
          .filter((h) => state.pay.find((p) => p.id === h.payTermsId)?.companyId === companyId)
          .map((h) => (
            <article key={h.id} className="gb-card">
              <div className="gb-id">{h.id}</div>
              <p>
                {nameOf(h.candidateId, lang)} · {h.hours.toFixed(3)} · {h.status}
              </p>
              <div className="gb-row">
                <button type="button" className="gb-btn primary" onClick={() => approveHours(h.id)}>
                  {t(lang, 'approve')}
                </button>
                <button type="button" className="gb-btn terra" onClick={() => disputeHours(h.id, 'Made-up roster shows 5.000 hours, not 6.000.')}>
                  {t(lang, 'dispute')}
                </button>
                <button type="button" className="gb-btn" onClick={() => go({ name: 'case', caseId: h.id })}>
                  {t(lang, 'reopenCase')}
                </button>
              </div>
            </article>
          ))}
      {page === 'salary' && (
        <article className="gb-card">
          <h2>{t(lang, 'salaryInputs')}</h2>
          <p className="gb-muted">{t(lang, 'failedSaveKeep')}</p>
          <input className="gb-field" defaultValue="3.250" />
        </article>
      )}
      {page === 'invoices' && (
        <article className="gb-card gb-stack">
          <h2>{t(lang, 'draftInvoice')}</h2>
          <p className="gb-pay">{formatKwd(draft?.totalKwd ?? '0.000', lang)}</p>
          {(draft?.lines ?? []).map((line) => (
            <div key={line.sourceIds.join('-')}>
              {line.description} · {line.quantity.toFixed(3)} × {formatKwd(line.unitPriceKwd, lang)} = {formatKwd(line.amountKwd, lang)}
            </div>
          ))}
          <button type="button" className="gb-btn" onClick={tryIssueInvoice}>
            {state.delegateMode ? t(lang, 'tryDenied') : t(lang, 'invoices')}
          </button>
        </article>
      )}
    </div>
  );
}

export function StaffPages({ page }: { page: string }) {
  const { state, correctHours } = useStore();
  const { lang } = state;
  const touch = touchOf(state.panel);
  const queue = state.hours.filter((h) => h.status !== 'Approved' || h.correctionNote);

  if (page === 'queues' || page === 'exceptions') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, page === 'queues' ? 'queues' : 'exceptions')} touch={touch} />
        {queue.map((h) => (
          <article key={h.id} className="gb-card">
            <div className="gb-id">{h.id}</div>
            <p>
              {nameOf(h.candidateId, lang)} · {h.status} · {h.hours.toFixed(3)}
            </p>
            {h.disputeReason && <p className="gb-muted">{h.disputeReason}</p>}
            {h.status === 'Rejected' && (
              <button type="button" className="gb-btn primary" onClick={() => correctHours(h.id, 5, 'Corrected once to 5.000 hours after roster check.')}>
                {t(lang, 'correctOnce')}
              </button>
            )}
            <button type="button" className="gb-btn" onClick={() => go({ name: 'case', caseId: h.id })}>
              {t(lang, 'reopenCase')}
            </button>
          </article>
        ))}
      </div>
    );
  }

  if (page === 'contacts') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'contacts')} touch={touch} />
        {state.contacts.map((n) => (
          <article key={n.id} className="gb-card">
            <strong>{nameOf(n.candidateId, lang)}</strong>
            <p className="gb-muted">
              {n.at} · {n.by} · {n.channel}
            </p>
            <p>{lang === 'ar' ? n.textAr : n.textEn}</p>
          </article>
        ))}
      </div>
    );
  }

  if (page === 'documents') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'documents')} touch={touch} />
        <Banner tone="warn">{t(lang, 'documentsNote')}</Banner>
        {candidates.slice(0, 10).map((c) => (
          <div key={c.id} className="gb-card">
            {nameOf(c.id, lang)} · {c.id} · {label(lang, c.idCardStatus)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={t(lang, 'handoffs')} touch={touch} />
      <article className="gb-card">
        <p>Staff · Layla Hadi → Finance · Nasser Demo</p>
        <p className="gb-muted">{LOOP_CASE_ID}</p>
        <a href={`#/grok-bot/case/${LOOP_CASE_ID}`}>{t(lang, 'reopenCase')}</a>
      </article>
    </div>
  );
}

export function AdminPages({ page }: { page: string }) {
  const { state, patch } = useStore();
  const { lang } = state;
  const [q, setQ] = useState('');
  const hits = useMemo(() => searchOrgs(q, 8), [q]);
  const touch = touchOf(state.panel);
  const current = hits.find((o) => o.id === state.adminOrgId) ?? hits[0] ?? searchOrgs(state.adminOrgId, 1)[0];

  if (page === 'orgs') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'orgs')} touch={touch} />
        <article className="gb-card gb-stack">
          <label>
            {t(lang, 'orgSearch')}
            <input className="gb-field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ORG-214" />
          </label>
          <p className="gb-muted">{t(lang, 'orgHint')}</p>
          {hits.map((org) => (
            <button
              key={org.id}
              type="button"
              className={`gb-person ${state.adminOrgId === org.id ? 'is-on' : ''}`}
              onClick={() => patch({ adminOrgId: org.id })}
            >
              <span className="gb-avatar">{org.id.slice(-1)}</span>
              <span>
                <strong>{lang === 'ar' ? org.nameAr : org.nameEn}</strong>
                <div className="gb-id">
                  {org.id} · {org.governorate}
                </div>
              </span>
            </button>
          ))}
          {current && (
            <Banner tone="ok">
              {lang === 'ar' ? current.nameAr : current.nameEn} · {current.id}
            </Banner>
          )}
        </article>
      </div>
    );
  }

  if (page === 'grants') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'grantsTitle')} touch={touch} />
        {GRANTS.map((g) => (
          <div key={g.id} className="gb-card">
            <strong>{g.who}</strong>
            <p className="gb-muted">{g.scope}</p>
          </div>
        ))}
      </div>
    );
  }

  if (page === 'audit') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'auditTitle')} touch={touch} />
        {state.audit.map((e) => (
          <article key={e.id} className="gb-card">
            <div className="gb-id">
              {e.id} · {e.at}
            </div>
            <strong>{e.actor}</strong>
            <p>
              {e.action}: {e.detail}
            </p>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={t(lang, 'oversight')} touch={touch} />
      <article className="gb-card">
        <p>
          {candidates.length} candidates · {workRequests.length} requests · {state.audit.length} audit events
        </p>
        <p className="gb-muted">535 synthetic admin contexts, searchable.</p>
      </article>
    </div>
  );
}

export function FinancePages({ page }: { page: string }) {
  const { state, patch, saveSalary } = useStore();
  const { lang } = state;
  const touch = touchOf(state.panel);
  const [focus, setFocus] = useState(0);

  if (page === 'hours') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'hoursReview')} touch={touch} />
        <p className="gb-muted">j/k move · Enter opens the case</p>
        <div className="gb-card" style={{ overflowX: 'auto' }}>
          <table className="gb-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>{t(lang, 'worker')}</th>
                <th>{t(lang, 'hours')}</th>
                <th>Model</th>
                <th>{t(lang, 'candidateRate')}</th>
                <th>{t(lang, 'companyRate')}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {state.hours.map((h, i) => {
                const terms = state.pay.find((p) => p.id === h.payTermsId) ?? payTerms.find((p) => p.id === h.payTermsId);
                return (
                  <tr
                    key={h.id}
                    tabIndex={0}
                    style={{ outline: i === focus ? '2px solid var(--gb-emerald)' : undefined }}
                    onFocus={() => setFocus(i)}
                    onKeyDown={(e) => {
                      if (e.key === 'j') setFocus((n) => Math.min(state.hours.length - 1, n + 1));
                      if (e.key === 'k') setFocus((n) => Math.max(0, n - 1));
                      if (e.key === 'Enter') go({ name: 'case', caseId: h.id });
                    }}
                    onClick={() => go({ name: 'case', caseId: h.id })}
                  >
                    <td className="gb-id">{h.id}</td>
                    <td>{nameOf(h.candidateId, lang)}</td>
                    <td className="gb-mono">{(h.correctedHours ?? h.hours).toFixed(3)}</td>
                    <td>
                      {terms?.model === 'hourly'
                        ? t(lang, 'hourly')
                        : terms?.model === 'fixed_price'
                          ? t(lang, 'fixed')
                          : terms?.model === 'monthly_salary'
                            ? t(lang, 'monthly')
                            : t(lang, 'manual')}
                      {h.source === 'Manual entry' ? ` · ${t(lang, 'manual')}` : ''}
                    </td>
                    <td className="gb-money">{terms ? formatKwd(terms.candidateRateKwd, lang) : '—'}</td>
                    <td className="gb-money">{terms ? formatKwd(terms.companyRateKwd, lang) : '—'}</td>
                    <td>{h.status}</td>
                  </tr>
                );
              })}
              {state.pay
                .filter((p) => p.model !== 'hourly')
                .map((p) => (
                  <tr key={p.id}>
                    <td className="gb-id">{p.id}</td>
                    <td>{nameOf(p.candidateId, lang)}</td>
                    <td className="gb-mono">{p.model === 'monthly_salary' ? '1.000' : '1.000'}</td>
                    <td>{p.model === 'fixed_price' ? t(lang, 'fixed') : t(lang, 'monthly')}</td>
                    <td className="gb-money">{formatKwd(p.candidateRateKwd, lang)}</td>
                    <td className="gb-money">{formatKwd(p.companyRateKwd, lang)}</td>
                    <td>{p.status}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (page === 'import') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'importTitle')} touch={touch} />
        <Banner tone="bad">{t(lang, 'importError')}</Banner>
        <table className="gb-table">
          <thead>
            <tr>
              <th>Row</th>
              <th>ID</th>
              <th>Hours</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {IMPORT_ROWS.map((r) => (
              <tr key={r.row}>
                <td>{r.row}</td>
                <td className="gb-id">{r.candidateId}</td>
                <td className="gb-mono">{r.hours}</td>
                <td>{r.ok ? t(lang, 'yes') : r.error}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (page === 'adjustments') {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'adjustments')} touch={touch} />
        {state.saveError && <Banner tone="bad">{t(lang, 'saveFailed')}</Banner>}
        <article className="gb-card gb-stack">
          <label>
            {t(lang, 'candidateRate')}
            <input className="gb-field" value={state.salaryDraft} onChange={(e) => patch({ salaryDraft: e.target.value })} />
          </label>
          <label>
            {t(lang, 'adjustments')}
            <input className="gb-field" value={state.adjustDraft} onChange={(e) => patch({ adjustDraft: e.target.value })} />
          </label>
          <div className="gb-row">
            <button type="button" className="gb-btn" onClick={() => patch({ failNextSave: true })}>
              {t(lang, 'simulateFail')}
            </button>
            <button type="button" className="gb-btn primary" onClick={saveSalary}>
              {state.saveError ? t(lang, 'retry') : t(lang, 'apply')}
            </button>
          </div>
        </article>
      </div>
    );
  }

  if (page === 'export') {
    const total = state.hours
      .filter((h) => h.status === 'Approved')
      .reduce((acc, h) => {
        const terms = state.pay.find((p) => p.id === h.payTermsId);
        if (!terms) return acc;
        return addKwd(acc, mulKwd(terms.candidateRateKwd, h.correctedHours ?? h.hours));
      }, '0.000');
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={t(lang, 'exportPrep')} touch={touch} />
        <Banner tone="warn">{t(lang, 'exportNote')}</Banner>
        <article className="gb-card">
          <div className="gb-pay">{formatKwd(total, lang)}</div>
          <p className="gb-muted">CSV preview only. StudentHub prepares files; it does not move money.</p>
        </article>
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={t(lang, 'invoiceRecon')} touch={touch} />
      {state.invoices.map((inv) => (
        <article key={inv.id} className="gb-card">
          <strong>
            {inv.id} · {companyName(inv.companyId, lang)} · {inv.status}
          </strong>
          <div className="gb-pay">{formatKwd(inv.totalKwd, lang)}</div>
        </article>
      ))}
      {clientInvoices.map((inv) => (
        <article key={inv.id} className="gb-card">
          <span className="gb-id">{inv.id}</span> · {inv.status} · {formatKwd(inv.totalKwd, lang)}
        </article>
      ))}
    </div>
  );
}

export function CaseView({ caseId }: { caseId: string }) {
  const { state, patch, correctHours, disputeHours } = useStore();
  const { lang } = state;
  const hours = state.hours.find((h) => h.id === caseId);
  const pay = hours ? liveWorkerPay(state.hours, state.pay, hours.candidateId) : null;
  const draft = state.invoices.find((i) => i.companyId === 'CO-01');
  const touch = touchOf(state.panel);

  if (!hours) {
    return (
      <div className="gb-stack">
        <PageHead lang={lang} title={caseId} touch={touch} />
        <Banner tone="warn">{t(lang, 'expiredLink')}</Banner>
      </div>
    );
  }

  return (
    <div className="gb-stack">
      <PageHead lang={lang} title={hours.id} touch={touch} />
      <button
        type="button"
        className="gb-btn"
        onClick={() => {
          const back = state.queueReturn;
          if (back) {
            window.location.hash = back.hash.replace(/^#/, '#');
            requestAnimationFrame(() => window.scrollTo(0, back.scrollY));
          } else go({ name: 'staff', page: 'queues' });
        }}
      >
        {t(lang, 'returnQueue')}
      </button>
      <article className="gb-card gb-stack">
        <p>
          {nameOf(hours.candidateId, lang)} · {hours.date} · {hours.source}
        </p>
        <p>
          {t(lang, 'hours')}: {(hours.correctedHours ?? hours.hours).toFixed(3)} · {hours.status}
        </p>
        {hours.disputeReason && <Banner tone="warn">{hours.disputeReason}</Banner>}
        {hours.correctionNote && <Banner tone="ok">{hours.correctionNote}</Banner>}
        <div className="gb-row">
          <button type="button" className="gb-btn terra" onClick={() => disputeHours(hours.id, 'Made-up roster shows 5.000 hours, not 6.000.')}>
            {t(lang, 'dispute')}
          </button>
          <button
            type="button"
            className="gb-btn primary"
            disabled={hours.status !== 'Rejected' && hours.id !== LOOP_CASE_ID}
            onClick={() => correctHours(hours.id, 5, 'Corrected once to 5.000 hours after roster check.')}
          >
            {t(lang, 'correctOnce')}
          </button>
        </div>
      </article>
      <div className="gb-layout">
        <article className="gb-card">
          <h2>{t(lang, 'workerPay')}</h2>
          <div className="gb-pay">{formatKwd(pay?.amountKwd ?? '0.000', lang)}</div>
        </article>
        <article className="gb-card">
          <h2>{t(lang, 'staffQueue')}</h2>
          <p>
            {hours.id} · {hours.status}
          </p>
        </article>
        <article className="gb-card">
          <h2>{t(lang, 'draftInvoice')}</h2>
          <div className="gb-pay">{formatKwd(draft?.totalKwd ?? '0.000', lang)}</div>
        </article>
      </div>
      <article className="gb-card">
        <h2>{t(lang, 'timeline')}</h2>
        {state.audit
          .filter((e) => !e.caseId || e.caseId === hours.id || e.caseId === LOOP_CASE_ID)
          .map((e) => (
            <p key={e.id}>
              <span className="gb-id">{e.at}</span> · {e.actor} · {e.action}
            </p>
          ))}
      </article>
      {state.demoNote && <Banner tone="ok">{state.demoNote}</Banner>}
      <button type="button" className="gb-btn ghost" onClick={() => patch({ role: 'worker', workerId: LOOP_WORKER_ID })}>
        {t(lang, 'worker')}
      </button>
    </div>
  );
}
