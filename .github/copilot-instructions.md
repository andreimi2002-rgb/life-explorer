# Instructions for GitHub Copilot

Follow `CLAUDE.md` in the repository root. It holds the project rules for every
coding agent. The most important ones:

- Never push or merge to `main`. Netlify deploys it publicly and there are no
  build credits.
- The site reads only the static snapshot in `public/data/`. Data comes from
  scripts in `scripts/`.
- Photos only under CC0 / CC BY / CC BY-SA, with author and licence shown.
- Design for all US states. Never hard-code Florida.
