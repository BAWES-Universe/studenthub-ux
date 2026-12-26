# The bar

What "excellent" means for the StudentHub design in `packages/flows/app/`. Judge against this page, not against taste. Every rule has an id: name it in a finding, a claim and a fix.

Rules marked **owner** come from Khalid's own feedback. They are settled. A pull request that breaks one is not merged, whoever wrote it.

## Who it is for

Most people here are **students and young people working shifts in shops**: a phone in one hand, five minutes before a shift, Arabic or English, not always good signal. After them: the store manager who has to fill tonight's gap, the owner of a group of stores, the StudentHub recruiter, and the person who pays 225 people at month end.

One person can be more than one of these. Nobody picks a role: the same sign-in holds their own work and any company they belong to.

## Rules

### Relevance and pictures

| id | Rule | How to tell |
|---|---|---|
| **V1** owner | Shop work comes first in examples, words and pictures. | The first screen of each side shows a store, a shift or a shop job. |
| **V2** owner | Every picture means one thing, from the short list below. Nothing is decoration for its own sake. | Point at any picture and name its row in "What each picture means". |
| **V3** owner | Nothing needs a designer when a company, a job or an industry is added. | Do the **swap test**: change a company and a role in `data/data.js` to a clinic, a courier or a school. No new drawing, no new colour, nothing looks wrong. `ux-flows.mjs --only clinic` renames every company and manager and fails if any page, panel or button still shows an old name. |

### Brand and light

| id | Rule | How to tell |
|---|---|---|
| **B1** owner | StudentHub is recognisable on every page: the three-person mark in the top corner, indigo for the main action, sky for panels, the figure from the mark wherever people are counted. | Cover the name. It is still StudentHub. |
| **B2** | Company logos keep their own colours. StudentHub's never change to match a company. | |
| **L1** owner | Opens light, always, even on a phone set to dark. Dark only if this person chose it in the menu. | `ux-check` tests it on a phone set to dark. |
| **L2** | No large dark panels in the light look. | |
| **L3** | One main action on a screen, in indigo. Orange only for "needs attention" and "now". | |
| **L4** | No text under 13px. | `ux-check` |
| **L5** | Contrast 4.5 for text, 3 for large text. | `ux-check` |
| **L6** | Everything you press is at least 40px tall, 44px for main actions on a phone. | `ux-check` (40px) |
| **L7** | Every page has a heading and every button a name. | `ux-check` |

### First time and nothing there

| id | Rule | How to tell |
|---|---|---|
| **E1** owner | No blank page, and no page that looks broken because it has no data. | Open `?state=new` and visit every tab on all three sides. |
| **E2** owner | An empty place says what will be here, and gives the one next step. | It never says only "No data". |
| **E3** owner | A new person reaches jobs that fit them in under a minute: four questions, taps before typing. | Time it. |
| **E4** | Ask for a thing when it is needed and say why. ID when a store says yes, bank before the first payday. | |
| **E5** | A new company can get ready while it is being checked, and sees what is waiting on whom. It cannot recruit until approved. | |
| **E6** | Every screen has an answer for: nothing yet, loading, no result, something went wrong, no access, offline. | See "States" below. |

### Reading and editing

| id | Rule | How to tell |
|---|---|---|
| **P1** owner | A profile is a page to read. It shows no input until you press Change. | `ux-check` counts inputs. |
| **P2** owner | The same for every record that already exists: person, bank, company, store, contact, access. Only a new thing opens as a form, or a button that already said "Fix". | `ux-check` counts inputs. |
| **P3** | Change opens only the part you asked for, and Cancel puts it back. | |
| **P4** | It is a person's profile, not a "student profile". Studying is one optional line. | |

### Ease

| id | Rule | How to tell |
|---|---|---|
| **S1** | The title of a page says how things stand: "2 shifts need someone", not "Shifts". | Read only the titles. You know what to do. |
| **S2** | Plain words a 16 year old uses. No internal names, no codes, no "manage", "module" or "entity". | |
| **S3** | Few tabs. Rare work opens from the record it is about, or from search. No page that is only a menu. | |
| **S4** | Anything that can be undone happens at once, with Undo. Only what cannot be undone asks first. | |
| **S5** | Money, hours and who decided are never guessed. Show what they were worked out from. A penalty or a refusal always comes from a rule you can read or a named person. | |
| **S6** | StudentHub makes the bank file. It never says it sent money until the bank's reply says so. | Bring back a file that is not a reply: nobody is paid. Bring one that names some payments: only those, for the right amount, are paid. |

