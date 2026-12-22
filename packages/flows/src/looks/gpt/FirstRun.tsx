import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent as ReactKey, ReactNode } from 'react';
import { companies, stores } from '../../data/mockData';
import wordmark from './studenthub.svg';
import './first-run.css';

const KEY = 'studenthub-ux:gpt:blank-v1';
const pages = ['home', 'profile', 'company', 'hire'] as const;
type Page = (typeof pages)[number];
type Scope = { company: string; store: string };
type State = {
  profile?: { name: string; area: string; availability: string };
  scope?: Scope;
  requested?: string;
  draft?: Scope & { title: string; seats: number; grossHourlyFils: number };
};
const url = (p: Page) => '#/gpt/start/' + p;
function route(): Page {
  const p = location.hash.split('/')[3] as Page;
  return pages.includes(p) ? p : 'home';
}
function load(): State {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') || {}; }
  catch { return {}; }
}
const latin = (v: string) => v.replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632))).replace('٫', '.');

export function FirstRun({ lang }: { lang: 'en' | 'ar' }) {
  const [page, pageTo] = useState(route);
  const [ar, setAr] = useState(lang === 'ar');
  const [dark, night] = useState(false);
  const [data, setData] = useState(load);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [notice, report] = useState('');
  const [fail, failNext] = useState(false);
  const [query, search] = useState('');
  const [cursor, select] = useState(0);
  const pal = useRef<HTMLDialogElement>(null);
  const find = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const restore = useRef(false);
  const t = (e: string, a: string) => ar ? a : e;
  function openSearch() {
    if (pal.current?.open) return;
    search(''); select(0); restore.current = true; pal.current?.showModal();
  }
  useEffect(() => {
    const nav = () => { pageTo(route()); report(''); };
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    };
    addEventListener('hashchange', nav);
    addEventListener('keydown', shortcut);
    return () => { removeEventListener('hashchange', nav); removeEventListener('keydown', shortcut); };
  }, []);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [page]);
  function save(next: State, success: string) {
    if (fail) {
      failNext(false); report(t('Not saved. Keep typing or retry; your entries are still here.', 'لم يتم الحفظ. بياناتك ما زالت هنا. حاول مرة أخرى.')); return;
    }
    try {
      if (JSON.stringify(load()) !== JSON.stringify(data)) {
        report(t('Another tab changed this demo. Your entries remain here; reopen from the saved state before retrying.', 'تغيّر العرض في تبويب آخر. بياناتك باقية هنا. افتح الحالة المحفوظة قبل إعادة المحاولة.')); return;
      }
      localStorage.setItem(KEY, JSON.stringify(next)); setData(next); report(success);
    } catch { report(t('Not saved. Browser storage is unavailable.', 'لم يتم الحفظ. تخزين المتصفح غير متاح.')); }
  }
  function submit(fn: (get: (k: string) => string) => void) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const get = (k: string) => String(f.get(k) ?? '').trim();
      for (const v of f.values()) {
        if (!String(v).trim()) { report(t('Complete each field before saving.', 'أكمل جميع الحقول قبل الحفظ.')); return; }
      }
      fn(get);
    };
  }
  const field = (name: string, label: string, initial = '', extra?: ReactNode) =>
    <label>{label}<input name={name} defaultValue={initial} maxLength={80} required autoComplete="off" />{extra}</label>;
  const action: Record<Page, {label: string; detail: string}> = {
    home: { label: t('Home', 'الرئيسية'), detail: t('Your next actions', 'إجراءاتك التالية') },
    profile: { label: t('Edit my profile', 'تعديل ملفي'), detail: t('Personal • name, location and availability', 'شخصي • الاسم والمنطقة والتوفر') },
    company: { label: t('Create or join a company', 'إنشاء شركة أو الانضمام إليها'), detail: t('Company setup and team access', 'إعداد الشركة وصلاحية الفريق') },
    hire: { label: t('Draft a staffing request', 'إعداد مسودة طلب توظيف'), detail: data.scope ? data.scope.company + ' · ' + data.scope.store : t('Needs company access', 'يتطلب صلاحية الشركة') },
  };
  const hits = pages.filter(p => [action[p].label, action[p].detail].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  function jump(p: Page) {
    restore.current = false; pal.current?.close();
    if (location.hash === url(p)) heading.current?.focus(); else location.hash = url(p);
  }
  function onFind(e: ReactKey<HTMLInputElement>) {
    if (!hits.length) return;
    if (e.key === 'Enter') { e.preventDefault(); jump(hits[Math.min(cursor, hits.length - 1)]!); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); select(i => Math.max(0, Math.min(hits.length - 1, i + (e.key === 'ArrowUp' ? -1 : 1))));
    }
  }
  return <div className="sg fr" dir={ar ? 'rtl' : 'ltr'} lang={ar ? 'ar' : 'en'} data-theme={dark ? 'dark' : 'light'}>
    <header className="fr-top">
      <a href={url('home')} aria-label="StudentHub"><img alt="StudentHub" src={wordmark}/></a>
      <nav aria-label={t('Workspace', 'مساحة العمل')}>
        {pages.map((p, i) => <a key={p} aria-current={page === p ? 'page' : undefined} href={url(p)}>
          {[t('Home','الرئيسية'),t('Profile','ملفي'),t('Company','الشركة'),t('Hire','التوظيف')][i]}
        </a>)}
      </nav>
      <div className="fr-tools">
        <button ref={find} type="button" onClick={openSearch}>{t('Search', 'بحث')} <kbd>⌘ / Ctrl K</kbd></button>
        <button type="button" onClick={() => setAr(!ar)}>{ar ? 'English' : 'العربية'}</button>
        <button type="button" aria-label={t('Toggle theme','تغيير المظهر')} onClick={() => night(!dark)}>{dark ? '☀' : '☾'}</button>
      </div>
    </header>
    <main className="fr-layout">
      <section className="fr-body" key={page}>
        <p className="fr-kicker">{t('NEW ACCOUNT PREVIEW', 'معاينة حساب جديد')} <span>{t('Fictional data only', 'بيانات خيالية فقط')}</span></p>
        <h1 ref={heading} tabIndex={-1}>{page === 'home' ? (data.profile ? t('What’s next?', 'ما الخطوة التالية؟') : t('Make StudentHub yours.', 'ابدأ مع ستودنت هب.')) : action[page].label}</h1>
        {notice && <p className="fr-notice" role="status">{notice}</p>}
        {page === 'home' && <><p>{t('Find work, build your profile or start hiring. One account for all three.', 'اعثر على عمل أو أكمل ملفك أو ابدأ التوظيف. حساب واحد لكل ذلك.')}</p>
          <div className="fr-actions">{pages.slice(1).map(p => <a className="fr-jump" key={p} href={url(p)}><strong>{action[p].label}</strong><small>{action[p].detail}</small></a>)}</div>
          <a href="#/gpt/worker/discover">{t('Browse sample jobs', 'تصفّح الوظائف التجريبية')}</a></>}
        {page === 'profile' && <form onSubmit={submit(g => save({...data, profile: {name:g('name'), area:g('area'), availability:g('availability')}}, t('Personal details saved in this browser.', 'حُفظت بياناتك في هذا المتصفح.')))}>
          <p>{t('These details belong to you, not to a company.', 'هذه البيانات تخصك أنت وليست تابعة لشركة.')}</p>
          {field('name',t('Display name','اسم العرض'),data.profile?.name)}
          {field('area',t('Home area','المنطقة'),data.profile?.area)}
          {field('availability',t('Availability','التوفر'),data.profile?.availability)}
          <div className="fr-row"><button className="fr-primary">{t('Save personal details','حفظ البيانات الشخصية')}</button><a href={url('company')}>{t('Company setup','إعداد الشركة')}</a></div>
        </form>}
        {page === 'company' && (data.scope ? <>
          <div className="fr-scope"><strong>{data.scope.company}</strong><small>{data.scope.store} · {t('Owner of this fictional workspace','مالك مساحة العمل التجريبية')}</small></div>
          <a className="fr-jump" href={url('hire')}>{t('Continue to hiring','متابعة التوظيف')} ↗</a>
        </> : <>
          <div className="fr-row">
            <button type="button" aria-pressed={mode === 'create'} onClick={() => setMode('create')}>{t('Create company','إنشاء شركة')}</button>
            <button type="button" aria-pressed={mode === 'join'} onClick={() => setMode('join')}>{t('Join existing team','الانضمام إلى فريق')}</button>
          </div>
          {mode === 'create' ? <form key="create" onSubmit={submit(g => save({...data, scope:{company:g('company'),store:g('store')}}, t('Fictional company created. You can draft for this store.', 'تم إنشاء الشركة التجريبية. يمكنك إعداد مسودة لهذا الفرع.')))}>
            <p>{t('This creates a demo workspace, not a legal company.', 'سينشئ مساحة تجريبية، لا شركة قانونية.')}</p>
            {field('company',t('Fictional company name','اسم الشركة التجريبية'))}
            {field('store',t('First store or work site','أول فرع أو موقع عمل'))}
            <button className="fr-primary">{t('Create demo company','إنشاء الشركة التجريبية')}</button>
          </form> : data.requested ? <p className="fr-scope">{data.requested} · {t('Demo request pending. No access granted.','الطلب التجريبي معلّق. لم تُمنح أي صلاحية.')}</p> :
          <form key="join" onSubmit={submit(g => save({...data,requested:g('team')},t('Demo request saved. Nothing sent and no access granted.','تم حفظ الطلب التجريبي ولم يُرسل أي شيء أو تُمنح صلاحية.')))}>
            <p>{t('An administrator must approve access. This demonstration does not send requests.','يجب أن يوافق مسؤول على الصلاحية. لا يرسل هذا العرض طلبات.')}</p>
            <label>{t('Fictional team','الفريق التجريبي')}<select name="team" required defaultValue="">
              <option value="">{t('Choose a store','اختر فرعاً')}</option>
              {stores.map(s => { const c = companies.find(c => c.id === s.companyId);
                const name = [c && (ar ? c.nameAr : c.nameEn),ar ? s.nameAr : s.nameEn].filter(Boolean).join(' · ');
                return <option key={s.id} value={name}>{name}</option>; })}
            </select></label>
            <button className="fr-primary">{t('Request team access','طلب صلاحية الفريق')}</button>
          </form>}
        </>)}
        {page === 'hire' && (data.scope ? <form onSubmit={submit(g => {
          const seats=Number(latin(g('seats'))), rate=latin(g('rate'));
          if (!Number.isInteger(seats) || seats < 1 || seats > 250 || !/^\d{1,5}(\.\d{1,3})?$/.test(rate) || Number(rate) <= 0) {
            report(t('Use 1–250 workers and a positive KWD rate with up to three decimals.', 'أدخل من ١ إلى ٢٥٠ عاملاً وأجراً موجباً بالدينار حتى ثلاث خانات عشرية.')); return;
          }
          save({...data,draft:{...data.scope!,title:g('job'),seats,grossHourlyFils:Math.round(Number(rate)*1000)}},t('Draft saved. Nothing posted or sent.', 'حُفظت المسودة. لم يتم النشر أو الإرسال.'));
        })}>
          <div className="fr-scope"><strong>{t('Acting for','تعمل نيابة عن')} {data.scope.company}</strong><small>{data.scope.store} · {t('Staffing request only','طلب توظيف فقط')}</small></div>
          {data.draft && <p>{t('Saved draft','مسودة محفوظة')} · {data.draft.title}</p>}
          {field('job',t('Job title','المسمى الوظيفي'),data.draft?.title)}
          {field('seats',t('How many workers?','عدد العمال؟'),data.draft?.seats.toString())}
          {field('rate',t('Proposed worker hourly pay (KWD)','أجر العامل المقترح بالساعة (د.ك.)'),data.draft ? (data.draft.grossHourlyFils/1000).toFixed(3) : '')}
          <button className="fr-primary">{t('Save staffing draft','حفظ مسودة التوظيف')}</button>
          <p>{t('A staffing draft is not a public job. Publishing is not part of this demo.','مسودة التوظيف ليست إعلاناً عاماً. النشر غير متاح في هذا العرض.')}</p>
        </form> : <>
          <p>{data.requested ? t('You don’t have access yet. Your team request is pending.','لم تُمنح صلاحية بعد. طلب الفريق بانتظار المراجعة.') : t('Create a company or get team access before drafting.','أنشئ شركة أو احصل على صلاحية الفريق قبل إعداد مسودة.')}</p>
          <a className="fr-jump" href={url('company')}>{t('Company setup & access','إعداد الشركة والصلاحيات')} ↗</a>
        </>)}
      </section>
      <aside className="fr-context">
        <p className="fr-kicker">{t('WORKSPACE STATUS','حالة مساحة العمل')}</p>
        <strong>{data.profile?.name ?? t('Your new account','حسابك الجديد')}</strong>
        <ul>
          <li><span>{t('Profile','الملف')}</span><b>{data.profile ? t('Saved','محفوظ') : t('Not started','لم يبدأ')}</b></li>
          <li><span>{t('Company','الشركة')}</span><b>{data.scope?.company ?? (data.requested ? t('Requested','تم الطلب') : t('Not set','غير مكتمل'))}</b></li>
          <li><span>{t('Hiring','التوظيف')}</span><b>{data.draft ? t('Draft saved','حُفظت المسودة') : t('No draft','لا توجد مسودة')}</b></li>
        </ul>
        <a href="#/gpt/home">{t('Open comparison baseline','فتح نسخة المقارنة')}</a>
        <details><summary>{t('Preview controls','خيارات العرض')}</summary><label className="fr-check"><input type="checkbox" checked={fail} onChange={e => failNext(e.target.checked)}/>{t('Simulate next save failure','محاكاة فشل الحفظ التالي')}</label></details>
      </aside>
    </main>
    <dialog ref={pal} className="fr-palette" onClose={() => { if (restore.current) find.current?.focus(); }} aria-label={t('Quick actions','إجراءات سريعة')}>
      <div className="fr-palette-top"><label>{t('Search actions','ابحث عن إجراء')}<input autoFocus value={query} onKeyDown={onFind} onChange={e=>{search(e.target.value);select(0);}} /></label>
        <button type="button" onClick={()=>pal.current?.close()}>{t('Close','إغلاق')}</button></div>
      {hits.map((p,i) => <button type="button" key={p} className="fr-jump" data-active={i === cursor} onClick={()=>jump(p)}><strong>{action[p].label}</strong><small>{action[p].detail}</small></button>)}
      {!hits.length && <p>{t('No matching actions','لا توجد إجراءات مطابقة')}</p>}
    </dialog>
  </div>;
}
