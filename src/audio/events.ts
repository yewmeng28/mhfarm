/** Which sounds a change to the game should make. No audio or Phaser imports. */
import type { GameState } from '../app/gameStore';
import { dayOf } from '../sim/daily';

export type SoundName =
  | 'plant' | 'water' | 'harvest' | 'pop' | 'cluck' | 'moo' | 'feed' | 'sweep'
  | 'pick' | 'crumble' | 'coin' | 'buy' | 'cook' | 'fanfare' | 'morning'
  | 'cast' | 'splash' | 'bite' | 'catch' | 'miss' | 'door' | 'talk';

const total = (counts: Readonly<Record<string, number>>) => Object.values(counts).reduce((sum, n) => sum + n, 0);

export function soundsFor(before: GameState, after: GameState): SoundName[] {
  const passed = after.minutes - before.minutes;
  // A night, a load or a new game changes too much at once to narrate.
  if (passed < 0 || passed > 60) return dayOf(after.minutes) > dayOf(before.minutes) && passed > 0 ? ['morning'] : [];

  const sounds = new Set<SoundName>();
  const beds = Object.keys(after.plots).length - Object.keys(before.plots).length;
  if (beds > 0) sounds.add('plant');
  if (beds < 0) sounds.add('harvest');
  // Only the player's own watering can is heard; rain and helpers are silent.
  if (after.bedsByHand > before.bedsByHand) sounds.add('water');

  if (after.hens.some((hen, i) => hen.petted && before.hens[i] && !before.hens[i].petted)) sounds.add('cluck');
  if (after.mossoas.some((m, i) => m.brushed && before.mossoas[i] && !before.mossoas[i].brushed)) sounds.add('moo');
  if (after.milkByHand > before.milkByHand) sounds.add('moo');
  if ((after.fedToday && !before.fedToday) || after.mossoas.some((m, i) => m.fed && before.mossoas[i] && !before.mossoas[i].fed)) sounds.add('feed');
  if (before.penDirty && !after.penDirty) sounds.add('sweep');
  if (after.nestEggs < before.nestEggs || after.honeyByHand > before.honeyByHand) sounds.add('pop');

  if (after.rocks.some((rock, i) => rock.hits > (before.rocks[i]?.hits ?? 0))) sounds.add('pick');
  if (after.oreByHand > before.oreByHand) sounds.add('crumble');

  if (total(after.dishes) > total(before.dishes)) sounds.add('cook');
  if (after.money > before.money) sounds.add('coin');
  else if (after.money < before.money) sounds.add('buy');
  // A project finished, or a creature won over.
  const won = (['tengguliCalmed', 'tengguliHelps', 'nawabulanCalmed', 'nawabulanHelps', 'tingulirCalmed', 'tingulirHelps', 'lomborongCalmed', 'lomborongHelps'] as const).some((key) => after[key] && !before[key]);
  const kept = total(after.keepsakes as Record<string, number>) > total(before.keepsakes as Record<string, number>);
  if (after.chapter > before.chapter || won || kept) sounds.add('fanfare');
  return [...sounds];
}
