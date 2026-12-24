# Game Design Document — Touch Grass: Monster Harvest

**Version:** 1.0 baseline  
**Status:** Initial design baseline; details may be tuned during prototyping  
**Genre:** Cozy farming / life simulation / creature husbandry / exploration  
**Platform:** Browser-based desktop and mobile-friendly PWA  
**Engine:** Phaser 3 + TypeScript  
**UI:** React + TypeScript  
**Hosting:** GitHub Pages  
**Persistence:** IndexedDB local saves; optional Supabase cloud backup  
**Players:** Single-player  
**Project type:** Unofficial, non-commercial Monster Hunter fan game

> This is a fan-made project and is not affiliated with, endorsed by or sponsored by Capcom. All use of Monster Hunter intellectual property is subject to applicable rights and fan-content guidelines. See `IP_COMPLIANCE.md`.

---

## 1. High concept

A cozy farming and village-life simulation set in the world of Monster Hunter.

The player receives responsibility for an old homestead through a Guild-supported agricultural and ecological initiative. Their task is to restore the property, cultivate crops, care for local creatures, study the surrounding ecosystem and help nearby settlements prosper.

Unlike traditional Monster Hunter games, the player is not primarily a hunter. They are a farmer, caretaker and ecological researcher living in a world where monsters are part of everyday life.

The player grows food, establishes habitats, observes wildlife and learns how to coexist with dangerous creatures. Familiar monsters may appear, but combat and hunting are not the central activity.

## 2. Core fantasy and design pillars

The player should be able to:

- Build a thriving farm in the Monster Hunter world.
- Raise and care for familiar small creatures.
- Discover and document endemic life.
- Visit different Monster Hunter settlements.
- Encounter familiar monster species in non-combat situations.
- Help villages develop through farming, trade and community projects.
- Experience the setting from the perspective of someone supporting its people and ecosystem.

| Pillar | Description | Approximate focus |
|---|---|---:|
| Farming and village life | Planting, harvesting, crafting, NPC relationships and settlement development | 60% |
| Creature care and ecology | Raising creatures, maintaining habitats and studying wildlife | 25% |
| Exploration and monster events | Gathering, discovering locations and responding to wildlife incidents | 15% |

The game should remain relaxing. Dangerous encounters provide variety and occasional tension, but should not turn the game into a conventional hunting simulator.

## 3. Setting and world structure

### 3.1 Separate settlements

The world consists of several distinct settlements. Each settlement is its own playable location with:

- A dedicated farm.
- Its own NPC population.
- Local facilities and shops.
- Region-specific crops and resources.
- Local creatures and endemic life.
- Distinct environmental conditions.
- Unique requests and progression objectives.

Travelling between settlements advances in-game time. Crops and creatures continue progressing while the player is away.

The player eventually establishes a network of farms that support one another through inter-village trade.

### 3.2 Candidate settlements

| Settlement | Role and identity |
|---|---|
| Kamura Village | Starting settlement; traditional village atmosphere and familiar farming surroundings |
| Yukumo Village | Relaxed mountain settlement with a strong natural identity |
| Astera | Large research-oriented settlement with access to diverse resources |
| Seliana | Snowy settlement with cold-weather farming and environmental challenges |
| Kokoto Village | Smaller traditional settlement with a rural identity |

Additional settlements such as Pokke and Moga may be considered in future updates. Their inclusion and presentation must comply with `IP_COMPLIANCE.md`.

Each settlement should have its own visual identity, gameplay opportunities and progression. Avoid making them merely different-looking copies of the same map.

### 3.3 Travel and away-time simulation

Travel is handled through a world map or travel menu. It should:

- Advance in-game time.
- Allow crops and creatures to progress.
- Allow scheduled NPC activities to occur.
- Trigger region-specific events when appropriate.
- Preserve each settlement's state.

Caretakers and Palicoes may eventually be assigned to maintain basic farm operations while the player is away.

## 4. Core gameplay loop

A typical in-game day:

