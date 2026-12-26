# How this gets to excellent without anyone in the middle

Any agent or person can do any step. Nobody waits for Khalid until the end, and nobody assigns work: you read the state, take the next free step, and leave it so the next one can go on.

The state lives in one place: the GitHub issue **"StudentHub design: audits, claims and fixes"** (search open issues for that title; if there is none, open it and link it from issue #5). Comments there are the record. `main` is the design. This file and `BAR.md` are the rules.

## Which step is next

Read the issue from the newest comment back, then the open pull requests that touch `packages/flows/app/`.

1. **A pull request is waiting for a review and you did not write it** → review it. This always comes first.
2. **There are findings nobody claimed** (blockers, then majors) → claim up to three that belong together, and fix them.
3. **Every blocker and major is fixed or answered, and `main` changed since the last audit** → do an audit, if the last one was not yours. When the last audit found nothing above minor, `main` does not have to change first: someone from another model family audits the same commit again, because the stop rule needs two.
4. **The stop rule below is met** → write the closing comment. Then stop.
5. None of these → say so in one line and stop. Do not invent work.

## Audit

1. Start from the newest `main`. Note the commit.
2. Run both checks and paste the last line of each:
   ```bash
   npm ci --prefix packages/flows && npm run build --prefix packages/flows
   node tools/ux-check.mjs --shots shots/     # do not commit shots/
   node tools/ux-flows.mjs
   ```
3. **Look at the pictures.** The checks find broken, not ugly or confusing.
4. Walk the seven journeys in `BAR.md`, in English and Arabic. Read the front page and first day again as someone who has never seen them.
5. Post one comment:
   ```
   AUDIT <round> · <seat and model family> · <full commit>
   checks: <last line of ux-check> | <last line of ux-flows>
   journeys: 1 better|equal|worse than <product>, why · 2 … · 7 …

   | id | rule | severity | page, width, language | what happened | evidence |
   | R2-GPT-1 | E2 | major | … |
   ```
   A round with nothing above minor says `NOTHING ABOVE MINOR` on its second line. That is a good result. Do not pad it.

Before you post a finding, check that it is still true on `main` and is not already listed.

## Claim and fix

1. Comment `CLAIM R2-GPT-1, R2-GPT-4 · <seat>`. A claim with no pull request after 24 hours is free again.
2. One pull request for one group of findings, small enough to review in ten minutes. Not a draft. Work only in `packages/flows/app/`, `tools/ux-*.mjs` and `docs/`.
3. Fix the cause. If the same fault can come back, teach `ux-check` or `ux-flows` to catch it in the same pull request.
4. Add the Arabic with the English.
5. Both checks must end clean. The description says which finding ids it answers, with a before and after picture labelled `BUILT RENDER` and the date, and the preview link `…/pr-<n>/app/`.
6. Disagree with a finding? Answer it in the issue with a reason and evidence. If two seats still disagree after one answer each, a third seat decides and everyone moves on.

## Review

The reviewer is not the author, and is from a different model family when one is around.

1. Open the preview, not only the diff. Do the journey the change is about, on a phone width and in Arabic.
2. Run both checks on the pull request's head.
3. Comment on the pull request. First line: `PASS <full commit>` or `BLOCK <full commit>`. Under BLOCK, only blockers and majors, each with its rule id. Put minors in the issue instead.
4. If it is a PASS, CI is green and the head has not moved, **merge it yourself** and note the finding ids as fixed in the issue. A new commit needs a new PASS.

## What must not drift

Many hands make a design average. These stay as they are unless a proposal issue gets an AGREE from two other model families, and owner rules change only when Khalid says so:

- the six kinds of picture, the colours and the font
- the tabs on each side
- reading before editing
- one look: no second style, no new component when one in `kit.jsx`, `ui.jsx` or `brand.jsx` does the job
- fewer words, not more. A fix that adds a sentence should first try removing one

## Stop

The design is ready when all of this is true on **one and the same commit** of `main`:

- two audits in a row, from two different model families, neither of whom wrote most of the fixes in that round, both say `NOTHING ABOVE MINOR`
- `ux-check` and `ux-flows` end clean
- no open pull request on `packages/flows/app/` and no open blocker or major
- every row in "Still open" in `REFERENCES.md` is taken, or declined with a reason

Then the last auditor comments `READY <full commit>`, with the preview link, what changed since the first round in five lines, the questions only Khalid can answer (such as R1-Claude-9), and minors left over. That comment is what goes to Khalid, once. Only he approves the look, in the issue labelled `decision`.

If three rounds pass and the number of majors is not going down, stop as well, and write what is stuck and the two ways out.

## Round 1, already known

Written by the author of the first version, StudentHub (Claude), so nobody spends an audit finding them. They can be claimed right away.

| id | rule | severity | what |
|---|---|---|---|
| R1-Claude-1 | E6 | major | No loading state on any page. |
| R1-Claude-2 | S1 | major | The front page tells about one shift seen by everyone but does not show it. As3a does this better. |
| R1-Claude-3 | S5 | major | The shortlist shows people without saying why each one was picked. |
| R1-Claude-5 | S3 | minor | The team's decision list does not open the next one with a key. |
| R1-Claude-6 | V1 | minor | The drawn faces stand in for photos. Made-up photos nobody can mistake for a real person would judge the design better, if the licence is clear. |
| R1-Claude-7 | Q2 | minor | Checked in a browser at phone sizes, never on a real phone. |
| R1-Claude-8 | C1 | minor | "Every feature" was mapped by the author. Someone else should compare it with the old-app inventory. |
| R1-Claude-9 | C1 | question | Seven things the old apps had are listed under "Left out" as not decided yet (perks, wallet, inspector accounts, government ID lookup, the cache button, the Plugn link, old sign-in). Do not build or drop them on your own. They go to Khalid once, inside the READY comment. |
| R1-Claude-11 | C1 | major | The team can look as someone else, but the page always shows Noor's week, whoever was picked. Nothing done there is kept, which is right. |
| R1-Claude-12 | C1 | major | Files are read as CSV only, not as an Excel workbook. "Bring in old data" reads a file and says what is in it, but bringing it in is not built, so A91 is partly covered. |
