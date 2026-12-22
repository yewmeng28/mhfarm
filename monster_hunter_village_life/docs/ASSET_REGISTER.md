# Asset Register

Required by `IP_COMPLIANCE.md` section 9. No reference images were used for any asset below. Regenerate with `npm run art`.

| Asset ID | Asset name | Category | Subject | Creation method | Source | Prompt record | Official asset usage | Human review | Licence |
|---|---|---|---|---|---|---|---|---|---|
| farm-tiles | `src/assets/tilesets/farm-tiles.png` | Environment | Grass, path, soil, herb growth stages, fences, bush | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |
| farmhouse | `src/assets/sprites/farmhouse.png` | Environment | Farmhouse | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |
| shed | `src/assets/sprites/shed.png` | Environment | Storage shed | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |
| well | `src/assets/sprites/well.png` | Environment | Well | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |
| pond | `src/assets/sprites/pond.png` | Environment | Pond | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |
| farmer | `src/assets/sprites/farmer.png` | Character | Player, 4 facings × 3 frames | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "a player character walking the farm" | None | Pending | Project original |
| tree | `src/assets/sprites/tree.png` | Environment | Tree | AI-generated: drawing code written by Claude | `tools/art/generate.mjs` | Written brief: "pixel art of the farm", with `ART_BIBLE.md` | None | Pending | Project original |

## Conventions

- 16×16 terrain tiles, three-quarter top-down view, light from the upper left.
- One-pixel dark outline on objects and crops; terrain and fences have none.
- Objects are anchored at the bottom centre. Collision footprints will be defined with player movement.