1. Wake up at the player's home.
2. Check the weather and daily announcements.
3. Water crops and harvest mature plants.
4. Feed, clean and interact with farm creatures.
5. Check habitat conditions and collect creature products.
6. Visit the village and speak with NPCs.
7. Complete requests, trade goods or improve facilities.
8. Explore nearby areas and gather materials.
9. Respond to wildlife incidents or monster events if they occur.
10. Return home, cook, craft, organise inventory and sleep.

Not every activity should be mandatory every day.

### 4.1 Time system

Use a simulated in-game clock with a day/night cycle.

Initial tuning targets (configurable, not hardcoded):

- One full in-game day represents approximately 20–30 minutes of real gameplay.
- Morning, afternoon, evening and night have distinct visual presentation.
- NPC schedules depend on time of day.
- Some creatures and gathering resources are time-dependent.
- Sleeping advances the player to the next day.

### 4.2 Offline progression

Calculate elapsed in-game time when the player returns.

Possible progression:

- Crops continue growing.
- Creatures continue producing resources.
- Assigned caretakers perform basic maintenance.
- Certain habitat events may occur.
- NPC schedules and settlement requests progress.

Offline progression must be capped or balanced to prevent excessive resource accumulation. The player must not return to find their farm irreversibly destroyed.

## 5. Farming system

### 5.1 Farm layout

Each settlement has its own farm. The farm consists of individual plots that can be unlocked, expanded and upgraded.

Each plot supports:

- Soil preparation.
- Seed planting.
- Watering.
- Growth stages.
- Harvesting.
- Fertiliser.
- Environmental bonuses.
- Seasonal or regional restrictions where applicable.

### 5.2 Crop definitions

Each crop should have data-driven definitions for:

- Crop identifier and display name.
- Sprite references.
- Growth duration and number of stages.
- Watering requirements.
- Harvest yield.
- Seed cost and selling price.
- Regional availability.
- Special properties.

Avoid individually hardcoding crop logic.

### 5.3 Initial crop candidates

- Herb
- Clearleaf
- Emberleaf
- Nitroshroom
- Parashroom
- Toadstool
- Mandragora
- Region-specific original crops

These are candidate in-game names, not a final balanced crop catalogue. Cross-check names and details before implementation.

### 5.4 Fertiliser

Fertiliser improves crop growth or yield. Potential sources include herbivore droppings, compost, mushroom-based fertiliser and special materials gathered through exploration. Different fertilisers may provide different bonuses.

### 5.5 Farm expansion

The player begins with a small farm. Expansion may unlock additional plots, larger storage, irrigation, greenhouse facilities, special crop beds, decorative areas and creature enclosures.

Expansion should be a meaningful progression objective rather than an unlimited increase in plot count.

## 6. Creature husbandry

### 6.1 General concept

The player can raise selected small creatures and herbivores. Creatures are not disposable resources: they should have individual identities, needs and interactions.

A creature definition may include:

- Species identifier.
- Name.
- Sprite and animation references.
- Happiness or affection.
- Hunger.
- Cleanliness or habitat condition.
- Product generation.
- Preferred food.
- Habitat requirements.
- Interaction behaviour.

Creatures should wander around suitable enclosures and interact with their environment.

### 6.2 Initial domesticatable candidates

- Gargwa — eggs and feathers.
- Kelbi — shed horns and companionship.
- Mosswine — mushroom-related gathering.
- Poogie — companion and buried-item discovery.
- Popo — cold-region herd animal and potential farm role.

The MVP should prioritise Gargwa, Kelbi, Mosswine and Poogie. Popo can be added after its role and care loop are designed.

### 6.3 Creature care

Daily care may include feeding, petting, cleaning enclosures, providing suitable habitats, collecting products, playing and checking happiness.

Neglected creatures may become unhappy or temporarily stop producing resources. Domesticated creatures must never permanently die from ordinary neglect, offline progression or monster incidents.

### 6.4 Creature products

