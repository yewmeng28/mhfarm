import { FERTILISER_PRICE, GOLDENFISH_PRICE, HIVE_COUNT, HEN_NAMES, START_FERTILISER, START_HAPPINESS, START_MONEY } from '../content/balance';
import { HERB, STARTING_SEEDS } from '../content/crops';
import { GAME_MINUTES_PER_SECOND, morningsBetween, nextMorning, START_MINUTES } from '../sim/clock';
import * as apiary from '../sim/apiary';
import * as farming from '../sim/farming';
import type { Fish } from '../sim/fishing';
import * as husbandry from '../sim/husbandry';
import * as orders from '../sim/orders';

export interface GameState extends farming.FarmState, husbandry.CoopState, orders.Business, apiary.Apiary {
  minutes: number;
}

export const newGame = (): GameState =>
  orders.fillOrders<GameState>(
    {
      minutes: START_MINUTES,
      plots: {},
      seeds: STARTING_SEEDS,
      produce: 0,
      fertiliser: START_FERTILISER,
      hens: HEN_NAMES.map((name) => ({ name, happiness: START_HAPPINESS, petted: false })),
      fedToday: false,
      penDirty: true,
      nestEggs: 0,
      eggs: 0,
      fish: 0,
      honey: 0,
      hives: Array.from({ length: HIVE_COUNT }, () => apiary.emptyHive),
      money: START_MONEY,
      orders: [],
      orderCount: 0,
      trust: 0,
    },
    START_MINUTES,
  );

/**
 * Moves the clock on. `away` is time with the game closed: crops still grow, but
 * deadlines wait and the hens do not suffer.
 */
function pass(state: GameState, minutes: number, away: boolean): GameState {
  const now = state.minutes + minutes;
  let next: GameState = { ...state, ...farming.grow(state, minutes, HERB), minutes: now };
  if (away) next = { ...next, orders: next.orders.map((order) => ({ ...order, dueAt: order.dueAt + minutes })) };
  next = orders.expire(apiary.growHives(next, minutes), now);
  const mornings = morningsBetween(state.minutes, now);
  for (let i = 0; i < mornings; i++) next = husbandry.newDay(next, away);
  return next;
}

/** The game's authoritative state. The rules live in src/sim. */
export function createGameStore() {
  let state = newGame();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const update = (next: GameState) => {
    if (next === state) return;
    state = next;
    notify();
  };
  const act = (rule: (current: GameState) => GameState) => () => update(rule(state));
  const onPlot = (rule: (current: GameState, plot: string) => farming.FarmState) => (plot: string) =>
    act((current) => {
      const next = rule(current, plot);
      return next === current ? current : { ...current, ...next };
    })();

  return {
    get: (): GameState => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    tick(seconds: number): void {
      const before = state;
      state = pass(state, seconds * GAME_MINUTES_PER_SECOND, false);
      // Called every frame, but the HUD only shows whole minutes.
      if (Math.floor(state.minutes) !== Math.floor(before.minutes) || state.trust !== before.trust) notify();
    },
    advance(minutes: number): void {
      if (minutes > 0) update(pass(state, minutes, true));
    },
    sleep: act((s) => pass(s, nextMorning(s.minutes) - s.minutes, false)),
    // Older saves may have free places for orders.
    load: (saved: GameState) => update(orders.fillOrders({ ...saved }, saved.minutes)),
    reset: () => update(newGame()),
    plant: onPlot((s, plot) => farming.plant(s, plot)),
    water: onPlot((s, plot) => farming.water(s, plot, HERB)),
    fertilise: onPlot((s, plot) => farming.fertilise(s, plot, HERB)),
    harvest: onPlot((s, plot) => farming.harvest(s, plot, HERB)),
    pet: (index: number) => act((s) => husbandry.pet(s, index))(),
    feed: act(husbandry.feed),
    clean: act(husbandry.clean),
    collectEgg: act(husbandry.collectEgg),
    collectHoney: (index: number) => act((s) => apiary.collectHoney(s, index))(),
    plantFlowers: (index: number) => act((s) => apiary.plantFlowers(s, index))(),
    catchFish: (fish: Fish) =>
      act((s) => (fish === 'Goldenfish' ? { ...s, money: s.money + GOLDENFISH_PRICE } : { ...s, fish: s.fish + 1 }))(),
    deliver: (index: number) => act((s) => orders.deliver(s, index, s.minutes))(),
    buyFertiliser: act((s) =>
      s.money < FERTILISER_PRICE ? s : { ...s, money: s.money - FERTILISER_PRICE, fertiliser: s.fertiliser + 1 },
    ),
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
