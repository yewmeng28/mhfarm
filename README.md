# Touch Grass: Monster Harvest

<p align="center"><img src="docs/screenshots/title.png" alt="Touch Grass, in leafy pixel letters" width="560"></p>

A Monster Hunter-inspired farming sim.

> This is an unofficial, non-commercial fan-made project inspired by the Monster Hunter franchise. Monster Hunter and its associated characters, monsters, names and other intellectual property belong to Capcom. This project is not affiliated with, endorsed by or sponsored by Capcom.

## A look around

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/farm.png" alt="Beds, Kukuria and their eggs, the village board, and a neighbour waiting by the order crate."><br><b>The farm</b><br>Beds, Kukuria and their eggs, the village board, and a neighbour waiting by the order crate.</td>
<td width="50%" valign="top"><img src="docs/screenshots/lake.png" alt="Cast off the pier. Each shadow is a fish still to be had today."><br><b>The lake</b><br>Cast off the pier. Each shadow is a fish still to be had today.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/grove.png" alt="Hives, flowers and bees, and Tengguli, who is partial to honey cake."><br><b>Honey grove</b><br>Hives, flowers and bees, and Tengguli, who is partial to honey cake.</td>
<td width="50%" valign="top"><img src="docs/screenshots/pasture.png" alt="Feed, brush and milk a moss-backed Mossoa. Tingulir may drop by."><br><b>Pasture</b><br>Feed, brush and milk a moss-backed Mossoa. Tingulir may drop by.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/mine.png" alt="Break tin, silver and sapphire, and dig further west, sometimes beside Lomborong."><br><b>Old mine</b><br>Break tin, silver and sapphire, and dig further west, sometimes beside Lomborong.</td>
<td width="50%" valign="top"><img src="docs/screenshots/rain.png" alt="Each morning brings its own weather and news. Rain does the watering."><br><b>Rainy days</b><br>Each morning brings its own weather and news. Rain does the watering.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screenshots/home.png" alt="Sleep in your own bed, and see everything you own in the storage chest."><br><b>Home</b><br>Sleep in your own bed, and see everything you own in the storage chest.</td>
<td width="50%" valign="top"><img src="docs/screenshots/kitchen.png" alt="Turn what you grow into dishes the village will order."><br><b>Kitchen</b><br>Turn what you grow into dishes the village will order.</td>
</tr>
<tr>
<td colspan="2" align="center"><img src="docs/screenshots/village.png" width="50%" alt="Through the gate: the village square, under lanterns for a festival."><br><b>The village</b><br>Through the gate: the village square, under lanterns for a festival.</td>
</tr>
</table>

*These pictures are painted from the game's own art and scene code by `npm run screenshots`, and repainted by GitHub Actions when the game changes. They are not browser screenshots, and the on-screen controls are not shown.*

## Running it

From the repository root, with Node 24 or later:

```sh
npm install
npm run dev     # http://localhost:5173/mhfarm/
npm test
npm run build
npm run screenshots   # repaint the pictures above
```

Pushing to `main` also repaints them on GitHub and commits any that changed, so run `git pull --rebase` before your next push. Anything in `docs/screenshots` with those names is overwritten.

## Cloud saving (optional)

1. In your Supabase project, run `supabase/schema.sql` in the SQL Editor.
2. Under Authentication, URL Configuration, add the game's address and `http://localhost:5173/mhfarm/` to the redirect URLs. The Site URL can stay as it is.
3. Local play: copy `.env.example` to `.env.local` and fill in both values.
4. GitHub Pages: add the same two names as repository **variables** (Settings, Secrets and variables, Actions, Variables), then re-run the deploy.

If **Save data** says cloud saving is not set up, the site was built without those two values: check the warnings on the latest deploy run.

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