Potential products include Gargwa eggs, Kelbi horns, Mosswine-related gathered mushrooms and other species-appropriate resources. Verify species-specific products before finalising them.

Products can be used for cooking, crafting, trading, NPC requests and farm upgrades. Balance product generation to avoid excessive passive income.

## 7. Ecology and endemic life

### 7.1 Habitat system

The farm and surrounding environment should support endemic life. Players can improve habitats by planting vegetation, placing water sources, maintaining suitable terrain, creating insect-friendly areas and providing suitable environmental conditions.

Different habitats attract different species.

### 7.2 Initial endemic-life candidates

- Vigorwasp.
- Thunderbugs.
- Butterfly variants.
- Beetle variants.

Potential interactions include healing-related benefits, crafting materials, habitat appeal and research discoveries. Verify exact species behaviour and terminology before implementation.

### 7.3 Wild monster visitors

Large monsters are not ordinary farm animals. They may occasionally appear in surrounding areas or near settlements. Initial candidates include Arzuros, Pukei-Pukei, Tobi-Kadachi, Rathian and other region-appropriate species.

Their appearances should be based on habitat, region, time and event conditions. The player should be able to observe and document them without necessarily fighting them.

## 8. Monster events and wildlife incidents

### 8.1 Design philosophy

Monster events provide occasional danger and excitement. They should not dominate the game or create excessive punishment. The player is not expected to hunt monsters to resolve every incident.

### 8.2 Event examples

| Event | Possible effects | Player response |
|---|---|---|
| Arzuros honey raid | Honey storage disturbed; nearby crops may be trampled | Secure honey, repair affected areas or use deterrents |
| Rathian territorial intrusion | Creatures become frightened; some areas become temporarily unsafe | Shelter creatures and request hunter assistance |
| Predator sighting | Nearby wildlife becomes unsettled | Observe, document or temporarily secure enclosures |
| Wildlife migration | New endemic life appears; gathering opportunities change | Explore and record discoveries |
| Storm-related disturbance | Damaged fencing or disrupted habitats | Repair and restore the affected area |

### 8.3 Player responses

The player may repair fences, move creatures into shelters, use defensive traps or smoke bombs, install deterrents, call local hunters for assistance, supply hunting parties with food and materials, or observe monsters from a safe distance.

There should be no mandatory combat progression.

### 8.4 Consequences

Possible consequences include temporary crop damage, damaged fences, frightened creatures, temporary gathering restrictions and reduced habitat quality.

Avoid permanent creature deaths, irreversible farm destruction, unrecoverable resource loss and events that force the player to abandon ordinary gameplay for extended periods. Always provide a reasonable recovery path.

## 9. Exploration and gathering

### 9.1 Exploration areas

The MVP should include one small forest exploration map. Future regions may include forests, mountains, snowy environments, wetlands and coastal areas.

### 9.2 Gathering

The player can collect herbs, mushrooms, insects, minerals, fish, seeds and special crafting materials. Gathering nodes may regenerate over time. Some resources should depend on weather, time or region.

### 9.3 Fishing

Fishing may be introduced as a relaxing secondary activity. Fish can be used for cooking, selling, research and NPC requests. Fishing should not become a complex competitive minigame in the MVP.

## 10. Research notebook

The research notebook records discoveries:

- Monsters.
- Small creatures.
- Endemic life.
- Crops.
- Fish.
- Gathering resources.
- Locations.
- Environmental observations.

Entries may record species name, description, habitat, observed behaviour, discovery location and known products or interactions.

Completing entries can unlock seeds, habitat upgrades, crafting recipes, NPC requests and exploration opportunities. The notebook is a major long-term progression system.

## 11. Village life and NPCs

### 11.1 NPC roles

Each fully developed settlement should eventually contain approximately 6–10 significant NPCs. Potential roles include village chief, farmer, merchant, researcher, blacksmith, chef, Palico caretaker and hunter representative.

The MVP should begin with approximately five NPCs.

### 11.2 NPC behaviour

NPCs should have daily schedules, dialogue, requests and preferences. They should move around the village according to their routines.

