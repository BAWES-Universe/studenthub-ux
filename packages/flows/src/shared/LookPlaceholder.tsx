import { useState } from 'react';
import {
  candidates,
  clientInvoices,
  companies,
  hoursEntries,
  payTerms,
  staffSearchFilters,
  stores,
  workInvitations,
  workRequests,
} from '../data/mockData';
import { lookById, type LookId } from '../looks/registry';

const t = {
  en: {
    back: 'All looks',
    placeholder: 'Placeholder',
    note: 'This look has not been designed yet. Below is the shared fake data every look must use, so the three looks can be compared on the same content.',
    screens: 'Taste-lock screens for this slot',
    s1: 'Candidate Discover (EN + Arabic RTL, 390px phone and desktop)',
    s2: 'Staff Candidate Search & Assignment (desktop + 420–600px CoWebsite panel)',
    candidates: 'Candidates',
    filters: 'Legacy staff search filters',
    sample: 'Sample candidates',
    name: 'Name',
    area: 'Area',
    university: 'University',
    skills: 'Skills',
    availability: 'Availability',
    assigned: 'Assigned',
    yes: 'Yes',
    no: 'No',
    lang: 'العربية',
  },
  ar: {
    back: 'كل التصاميم',
    placeholder: 'عنصر مؤقت',
    note: 'لم يُصمَّم هذا الشكل بعد. في الأسفل البيانات التجريبية المشتركة التي يجب أن يستخدمها كل تصميم، حتى تُقارن التصاميم الثلاثة على المحتوى نفسه.',
    screens: 'شاشتا تثبيت الذوق لهذا المكان',
    s1: 'اكتشاف المرشح (إنجليزي + عربي، هاتف 390 بكسل وسطح المكتب)',
    s2: 'بحث الموظفين عن المرشحين والتعيين (سطح المكتب + لوحة جانبية 420–600 بكسل)',
    candidates: 'المرشحون',
    filters: 'فلاتر بحث الموظفين القديمة',
    sample: 'عينة من المرشحين',
    name: 'الاسم',
    area: 'المنطقة',
    university: 'الجامعة',
    skills: 'المهارات',
    availability: 'التوفر',
    assigned: 'معيّن',
    yes: 'نعم',
    no: 'لا',
    lang: 'English',
  },
} as const;

export function LookPlaceholder({ lookId, lang: initialLang }: { lookId: LookId; lang: 'en' | 'ar' }) {
  const look = lookById(lookId)!;
  const [lang, setLang] = useState<'en' | 'ar'>(initialLang);
  const s = t[lang];
  const ar = lang === 'ar';
  const counts: [string, number][] = [
    [s.candidates, candidates.length],
    [s.filters, staffSearchFilters.length],
    [ar ? 'الشركات' : 'Companies', companies.length],
    [ar ? 'الفروع' : 'Stores', stores.length],
    [ar ? 'طلبات العمل' : 'Work requests', workRequests.length],
    [ar ? 'الدعوات' : 'Invitations', workInvitations.length],
    [ar ? 'شروط الأجر' : 'Pay terms', payTerms.length],
    [ar ? 'سجلات الساعات' : 'Hours entries', hoursEntries.length],
    [ar ? 'فواتير العملاء' : 'Client invoices', clientInvoices.length],
  ];
  return (
    <div dir={ar ? 'rtl' : 'ltr'} lang={lang} className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-3">
        <a href="#/" className="text-sm underline underline-offset-4">
          ← {s.back}
        </a>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{look.name}</span>
          <span className="rounded-full border border-dashed border-neutral-400 px-2 py-0.5 text-xs">{s.placeholder}</span>
        </div>
        <button
          type="button"
          onClick={() => setLang(ar ? 'en' : 'ar')}
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
        >
          {s.lang}
        </button>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <p className="rounded-md border border-neutral-200 bg-white p-3 text-sm leading-relaxed">{s.note}</p>

        <section>
          <h2 className="mb-2 text-base font-semibold">{s.screens}</h2>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            <li>{s.s1}</li>
            <li>{s.s2}</li>
          </ul>
          <p className="mt-2 text-xs text-neutral-600">
            <code>{look.folder}</code>
          </p>
        </section>

        <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {counts.map(([label, n]) => (
            <div key={label} className="rounded-md border border-neutral-200 bg-white p-3">
              <div className="text-2xl font-semibold tabular-nums">{n}</div>
              <div className="text-xs text-neutral-600">{label}</div>
            </div>
          ))}
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold">
            {s.filters} ({staffSearchFilters.length})
          </h2>
          <ol className="grid gap-1 text-sm sm:grid-cols-2">
            {staffSearchFilters.map((f) => (
              <li key={f.position} className="flex gap-2 rounded border border-neutral-200 bg-white px-2 py-1">
                <span className="w-6 shrink-0 text-neutral-500 tabular-nums">{f.position}</span>
                <span className="flex-1">{ar ? f.labelAr : f.labelEn}</span>
                <span className="text-xs text-neutral-500">{f.group}</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold">{s.sample}</h2>
          <div className="overflow-x-auto rounded-md border border-neutral-200 bg-white">
            <table className="w-full text-start text-sm">
              <thead className="bg-neutral-100 text-xs">
                <tr>
                  {[s.name, s.area, s.university, s.skills, s.availability, s.assigned].map((h) => (
                    <th key={h} className="px-2 py-2 text-start font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {candidates.slice(0, 8).map((c) => (
                  <tr key={c.id} className="border-t border-neutral-200">
                    <td className="px-2 py-2">{ar ? c.nameAr : c.nameEn}</td>
                    <td className="px-2 py-2">{ar ? c.homeAreaAr : c.homeArea}</td>
                    <td className="px-2 py-2">{c.university}</td>
                    <td className="px-2 py-2">{c.skills.join(ar ? '، ' : ', ')}</td>
                    <td className="px-2 py-2">{c.availability.join(ar ? '، ' : ', ')}</td>
                    <td className="px-2 py-2">{c.assigned ? s.yes : s.no}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
