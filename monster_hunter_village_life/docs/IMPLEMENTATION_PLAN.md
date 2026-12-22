# Implementation Plan

**Goal:** Deliver a stable seven-day farming and creature-care MVP in one settlement.

Claude Code should execute these tasks sequentially. Each task should be a small, reviewable change with tests where practical. Do not start a later phase until the current phase builds and its acceptance criteria pass.

## Phase 0 — Repository and documentation review

1. Read `README.md`, `GDD.md`, `IP_COMPLIANCE.md`, `CREATURE_ROSTER.md`, `ART_BIBLE.md` and `TECHNICAL_ARCHITECTURE.md`.
2. Inspect the existing repository before changing files.
3. Report the current stack, project structure and any conflicts with the proposed architecture.
4. Propose a minimal implementation sequence.
5. Do not overwrite existing work without explaining the impact.

**Acceptance:** Claude understands the project constraints and provides a repository-aware plan.

## Phase 1 — Technical foundation

1. Configure or verify Vite, TypeScript and Phaser.
2. Add React UI integration.
3. Configure a GitHub Pages-compatible base path.
4. Add a boot scene and loading flow.
5. Add a basic main menu.
6. Add one testable game scene.
7. Confirm local development and production builds.

**Acceptance:** The app builds, runs locally and can be deployed as a static site.

## Phase 2 — Player and farm map

1. Create a placeholder farm map using temporary original shapes or approved assets.
2. Add player movement.
3. Add camera bounds and map collision.
4. Add interaction detection.
5. Add a simple HUD.
6. Verify desktop controls and basic touch usability.

**Acceptance:** The player can move around a readable farm map and interact with a placeholder object.

## Phase 3 — Farming vertical slice

1. Define typed crop data.
2. Implement farm plot state.
3. Implement soil preparation if needed.
4. Implement planting.
5. Implement watering.
6. Implement time-based growth with three stages.
7. Implement harvesting and inventory updates.
8. Add unit tests for growth and harvest rules.

Start with one crop, then add the remaining MVP crop definitions.

**Acceptance:** A crop can be planted, grow through stages, be harvested and correctly update inventory.

## Phase 4 — Time and local persistence

1. Implement a central game clock.
2. Implement day advancement and sleep.
3. Implement IndexedDB save/load.
4. Add schema versioning.
5. Add JSON export/import.
6. Add bounded offline progression.
7. Test save/reload and malformed save handling.

**Acceptance:** Player progress survives reload and can be exported and restored.

## Phase 5 — Creature care

1. Read `CREATURE_ROSTER.md`.
2. Research and document the MVP species before creating final artwork.
3. Define generic creature state and species data.
4. Implement enclosures.
5. Implement feeding and interaction.
6. Implement happiness and habitat condition.
7. Implement product generation.
8. Add Gargwa, Kelbi, Mosswine and Poogie incrementally.
9. Add tests for needs and production.

**Acceptance:** The player can acquire, care for and collect products from the four MVP creatures. Ordinary neglect cannot permanently kill them.

## Phase 6 — Village and NPCs

1. Create the village map.
2. Add five initial NPCs.
3. Implement basic movement or schedule placeholders.
4. Implement dialogue.
5. Implement simple requests.
6. Add a basic shop and selling flow.

**Acceptance:** The player can visit the village, interact with NPCs and complete a request.

## Phase 7 — Exploration and ecology

1. Create the small forest map.
2. Implement gathering nodes.
3. Add four endemic-life entries or variants.
4. Add the research notebook.
5. Add wildlife observations.
6. Keep monster and species data separate from generic simulation logic.

**Acceptance:** The player can explore, gather and record discoveries.

## Phase 8 — Monster events

1. Implement an event scheduler.
2. Add two non-combat monster-related event types.
3. Implement warnings and player responses.
4. Implement recoverable consequences.
5. Verify no event can permanently destroy the farm or kill domesticated creatures.

**Acceptance:** At least two events can occur and be resolved through non-combat actions.

## Phase 9 — Economy and cooking

1. Add basic buying and selling.
2. Add a small number of recipes.
3. Add simple meal bonuses.
4. Tune crop and product values.
5. Avoid excessive passive income.

**Acceptance:** The player can earn and spend currency in a functioning loop.

## Phase 10 — Polish and MVP validation

1. Replace temporary assets with approved original pixel art.
2. Add essential animations and effects.
3. Add original or licensed audio.
4. Verify mobile browser usability.
5. Test seven in-game days of progression.
6. Test GitHub Pages deployment.
7. Verify offline play and save restoration.
8. Review IP compliance and asset provenance.

**Acceptance:** The MVP meets the acceptance criteria in `GDD.md`.

## Rules for every Claude Code task

- Make the smallest useful change.
- State which files will be changed before broad refactors.
- Do not invent species anatomy or behaviour; cross-check `CREATURE_ROSTER.md` requirements and record research sources.
- Never use extracted official Capcom assets. Follow `IP_COMPLIANCE.md`.
- Do not introduce paid services or mandatory backend dependencies.
- Add or update tests for changed logic.
- Run relevant tests and builds.
- Summarise changes, tests and known limitations.
- Stop and ask if a requirement conflicts with an existing architecture or an IP rule.