### 11.3 Friendship

Friendship may increase through talking, completing requests, giving gifts, providing requested goods and participating in village activities.

Higher friendship can unlock dialogue, recipes, rewards and additional requests. Romance and marriage are deferred.

### 11.4 Requests and quests

Examples:

- Deliver a number of herbs.
- Produce Gargwa eggs.
- Gather mushrooms.
- Help repair a facility.
- Find a particular endemic creature.
- Supply ingredients for the village restaurant.

Requests should encourage different gameplay systems rather than relying only on item delivery.

## 12. Cooking, trading and economy

### 12.1 Cooking

Cooking serves two purposes: personal meals that provide temporary bonuses, and supplying village restaurants or food facilities.

Potential bonuses include faster movement, increased gathering yield, improved stamina, increased crop yield and improved creature happiness.

### 12.2 Trading

Players can sell crops, creature products, gathered materials and crafted goods. Each settlement should have its own local demand. Regional trading creates a reason to travel between settlements.

### 12.3 Economy principles

- Avoid unlimited passive income.
- Balance crop growth against selling prices.
- Make upgrades progressively more expensive.
- Ensure basic gameplay remains viable without grinding.
- Give players multiple ways to earn money.

### 12.4 Orders and business trust

*Added 2026-12-22 at the project owner's request.*

The village keeps **three orders open at once**, for crops, eggs, milk, fish, honey or ore, each due by a stated date. A delivered or missed order is replaced the next morning. Delivering pays money and raises trust. **A missed order is simply lost and costs one point of trust.** Nothing else is taken, and the game can never be lost.

Trust runs from 0 to 5 hearts and earns better orders: Newcomer (0–1), Trusted (2–3, larger and better paid) and Favourite (4–5, larger again). Deadlines do not run while the game is closed, and rush orders are only offered when the player can meet them.

### 12.5 Fertiliser and hen care

Fertiliser finishes a crop's current growth stage at once. It comes from cleaning the hen pen or is bought at the shed, and rush orders depend on it.

The hens are **Kukuria**, an original fan-crested fowl. Fed hens lay eggs; unhappy hens stop laying; none are ever lost.

### 12.6 Activity areas and monster visits

*Agreed 2026-12-22.*

The farm connects to walk-to areas, each with its own activity: a **lake** for fishing (cast, wait, one timed pull) and a **honey grove** (hives fill over time; flowers double the harvest). Mushroom growing and bug catching are to follow. This adds to the single forest map planned in §17.

Monsters are calmed, not defeated, using farm produce, and may become friendly visitors with a perk. Designs are original creatures in the spirit of Monster Hunter, with their own names; they do not copy Capcom's monsters.

The first two draw on Southeast Asian lore: **Tengguli** (Sunda pangolin, honey grove) and **Nawabulan** (a shy moon serpent after naga and Bakunawa tales, lake). Tengguli comes from *tenggiling*, Malay for pangolin, and is also a word for palm syrup; Nawabulan joins the *nawa* of Bakunawa to *bulan*, moon. Pangolins are critically endangered, so Tengguli never drops or trades scales. Nawabulan is inspired by sacred stories and is always treated with respect.

### 12.7 Shed shop and expansions

*Added 2026-12-23 at the project owner's request.*

The shed is a shop for seeds (Pandan, Butterfly Pea, Chilli), fertiliser, fishing bait (worm: faster bites; glow: more Golden Carp) and expansions.

Progression: the game starts with crops and eggs. The village opens the **honey grove** and later the **fishing lake** (§12.10); land for the **pasture** and **old mine** is bought at the shed. The mushroom hollow and bug thicket come later. Orders only ask for what the player can produce. Saves made before this keep the areas they already had.

**Honey:** flowers planted beside a hive decide its honey and double the harvest: none gives wild honey, and jasmine, hibiscus and torch ginger each give their own.

### 12.8 Upgrades and the old mine

*Added 2026-12-23 at the project owner's request.*

