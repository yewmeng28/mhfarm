# Art Bible — Monster Hunter: Village Life

## 1. Overall direction

Create a cohesive original 16-bit pixel-art farming and life-simulation aesthetic. The world should feel warm, inviting and lived-in, with occasional visual reminders that large monsters are dangerous.

Use the generated concept sheets from the design conversation as broad mood and layout inspiration only. They are not authoritative species references and should not be treated as production spritesheets.

## 2. Perspective and scale

- Use a consistent top-down or three-quarter top-down perspective.
- Establish a fixed logical pixel scale before producing production assets.
- Choose either 16x16 or 32x32 base terrain tiles after a technical prototype; do not mix arbitrary pixel densities.
- Keep characters, props and environmental objects aligned to a consistent grid.
- Use clear silhouettes and avoid excessive decorative detail that obscures gameplay.

## 3. Palette and environment

Initial palette direction:
- Lush greens for vegetation.
- Warm timber browns for buildings and fences.
- Natural stone greys and earthy paths.
- Clear blues for water.
- Warm highlights for sunlight and indoor lighting.
- Region-specific palettes for snow, wetlands and other future biomes.

Use colour consistently to communicate object types, interactability and environmental conditions.

## 4. Asset families

Keep asset families separate:

- Terrain tiles and edge/corner variants.
- Buildings and architectural pieces.
- Farm props and tools.
- Crop sprites and growth stages.
- Creature sprites and animations.
- Large monster sprites and animations.
- NPC and player sprites.
- UI icons and interface elements.
- Effects and environmental animations.

Use transparent backgrounds for individual sprites where appropriate.

## 5. Sprite production requirements

Every production sprite should specify:
- Asset ID and species/object name.
- Intended in-game pixel dimensions.
- Perspective and facing direction.
- Pivot/origin point.
- Animation frame count and order.
- Collision footprint, if applicable.
- Palette and outline conventions.
- Provenance record.

Animation frames must use consistent origins and dimensions. Avoid shifting the creature's body accidentally between frames.

## 6. Creature art requirements

- Preserve recognisable species anatomy and defining characteristics.
- Verify species details against reliable Monster Hunter references before final art.
- Make limb count and locomotion clear in the default pose.
- Use side-on or three-quarter reference poses when anatomy is difficult to read.
- Keep wings, legs and forelimbs distinct.
- Do not add generic extra limbs to wyverns.
- Popo must have tusks and no trunk.
- Anjanath must be bipedal, with small forelimbs; its wing-like membranes are not flight wings.
- Tobi-Kadachi is quadrupedal, with no separate wings.
- Rathian, Rathalos, Diablos and Bazelgeuse must not gain extra walking forelimbs.
- Great Jagras is quadrupedal and wingless.
- Teostra and Kushala Daora have four walking legs and two wings.

See `CREATURE_ROSTER.md` for the complete initial anatomy checklist.

## 7. Environment design

The starting farm should have:
- Clearly separated crop plots.
- Fenced creature enclosures.
- Readable paths.
- A farmhouse and storage.
- Water features where appropriate.
- Space for later expansion.
- Decorative vegetation that does not obscure interactive objects.

The village should feel distinct from the farm, with recognisable facilities, NPC gathering points and clear navigation.

## 8. Production assets versus concept art

Concept sheets are not production-ready assets. Do not crop arbitrary portions of a generated poster and assume they are aligned sprites.

Production assets must be recreated as:
- Individual sprites or clean, consistently arranged spritesheets.
- Correct dimensions and transparent backgrounds where needed.
- Clearly ordered animation frames.
- Consistent pixel density and perspective.
- Verified species designs.

## 9. IP and provenance

All art must comply with `IP_COMPLIANCE.md`. Never use official Capcom sprites, renders, screenshots, models, textures or audio as source files or image-generation inputs. Use written descriptions and original creative direction. Record asset provenance and human-review status.
