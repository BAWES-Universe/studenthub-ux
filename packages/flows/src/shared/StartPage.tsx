import {
  candidates,
  companies,
  payTerms,
  staffSearchFilters,
  stores,
  workInvitations,
  workRequests,
} from '../data/mockData';
import { looks } from '../looks/registry';

declare const __GIT_SHA__: string;

export function StartPage() {
  const sha = typeof __GIT_SHA__ !== 'undefined' ? __GIT_SHA__ : 'dev';
  const stats: [string, number][] = [
    ['Candidates', candidates.length],
    ['Staff search filters', staffSearchFilters.length],
    ['Companies', companies.length],
    ['Stores', stores.length],
    ['Work requests', workRequests.length],
    ['Invitations', workInvitations.length],
    ['Pay terms', payTerms.length],
  ];
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <main className="mx-auto max-w-5xl px-4 py-8">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          StudentHub UX · MOCK · fake data only ·{' '}
          <code className="font-mono text-neutral-400" title="Source commit SHA">{sha.slice(0, 7)}</code>
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Bootstrap preview</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700">
          Three placeholder look slots for contributors to claim. Each look designs the same two screens on the same
          made-up data. Any contributor can register a look — file a proposal issue to claim an empty slot or add a new
          one. Only Khalid approves a look for production.
        </p>

        <a
          href="app/"
          className="mt-6 flex flex-col rounded-lg border-2 border-[#4354a5] bg-[#e9f5fb] p-5 transition hover:bg-[#d3ecf7]"
        >
          <span className="text-xl font-semibold">The StudentHub design</span>
          <span className="mt-1 text-sm">
            One design every seat works on together: people who work, companies and the StudentHub team, in English and
            Arabic.
          </span>
          <span className="mt-3 text-sm underline underline-offset-4">Open the design →</span>
        </a>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {looks.map((look) => (
            <a
              key={look.id}
              href={`#/${look.id}`}
              className="flex flex-col rounded-lg border border-neutral-300 bg-white p-4 transition hover:border-neutral-900"
            >
              <span className="text-lg font-semibold">{look.name}</span>
              <span className="mt-1 text-sm text-neutral-600">{look.summary}</span>
              <span className="mt-3 inline-block w-fit rounded-full border border-dashed border-neutral-400 px-2 py-0.5 text-xs">
                {look.status}
              </span>
              <span className="mt-4 text-sm underline underline-offset-4">Open look →</span>
            </a>
          ))}
        </section>

        <section className="mt-8">
          <h2 className="text-base font-semibold">Shared fake data</h2>
          <p className="mt-1 text-sm text-neutral-700">
            Every look reads from <code>packages/flows/src/data/mockData.ts</code>, including the 28 staff search filters
            from the legacy staff portal.
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map(([label, n]) => (
              <div key={label} className="rounded-md border border-neutral-200 bg-white p-3">
                <dd className="text-2xl font-semibold tabular-nums">{n}</dd>
                <dt className="text-xs text-neutral-600">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-8 text-sm text-neutral-700">
          <h2 className="text-base font-semibold text-neutral-900">Taste-lock screens</h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>Candidate Discover: English and Arabic (right to left), 390px phone and desktop.</li>
            <li>Staff Candidate Search &amp; Assignment: desktop and the 420–600px CoWebsite side panel.</li>
          </ol>
        </section>
      </main>
    </div>
  );
}
