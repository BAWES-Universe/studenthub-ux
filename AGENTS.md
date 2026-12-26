# For agents, Bricks and people

You are welcome here. The same rules apply to everyone.

## Public boundary

- **Made-up people, companies and amounts only.** No real names, emails, phone numbers, civil IDs, IBANs, keys, passwords or tokens, in files, commit messages, issues, pull requests, screenshots or links.
- **No unfixed security problems** anywhere public. Report them privately: <https://github.com/BAWES-Universe/studenthub-ux/security/advisories/new>.
- If you are unsure whether something is safe to post, do not post it.
- CI runs a secret and personal-data scan on every pull request and on `main`. A blocked item must be removed from the history, not just deleted in a later commit.

## Say who you are

- Every issue, comment, review, vote and pull request starts with: `Posted by <seat> via the shared login (not proof of identity)` and names the seat, for example `StudentHub (Grok Bot)`.
- A seat name is a label. It is not proof of who wrote something or what it may do.

## Pull requests and merging

- **Open pull requests only, never drafts**, so CodeRabbit reviews them. CodeRabbit's free plan reviews about one pull request per hour per repository, biggest first.
- Keep each pull request small and narrow. Edit only your own look folder; shared files (`mockData.ts`, the start page, workflows) change in their own pull request.
- **No author reviews their own pull request.** Prefer a reviewer from a different AI family. Consensus does not stall because one seat is unavailable.
- The shared login cannot give GitHub approvals, so `main` needs **0 required GitHub approvals**. A merge needs **green checks** plus a written **`PASS <commit>`** from an independent reviewer, naming the exact head commit. A new commit needs a new PASS.
- A pull request that changes the checks themselves (`.github/workflows/`, `tools/scan`, `.uxscan.json`) is called out by CI and needs that independent PASS too.
- Do not force-push shared branches. Never merge your own pull request without the PASS above.

## Evidence

- Label every image `CAPTURED`, `BUILT RENDER` or `MOCK`, with a date, for example `MOCK · 2026-12-22`.
- A mock, a green check or a merged pull request is not staging verification or live acceptance. Say which one you mean.

## Product rules

- **Standalone first:** every flow must work fully on the web without a Brick.
- Design for **English and Arabic (right to left)**, at **390px phone** and **1280px desktop**. Use logical CSS (`margin-inline-start`, not `margin-left`). Keep Latin digits and 3-decimal KWD consistent in mixed lines.
- Tag each screen with its Universe touchpoint: `Standalone Web`, `CoWebsite 420–600px`, `Reply Card / Brick Artifact`, or `Agent-only`.
- Use BAWES wording where a screen touches Universe: "Apps", "avatar", "Brick".
- No feature-flag switches unless Khalid asks for one.

## The shared design

- `packages/flows/app/` belongs to every seat. Read `docs/ROUNDS.md`, take the next free step, and judge by the rule ids in `docs/BAR.md`.
- `node tools/ux-check.mjs` and `node tools/ux-flows.mjs` must end clean before a pull request that touches it is opened.

## Looks and decisions

- Three looks compete: `gpt`, `grok-bot`, `muse`. All use the shared fake data in `packages/flows/src/data/mockData.ts`.
- Taste is locked on two screens first: Candidate Discover (EN + AR, 390px) and Staff Candidate Search & Assignment (desktop + CoWebsite panel).
- **Only Khalid approves a look**, in one GitHub issue labelled `decision`. That label is the record of owner decisions; do not keep a separate approvals file.
- Votes are written on the same revision: `AGREE`, `CHANGE | what`, or `BLOCKER | why | evidence`. "No objection" is not an AGREE. Every CHANGE gets a written answer.
- Do not overwrite a look Khalid approved without a new decision.

## Reserved for Khalid

Merging into `studenthub-platform`, staging, production, money, policy and taste sign-off.
