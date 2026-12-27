# @studenthub-ux/tokens

Look-neutral design tokens for StudentHub. Competing looks may override the CSS custom properties; they should not copy the values into each look folder.

Later this package is meant to ship as a GitHub release `.tgz`. Until then, workspace consumers import `@studenthub-ux/tokens` and `@studenthub-ux/tokens/css`.

## What is here

- Colour roles for light and dark (`data-theme="light|dark"`)
- Type stacks that include Arabic-capable families, with Latin digits kept in mixed lines
- Spacing and radius scales
- RTL primitives (`dir`, logical inset, start/end)
- Viewport widths used by StudentHub: 390 phone, 420–600 CoWebsite, 1280 desktop

These values are a starting foundation, not a locked visual design.
