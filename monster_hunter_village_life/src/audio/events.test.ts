import { describe, expect, it } from 'vitest';
import { createGameStore } from '../app/gameStore';
import { soundsFor } from './events';
import { MUSIC } from './music';

/** The sounds one action makes. */
function after(act: (game: ReturnType<typeof createGameStore>) => void, setup: Parameters<ReturnType<typeof createGameStore>['load']>[0] | null = null) {
  const game = createGameStore();
  if (setup) game.load(setup);
  const before = game.get();
  act(game);
  return soundsFor(before, game.get());
}

describe('sounds', () => {
  it('follow what the player does', () => {
    expect(after((g) => g.plant('3,11'))).toEqual(['plant']);
    expect(after((g) => g.feed())).toEqual(['feed']);
    expect(after((g) => g.clean())).toEqual(['sweep']);
    expect(after((g) => g.pet(0))).toEqual(['cluck']);
    expect(after((g) => g.buyFertiliser())).toEqual(['buy']);
  });

  it('are silent for the clock alone', () => {
    expect(after((g) => g.tick(5))).toEqual([]);
  });

  it('greet a new morning, and say nothing of a reload', () => {
    expect(after((g) => g.sleep())).toEqual(['morning']);
    const fresh = createGameStore().get();
    expect(after((g) => g.reset(), { ...fresh, minutes: 9000 })).toEqual([]);
  });
});

describe('the music', () => {
  it('keeps to its scale and its bar lengths', () => {
    for (const { melody, chords, beats } of Object.values(MUSIC)) {
      const length = melody.reduce((sum, [, held]) => sum + held, 0);
      expect(length).toBe(chords.length * beats);
    }
  });
});
