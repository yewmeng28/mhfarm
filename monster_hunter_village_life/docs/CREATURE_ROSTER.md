# Creature and Wildlife Roster

**Status:** Initial candidate roster. Species details must be cross-checked before production artwork or species-specific behaviour is approved.

The concept sheets generated during brainstorming are visual inspiration only. They are not authoritative anatomical references.

## 1. Domesticatable farm creatures

| Species | Intended gameplay role | Visual characteristics to verify |
|---|---|---|
| Gargwa | Eggs, feathers and farm companion | Bird-like body, distinctive beak, head shape and plumage |
| Kelbi | Shed horns and companionship | Small deer-like body, antlers and characteristic proportions |
| Mosswine | Mushroom-related gathering | Stocky pig-like body, snout and moss-covered back |
| Poogie | Companion and buried-item discovery | Small, round pig; recognisable appearance |
| Popo | Cold-region herd animal and possible livestock role | Large, shaggy mammoth-like herbivore, curved tusks, four stout legs; **no trunk** |

MVP priority: Gargwa, Kelbi, Mosswine and Poogie. Popo may be added after its care loop and role are designed.

## 2. Passive wild herbivores

| Species | Ecological role | Visual characteristics to verify |
|---|---|---|
| Aptonoth | Common grazing herbivore | Large, long-necked dinosaur-like quadruped |
| Apceros | Armoured grazing herbivore | Stocky quadruped with protective plating |
| Popo | Cold-region herd animal | Shaggy mammoth-like quadruped with tusks and no trunk |
| Kelbi | Small woodland herbivore | Deer-like body and antlers |

Not all passive wildlife should be domesticatable. Herds can populate exploration maps and contribute to research.

## 3. Territorial wildlife and small predators

| Species | Intended role | Visual characteristics to verify |
|---|---|---|
| Bullfango | Aggressive territorial wildlife | Muscular wild boar, prominent snout and tusks |
| Ioprey | Small pack predator | Red, bipedal Bird Wyvern with long tail |
| Velociprey | Agile small pack predator | Bipedal Bird Wyvern |
| Genprey | Small pack predator | Bird Wyvern with characteristic yellow/dark markings |
| Giaprey | Cold-region pack predator | Bird Wyvern with characteristic pale or blue-white colouring |
| Wulg | Cold-region wildlife | Small Fanged Beast, low-slung body and fur |

Possible behaviour:
- Bullfango may charge at the player or disturb farm boundaries.
- Small Bird Wyverns may patrol in groups.
- Predators may hunt smaller wildlife.
- Wildlife may retreat when threatened.
- Encounters should be avoidable where practical.

These creatures are not automatically livestock. Any future domestication feature requires a separate design decision.

## 4. Endemic life

Initial candidates:

- Vigorwasp.
- Thunderbug.
- Butterfly variants.
- Beetle variants.

Verify exact species names, appearance and behaviour before creating production assets.

## 5. Large monster candidates

- Arzuros.
- Pukei-Pukei.
- Tobi-Kadachi.
- Rathian.
- Rathalos.
- Azure Rathalos.
- Diablos.
- Bazelgeuse.
- Great Jagras.
- Anjanath.
- Mizutsune.
- Teostra.
- Kushala Daora.
- Valstrax.

Large monsters are wild visitors or territorial threats, not ordinary livestock.

## 6. Anatomy requirements

The limb configurations below are project art requirements. Verify the species against reliable references before final approval.

