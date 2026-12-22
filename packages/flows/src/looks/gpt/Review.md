# StudentHub · integrated review for issue #5

[Review index, exact heads and outcomes](https://github.com/BAWES-Universe/studenthub-ux/issues/5) · [193-group ledger](Coverage.md) · [Browser runner](check/preview.mjs) · [Preserved baseline](https://bawes-universe.github.io/studenthub-ux/pr-3/#/gpt/home)

22 December 2026 · Local simulation. Everything happens in a browser profile. No messages, live accounts, location readings, payments or company registration. Use only fictional entries. The four entry points are First visit, My work, Hire and Run operations. Open Account and settings → Coverage & gaps to search the same ledger in the app. Exact-head results belong on the top PR because adding them to the tracked files would change the tested commit.

## What to watch

Start with the evening barista job. Returning from profile setup goes back to this vacancy. The application keeps the submitted profile even after later edits. Staff can schedule the interview, check a sample document and send terms. The same person accepts and follows the placement through staff assignment, employer confirmation, a shift and approved pay. Staff can create an Experience certificate from the work record. Sign in again to find the issued DEMO PDF in personal history.

Run operations → Resolve disputed hours opens a separate January exercise using the same fictional worker and business. Opening the example requires a clean roster. It never overwrites entered work. A-001 has 6.25 approved hours and a 45-minute omitted break. The review shows the source, rate windows and effects of keeping or replacing the hours. One correction changes worker pay from 20.313 to 17.875 KWD, the client line from 31.500 to 27.750 KWD and CO-01 from 4692.125 to 4688.375 KWD. The fee is unchanged. The worker's other assignment A-225, all other 90 lines in CO-01 and both other subsidiary statements stay fixed. The period invoice and payroll preparation remain locked until review. Reconciliation matches a statement amount only.

## Navigation decision

Today orders actions by personal and team responsibility. Connections starts with the person and traces related records through a selected branch. Both share the same account, grants, drafts and records. Today opens by default because it places public jobs and the three intents within reach immediately. Connections stays available to trace dependencies. Agents used both, including Connections first for the employer task. Task sets and exposure order were not balanced for a preference trial. There is no measured winner. The prior person and role-picker designs remain on #3.

## Evidence boundaries

Three independent non-author agents explored cold from blank accounts and then wrote browser checks. A separate agent reviewed the changes in source. Times below include discovery, agent reasoning and tool latency, so they describe exploration only. Automated reruns are a separate measurement. No human participants or physical phone. No safe equivalent legacy runtime. All legacy comparisons are source-only. See the ledger’s pinned paths, hidden actions and decision register.

| Work | Legacy evidence | Preview result and observed recovery |
|---|---|---|
| Find a job and work | WEB-B036..037, WEB-B038..039, WEB-B042..043, WEB-B054, C-13 | First desktop discovery to a PDF took 144 s using the sample invitation. The longer rerun took the application and interview route. Blank application, missed job return and five successive dismissals were found. A profile is now required for profile submission, resume keeps the job and one Close exits to the current queue. |
| Company and staffing | EMP-B002, EMP-B024, STAFF-B081, E store and contact forms | Desktop discovery reached the resubmitted hiring brief in 55.4 s. A previously ambiguous jump to R-1042 from H-1 was removed. Declining a training invitation stays on H-1. Approving matching or posting custom briefs remains unverified. |
| Enter a period and reconcile | S and E transfer forms, Y transfer models and P pay lines | First desktop discovery took 68.3 s to 225 saved rows and 161.6 s to reconciliation. It included a detour from Finance into Staff, sheet repair and failed save recovery. Reruns independently checked 225 calculations, 91 export amounts, wrong-company exclusion and a one-fils mismatch. |
| Trace a correction | P work decisions and corrections, EMP-B025..031, STAFF-B087 | Arabic phone exploration reached worker pay in 26.4 s and reconciliation in 46.6 s. Two finance navigation detours led to a direct company link and a January section separate from individual contracts. |
| Certificate and support | C-16, A-03 and the source checks in the ledger | Verified owner retrieval after sign-in, PDF bytes, manual issue and wrong-owner denial. Desktop admin discovery to W-535 took 13.2 s. Support handling took 16.1 s including a failed save. Search and account context now survive return. |

No wrong-context writes were observed in the sampled replays. One misleading staff navigation, one stale-read risk between tabs, confusing invoice scope and incorrect assistant labels were treated as defects. Checks cover denial and recovery in the rendered preview. This is no substitute for server-side enforcement.

## Reproduce

Use a clean checkout at the PR head with Node 22 or newer. Keep test tooling outside the application. The runner uses loopback only. From the repository root in a POSIX shell run

```sh
set -eu
node tools/scan.mjs --repo . --all --head HEAD --config .uxscan.json
cd packages/flows
npm ci
npm run typecheck
VITE_GIT_SHA=$(git rev-parse HEAD) npm run build
scratch=$(mktemp -d)
cp src/looks/gpt/check/*.mjs "$scratch/"
npm install --prefix "$scratch" --no-save playwright@1.66.1
"$scratch/node_modules/.bin/playwright" install chromium
export RUNNER="$scratch/preview.mjs"
node --input-type=module <<'JS'
import { preview } from 'vite'
import { spawn } from 'node:child_process'
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
process.env.STUDENTHUB_URL = new URL('#/gpt/next', server.resolvedUrls.local[0]).href
const test = spawn(process.execPath, [process.env.RUNNER], { stdio: 'inherit' })
process.exitCode = await new Promise(resolve => test.on('exit', code => resolve(code ?? 1)))
await server.close()
JS
```

CHROMIUM can point to an existing local executable. Repeat one suite by passing its filename stem to preview.mjs. The appeals suite invokes the candidate run with APPEAL=1. The responsiveness suite uses trusted inputs, five warmups and 30 samples per width. It waits for a matching visible row or focused palette and the following animation frame. It reports layout shifts separately from timing. Isolated Chromium 158, no GPU, no CPU or network throttling. Do not extrapolate this measurement to production.

## Open work

- 9 equivalent groups, 31 deliberately redesigned, 101 incomplete with an adjacent destination, 41 missing a destination and 11 needing a retirement decision. These are group counts, not a percentage of work completed.
- A newly created company reaches recruiting review. Authoritative commercial terms and permission to publish are still missing. The separate schedule-only join permission is a proposal. The 535-context search repeats five organizations for scale. The 225 assignments expand shared data into 224 synthetic workers.
- Device-backed attendance, full session maintenance, historical transfers, bank and payment operations, catalogue editing, evaluation reports and several campaign tools remain open. January and individual contract records are distinct. The inherited INV-1046 has inconsistent source dates and one unsubstantiated quantity. The UI flags this and #5 proposes a separate fixture change.
- Self-service appreciation and staff Experience are separate. Automatic issue, internship qualification, signing, revocation and external verification have no confirmed end-to-end rule here. Correction history is a preview proposal.
- The only requested owner decisions are visual direction and the pending exclusions listed as EX-01 through EX-07 in the ledger. No retirement, real grant, payment, integration or deployment is authorized by a browser result.
