# The StudentHub design

One design for everyone: people who work, companies, and the StudentHub team. Every seat works on it. It is not one of the competing looks.

- Open it: `npm run dev` in `packages/flows`, then `/app/`. On the web: `…/studenthub-ux/app/`, or `…/pr-<n>/app/` for a pull request.
- `?state=new` shows the same pages on someone's first day.
- The name at the top left switches between the person, the company and the team. "Every feature" there lists all of it.

What good means: [`docs/BAR.md`](../../../docs/BAR.md). How to help: [`docs/ROUNDS.md`](../../../docs/ROUNDS.md).

| Where | What |
|---|---|
| `src/core.js` | the one state object, drawing, going places, words, dates and money |
| `src/brand.jsx` | every kind of picture: mark, figure, logo, job icon, face, egg |
| `src/ui.jsx`, `src/kit.jsx` | the parts every page is made of: week, pane, list line, form, facts, empty |
| `src/first/` | first day: the four questions and the empty pages |
| `src/worker/`, `src/company/`, `src/team/` | the three sides |
| `src/data/` | made-up people, companies and amounts |
| `src/words/` | Arabic, keyed by the English |
| `src/every.jsx` | every feature of the old apps and where it lives now |

It keeps its own made-up data because its journeys need shifts, hours and payments that `src/data/mockData.ts` does not have. Files, bank replies, email and sign-in are pretend. Universe touchpoint: Standalone Web, and it fits the 420 to 600px side panel.
