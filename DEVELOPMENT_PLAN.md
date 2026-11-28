# Development plan

Source of truth: `docs/BRIEF.md`. Audit and architecture: `docs/AUDIT.md`.

The goal is the whole United States. Florida is the first state. Every script
takes the state as a parameter, and nothing in the code is specific to Florida.

| Milestone | Content | Status |
|---|---|---|
| M0 Audit | `docs/AUDIT.md`: what to keep, adapt and remove | Done, approved 2026-11-28 |
| M1 Cleanup and rebrand | Out-of-scope features removed, data modules moved to `scripts/lib`, licence rule fixed, routes, field-guide design, i18n-ready text | In review |
| M2 Florida parks | PAD-US + NPS → `public/data/states/fl/parks.json` and `parks/*.json`; park list, map and park pages | Next |
| M3 Florida vertebrates | iNaturalist → species snapshot; species list and pages; report of species missing a photo or description (target: 0 without a photo) | |
| M4 Species ↔ park | Links with monthly seasonality; cross sections on park and species pages; extended description panel | |
| M5 Whitelisted invertebrates | Same quality rules | |
| M6 Polish | Global search, filters, mobile performance, sources page, manual check of ~20 species and ~10 parks | |

Later: other states, plants, more invertebrates, Romanian translation,
Road Trip America integration.

## Workflow

- One branch per milestone. Small commits, one per logical step.
- Check locally with `npm test`, `npm run build` and `npm run preview`.
- **Netlify:** never push or merge to `main`, because that triggers a
  production deploy. Open a pull request (deploy preview) only when the owner
  asks for an online preview.
- At the end of each milestone, explain in Romanian what changed and what to
  check in the browser.