### Coverage, language, quality

| id | Rule | How to tell |
|---|---|---|
| **C1** owner | Everything the old apps did is still possible, or is named under "Left out" with who decided it. | "Every feature" in the name menu lists each one and opens it. The codes there match the old-app inventory. A left-out row that says "not decided yet" is Khalid's to decide, not a contributor's. |
| **A1** | Arabic is written, not translated word for word, and addresses anyone, not only men or only women. Right to left all the way, Latin digits, KWD with 3 decimals. | `ux-check` finds missing words. A person or model fluent in Arabic must read it. |
| **Q1** | No errors, no "undefined". | `ux-check` |
| **Q2** | Nothing wider than the screen at 360, 390, 500 (side panel), 960, 1280 and 1440. | `ux-check` |
| **Q3** | Motion explains where a thing went. It is under half a second and stops for people who ask for less motion. | |

## What each picture means

There are six kinds of picture. There is no seventh without a proposal.

1. **The figure** from the StudentHub mark is one person. Solid means they said yes. Dashed means they were asked. An orange outline means the place is still empty. Three figures side by side read as a team.
2. **A company** is the logo it uploaded, untouched. With no logo it is its first letter on grey. We never draw art or pick a colour for a company.
3. **A job** is one line icon for the kind of work, from the fixed list in `brand.jsx` (sales floor, till, stock, fitting rooms, window display, coffee, kitchen, front desk, events, promotion, delivery, office, leading a team). A role that is not on the list gets the plain bag and still looks finished. The map is `ROLE_ICON` in `data/data.js`.
4. **A person** is their photo. The drawn faces here only stand in for photos, because everyone is made up. With no photo it is the figure from the mark, never initials.
5. **The egg** is a beginning: whole for nothing yet, cracked for under way, hatched for done. Only in first steps and empty places. It comes from StudentHub's own older artwork, redrawn.
6. **The week** is the shape for time. Sky is free, indigo is work, stripes are class, orange is now.

## States

| State | What to show |
|---|---|
| First day | `?state=new`, or "See it brand new" in the name menu |
| Nothing found | Say what was searched, offer to clear it |
| Loading | Keep the page's shape, never a spinner on an empty page. **Not built yet**, see round 1 in `ROUNDS.md` |
| Something broke, no access, changed by someone else | "Every feature", then "When something goes wrong" |
| Offline | Say so once, keep what was typed |

## Journeys to walk

Do them as the person, on the device named, without reading the code first. For each one write what made you stop and think.

1. **Sara, 19, first evening on StudentHub.** Phone, Arabic. From the front page to one application.
2. **Noor, five minutes before a shift.** Phone, one hand, outdoors. Where, who, what to wear, clock in. Then a store sent her hours back and she disagrees.
3. **Hassan, store manager.** Phone, on the shop floor. Someone is not coming tonight. Then approve yesterday.
4. **Dana, owns five stores.** Computer. Needs three people from 8 January, then wants to know why the bill is what it is.
5. **Maha, recruiter.** Computer, and the 420 to 600px side panel. A new company, a request for 8 people, a person with an expired ID.
6. **Finance, last day of the month.** Computer. 225 people from an Excel sheet, six rows that do not match, four payments on hold, the bank file, the bank's reply.
7. **A clinic joins.** The swap test in V3, on every page a company or a job appears.

After each journey name the best product you know for that job (`REFERENCES.md` is a start) and say whether ours is **better, equal or worse**, with the reason. "Worse" is a finding.

## Severity

- **blocker**: the person cannot finish, is told something untrue, or an owner rule is broken.
- **major**: most people would hesitate, go the wrong way, or need help. Or ours is clearly worse than the reference.
- **minor**: polish. Worth fixing, never a reason to hold.

A finding needs: rule id, severity, page, width, language, what the person was trying to do, what happened, and a picture or steps. "I would have done it differently" is not a finding.
