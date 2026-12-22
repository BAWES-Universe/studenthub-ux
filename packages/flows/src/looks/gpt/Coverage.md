# StudentHub coverage ledger · 22 December 2026

This is a design and implementation audit of a local, fictional preview. No comparable legacy environment was available. Legacy evidence comes from source and operating notes. There are no paired completion times, real-world savings, release approvals or live permissions tests here.

## Integrated build and evidence

The [#5 record](https://github.com/BAWES-Universe/studenthub-ux/issues/5) and [journey evidence](Review.md) identify the current review head. All rows share that head unless marked historical. The route owners are [#9](https://github.com/BAWES-Universe/studenthub-ux/pull/9) for entry, navigation and applications, [#10](https://github.com/BAWES-Universe/studenthub-ux/pull/10) for companies and letters, [#11](https://github.com/BAWES-Universe/studenthub-ux/pull/11) for operations and the top review on branch `astra/proof-5` for fixes, appeals and the integrated rerun. The in-app Coverage & gaps view reads these same 193 rows.

## Evidence and ownership

- [#5 – review index, decision requests and implementation links](https://github.com/BAWES-Universe/studenthub-ux/issues/5) owns all rows below. The implementation PR linked there owns the routes changed by this revision. The immutable version of this ledger is the file at that PR head, alongside its runner. Its review comment must identify the **full SHA**, actor, scope, device, language, result and outstanding findings. A new head invalidates independent verification until rerun. Absent an exact-head result, treat the journey as **unverified**.
- [#3 – baseline](https://github.com/BAWES-Universe/studenthub-ux/pull/3) at `c3f1ee18c18357e89db7ace7e42859694960ff3d` is preserved separately. The 193-group audit originated at `8d19879c1ebc1924de15fbd69785c850d5830255`. Historical evidence below applies to that audit alone.
- [#6 – starting index](https://github.com/BAWES-Universe/studenthub-ux/pull/6) at `33bdbf3416ad2be4cc50a89db73487c2809a4d67` supplies the 12 journey IDs. [#7 – first visit](https://github.com/BAWES-Universe/studenthub-ux/pull/7) at `a1789cf2b1a1372170865979c5228e22e4c7e1e2` informs the new front door. Neither is evidence for a successful handoff here.
- [Journey checks](check/preview.mjs) are the local reproduction reference. Use the result at the reviewed commit, with the shared synthetic fixtures from that tree. A runner, typecheck or route alone does not establish independent completion. Each row inherits its lane's evidence links. Unexercised edges remain open.
- Links in this ledger are public UX references only. The source aliases and immutable revisions allow authorized readers to retrace the audit without exposing private URLs, credentials, customer data or operational details.

## Reading a row

Prepend `#/gpt/next/` to each preview path. `—` means no destination. A route beside a gap is the closest reachable record. The table heading supplies the legacy actor and maximum scope. If the route changes actor, it identifies an explicit handoff requiring separate access. A manager cannot become staff by opening a link. Blank accounts and invited sample workspaces are different states.

| Code | Disposition | Evidence boundary |
|---|---|---|
| W | Working equivalent in the local model | Same essential action and record outcome. Check the linked review for actual execution. |
| I | Deliberate improvement or redesign | A design choice, with rationale on the row. No speed or preference claim. |
| M | Missing, including partial coverage | The note names the unimplemented or unverified part. Retain it for follow-up. |
| R | Retirement needs approval | No approved removal inferred. Track the matching exclusion in the decision register. |

The **Prior** column preserves the earlier audit exactly by category. T = tested, P = partial, M = missing, C = changed, U = unverified. These labels do not transfer to the new preview.

## Review lanes

Every row maps through its screen ID and actor to the evidence lane below. Use [the review index](https://github.com/BAWES-Universe/studenthub-ux/issues/5) for results at the implementation head and [the local checks](check/preview.mjs) for reproducibility. Overlapping lanes represent handoffs. Unmapped legacy-only tools sit with their originating actor and remain missing.

| Lane from #6 | Actor and matrix scope | Preview start | Required outcome or remaining boundary |
|---|---|---|---|
| ENTRY-01 | Guest or account holder · U-01..03, U-07..08 | `welcome`, `guest/{requestID}`, `signup`, `login`, `recover` | Direct job, blank account, return after sign-in, expiry and recovery. No real identity service. |
| PROFILE-01 | Self · C-01..05, C-15 | `worker/account`, `worker/files` | Save, reload and read back edits. Fictional document lifecycle only. |
| COMPANY-01 | Business owner or invited member · O-01..05 | `employer/setup` | Create or request access. A read-only schedule grant at `admin/permissions` is a demo proposal. Keep legal employer, billed company, brand and store distinct. No legal approval. |
| HIRE-01 | Employer and assigned recruiter · O-08..10, A-08 | `employer/hire` → `staff/intake` | Return and revise a staffing request. Public posting and automatic placement of custom briefs remain missing. |
| SEEK-01 | Candidate · C-06..10 | `worker/discover` → `worker/invites` | Compare, save, apply, respond to revised terms, interview and see the right placement. Private billing stays hidden. |
| SCOPE-01 | Authorized group, company, store or admin · U-08, O-02..07, M-01..05, G-01..03 | `employer/team`, `employer/files`, `admin/contexts`, `admin/permissions` | Wrong store, hidden files and revoked access. Search uses a synthetic scale exercise. |
| STAFF-01 | Recruiter, verifier or support · A-01..16, A-21..30, U-04..06 | `staff/people`, `staff/queue`, `support/inbox` | Search with 28 filters, maintain selection, invite, place, review documents and hand off scoped support. |
| HOURS-01 | Worker, manager and staff · C-11..13, O-11, A-12..13 | `worker/clock`, `employer/hours`, `staff/period`, `staff/exceptions/A-001` | Messy 220+ roster, paste, fill, duplicates, exclusions, conflict, failed save, reload and one correction. |
| PAY-01 | Finance and worker · C-14, O-12..13, A-17..20 | `finance/salary`, `finance/export`, `worker/pay` | Distinguish worker pay from bill rates, inspect holds and validate import. Prepare only. |
| BILL-01 | Company and finance · O-13..14, A-18..20, A-24..26, A-31 | `employer/statements`, `finance/billing`, `finance/reports` | Correct subsidiary draft once. Preserve other entities and issued invoices. No bank or revenue proof. |
| CERT-01 | Owner of a work record and authorized issuer · C-16, A-01, A-03 | `worker/history`, `staff/letters` | Distinguish self-service history from staff creation. Reopen after sign-in and reject access to another person's certificate. |
| AGENT-01 | Explicitly scoped delegate · G-01..03 | `employer/team`, `staff/exceptions/A-001` | Optional assistance only. Same task must work manually. No live integration or independent approval authority. |

## Source register

The route comparison used the current version of `P/docs/parity/target-screen-navigation-contract.md` §6 and `P/docs/parity/ui-journeys/{portal}.md` sections B–G. Source rows retain the stable B ordinals. **L** is the actual line range of the corresponding B entries at P. The five portal filenames and actors are in the headings. D and E below use the same files. All revisions are pinned.

| Alias | Read-only source | Revision |
|---|---|---|
| P | Platform inventory, decision and work contracts | `5123bb99354ba15e0711ef14db1a0d261af1d202` |
| Y | Legacy application models and controllers | `55119d36b87b9255eec51ecb865398c04bccbda0` |
| S | Staff client | `a670748881a42e3757d3e57ad62f3263370e4a21` |
| E | Employer client | `f115401f8baee370222b40b254f1fae99198e60d` |
| M | Manager route inventory | `41c3293092b8d7cd056d7d23892e724b8453c27a` |
| A | Admin client | `4831e9d91c6d9305913d613fd14739292546f7af` |
| F | Finance route inventory | `90107c53067eee075573903112a016d26c0962de` |
| W | Web candidate client | `6cdee4ac75736cf6b62ad71cdeec46a4fe11ff2f` |
| C | Mobile candidate client | `de3ac8c8177d0a4c127f2668cb938adbff2755b4` |

The original five B inventories cover **382 entries in 193 groups**. Rechecking #6's Platform pin `a2a087aa11a91b15199f3631f74e41b46628102f` against P found no journey inventory or screen matrix file changes across five intervening commits. All 193 IDs and their expanded target references still match §6 exactly. Earlier counts were 10 tested, 89 partial, 47 missing, 39 changed and 8 unverified. The table below reclassifies product coverage, without converting changed behavior into test evidence.

### Matrix and adjacent scope

`P/tools/release-matrix/matrix.json` lists **77 screens**. Build gates show 73 done, A-19 open, U-05, U-06 and A-21 waived. Verification gates show 74 open, three waived and **zero verified**. Those are Platform gate states. They do not grade this UX preview. PAY-REPLAY and PAY-SHADOW remain separate open gates. No demonstration of payroll preparation establishes either one.

Ranges in the 193 groups refer to 74 screen IDs. The manager overview, roster and documents require three additional explicit entries. The manager and finance route files have no additional top-level path names beyond employer and admin respectively in this comparison. Shared names do not prove shared rights or implemented screens.

| Added scope | Actor and source | Preview path | Disposition and gap |
|---|---|---|---|
| M-01 | Store manager · M router + P matrix | `delegate/company` | I · Store scope follows the record instead of requiring a separate client. |
| M-02 | Store manager · M router + P matrix | `delegate/period` | M · Scoped roster only. Full candidate detail entitlement unverified. |
| M-03 | Store manager · M router + P work contract | `employer/hours` | M · Scoped decisions. Rating and undo incomplete. A delegate is a separate limited grant. |
| M-04 | Company or store manager and staff · E store view + P work contract | `employer/transfers` → `staff/transfers` → `worker/transfers` | M · Demo requests and decisions. All role variants and overlap rules unverified. |
| M-05 | Store manager · P matrix | `delegate/company` | M · Narrow record visibility. No general right to candidate identity files inferred. |
| G-01..03 | Admin · P matrix | `admin/permissions`, `admin/audit` | M · Scope and audit sample. Full grant catalogue, versioning and all inherited access unproved. |
| A-19..20 | Authorized finance · F router + P matrix | `finance/export` | M · Preparation only. No bank execution, payment provider, settlement or staff payroll. |
| A-24..26, A-31 | Staff, finance and admin · P matrix | `staff/reports`, `finance/reports`, `admin/reports` | M · Period counts, CSV and drilldown only. Full operations and revenue reporting absent. |
| U-05..06, A-21 | Worker and support · P matrix | `worker/help` → `support/inbox` | M · Local handoff. A matrix waiver does not settle the future of full chat, tickets or voice. |

### Decision register

The exclusion register at P distinguishes pending decisions from the existing EX-08 decision. [#5](https://github.com/BAWES-Universe/studenthub-ux/issues/5) is the public review pointer. An open UX gap or safety boundary is not an approved retirement.

| ID | Status | Boundary |
|---|---|---|
| EX-01 | R | Worker discounts and administration. |
| EX-02 | R | Wallet and payable transactions, distinct from pay history. |
| EX-03 | R | Separate inspector identity and client. |
| EX-04 | R | Operational dashboard cache action, excluded from this simulation. |
| EX-05 | R | Old sign-in mechanisms. Local login only demonstrates the journey. |
| EX-06 | R | External ID lookup, separate from manual review. |
| EX-07 | R | External menu destination. |
| EX-08 | Existing decision | P records SHU-213 excluding recruiter story states and timekeeping in v1. Requests, suggestions, job interests and assignments still require coverage. |

### Targeted source checks beyond the menus

For C, E, S and A, `@path/name` expands to `src/app/pages/logged-in/path/name/name.page.ts`. Router means `src/app/app-routing.module.ts` for C, E, M, S, A, F and `src/router.tsx` for W. These checks supplement the route inventory. They do not establish every server rule or every production workaround. The final column separates preview choices and uncertainties from observed behavior.

| Evidence | Source observation | Preview boundary |
|---|---|---|
| W router, `src/pages/(dash)/jobs/[id]/page.tsx`, `invitation/[id]/page.tsx` under the same directory. C `@invitation-detail` L78–167. WEB D01–08 | Application, prior interest, written reason, invitation response and status affect available actions. | Compare and reopen the underlying job. Check duplicate actions, expiry and changed terms separately. Full transition parity unverified. |
| C `@profile` L122–245, 338–933. P `docs/parity/profile-and-private-documents.md` L88–159 and `docs/contracts/candidate-document-lifecycle.md` L97–191 | Personal fields, bank readiness, documents, education and preferences have distinct visibility and recovery requirements. | Only synthetic states and edits. No real identity, banking, media, transfer or storage validation. |
| E `@company-contact/company-contact-list` L181–279 and `@store/store-view` L82–293. P `docs/parity/organizations-stores-and-contacts.md` L70–137 | Invitations, removing a member and store transfer actions are separate from seeing a contact. | Keep representative, student, staff and delegated agent scopes distinct. Team grants in the lab are demonstrations. |
| S `@company/company-view` L170–413, 475–662, 789–886, 921–1002. ADM D22–25 | Company detail includes child entities, contacts, contracts, rates, notes, payroll correspondence, follow-ups, licensing, status overrides and statistics. | Record review and dated notes are only a subset. Renewal, recurring tasks, overrides and account-manager reassignment remain unproved. |
| S `@candidate/candidate-view` L304–618, 927–1165, 1234–1401, 1807–1985. STAFF D10–20, 31, 41 | CV export, assignment terms, suggestions, duplicate checks, evaluations, commitments, notes, ID expiry and interview actions exist inside detail. | Preserve search results and scope. No evidence of full suggestion, evaluation, commitment or export parity. |
| E `@candidate/candidate-assignment` L100–221, 347–530. STAFF D42. P `packages/work/README.md` L76–92 | Company or manager requests and cancels. Staff accepts, rejects, ends or extends. Only rejection was wired on the inventory's staff page. Ambiguous contracts require a choice. Missing ID or contract warns. Pause and overlap block. | Demo changes affect future dates in one company. Cross-company changes, contract resolution and every overlap edge need separate proof. |
| C `@candidate-work-log/track-work` L129–273. P `packages/work/README.md` L93–108 | Start and stop record positions without a geofence. Discard removes an open session. Manual work requires valid endpoints and an assignment. | The local clock uses synthetic times and location. Discard works locally. It cannot establish actual presence. |
| E `@candidate/candidate-work-log/work-log-list` L117–179. EMP D22–26. P `packages/work/README.md` L109–129 | Legacy approval UI asks for a rating. Platform permits an optional rating, reason and scoped note. Day and session decisions differ. The 200 decision limit is separate from roster size. | Approving a roster is not a substitute for every log action. Undo, session exports and privacy options need proof. |
| P `packages/work/README.md` L130–148 | A worker may appeal an ended, rejected session once while unresolved. Staff correction replaces a live closed record with an approved record, with a reason. Adding missing time, removal and restore are separate. | An employer dispute is distinct from a worker appeal. Check one replacement through pay and the draft invoice. No assumed second approval. |
| S `@transfer/transfer-form` L142–437, 514–541, 609–780 and `@transfer/transfer-rates` L56–160. E `@transfer/transfer-form` L193–245, 315–368 and `@transfer/import-transfer-form` L138–315 | Existing forms prefill approved work, restore drafts, point to zero and over-180 warnings, permit confirmation, and import create/edit sheets. Rate import is separate. | Paste, fill and retry are alternatives under test. No measured gain against prefill. A warning does not imply a hard limit. |
| Y `common/models/TransferCandidate.php` L1006–1253, 1317–1392 and `Transfer.php` in the same folder. P `packages/payroll/src/pay-lines.ts` L35–57 and `docs/parity/finance-contracts-and-payroll.md` L24–99 | Separate worker and bill rates. Hourly calculations use seconds before final rounding. Manual fallback excludes commission and transfer cost. Fixed uses totals. Monthly divides by payouts or applies the supported override. Avoid summing parent and child invoices twice. | KWD examples use three decimals. Minute-only contract edge, override combinations, replay, all fees and actual settlement need dedicated proof. Demo rates and effective dates are illustrative. |
| S `@transfer/transfer-view` L102–389. A `@transfer/payable-candidates` L169–366, `@transfer/suspicious-transfer-view` L168–313 and `@transfer/transfer-file-detail` L63–153 | Status-specific lock, cancellation, invoice and receipt actions. Operators can review suspect transfers, inspect evidence, roll back, replace a payee and reschedule a file. | Holds and export preparation only. These recovery operations, payment search and bank matching remain missing. |
| W `src/pages/(dash)/work-history/page.tsx`. P `packages/reports/src/certificates.ts` L2–14, 40–70 | Own work-history appreciation PDF from a started assignment. Staff can retrieve for a worker. Ongoing work uses today, future work is excluded. No approved-shift threshold found for this path. | Keep self-service history distinct from reviewed staff issuance. Use demo dates and DEMO-marked output. |
| S `@candidate/candidate-certificate-form` L49–123 and `@candidate/candidate-view` L1495–1516, 1669–1724. Y `staff/modules/v1/controllers/CertificateController.php` L111–139, 188–233 and `common/models/CandidateCertificate.php` L52–65 | Staff Experience creation normally uses history. A direct creation path exists in the controller. Candidate and type are required. An exam option alone does not prove a working exam issuer. | Direct entry scope, signatory, release, correction, replacement, revocation and external validation remain unverified. Any demo edition process is a proposal. |
| Y `common/models/CandidateWorkHistory.php` L228–302 | Some unassignment paths generate a certificate. | No universal automatic trigger or separate internship completion issuer verified. Keep unresolved cases visible to support. |

## All 193 legacy groups

9 working equivalent · 31 deliberate redesign · 142 missing in whole or part · 11 pending retirement decision. Of the 142 open groups, 101 have a partial or adjacent destination and 41 have none. Counts describe groups of very different breadth. No completion percentage is implied. See [review lanes](#review-lanes) and [source register](#source-register) for evidence.

### Mobile candidate · own account and work · candidate-mobile.md

| Stable ID | L | Legacy capability · target | Prior | Now | Preview | Outcome or gap |
|---|---|---|---|---|---|---|
| MOB-B001..002 | 38–39 | Tab root/dashboard · U-01 | C | **I** | `worker/home` | One identity, next actions and resumption. |
| MOB-B003 | 40 | Payments · C-14 | P | **M** | `worker/pay` | Earnings and holds only. No full payment search or transfer archive. |
| MOB-B004 | 41 | Track tab · C-11 | P | **M** | `worker/clock` | Local time entry. No device location check. |
| MOB-B005 | 42 | Discounts/detail · EX-01 | M | **R** | — | Perks catalogue and terms pending EX-01. |
| MOB-B006 | 43 | Profile tab · C-01 | P | **I** | `worker/profile` | Separates self edits, file status and work history. |
| MOB-B007 | 44 | Requests tab · C-07 | P | **I** | `worker/invites` | Open the underlying job from an application. |
| MOB-B008..009 | 45–46 | Invitation list/detail · C-08 | T | **W** | `worker/discover` | Inspect terms, eligibility and deadline before responding. |
| MOB-B010..011 | 47–48 | Interview list/view · C-09 | P | **M** | `worker/invites` | Respond or reschedule. Calendar and feedback incomplete. |
| MOB-B012..013 | 49–50 | Request detail/list · C-06..07 | P | **I** | `worker/discover` | Open the same job from a list, invitation or application. |
| MOB-B014..015 | 51–52 | Work-log date/hour · C-12 | P | **M** | `worker/shifts` | Current assignment only. No date-by-date ledger. |
| MOB-B016..018 | 53–55 | Manual/end/track work · C-11 | P | **M** | `worker/clock` | Local clock and manual entry. Device location omitted. |
| MOB-B019 | 56 | Assignment detail · C-10 | P | **M** | `worker/shifts` | Placement and changes visible. Incomplete assignment archive. |
| MOB-B020 | 57 | Wallet · EX-02 | M | **R** | — | Wallet transactions separate from pay, pending EX-02. |
| MOB-B021 | 58 | Activity · U-04 | P | **M** | `worker/home` | Case activity only. No unified event feed. |
| MOB-B022..023 | 59–60 | Chat list/view · U-05 | C | **M** | — | Messaging remains waived in Platform. No conversation inbox. |
| MOB-B024..026 | 61–63 | Support ticket list/form/view · U-06 | C | **M** | `worker/help` | Local help and handoff. No full ticket lifecycle. |
| MOB-B027..042 | 64–79 | Profile completion, personal fields, objective/preferences/profile URL · C-01..02 | P | **M** | `worker/account` | Profile and availability editable. Public profile address and full preferences absent. |
| MOB-B043..045 | 80–82 | Skill/experience/education · C-03 | P | **M** | `worker/account` | Skills, education and experience text. No structured history editor. |
| MOB-B046..049 | 83–86 | Photo/resume/video/civil documents · C-04..05 | P | **M** | `worker/files` | Simulated files and versions only. No photo or video capture. |
| MOB-B050 | 87 | ID-card form · C-05 EX-06 | P | **M** | `worker/files` | ID status only. No card submission or external lookup. |
| MOB-B051 | 88 | Location · C-02 | M | **M** | — | No full address editor or map pick. |
| MOB-B052 | 89 | Bank modal · C-15 | P | **M** | `worker/profile` | Readiness only. No account entry or validation. |
| MOB-B053 | 90 | Work-history/company/invitation-feedback/options/date-time components · C-08 C-10 C-12 C-16 U-03 | P | **M** | `worker/history` | Work history, certificates and related company view. Incomplete interview feedback. |
| MOB-B054..056 | 91–93 | Change password/email/reset link · U-03 U-02 EX-05 | C | **M** | `recover` | Local recovery only. No email or password change. |
| MOB-B057..062 | 94–99 | Landing/email/password/forgot/register/verify · U-02 C-01 EX-05 | C | **I** | `signup` | Local blank account, sign-in and recovery. No external identity provider. |
| MOB-B063 | 100 | Error routes · U-07 | P | **M** | `worker/invites` | Denial, expiry and retained edits. No offline route. |
| MOB-B064 | 101 | Auth-key and campaign query entry points · A-16 A-29 EX-05 | C | **R** | — | Direct identity links pending EX-05. Campaign attribution missing. |
| MOB-B065 | 102 | App shell polling/push/auth bootstrap · U-01 U-04 EX-05 | C | **M** | `worker/home` | Local resumption. No polling or push delivery. |
| MOB-B066 | 103 | Pre-screen AWS initializer · C-04 | C | **I** | `worker/files` | Simulated document states avoid live storage. |

### Web candidate · guest or own account and work · candidate-web.md

| Stable ID | L | Legacy capability · target | Prior | Now | Preview | Outcome or gap |
|---|---|---|---|---|---|---|
| WEB-B001..007 | 36–42 | Root/landing/login/two-step/reset/verify · U-02 EX-05 | C | **I** | `welcome` | Guest entry, local sign-up, sign-in and recovery. Legacy activation protocols pending EX-05. |
| WEB-B008..015 | 43–50 | Name/email/phone/DOB/gender/nationality/area/personal completion · C-01..02 | P | **M** | `worker/account` | Basic profile only. Full demographic and contact forms missing. |
| WEB-B016..019 | 51–54 | Education/skills/experience/completion · C-03 | P | **M** | `worker/account` | Skills, education and experience text. No structured history editor. |
| WEB-B020 | 55 | Driving licence · C-02 | M | **M** | — | Licence editing absent. |
| WEB-B021 | 56 | Personal photo · C-04 | P | **M** | `worker/files` | Synthetic file states. No image capture. |
| WEB-B022..024 | 57–59 | About/objective/video · C-02 C-04 | P | **M** | `worker/account` | Profile editing. No introduction recording. |
| WEB-B025 | 60 | Civil ID · C-05 | P | **M** | `worker/files` | Verification state without raw ID or identity lookup. |
| WEB-B026..029 | 61–64 | Preferred time/profile URL/complete/contact · C-01..03 | P | **M** | `worker/account` | Availability present. Public profile address and full contact options missing. |
| WEB-B030..031 | 65–66 | Errors and wildcard · U-07 | P | **M** | `worker/home` | Denied and invalid entry handling. Offline state missing. |
| WEB-B032 | 72 | Home · U-01 | C | **I** | `worker/home` | Personal work and employer access share one identity. |
| WEB-B033 | 73 | Layout on every authenticated page · U-01 U-04 U-08 | T | **I** | `worker/home` | Navigation, language, theme and search across workspaces. |
| WEB-B034 | 74 | App bootstrap · U-01 U-02 U-04 EX-05 | C | **I** | `login` | Restore a local session without an external login. |
| WEB-B035 | 75 | Activity · U-04 | P | **M** | `worker/home` | Record activity only. No cross-account feed. |
| WEB-B036..037 | 76–77 | Invitation list/detail · C-08 | T | **W** | `worker/discover` | Review and respond to a linked offer. |
| WEB-B038..039 | 78–79 | Interview list/detail · C-09 | T | **W** | `worker/invites` | Respond to a scheduled interview and review history. |
| WEB-B040..041 | 80–81 | Jobs list/detail · C-06 | T | **I** | `worker/discover` | Compare jobs, save, inspect public company and apply. |
| WEB-B042..043 | 82–83 | Request/application list/detail · C-07 | C | **I** | `worker/invites` | Keep one linked detail for invitation and application. |
| WEB-B044..045 | 84–85 | Payments list/detail · C-14 | P | **M** | `worker/pay` | Earnings by assignment. Payment archive missing. |
| WEB-B046 | 86 | Wallet · EX-02 | M | **R** | — | Balance and transactions pending EX-02. |
| WEB-B047..048 | 87–88 | Discounts list/detail · EX-01 | M | **R** | — | Categories and terms pending EX-01. |
| WEB-B049 | 89 | Profile · C-01 | P | **I** | `worker/profile` | View own profile and edit through account. |
| WEB-B050 | 90 | Bank · C-15 | P | **M** | `worker/profile` | Readiness only. No bank changes. |
| WEB-B051 | 91 | Change password · U-03 | C | **M** | `recover` | Recovery simulation only. Password change missing. |
| WEB-B052..053 | 92–93 | Chat list/detail · U-05 | C | **M** | — | Messaging waived in matrix, absent here. |
| WEB-B054 | 94 | Work history · C-12 C-16 | T | **I** | `worker/history` | Retrieve own work record and DEMO certificate after sign-in. |
| WEB-B055 | 95 | Assignment · C-10 | P | **M** | `worker/shifts` | Placement detail and transfer history. Incomplete archive. |
| WEB-B056..058 | 96–98 | Track/date/hour · C-11..12 | P | **M** | `worker/clock` | Local tracking. Incomplete date ledger. |
| WEB-B059 | 99 | Appeal · C-13 | P | **W** | `worker/shifts` | Own closed rejected shift, one active appeal, read private staff responses. [Browser check](check/candidate-journey.mjs) with APPEAL=1. |
| WEB-B060 | 105 | Unused ticket service functions · U-06 | C | **M** | `worker/help` | Unmounted legacy service. Limited local help only. |
| WEB-B061 | 106 | Unused statistics function · U-01 | U | **M** | `worker/home` | Unmounted legacy service. No comparable statistics. |
| WEB-B062 | 107 | Unused transfer function · C-14 | U | **M** | `worker/pay` | Unmounted legacy service. No transfer archive. |
| WEB-B063 | 108 | Unused mark-as-viewed · U-04 | M | **M** | — | Unmounted notification receipt action. |
| WEB-B064 | 109 | Unused applications function · C-07 | U | **I** | `worker/invites` | Unmounted service represented by visible applications. |
| WEB-B065 | 110 | Unused discount detail/category functions · EX-01 | M | **R** | — | Unmounted perks calls pending EX-01. |
| WEB-B066 | 111 | Unused validate-password · U-03 | C | **M** | `recover` | Unmounted validation call. No passwords handled. |
| WEB-B067 | 112 | Unused language preference · U-03 | C | **I** | `worker/home` | Local language preference without account sync. |
| WEB-B068 | 113 | Unused civil-ID lookup/scraper · EX-06 | C | **R** | — | Automated ID lookup pending EX-06. |
| WEB-B069 | 114 | Unused direct-auth/mobile/location function group · U-02 C-02 EX-05 | C | **R** | — | Direct login pending EX-05. Device location and mobile services absent. |

### Employer · authorized company, subsidiary or managed store · employer.md

| Stable ID | L | Legacy capability · target | Prior | Now | Preview | Outcome or gap |
|---|---|---|---|---|---|---|
| EMP-B001 | 31 | Tab-shell redirect · U-01 | C | **I** | `employer/hire` | Start or resume recruiting in context. |
| EMP-B002 | 32 | Store/candidate staffing tab · O-05 O-07 M-04 | P | **I** | `employer/company` | Scoped allocations with linked transfer requests. |
| EMP-B003 | 33 | Requests tab · O-08 | T | **I** | `employer/hire` | Save, review, submit and handle a returned brief. |
| EMP-B004 | 34 | Transfers tab and finance summary · O-13..14 | P | **M** | `employer/statements` | Subsidiary invoices. No full transfer or accounting ledger. |
| EMP-B005..011 | 35–41 | Login/two-step/register/reset/verify/activate · U-02 O-01 EX-05 | C | **M** | `employer/setup` | Local access and creation. No legal registration and activation flow. |
| EMP-B012..013 | 42–43 | Password/account · U-03 | C | **M** | `recover` | Local sign-in recovery only. Password management absent. |
| EMP-B014 | 44 | Company edit · O-03 | M | **M** | `employer/setup` | Creation available. Full edit of existing company missing. |
| EMP-B015..016 | 45–46 | Child-company list/view · U-08 O-02 | U | **W** | `group/company` | Inspect subsidiaries within the permitted group. |
| EMP-B017..018 | 47–48 | Store list/view · O-05 | U | **W** | `employer/company` | Inspect stores and scoped allocations. |
| EMP-B019..021 | 49–51 | Contacts plus invite/accept modals · O-04 | P | **M** | `employer/team` | Demo invitation and permissions. No complete acceptance lifecycle. |
| EMP-B022..023 | 52–53 | Candidate detail and invite modal · O-07 O-09 | P | **M** | `employer/shortlist` | Scoped review. Manager-initiated candidate invitations incomplete. |
| EMP-B024 | 54 | Candidate assignment · O-07 M-04 | P | **M** | `employer/transfers` | Request and cancel transfers. No general bulk assignment rejection. |
| EMP-B025..031 | 55–61 | Work-log list/filter/date/hour, approve/reject modals and work-log component · O-11 M-03 | P | **M** | `employer/hours` | Approve or dispute in scope. Undo, rating and exports incomplete. |
| EMP-B032..034 | 62–64 | Request view and suggestion/interview components · O-08..10 | P | **M** | `employer/shortlist` | Review, placement and interview actions. Full suggestion lifecycle missing. |
| EMP-B035 | 65 | Request-interview orphan · O-10 | C | **I** | `employer/shortlist` | Interview on the request, replacing an orphan destination. |
| EMP-B036 | 66 | Request create/edit · O-08 | P | **M** | `employer/hire` | Editable draft and revision. General post-submit cancel absent. |
| EMP-B037..038 | 67–68 | Chat list/view · U-05 | C | **M** | — | Messaging waived in matrix, absent here. |
| EMP-B039..040 | 69–70 | Contract list/view · O-12 | P | **M** | `employer/company` | Readable record. Signed-file lifecycle missing. |
| EMP-B041..044 | 71–74 | Transfer detail/forms/fixed/monthly/import · O-13 | P | **M** | `employer/period` | Roster input and validation. Full workbook editing and transfer settlement absent. |
| EMP-B045..046 | 75–76 | Commented candidate search/list · O-07 | C | **I** | `employer/company` | Search allocated roster. Broad legacy list was unmounted. |
| EMP-B047 | 77 | Under-review · O-01 | M | **M** | `employer/setup` | Access request differs from organization registration review. |
| EMP-B048 | 78 | Unmounted request-sent · O-08 | C | **I** | `employer/hire` | Persist submission state on the brief. |
| EMP-B049 | 79 | Error routes · U-07 | P | **M** | `employer/hours` | Denial and retained drafts. No offline shell. |
| EMP-B050 | 80 | App bootstrap/context/auth/AWS behavior · U-08 U-04 EX-05 | C | **I** | `employer/setup` | Named workspace, explicit grants and local files. |
| EMP-B051 | 81 | Dead links · EX-07 | C | **R** | — | External link pending EX-07. Broken navigation has no useful destination. |

### Staff · assigned recruiting, verification or support work · staff.md

| Stable ID | L | Legacy capability · target | Prior | Now | Preview | Outcome or gap |
|---|---|---|---|---|---|---|
| STAFF-B001 | 29 | Tab root · U-01 | C | **I** | `run` | Enter the permitted operational queue directly. |
| STAFF-B002 | 30 | Tasks/standup · A-14 A-24 | M | **M** | — | Tasks and stand-up answers missing. |
| STAFF-B003 | 31 | Candidate search · A-09 | T | **I** | `staff/people` | 28 filters, comparison and preserved search context. |
| STAFF-B004..006 | 32–34 | Email campaigns · A-22 | M | **M** | — | Campaign creation and history missing. |
| STAFF-B007 | 35 | Fulltimer search · A-09 | M | **M** | — | Distinct full-time search missing. |
| STAFF-B008 | 36 | Company list · A-05 | U | **W** | `staff/company` | Inspect organizations, brands and stores. |
| STAFF-B009 | 37 | Request dashboard · A-08 | P | **M** | `staff/intake` | Returned and accepted briefs. No full workload dashboard. |
| STAFF-B010 | 38 | Report list · A-24..26 | P | **M** | `staff/reports` | Period reports and CSV. Broader operational reports missing. |
| STAFF-B011 | 39 | Feedback backlog · A-10 | M | **M** | — | Client-feedback backlog absent. |
| STAFF-B012 | 40 | Story list · A-08 | C | **I** | — | Existing EX-08 decision excludes story status and timekeeping in v1. |
| STAFF-B013 | 41 | My work · A-14 | M | **M** | — | Staff member's own time and session records missing. |
| STAFF-B014..016 | 42–44 | Login/two-step/reset · U-02 EX-05 | C | **I** | `login` | Local access through an invited workspace. No live identity integration. |
| STAFF-B017..023 | 45–51 | Candidate form/list/incomplete/bank/detail/expired/generate ID · A-01..04 | P | **M** | `staff/people` | Candidate details and ID status. Full creation, account, bank and ID generation absent. |
| STAFF-B024 | 52 | Country list/view · A-07 | M | **M** | — | Country administration missing. |
| STAFF-B025..028 | 53–56 | Store form/list/view/manager form · A-06 O-05 G-02 | P | **M** | `staff/company` | Read store information. Staff store and manager editor missing. |
| STAFF-B029 | 57 | University list/view · A-07 | M | **M** | — | University administration missing. |
| STAFF-B030 | 58 | Error routes · U-07 | P | **M** | `staff/queue` | Case recovery. No offline shell. |
| STAFF-B031..032 | 59–60 | Company view/form · A-05..06 | P | **M** | `staff/company` | Company record visible. Staff edits incomplete. |
| STAFF-B033 | 61 | Candidate review · A-02 | P | **M** | `staff/people` | Document review only. Full candidate approval missing. |
| STAFF-B034 | 62 | Company follow-up note · A-06 O-06 | P | **M** | `staff/company` | Dated follow-up. No recurring schedule. |
| STAFF-B035 | 63 | Company request form · A-08 | P | **M** | `staff/intake` | Staff can review. No staff-authored brief on behalf of a company. |
| STAFF-B036 | 64 | Brand view · A-07 | P | **M** | `staff/company` | Brand and store separation. Brand catalogue missing. |
| STAFF-B037 | 65 | Mall forms/list/view · A-07 | M | **M** | — | Mall editing and catalogue missing. |
| STAFF-B038..040 | 66–68 | Company request list/forms/detail · A-08 | P | **M** | `staff/intake` | Review, return or accept. General request management incomplete. |
| STAFF-B041..042 | 69–70 | Assigned-expired/idle and committed candidate · A-01..02 A-24 | P | **M** | `staff/queue` | Expiry exceptions. Idle and commitment queues missing. |
| STAFF-B043 | 71 | Team list/view/productivity · A-15 A-24 | P | **M** | `staff/company` | Staff directory only. No productivity view. |
| STAFF-B044 | 72 | Fulltimer detail/form/notes/suggestions · A-01 A-10 O-06 | M | **M** | — | Full-time records and related suggestions and notes missing. |
| STAFF-B045 | 73 | Company follow-up list · A-06 | P | **M** | `staff/company` | Dated follow-ups. Recurrence and completion lifecycle missing. |
| STAFF-B046..048 | 74–76 | Company contacts/list/detail/form · A-06 O-04 | P | **M** | `staff/company` | Contact roles visible. Staff contact editing incomplete. |
| STAFF-B049 | 77 | Note view · A-06 O-06 | P | **M** | `staff/company` | Scoped correspondence. Full note maintenance missing. |
| STAFF-B050 | 78 | Suggestion view · A-10 | P | **M** | `staff/people` | Shortlist present. Suggestion reasons incomplete. |
| STAFF-B051 | 79 | Story view · A-08 A-10 EX-08 | C | **I** | — | EX-08 excludes story states. Request work is tracked separately. |
| STAFF-B052 | 80 | Job form/interest filter · A-10 | P | **M** | `staff/queue` | Applications handled. Job publication and interest filters missing. |
| STAFF-B053..056 | 81–84 | Transfer list/view/forms/import/rates/chart · A-17..20 | P | **M** | `staff/period` | Roster, rates and entry. Rate import, transfer chart and settlement missing. |
| STAFF-B057 | 85 | Candidate notes · A-01 O-06 | P | **M** | `staff/people` | Contact history. No full edit and delete lifecycle. |
| STAFF-B058 | 86 | Candidate suggestions · A-10 | P | **M** | `staff/people` | Compare and invite. Suggestion history incomplete. |
| STAFF-B059 | 87 | Bank catalogue · A-07 | M | **M** | — | Bank catalogue missing. |
| STAFF-B060 | 88 | Candidate invitations · A-10 | T | **W** | `staff/people` | Invite with terms and view placement. |
| STAFF-B061 | 89 | Candidate update-email dead screen · C-02 A-02 | C | **M** | — | Unmounted email editor remains unavailable. |
| STAFF-B062 | 90 | Staff picker · A-08 | P | **M** | `staff/company` | Directory only. No dedicated allocation picker. |
| STAFF-B063 | 91 | Velocity/analytics · A-24..25 | M | **M** | `staff/reports` | Period summaries. Velocity and productivity missing. |
| STAFF-B064 | 92 | Voice-mail list/empty view · A-21 | C | **M** | — | Voice inbox waived in matrix, absent here. |
| STAFF-B065 | 93 | Client-feedback backlog · A-10 | M | **M** | — | Feedback aging and response queue unavailable. |
| STAFF-B066 | 94 | Invitation list · A-10 | P | **M** | `staff/queue` | Placement history only. Cross-request invitation list incomplete. |
| STAFF-B067 | 95 | Change password · U-03 | C | **M** | `recover` | Recovery simulation only. Password management absent. |
| STAFF-B068 | 96 | Candidate salary · A-20 | P | **M** | `finance/salary` | Role-restricted projection. Full candidate salary history missing. |
| STAFF-B069 | 97 | Store/mall option sheets · A-06..07 | P | **M** | `staff/company` | Scoped stores available. Mall picker missing. |
| STAFF-B070 | 98 | Assigned history/export · A-12 A-26 | P | **M** | `staff/reports` | Period outputs. No full historical assignment export. |
| STAFF-B071 | 99 | Work-log date/hour · A-12 | P | **M** | `staff/period` | Period totals only. Per-day history incomplete. |
| STAFF-B072 | 100 | Candidate assignment modal · A-12 | T | **M** | `staff/people` | Confirm assignment with terms. Full contract ambiguity handling unproved. |
| STAFF-B073 | 101 | Leave request/forms/list/view · A-14 A-13 | M | **M** | — | Staff leave submission and approval missing. |
| STAFF-B074 | 102 | Candidate evaluation report list/form/view · A-30 | M | **M** | — | Evaluation reports and PDF missing. |
| STAFF-B075 | 103 | Staff expenses · A-14 A-20 | M | **M** | — | Staff expenses and settlement missing. |
| STAFF-B076 | 104 | Candidate tags · A-02 | P | **M** | `staff/people` | Tag search only. Tag editing absent. |
| STAFF-B077 | 105 | Candidate warnings · A-02 | M | **M** | — | Warning creation and history missing. |
| STAFF-B078 | 106 | Company candidates · A-01 | U | **W** | `staff/company` | Inspect allocations by company. |
| STAFF-B079 | 107 | Company registration request list/view · A-05 | M | **M** | — | Registration approval distinct from staff hiring intake. |
| STAFF-B080 | 108 | Update staff account · U-03 | M | **M** | — | Staff account editor missing. |
| STAFF-B081 | 109 | Store-assignment request list/empty view · M-04 A-12 | M | **I** | `staff/transfers` | Request decisions and changes with effective dates. Acceptance extends the observed staff UI. |
| STAFF-B082 | 110 | Request-interview list/form · A-11 | P | **M** | `staff/queue` | Schedule or reschedule. No full calendar. |
| STAFF-B083 | 111 | Support/ticket form/view · A-21 | C | **M** | `support/inbox` | Local support inbox. Full service history incomplete. |
| STAFF-B084 | 112 | Firing hit map · A-25 | M | **M** | — | Termination map absent. |
| STAFF-B085 | 113 | Interview evaluation form/view/list · A-11 A-30 | M | **M** | — | Interview evaluation forms and question bank missing. |
| STAFF-B086 | 114 | Company contract form/view/list · A-17 | P | **M** | `staff/company` | Rate sources and dates. Contract authoring missing. |
| STAFF-B087 | 115 | Appeals/contact/manual correction · A-13 | P | **M** | `staff/exceptions/A-001` | Dispute correction and appeal reply, status and read state in `staff/queue`. Missing-time, removal and restoration tools incomplete. |
| STAFF-B088 | 116 | Candidate ID request detail/list · A-04 | P | **M** | `staff/queue` | ID status and expiry. Regeneration and deletion missing. |
| STAFF-B089 | 117 | Cron log · A-28 | M | **M** | — | Scheduled job history absent. |
| STAFF-B090 | 118 | Invite/suggest/upload/location/profile/org child components · A-01..13 A-03 A-06 A-10 | P | **M** | `staff/people` | Files, invitations and certificate links. Location editing and broader organization forms absent. |
| STAFF-B091 | 119 | Wildcard · U-07 | P | **M** | `staff/queue` | Return to valid case list. Global error recovery incomplete. |

### Admin and finance · granted organization and operational scope · admin.md

| Stable ID | L | Legacy capability · target | Prior | Now | Preview | Outcome or gap |
|---|---|---|---|---|---|---|
| ADM-B001 | 28 | Root redirect · U-01 | C | **I** | `admin/contexts` | Search available workspaces by context. |
| ADM-B002..005 | 29–32 | Offline/server/not-found/app-error · U-07 | P | **M** | `admin/orgs` | Denial and fallback. No offline and service-error suite. |
| ADM-B006..007 | 33–34 | Login and two-step · U-02 EX-05 | C | **I** | `login` | Sign in locally and enter authorized contexts. |
| ADM-B008..010 | 35–37 | Dashboard/quicks/stats/revenue · A-25 A-31 EX-04 | M | **M** | `admin/reports` | Period totals only. Revenue, dashboards and operational controls missing. |
| ADM-B011..016 | 38–43 | Admin/staff account list/view/form · A-15 A-16 | P | **M** | `admin/permissions` | Limited grant review. Account maintenance and act-as missing. |
| ADM-B017..020 | 44–47 | Staff salary/import/register · A-20 A-19 | M | **M** | — | Staff payroll distinct from worker earnings. |
| ADM-B021..023 | 48–50 | Staff expense and leave decisions · A-14 A-20 A-13 | M | **M** | — | Staff expense and leave approvals absent. |
| ADM-B024..028 | 51–55 | Staff work sessions and standup questions/answers · A-14 A-24 | M | **M** | — | Staff work sessions and stand-up configuration absent. |
| ADM-B029..031 | 56–58 | Inspector list/view/form · EX-03 | M | **R** | — | Inspector workspace pending EX-03. |
| ADM-B032..036 | 59–63 | Candidate list/review/detail and work-log dates/hours · A-01..03 A-12 | P | **M** | `staff/people` | Candidate review routed to authorized staff. Full admin drilldown missing. |
| ADM-B037..040 | 64–67 | Evaluation question/report screens · A-30 | M | **M** | — | Evaluation question bank and reporting absent. |
| ADM-B041..042 | 68–69 | Fulltimer list/view · A-01 | M | **M** | — | Separate full-time directory unavailable. |
| ADM-B043..051 | 70–78 | Company/contact/brand/store screens and forms, including organization year report · A-05..07 O-04..05 O-14 | P | **M** | `admin/company` | Read hierarchy. Forms, catalogue editing and annual report absent. |
| ADM-B052..055 | 79–82 | Discount/category list/view/form · EX-01 | M | **R** | — | Administration of perks pending EX-01. |
| ADM-B056..061 | 83–88 | Transfer/suspicious/import/paid screens · A-18 | P | **M** | `finance/salary` | Salary review and import sample. Suspicious payment review and rollback absent. |
| ADM-B062..070 | 89–97 | Payables, payment search, transfer files/advice, bank transactions/sync · A-19 A-20 | P | **M** | `finance/export` | Prepare only. Advice files, payment search, bank matching and payee changes absent. |
| ADM-B071..073 | 98–100 | Expense list/view/form · A-20 | M | **M** | — | Expense editing and approvals absent. |
| ADM-B074..080 | 101–107 | Request/story/checklist/assigned-candidate · A-08 A-10 A-24 | P | **M** | `staff/intake` | Requests handled by recruiting. Checklist editing absent. EX-08 covers story status only. |
| ADM-B081..084 | 108–111 | Email and UTM campaign screens · A-22 | M | **M** | — | Email and attribution campaigns missing. |
| ADM-B085..086 | 112–113 | Webhook list/view/form/test · A-23 | M | **M** | — | Webhook management missing. |
| ADM-B087 | 114 | Blocked-IP list/form · A-28 | M | **M** | — | Administrative network controls not simulated. |
| ADM-B088 | 115 | Settings · A-27 | M | **M** | — | Integration settings absent. |
| ADM-B089..090 | 116–117 | Mail and voice-mail logs · A-28 A-21 | C | **M** | — | Voice inbox waived in matrix. Mail history missing. |
| ADM-B091 | 118 | Import · A-27 | M | **M** | — | Event imports separate from salary import. |
| ADM-B092..093 | 119–120 | Permission-section/assign-permission · G-01..03 | P | **M** | `admin/permissions` | Scoped grants and audit. Full capability catalogue and version management missing. |
| ADM-B094..099 | 121–126 | Bank/currency/country/university/major/degree/tag catalogues · A-07 | M | **M** | — | Reference catalogue editors missing. |
| ADM-B100 | 127 | Wildcard · U-07 | P | **M** | `admin/orgs` | Scope denial present. Incomplete generic error paths. |
| ADM-B101 | 128 | Staff/company/candidate pickers · A-01 A-05 A-08 | P | **M** | `admin/company` | Context search and directory. No universal picker for all record types. |
| ADM-B102 | 129 | Upload-file modal · A-03 A-06 | P | **M** | `staff/people` | Staff file states. General admin upload missing. |
| ADM-B103 | 130 | Company-note modal · A-06 O-06 | U | **M** | `admin/company` | Scoped follow-up visibility. No general admin note editor. |
| ADM-B104 | 131 | Candidate/fulltimer components · A-01 | P | **M** | `staff/people` | Role-specific detail. Full-time records unavailable. |
| ADM-B105 | 132 | Image-upload component · A-03 A-06 | P | **M** | `staff/people` | Synthetic file states only. No image editor. |

## Hidden behavior and additional journeys

The following groups cover the 226 frontend observations in §D and 51 adjacent journeys in §E of the same source files. They overlap the B rows and do not inflate the counts. D numbers use the original FO suffix. WEB uses CAND-FO and ADM uses ADMIN-FO. E numbers are exact source lines. Non-product implementation observations are grouped at a high level. The least confirmed action in a mixed row keeps the group open.

### MOB · Mobile candidate · own account and work

| Source | Now | Preview | Observation or gap |
|---|---|---|---|
| D01–07 | **M** | `worker/account` | Contact, age, expiry, banking and bilingual field rules incomplete. |
| D08–09 | **M** | `recover` | Password and email mutation rules omitted. |
| D10–12 | **M** | `worker/clock` | Manual hours, skill validation and media limits only partially represented. |
| D13–17 | **I** | `worker/invites` | Invitation and job context on one record. Interview history stays linked. |
| D18–19 | **M** | `worker/help` | Limited activity and ticket behavior. |
| D20–21 | **M** | `worker/clock` | Tracking controls without device positioning. |
| D22–28 | **M** | `worker/home` | Local session, completion, account and activity states only. No push. |
| D29–32 | **R** | `login` | Legacy sign-in mechanisms pending EX-05. |
| D33 | **R** | `worker/files` | Inactive identity lookup pending EX-06. |
| D34–42 | **M** | `worker/home` | Local recovery and deep links. Native lifecycle, analytics and account changes unproved. |
| D43 | **R** | — | Wallet pending EX-02. |
| D44–45 | **M** | `worker/shifts` | Allocation history and education catalogue incomplete. |
| D46 | **M** | — | Build-only observation excluded from public simulation. |
| E179–180 | **R** | `login` | Legacy login and direct identity mechanisms pending EX-05. |
| E181 | **M** | — | Marketing attribution missing. |
| E182 | **R** | — | Perks pending EX-01. |
| E183 | **R** | — | Wallet pending EX-02. |
| E184 | **M** | `worker/pay` | Earnings visible. Full counters missing. |
| E185 | **M** | `worker/home` | Preference local only. |
| E186 | **M** | — | Account deletion unavailable. Resetting a preview is different. |
| E187 | **I** | `worker/history` | Download work-history PDF. Native device handling unverified. |
| E188 | **M** | — | Browser push absent. |

### WEB · Web candidate · guest or own account and work

| Source | Now | Preview | Observation or gap |
|---|---|---|---|
| D01–08 | **I** | `worker/discover` | Show eligibility, prior response and related job before commitment. |
| D09–13 | **M** | `worker/clock` | No device proof. Rejection and appeal follow a closed shift, with incomplete location and session checks. |
| D14 | **M** | `worker/invites` | Appointment history only. Full calendar behavior unproved. |
| D15–20 | **M** | `worker/account` | Partial profile completion, document and bank fields. |
| D21–27 | **M** | `login` | No live access controls or full account security options. |
| D28–31 | **M** | `worker/clock` | Local tracking and earnings only. No account deletion, security toggles or wallet. |
| D32–35 | **M** | `worker/invites` | Local job and appointment state. Background refresh unproved. |
| D36 | **I** | `worker/home` | EN and AR in one workspace. |
| D37–42 | **M** | `worker/home` | No service telemetry, full offline sync, chat or notification ordering. |
| D43–46 | **M** | `worker/account` | Profile history, education creation and onboarding validation incomplete. |
| D47 | **R** | — | Direct identity entry pending EX-05. Administrative access distinct. |
| D48 | **M** | — | Native device handling outside web preview. |
| E195 | **M** | `worker/account` | No creation of a shared university during registration. |
| E196 | **W** | `worker/history` | Download own work-history PDF. |
| E197 | **M** | — | Attribution missing. |
| E198 | **W** | `worker/clock` | Discard a local clock entry. |
| E199 | **M** | — | Two-step preference absent. |
| E200 | **M** | `worker/files` | Recording and processing status lifecycle missing. |
| E201 | **R** | — | Legacy sign-in provider pending EX-05. |
| E202 | **I** | `worker/shifts` | Show personal compensation only. No employer bill rate. |

### EMP · Employer · authorized company, subsidiary or managed store

| Source | Now | Preview | Observation or gap |
|---|---|---|---|
| D01–04 | **M** | `employer/setup` | Local company access. No external registration or activation. |
| D05–09 | **M** | `employer/team` | Scoped invitation and removal. Contact editing and company governance partial. |
| D10–18 | **M** | `employer/hire` | Draft, intake and interview paths. No complete suggestion and candidate invitation lifecycle. |
| D19–21 | **M** | `employer/shortlist` | Candidate detail limited to scoped work. |
| D22–26 | **M** | `employer/hours` | Decisions visible. Session feedback, undo and export incomplete. |
| D27–30 | **M** | `employer/period` | Salary and roster checks. No complete file round trip or payment lifecycle. |
| D31–39 | **M** | `employer/company` | Local scope and navigation. No full account, chat, file or network lifecycle. |
| D40 | **M** | `finance/reports` | CSV example only. Workbook parity unproved. |
| D41 | **I** | `employer/hire` | Translated workspace with RTL layout. |
| D42 | **M** | `employer/hours` | Scoped access in preview. Real permissions untested. |
| E156–157 | **M** | — | No campaign tracking or location-based defaults. |
| E158 | **I** | `group/company` | Explicit scoped company navigation. |
| E159 | **M** | `employer/setup` | Legal review state missing. |
| E160 | **M** | `employer/statements` | Invoice status without full receipt and invoice download lifecycle. |
| E161 | **M** | `employer/period` | Paste and validation. Full workbook round trip absent. |
| E162 | **M** | `employer/period` | Review affected hours only. Formal transfer preflight incomplete. |
| E163 | **M** | `employer/hire` | No equivalent per-request update prompt proved. |
| E164 | **R** | — | External link pending EX-07. |
| E165 | **M** | `employer/hire` | Theme and language local. Currency fixed to KWD. |

### STAFF · Staff · assigned recruiting, verification or support work

| Source | Now | Preview | Observation or gap |
|---|---|---|---|
| D01–02 | **M** | `login` | Local invited access only. |
| D03–09 | **M** | `staff/company` | Staff views scoped. Fine-grained role, note and financial permissions unproved. |
| D10–12 | **M** | `staff/intake` | Request decisions only. Full assignment, terms and state rules unproved. |
| D13–15 | **M** | `staff/period` | Period and placement warnings. Transfer locks and contract checks incomplete. |
| D16–17 | **M** | `staff/exceptions/A-001` | Single correction with history. See `staff/queue` for replies and reopening. Missing-time tools absent. |
| D18–20 | **M** | `staff/people` | Invitation and scheduling present. Suggestion reasons incomplete. |
| D21 | **I** | — | Story workflow excluded under EX-08. |
| D22 | **M** | `support/inbox` | Local support only. |
| D23–29 | **M** | `staff/intake` | Limited organization, candidate and job forms. Staff leave and own time missing. |
| D30–36 | **M** | `staff/people` | Candidate search with drafts. Missing full-time search, upload and native session behavior. |
| D37–41 | **M** | `staff/reports` | Limited period exports. Evaluation, productivity and other reports absent. |
| D42 | **I** | `staff/transfers` | Staff can decide. Legacy page wired rejection only. |
| E189 | **M** | — | Warning list and creation absent. |
| E190 | **M** | `staff/queue` | ID status only. Regenerate and delete missing. |
| E191 | **M** | `staff/company` | Dated follow-up without cadence. |
| E192 | **M** | — | Department evaluation and PDF missing. |
| E193 | **M** | `staff/queue` | Job interests and publishing incomplete, separate from EX-08. |
| E194–197 | **M** | — | Stand-up, expenses, voice and scheduled-job logs absent. |
| E198 | **M** | `staff/people` | Commitment action with note missing. |
| E199 | **M** | `staff/company` | Payroll correspondence trigger absent. |
| E200 | **M** | `staff/reports` | No individual productivity ranking. |

### ADM · Admin and finance · granted organization and operational scope

| Source | Now | Preview | Observation or gap |
|---|---|---|---|
| D01–06 | **M** | `admin/permissions` | Narrow scope checks. Role-specific CRUD, payroll and account controls incomplete. |
| D07–14 | **M** | `admin/permissions` | No general account or reference-data administration. |
| D15–21 | **M** | `finance/export` | Preparation only. Transfer files, staff leave and expenses missing. |
| D22–25 | **M** | `admin/company` | Allocation view without complete company and candidate mutations. |
| D26–30 | **M** | `finance/salary` | Review only. Payee changes, bulk time history and controlled overrides absent. |
| D31–36 | **M** | — | Campaigns, webhooks, settings, system actions and image editor missing. |
| D37–42 | **M** | `login` | No live access or staff salary controls. |
| D43–44 | **M** | `finance/export` | Bank operations and paid transfer edits absent. |
| D45–48 | **M** | `admin/company` | Limited contact and role views. Sensitive data intentionally excluded. |
| E218 | **M** | — | Evaluation question bank and reports absent. |
| E219 | **M** | `finance/export` | No bank advice registry. |
| E220 | **M** | `finance/salary` | Suspicious-rate review and rollback absent. |
| E221–222 | **M** | — | Payee replacement and confirmed-payment search absent. |
| E223–225 | **M** | — | Stand-up, voice and campaign reporting absent. |
| E226 | **M** | `admin/reports` | Period example only. Full date-filtered assignments report absent. |
| E227 | **M** | `employer/setup` | Company hierarchy without automatic contact inheritance. |
| E228 | **M** | — | Event workbook import absent. |

## Updating the record

Keep the stable IDs when a source row moves. Pin the source revision and link the changed journey, its observed negative cases and the new exact-head review through [#5](https://github.com/BAWES-Universe/studenthub-ux/issues/5). Promote a partial row only after the remaining action and scope are accounted for. Preserve unresolved decisions until the owner records a disposition.