| Species | Required anatomy |
|---|---|
| Rathian | Two hind legs and two wings; no extra walking forelimbs |
| Rathalos | Two hind legs and two wings; no extra walking forelimbs |
| Azure Rathalos | Same basic arrangement as Rathalos |
| Diablos | Two hind legs and two wings; distinctive horns and heavily built body |
| Bazelgeuse | Two hind legs and two wings; broad body and explosive scales |
| Pukei-Pukei | Two hind legs and two wings; characteristic head, tongue and tail |
| Tobi-Kadachi | Quadrupedal Fanged Wyvern; two forelegs and two hind legs, no separate wings; fur and large tail |
| Anjanath | Bipedal locomotion; two powerful hind legs and small forelimbs; wing-like membranes that unfold when provoked, not used for flight |
| Great Jagras | Four-legged quadrupedal Fanged Wyvern; no wings |
| Teostra | Four walking legs and two wings |
| Kushala Daora | Four walking legs and two wings |
| Valstrax | Four walking legs and two wings, with distinctive jet-like wing structures |
| Popo | Four stout legs, shaggy mammoth-like body and tusks; **no trunk** |

### Terminology

Do not force every species into a generic anatomical category.

- Two hind legs plus two wings: common flying-wyvern arrangement; wings function as forelimbs.
- Four walking legs plus two wings: six-limbed dragon arrangement.
- Two hind legs plus two small forelimbs and no flight wings: bipedal creature such as Anjanath.
- Four walking legs and no wings: quadrupedal creature such as Great Jagras or Tobi-Kadachi.

### Research notes (2026-12-22)

These are partial checks against a third-party game database. They do not replace the species record in section 7 or approve any artwork.

- **Tobi-Kadachi:** the [Rise entry](https://mhrise.kiranico.com/data/monsters/1770194663) calls it a fanged wyvern, lists forelegs and hind legs and no wing part, and describes static-charged fur. Still to verify: the shape of its gliding membranes.
- **Anjanath:** the [Rise](https://mhrise.kiranico.com/data/monsters/1743214542) and [World](https://mhworld.kiranico.com/en/monsters/ZqptN/anjanath) entries list wing parts. Still to verify, as none of this is stated on those pages: that they are not used for flight, how and when they unfold, and the forelimb size.

## 7. Mandatory species research workflow for Claude Code

Before finalising any species artwork, animation or species-specific behaviour:

1. Verify the official species name and classification.
2. Research actual body shape, anatomy, limb count and locomotion.
3. Check characteristic colours, markings and distinguishing features.
4. Check head shape, horns, tusks, beak, tail, wings, scales, fur or armour.
5. Check posture and proportions.
6. Check relevant differences between juvenile, adult, subspecies or variant designs.
7. Compare multiple reliable references.
8. Document findings before generating production sprites.

Prioritise official Monster Hunter descriptions and reference materials. Reputable Monster Hunter reference databases may be used to supplement them.

Use research to understand the design. Do not download, extract, trace, pixelate or use official artwork as an image-generation input.

### Required reference record

Create one record per species with:

```typescript
interface SpeciesReference {
  id: string;
  name: string;
  classification: string;
  locomotion: string;
  limbConfiguration: {
    hindLegs: number;
    forelimbs: number;
    wings: number;
    walkingLegs: number;
  };
  bodyShape: string;
  headFeatures: string[];
  distinguishingFeatures: string[];
  primaryColours: string[];
  behaviour: string[];
  researchSources: string[];
  artworkApproved: boolean;
}
```

Populate fields with researched, species-specific values. Do not blindly reuse a generic limb configuration. If a characteristic cannot be confidently verified, flag the uncertainty rather than inventing a detail.

### Artwork review gate

Do not mark production sprites complete until:
- Anatomy has been checked.
- Silhouette is recognisable.
- Defining features are present.
- Animation is anatomically consistent.
- Original-asset and IP-compliance requirements are met.

## 8. Gameplay groupings

For gameplay implementation, organise wildlife into:

1. Domesticatable farm creatures: Gargwa, Kelbi, Mosswine, Poogie and eventually Popo.
2. Passive wild herbivores: Aptonoth and Apceros.
3. Territorial wildlife: Bullfango.
4. Small predators: Ioprey, Velociprey, Genprey and Giaprey.
5. Other small wildlife: Wulg and endemic life.
6. Large monsters: Arzuros, Rathian, Rathalos and other approved candidates.

These are gameplay groupings, not replacements for official Monster Hunter classifications.
