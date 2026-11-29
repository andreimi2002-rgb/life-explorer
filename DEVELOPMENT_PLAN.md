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
| M6 Polish | Global search, filters, mobile performance, sources page, manual check of ~20 species and ~10 parks. **Photos:** some look stretched or badly framed (animal cut off) — show the whole photo on cards (no hard crop, soft background fill), prefer well-framed photos of the adult animal (aspect ratio, iNaturalist default photo; e.g. Monarch currently shows a caterpillar), manual photo choice per species/park in a curation file. Also: Wikipedia descriptions split into sections, photos for the 41 parks without one, featured animals and parks on Home, lighter species list for mobile, manual check of conservation statuses. | Done: premium design layer (original at git tag design-v1), framed and hand-picked photos, more park photos (32 still without one), featured animals and parks on Home, read-more descriptions, Wikipedia field notes for the 400 best-known species (npm run data:sections), IUCN cross-check shown as "sources disagree" (5 species), home-screen app icon and manifest. Species list is 150 KB compressed, fine on mobile. |

Done: **Animal of the day** and **Park of the day** (one a day from shuffled pools, no repeats for a year) and **Random animal** / **Random park** buttons. **Florida is complete.** Next: the second state (first make build-species merge `states` into existing species files).

Later: other states, plants, more invertebrates, Romanian translation,
Road Trip America integration.


## Next session (agreed 2026-11-29)

**Part 1 — Florida complete** — done 2026-11-29: 11 minor invertebrate groups (73 species; 1,640 in total), Florida Keys National Marine Sanctuary (1,215 species; 1,484 species now have a park), dark mode (auto + header toggle), biome on every park (EPA level I + level IV ecoregion, filter in park list), state borders on maps. Refinement for later: biome from several points per park, not only the centre (e.g. Everglades shows its coastal ecoregion).
1. **Missing invertebrate groups:** flies and mosquitoes (Diptera); other arthropods (horseshoe crab, centipedes, millipedes, ticks); worms and leeches; sponges; comb jellies; lacewings and antlions; cockroaches and termites; mayflies, earwigs, sea squirts. Owner rule: **max 10 species per new group, or 5 where there is little data.** Then `npm run data:all`.
2. **Marine protected areas:** add PAD-US marine units (Florida Keys National Marine Sanctuary, aquatic preserves) so offshore fish get a "where to see it".
3. ~~"Where in the state" by county~~ — dropped for now (owner, 2026-11-29); species seen in no park keep the "not yet recorded in a park" note.
4. **Dark mode:** same palette, automatic (system setting) plus a toggle in the header.
4b. **Biome label for every natural park** (e.g. subtropical wetland, pine flatwoods, coral reef & marine, coastal dunes, hardwood hammock): from EPA ecoregions intersected with the park boundary, plus a marine flag for mostly-water parks; badge on park cards and pages, and a filter in the park list.
4c. **Clearer state borders on maps:** the state outline drawn from Census boundaries, neighbouring states dimmed.

**Part 2 — Ready for many states** — done 2026-11-29: shared species pages merge states (tabs per state, U.S. mini map), labels Endemic / <state> specialty (≥50% of U.S. GBIF sightings) / Only in <state> so far, and `npm run state -- --state=<name>[,<name>…]` (ids resolved automatically, resumable, report in reports/state-<code>.md). Tested by rebuilding Florida: 279 specialties, 14 endemic.

5. **Multi-state species:** build-species merges `states` into existing species files instead of replacing them; species page shows one tab per state and a U.S. map of the states where it occurs.
6. **Labels:** "Endemic to <state>" (iNaturalist endemic), "<state> specialty" (the state holds most U.S. observations, from GBIF), "Only in <state> in the atlas so far" (clearly labelled as partial).
7. **One command per state:** `npm run state -- --state=georgia` (or several: `--state=georgia,alabama,south-carolina`, run one after another, resumable, can run overnight). It finds the state ids by itself (iNaturalist place, GADM, Census FIPS), runs parks → species → links → sections → status check → search, marks the state "Available" on Home, and writes a one-page report: new parks and species, species shared with existing states, exclusions and why, and what to check by hand (missing photos, status disagreements).

**Part 3 — Second state** — done 2026-11-29: Georgia built with `npm run state` (65 parks, 1,071 species: 281 new, 790 shared with Florida; Okefenokee combined FL+GA; Gray's Reef sanctuary). Fixes found by this test: state parks detected by type under any state agency (Georgia codes it SDNR), facilities excluded (prisons, boat ramps, public fishing areas), parks crossing a state line combined, menu follows the current state.

8. **Georgia** (neighbour, many shared species, Okefenokee), built with the command from step 7; check the report, then update the preview.

Plants: decided not now (2026-11-29); a later module.

Notes: neighbouring states add relatively few new species; western states (Texas, Arizona, California), Hawaii and Alaska add many — the automation matters most there.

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
