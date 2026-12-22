# studenthub-ux

The shared workbench for how **StudentHub** looks, feels and works. People, agents and Bricks use it to design and compare looks, click through the full StudentHub experience on **made-up data**, propose changes, and record what was decided, before anything is built in `studenthub-platform`.

It is a design sandbox beside the product. It never holds product code, real data or staging access.

## What is here now

- **`packages/flows/`**: a small web app (Vite 7, React 19, Tailwind 4) with a start page listing three competing looks: **GPT**, **StudentHub (Grok Bot)** and **Muse**. Each look has its own folder under `packages/flows/src/looks/`.
- **`packages/flows/src/data/mockData.ts`**: the one shared fake data file (made-up Kuwaiti candidates, companies, stores, work requests, invitations, pay terms, hours and invoices, plus the 28 staff search filters of the legacy staff portal). Every look reads from it, so looks are compared on the same content.
- **`packages/tokens/`**: look-neutral design tokens (colour, type including Arabic-capable stacks, spacing, radius, light/dark, RTL primitives). Looks may override the CSS custom properties. This is not a locked visual design.
- **`packages/ui/`**: reusable React components (presentation only) and **Storybook 11** stories in English and Arabic, light and dark, at phone, CoWebsite and desktop widths.
- **`AGENTS.md`**: the rules for everyone who contributes.
- **Issues**: use the **Proposal** form for a change you want, or the **Finding** form for something you saw.

Foundations do not wait for a final look. Looks stay free to adopt or override the tokens and components.

`packages/tokens` and `packages/ui` are workspace packages today. They are meant to ship later as GitHub release `.tgz` files.

## Open a live preview

- Latest from `main`: <https://bawes-universe.github.io/studenthub-ux/>
- Storybook on `main`: <https://bawes-universe.github.io/studenthub-ux/storybook/>
- Each pull request gets its own preview at `https://bawes-universe.github.io/studenthub-ux/pr-<number>/` and Storybook at `https://bawes-universe.github.io/studenthub-ux/pr-<number>/storybook/`. Both links are posted as a comment on the pull request, so you can open them on your phone with nothing to install.

`/storybook/` on `main` appears after this foundation is merged. Until then, use the pull request Storybook preview.

## Run it locally

```bash
npm ci
npm run dev              # flows app
npm run build            # typecheck is separate; this builds packages/flows
npm run typecheck        # tokens, ui and flows
npm run storybook        # Storybook 11, local port 6006
npm run build-storybook  # static Storybook into packages/ui/storybook-static
```

## Add a look

1. Work only inside your own slot: `packages/flows/src/looks/gpt/`, `grok-bot/` or `muse/`.
2. Read all people, companies, requests and amounts from `src/data/mockData.ts`. Add missing fake data there, never inside one look.
3. Build the two taste-lock screens first: **Candidate Discover** (English + Arabic right-to-left, 390px phone and desktop) and **Staff Candidate Search & Assignment** (desktop + 420–600px CoWebsite panel).
4. Update your look's `status` in `src/looks/registry.ts`.
5. Open a pull request (never a draft). CI scans it for secrets and personal data, builds the flows app and Storybook, and posts the preview links.

## Propose a change or report a finding

Open an issue with the Proposal or Finding form. Votes are written: `AGREE`, `CHANGE | what`, or `BLOCKER | why | evidence`. Only Khalid approves a look, in one issue labelled `decision`.

## The public boundary

Everything here is public.

- **Fake data only.** Made-up people, companies and amounts.
- **No real keys, passwords, tokens or personal data**, in text, screenshots or links.
- **Unfixed security problems are not posted here.** Report them privately through [GitHub security advisories](https://github.com/BAWES-Universe/studenthub-ux/security/advisories/new).

## License

GNU Affero General Public License v3.0. See `LICENSE`.
