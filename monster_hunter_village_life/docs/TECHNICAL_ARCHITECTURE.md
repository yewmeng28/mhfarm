# Technical Architecture

## 1. Goals

- Entire core game runs in the browser.
- Static hosting on GitHub Pages.
- No backend required for ordinary gameplay.
- Local-first saves using IndexedDB.
- Optional Supabase cloud backup.
- Simulation logic separated from rendering.
- Data-driven content.
- Small, independently testable systems.
- Responsive desktop and mobile-browser controls.

## 2. Proposed stack

| Layer | Technology |
|---|---|
| Game engine | Phaser 3 |
| Language | TypeScript |
| UI | React + TypeScript |
| Build tool | Vite |
| Local persistence | IndexedDB |
| Optional cloud backup | Supabase |
| Hosting | GitHub Pages |

## 3. Suggested source layout

```text
src/
├── game/
│   ├── scenes/
│   │   ├── BootScene.ts
│   │   ├── MainMenuScene.ts
│   │   ├── FarmScene.ts
│   │   ├── VillageScene.ts
│   │   ├── ExplorationScene.ts
│   │   └── InteriorScene.ts
│   ├── systems/
│   │   ├── TimeSystem.ts
│   │   ├── FarmingSystem.ts
│   │   ├── WeatherSystem.ts
│   │   ├── CreatureSystem.ts
│   │   ├── EcologySystem.ts
│   │   ├── EventSystem.ts
│   │   └── TradingSystem.ts
│   └── entities/
│       ├── Player.ts
│       ├── NPC.ts
│       ├── Creature.ts
│       └── Monster.ts
├── data/
│   ├── villages/
│   ├── crops/
│   ├── creatures/
│   ├── monsters/
│   ├── items/
│   ├── recipes/
│   └── quests/
├── ui/
│   ├── inventory/
│   ├── journal/
│   ├── map/
│   ├── dialogue/
│   └── menus/
├── persistence/
│   ├── SaveManager.ts
│   ├── LocalStorage.ts
│   └── CloudSync.ts
└── assets/
    ├── sprites/
    ├── tilesets/
    ├── animations/
    ├── audio/
    └── ui/
```

This is a suggested structure, not a requirement to create every folder immediately.

### 3.1 The world scene

*Added 2026-12-23.*

`game/scenes/AreaScene` handles what every area shares: drawing the map, walking, doors and edges, weather, and offering what is in reach. Each area adds its own behaviour through a view in `game/areas/`, made afresh on every visit. Larger moving parts (the ore cart, villagers, Tengguli, the fishing rod and the fish) are in `game/entities/`.

To add an area: describe it in `content/areas.ts`, and add a view only if it needs more than its fixed places. `game/scenes/AreaScene.test.ts` runs the real scene against a stand-in for Phaser and records how each area behaves.

## 4. Architecture principles

- Phaser owns the game world, scene lifecycle, rendering and game input.
- React owns menus and information-heavy interfaces.
- Define a clear boundary between Phaser state and React UI state.
- Avoid duplicating authoritative gameplay state in React.
- Game systems should operate on typed domain state and should be testable without rendering.
- Content definitions should be data-driven.
- Keep species-specific data separate from generic creature simulation.
- Use stable IDs for save data and content definitions.
- Avoid adding backend dependencies to core game systems.

## 5. Simulation and time

Use a central simulation service or system to update:
- Time progression.
- Crop growth.
- Creature needs and production.
- Habitat conditions.
- NPC schedules.
- Event scheduling.
- Offline progression.

Rendering reflects simulation state rather than independently controlling gameplay rules.

Use deterministic or reproducible calculations where practical so save restoration and offline progression behave consistently.

Offline elapsed time must be bounded and validated. Handle clock changes and malformed timestamps defensively.

## 6. Save system

Use IndexedDB for local saves.

Save data should include:
- Player information.
- Current settlement.
- Farm states for every settlement.
- Crop states.
- Creature states.
- Inventory.
- Currency.
- NPC relationships.
- Research progress.
- Quest progress.
- World events.
- Unlocked facilities.
- Game settings.

Provide:
- Automatic saving.
- Manual save support where appropriate.
- JSON export and import.
- Schema validation.
- Versioned save migrations.
- Recovery from invalid or incompatible save data.

Do not store secrets in the client. Supabase credentials must be limited to safe public client configuration and protected by appropriate database policies if cloud backup is implemented.

## 7. Static hosting

Configure Vite for the GitHub Pages base path. Ensure routes and asset URLs work when deployed under a repository subpath. Do not assume the site is hosted at the domain root.

The core game must load and play without Supabase connectivity.

## 8. Testing

Prefer unit tests for pure systems:
- Crop growth and harvest calculations.
- Creature needs and production.
- Time advancement.
- Offline progression.
- Inventory operations.
- Save serialization and migrations.
- Event scheduling.

Add browser-level tests for critical flows:
- New game.
- Save and reload.
- Export and import.
- Main gameplay interactions.
- Static deployment path handling.

## 9. Implementation discipline

Do not build every system at once. Implement a thin vertical slice first: boot, player movement, farm map, one crop lifecycle and a working local save. Add systems incrementally and keep the game playable at each milestone.