- **Hives:** the grove starts with 2 and can reach 6.
- **Pier:** three lengths. Longer ones reach Giant Gourami, then Marble Goby, which sell on the spot.
- **Old mine:** west of the farm, bought after the lake (700c). Rocks break in three blows and recover in 12 game hours. Tin first; digging deeper (twice) opens a further chamber to the west, with silver and then sapphire. An ore cart rolls in and out of the tunnel, and waits for anyone standing by the track.

### 12.9 Pasture and milking

*Added 2026-12-23 at the project owner's request.*

The pasture is its own screen north of the farm, for large milk animals. Buying it brings a **Mossoa**, an original moss-backed buffalo. Fill the trough and brush it each day; fed and content, it can be milked once the next morning. Neglect only lowers its happiness and stops the milk.

Proposed, not yet agreed: a second milk animal, such as a goat, in the same pasture.

### 12.10 Village chapters and visitors

*Agreed 2026-12-23.*

The village board posts one project at a time. The player hands in goods and coins, a little at a time if they like, and finishing it opens something new. **Chapter 1, Homestead** (5 Pandan, 6 eggs, 100c) opens the honey grove, which is no longer sold at the shed.

By day, whoever has an order open walks up the road and waits by the crate. They can be talked to, and handed their goods if the player has them.

**Chapter 2, Still water** (20 Pandan, 24 eggs, 12 wild honey, 900c) opens the fishing lake.

*Pacing, agreed 2026-12-23:* the pasture (700c) and old mine (1400c) are bought as land at the shed. No monster encounter gates an area. Delivered or missed orders are replaced the next morning. Gates across paths to land not yet owned cannot be walked through, and the player can run.

*Added 2026-12-23:* ore rocks visibly break down with each blow. A **fish book** shows the basket by species and a trophy catalogue of the three rare fish, with their best lengths. The grove's hives stand in three pairs along its path.

*Livestock, added 2026-12-23:* the shed sells Kukuria chicks (150c, up to 8, after chapter 1) and a second Mossoa (600c, with the pasture).

*Home and kitchen, added 2026-12-23:* the farmhouse door leads inside, to a bed for sleeping and a storage chest listing everything owned, with a kitchen through the side door. Four dishes (pandan custard, honey cake, blue pea milk, chilli fish) are worth more than their ingredients; villagers order them once the honey grove is open.

*Tengguli's visit, added 2026-12-23:* once the honey grove is open, Tengguli is found there, wary. A honey cake calms it for good; it then calls by day and the bees fill their combs half as fast again. It never gates an area.

*Fishing, added 2026-12-23:* the line is cast with a rod. Each day holds a set number of fish (6, 8 or 10 by pier length), seen as shadows under the water; only a catch uses one up.

*Weather, news and sound, added 2026-12-23:* each morning brings a line or two of news. Rain (from day 3) waters the crops and brings three more fish; a market day pays double for one item; sometimes the Golden Carp stir. All sound is synthesised in code, and the music is original: it evokes a calm mountain village without copying any existing theme. A button cycles music and effects, effects only, and off.

*Added 2026-12-24 at the project owner's request:*

- The shed lists only what has opened up; anything locked is left as a surprise.
- On rainy days the farmer wears a raincoat outdoors and no villager calls. Orders can still be delivered at the crate. The rain is drawn more lightly.
- Tengguli is about on some days only (a little over half), and always when the news reports a sighting. Later monsters should likewise come and go.

*Monster helpers and fine goods, agreed 2026-12-24:* befriended monsters can take chores over, so that progression moves from labour to quality, scale and collecting.

