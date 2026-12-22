/** Ready-made situations for trying things out: open the dev server with ?dev=<id>. */
import { newGame, type GameState } from '../app/gameStore';
import { HERB } from '../content/crops';
import { farmPlots } from '../content/farmArt';
import type { AreaId } from '../content/areas';

export interface Scenario {
  id: string;
  title: string;
  area: AreaId;
  monster?: 'tengguli' | 'nawabulan';
  /** Keep the serpent on land. */
  ashore?: boolean;
  state(): GameState;
}

/** Plenty of everything, to try actions without waiting. */
const stocked = (): GameState => ({
  ...newGame(),
  money: 500,
  fertiliser: 10,
  produce: 6,
  eggs: 6,
  fish: 6,
  honey: 6,
});

const ripe = (): GameState => ({
  ...stocked(),
  nestEggs: 6,
  plots: Object.fromEntries(
    farmPlots.map(({ id }, i) => [id, { stage: 1 + (i % HERB.stages), watered: false, progress: 0 }]),
  ),
});

const fullHives = (): GameState => ({
  ...stocked(),
  hives: newGame().hives.map((hive, i) => ({ ...hive, honey: i % 2 ? 2 : 1 })),
});

export const SCENARIOS: Scenario[] = [
  { id: 'pangolin', title: 'Tengguli in the honey grove', area: 'grove', monster: 'tengguli', state: fullHives },
  { id: 'serpent', title: 'Nawabulan in the lake, coming ashore now and then', area: 'stream', monster: 'nawabulan', state: stocked },
  { id: 'serpent-land', title: 'Nawabulan on land', area: 'stream', monster: 'nawabulan', ashore: true, state: stocked },
  { id: 'orders', title: 'Stock ready to deliver at the crate', area: 'farm', state: stocked },
  { id: 'harvest', title: 'Crops at every stage and eggs to collect', area: 'farm', state: ripe },
  { id: 'honey', title: 'Hives full of honey', area: 'grove', state: fullHives },
  { id: 'fishing', title: 'The fishing dock', area: 'stream', state: stocked },
  { id: 'fresh', title: 'A brand new game', area: 'farm', state: newGame },
];
