# Touch Grass: Monster Harvest

An unofficial, non-commercial, single-player Monster Hunter fan game focused on farming, creature care, ecology, exploration and village life.

## Running it

From this folder, with Node 24 or later:

```sh
npm install
npm run dev     # http://localhost:5173/mhfarm/
npm test
npm run build
npm run screenshots   # repaint the pictures in the root README
```

Pushing to `main` also repaints them on GitHub and commits any that changed, so run `git pull --rebase` before your next push. Anything in `docs/screenshots` with those names is overwritten.

## Cloud saving (optional)

1. In your Supabase project, run `supabase/schema.sql` in the SQL Editor.
2. Under Authentication, URL Configuration, add the game's address and `http://localhost:5173/mhfarm/` to the redirect URLs. The Site URL can stay as it is.
3. Local play: copy `.env.example` to `.env.local` and fill in both values.
4. GitHub Pages: add the same two names as repository **variables** (Settings, Secrets and variables, Actions, Variables), then re-run the deploy.

Use only the anon (publishable) key. It is visible to anyone who opens the site; row level security is what protects saves.

### Dev previews

With `npm run dev`, add `?dev` to the address for a list of test situations, for example `http://localhost:5173/mhfarm/?dev=serpent`. They never touch your save and are not part of the published site.

## Repository documentation

Start with these documents:

| File | Purpose |
|---|---|
| `docs/GDD.md` | Master game design document and agreed MVP scope |
| `docs/IP_COMPLIANCE.md` | Mandatory fan-content, asset, branding and distribution rules |
| `docs/CREATURE_ROSTER.md` | Species roster, anatomy requirements and research checklist |
| `docs/ART_BIBLE.md` | Visual direction and production-art requirements |
| `docs/TECHNICAL_ARCHITECTURE.md` | Proposed browser architecture and technical constraints |
| `docs/IMPLEMENTATION_PLAN.md` | Small, sequential implementation tasks for Claude Code |

## Non-negotiable project constraints

1. Core gameplay must run entirely in the browser and must not require a backend.
2. The game must be deployable as a static site on GitHub Pages.
3. Local saves are primary; cloud backup is optional.
4. The game is single-player and non-commercial.
5. All artwork and audio must be original or appropriately licensed. Never extract, trace, pixelate or reuse official Capcom assets.
6. Use Monster Hunter names and terminology where appropriate, while clearly acknowledging Capcom ownership and following applicable guidelines.
7. Verify species anatomy and distinguishing characteristics against reliable Monster Hunter references before producing final creature art.
8. Build in small, testable increments. Do not implement the entire roadmap in one large change.

## Working title

**Touch Grass: Monster Harvest** is a working title only. Review naming and presentation against current applicable fan-content guidelines before public release.

## Development workflow

Before implementing a feature, read the relevant sections of the GDD and supporting documents. When a requirement is ambiguous, record the uncertainty and ask rather than silently inventing a fact. Keep this documentation updated when an approved design decision changes.