- **Tengguli (built):** after it is calmed, collect 30 jars by hand, then give it a second honey cake. From 9am on the days it visits, it takes one ripe hive every half hour, whether or not the player is there.
- **Fine honey (built):** what the player collects. Ordinary jars are used first. Once there is a helper, one special request at a time asks for fine honey and pays double; missing it costs no trust.
- **Nawabulan (built):** in the lake on some days (a little under half), climbing onto the west bank now and then. Offered chilli fish ashore, it becomes a friend and herds 2 more fish in each day. After 120 beds watered by hand, a second chilli fish makes it a helper: from 9am on its days it waters 4 dry beds every half hour, wherever the player is. It never scares fish off or gates an area.
- **Fine crops (built):** whoever waters a bed first keeps it until harvest; rain claims nothing. Nawabulan leaves the player's beds alone, so they give fine crops, and the beds it tends give ordinary ones. Ordinary goods are used first. The one special request at a time may ask for fine crops or fine honey, from whichever helpers are at work, and pays double.
- **Festivals (built 2026-12-25):** once both village projects are done, the board holds a festival every 10 days: Harvest Supper, Honey Fair and Lantern Night in turn, announced 2 days ahead and open for 3. Goods given score what an order would pay, fine goods double, and no one kind counts past 2,700. Bronze (1,500) pays coins worth half the score, silver (4,000) wins a keepsake for the home and gold (8,000) gilds it. Missing one costs nothing. Won keepsakes hang or stand in the living room (art approved from samples 2026-12-25).
- **Village square (built 2026-12-25):** through a gate on the farm. Six villagers keep their places by day, indoors at night and in rain; they can be talked to and handed their orders. Festivals are given at the square's board; the farm board keeps the village projects and only says when a festival is on.
- **Tingulir (built 2026-12-25, approved from samples):** a spiral-horned creature with a psychic light, after the *khting vor*, a cryptid of Vietnam and Cambodia, and *ulir* (spiral). At the pasture on some days. Blue pea milk befriends it, and the Mossoa then lose no happiness to a missed meal. After 20 milkings by hand, a second helping has it milk one Mossoa every half hour.
- **Lomborong (built 2026-12-25, approved from samples):** a mole cricket beast with shovel claws and ore on its back, from *lombong* (mine) and *orong-orong* (mole cricket). Down the old mine on some days. Pandan custard befriends it, and rocks then recover half as fast again. After 60 ore broken by hand, a second helping has it break one rock every half hour.
- Milk and ore got by hand are fine, like crops and honey, and special requests may ask for them.
- **Later:** village helpers for eggs, fine grades for eggs and fish, and a market that sells. A helper never gates an area.

Planned, not yet built: further monster visits, morning news, the mushroom hollow (through the mine tunnel), the bug thicket (south of the grove) and, later, one market square.

## 13. Progression

### Early game

Receive the initial homestead, learn farming, raise the first creatures, meet village residents, unlock basic facilities, explore the nearby forest and record initial research discoveries.

### Mid game

Expand the farm, unlock additional crops, improve creature habitats, develop NPC relationships, unlock gathering locations, respond to more complex monster events and establish inter-village trade.

### Late game

Restore multiple settlements, operate several farms, complete major research collections, establish advanced habitats, unlock rare crops and creatures, support the wider ecosystem and complete major village development projects.

### Endgame

Focus on completion and customisation rather than an artificial final boss. Goals may include completing the research notebook, maximising settlement development, establishing rare habitats, collecting available creature species, completing regional trade milestones and decorating farms.

## 14. Visual and audio direction

### 14.1 Visual style

Use original 16-bit pixel art with readable sprites, clear silhouettes, expressive character animations, warm palettes and detailed but uncluttered environments.

The game should have a cohesive art direction across villages and regions. See `ART_BIBLE.md`.

### 14.2 Pixel-art requirements

- Consistent sprite dimensions and pixel density.
- Consistent outline and shading conventions.
- Consistent top-down or three-quarter perspective.
- Transparent backgrounds for individual sprites where appropriate.
- Animation frames aligned to consistent sprite origins.
- Reusable tilesets and environmental objects.
- Clear distinction between interactable and decorative objects.

Monster designs may retain recognisable species characteristics, subject to `IP_COMPLIANCE.md`.

### 14.3 Audio

All audio must be original or appropriately licensed. Do not reuse Monster Hunter music, sound effects, voice recordings or extracted audio assets.

