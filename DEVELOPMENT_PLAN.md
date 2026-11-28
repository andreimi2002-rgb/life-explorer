# Development plan

Source of truth: `docs/BRIEF.md`. Audit and architecture: `docs/AUDIT.md`.

The goal is the whole United States. Florida is the first state. Every script
takes the state as a parameter, and nothing in the code is specific to Florida.

| Milestone | Content | Status |
|---|---|---|
| M0 Audit | `docs/AUDIT.md`: what to keep, adapt and remove | Done, approved 2026-11-28 |
| M1 Cleanup and rebrand | Out-of-scope features removed, data modules moved to `scripts/lib`, licence rule fixed, routes, field-guide design, i18n-ready text | Done |
| M2 Florida parks | PAD-US + NPS + Wikipedia → `public/data/states/fl/parks.json` and `parks/*.json`; park list with filters and map, park pages, local search | Done: 191 parks; 41 still without a photo; activity filter only once more parks have activity data |
| M3 Florida vertebrates | iNaturalist → species snapshot; species list and pages; species in search; report of species missing a photo or description (target: 0 without a photo) | Done: 1,179 species, all with photo and verified description; best known first |
| M4 Species ↔ park | Links with monthly seasonality; cross sections on park and species pages; signature animals per park; park filter in the species list | Done: species linked to parks via GBIF (iNaturalist, eBird…); extended description panel moved to M6 |
| M5 Invertebrates | Known groups first (butterflies, dragonflies, crabs, shells, corals, jellyfish, notable spiders); very large groups (e.g. beetles, moths) capped at ~20–30 best-documented species | Done: 388 species in 16 groups (caps in `scripts/groups.js`); vertebrates and invertebrates shown as separate sections |
| M6 Polish | Global search, filters, mobile performance, sources page, manual check of ~20 species and ~10 parks. **Photos:** some look stretched or badly framed (animal cut off) — show the whole photo on cards (no hard crop, soft background fill), prefer well-framed photos of the adult animal (aspect ratio, iNaturalist default photo; e.g. Monarch currently shows a caterpillar), manual photo choice per species/park in a curation file. Also: Wikipedia descriptions split into sections, photos for the 41 parks without one, featured animals and parks on Home, lighter species list for mobile, manual check of conservation statuses. | In progress. Done: premium design layer (src/premium.css; original design kept at git tag design-v1), framed photos (no stretching, blurred fill), hand-picked photos (scripts/curation/photos.json), 9 more park photos (32 still missing), featured animals and parks on Home, read-more descriptions, loading skeletons, IUCN cross-check (npm run check:status: 5 of 1,154 disagree, e.g. Gopher Tortoise CR vs VU — to review). Next: Wikipedia description sections (Habitat, Diet…), lighter species list for mobile, decide how to show disagreeing statuses. |

After Florida is complete (before the next state): **Animal of the day** and **Park of the day** (a new random pick each day, from all species and parks), plus **Random species** and **Random park** buttons usable any time.

Later: other states, plants, more invertebrates, Romanian translation,
Road Trip America integration.

## Data commands

- `npm run data:parks -- --state=fl`: parks (needs `NPS_API_KEY` in `.env`). Re-runs use `.cache/`; add `--refresh` to download again.
- `npm run data:species -- --state=fl [--group=birds]`: species from iNaturalist + Wikipedia. Groups and thresholds in `scripts/groups.js` (`limit` caps a large group). Dangerous-animal notes in `scripts/curation/dangerous.json`. Report: `reports/species-<state>.json`.
- Species rules: ≥10 research-grade observations in the state, a Wikipedia article verified through Wikidata (iNaturalist ID, scientific name, renamed genus, exact English title, or the binomial in the opening lines), and an open-licence photo. Hybrids and domestic animals are left out. Default order everywhere: prominence (state observations, article size, global observations).
- `npm run data:links -- --state=fl`: species ↔ parks and seasonality from GBIF (run after parks and species; it adds to their files).
- Order of a full rebuild: `npm run data:all` (parks → species → links → search).
- Multi-state: species pages are shared; before building a second state, make build-species merge `states` into existing species files instead of replacing them.
- `npm run data:search`: rebuilds the search index from every published state.
- Park rules: a park is published only with a verified Wikipedia article (name + location) or as an NPS unit; museums and areas under 10 acres are left out. Manual fixes go in `scripts/curation/<state>.json`. The report is in `reports/parks-<state>.json`.

## Workflow

- One branch per milestone. Small commits, one per logical step.
- Check locally with `npm test`, `npm run build` and `npm run preview`.
- **Netlify:** never push or merge to `main`, because that triggers a
  production deploy. Open a pull request (deploy preview) only when the owner
  asks for an online preview.
- At the end of each milestone, explain in Romanian what changed and what to
  check in the browser.
