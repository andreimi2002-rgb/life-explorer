# American Wildlife Atlas

An interactive field atlas of the animals of the United States and the parks
where you can see them. It is built one state at a time, starting with Florida.

- **Species:** mammals, birds, reptiles, amphibians, fish and a whitelist of
  well-known invertebrates. Each one has a verified, licensed photo, a
  description and its conservation status.
- **Parks:** national parks, preserves, seashores, national wildlife refuges,
  national forests and state parks.
- **The link:** each species lists the parks where it is observed, with the
  best months. Each park lists the animals that live there.

The project grew out of Life Explorer. That version is preserved under the git
tag `life-explorer-final`.

## How it works

Scripts in `scripts/` collect data from free sources (PAD-US, NPS, iNaturalist,
GBIF, Wikidata, Wikipedia, Wikimedia Commons) into a static JSON snapshot in
`public/data/`. The website only reads that snapshot and never calls these
services while someone browses.

## Commands

- `npm install`: install dependencies.
- `npm run dev`: local development server.
- `npm run build`, then `npm run preview`: production build, served locally.
- `npm test`: tests (Node's built-in test runner).
- `npm run coverage`: photo and description coverage sample (local report).

## Layout

```
src/                 website (React + Vite + React Router)
  pages/             one file per page type
  components/        layout, header, footer, shared pieces
  i18n.js            interface text by key (English first, Romanian later)
  data.js            loads the static snapshot from /data
scripts/             data generation (Node.js)
  lib/               photo, Wikipedia, Wikidata, GBIF and extinction logic
public/data/         generated snapshot (committed)
docs/                brief, audit, plan
```

## Data rules

- Photos only under CC0, CC BY or CC BY-SA (or public domain), always with the
  author, licence and source shown.
- Quoted text (Wikipedia, CC BY-SA) always shows its source and licence.
- No guesses: uncertain matches are left out, and unknown stays unknown.
- A species without a photo and description is not published.

See `docs/BRIEF.md` for the full brief and `DEVELOPMENT_PLAN.md` for milestones.