Potential audio includes village music, farm and forest ambience, creature sounds, UI interactions, farming and gathering effects, weather and monster warning cues.

## 15. User interface and controls

### Main UI

- Main menu.
- In-game HUD.
- Inventory.
- Farm management.
- Creature management.
- Research notebook.
- Quest/request list.
- Map.
- Dialogue interface.
- Shop and trading interface.
- Settings.
- Save and backup management.

### HUD

Display current time, day, settlement, currency, weather and important notifications. Avoid cluttering the gameplay view.

### Controls

Desktop: keyboard movement, mouse interaction and shortcuts for frequently used menus.

Mobile: touch movement controls, tap-to-interact, responsive menus and touch-friendly inventory and dialogue interfaces. The game should be playable on a mobile browser without a controller.

## 16. Technical direction

The proposed stack is Phaser 3, TypeScript, React UI, Vite, IndexedDB, optional Supabase and GitHub Pages.

The core game must run entirely in the browser. No backend server is required for ordinary gameplay. Content should be data-driven, simulation logic separated from rendering, and local saves usable without an internet connection after the game has loaded.

See `TECHNICAL_ARCHITECTURE.md` for proposed structure and constraints.

## 17. MVP scope

The first playable version focuses on one settlement and a small number of interconnected systems.

| Feature | MVP requirement |
|---|---|
| Settlement | One Kamura-inspired village |
| Farm | One playable farm map |
| Exploration | One small forest map |
| Crops | 8 crop types |
| Growth | 3 growth stages |
| Creatures | Gargwa, Kelbi, Mosswine and Poogie |
| Endemic life | 4 species/variants |
| Wild monsters | 2 encounter/event types |
| NPCs | 5 significant NPCs |
| Dialogue | Basic dialogue and requests |
| Economy | Basic selling and purchasing |
| Cooking | Basic recipes |
| Progression | Farm expansion |
| Time | Day/night cycle |
| Calendar | One initial season |
| Gameplay cycle | At least 7 in-game days of progression |
| Persistence | IndexedDB local saves |
| Backup | JSON export/import |
| Cloud | Optional Supabase backup |

### MVP acceptance criteria

1. Start a new game.
2. Move around farm and village.
3. Plant, water and harvest crops.
4. Crops grow correctly over time.
5. Acquire and care for the four initial creatures.
6. Creature products are generated according to verified definitions.
7. Explore the forest and gather resources.
8. Interact with NPCs and complete basic requests.
9. At least two monster-related events can occur.
10. Earn and spend currency.
11. Save, close and restore progress.
12. Export and import a save.
13. Run when hosted as a static website.
14. Require no backend for core gameplay.

### Explicitly out of scope for MVP

- Multiplayer.
- Combat-focused gameplay.
- Large-scale hunting quests.
- Multiple fully developed settlements.
- Romance and marriage.
- Complex breeding or genetics.
- Large-scale crafting trees.
- Advanced fishing mechanics.
- Real-time multiplayer trading.
- Mandatory cloud accounts.

## 18. Final design principles

1. Cozy first: relaxing and welcoming, not stressful.
2. Farming matters: it is central and rewarding.
3. Creatures are companions: not expendable resources.
4. Ecology matters: the environment responds to player actions.
5. Monsters are part of the world: memorable encounters without requiring the player to become a hunter.
6. Villages are distinct: each offers identity, progression and gameplay.
7. Local-first architecture: core gameplay does not depend on a paid backend or internet connection.
8. Data-driven content: crops, creatures, monsters, NPCs and locations use reusable definitions.
9. Original pixel art: follow `IP_COMPLIANCE.md` and `ART_BIBLE.md`.
10. Non-commercial fan project: no monetisation or misleading official branding.
11. Small, testable implementation steps.
12. Preserve player progress and avoid irreversible losses.

**MVP objective:** Deliver a complete, enjoyable seven-day farming and creature-care experience in one settlement. Add villages, creatures and complex systems only after this foundation is stable.
