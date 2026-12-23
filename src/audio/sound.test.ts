// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameStore } from '../app/gameStore';
import { soundsFor, type SoundName } from './events';
import { createSound } from './sound';

/** Stands in for Web Audio, and refuses what a browser would refuse. */
class FakeContext {
  static made: FakeContext;
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  destination = {};
  started = 0;
  constructor() {
    FakeContext.made = this;
  }
  private param() {
    const check = (value: number, at: number) => {
      if (!Number.isFinite(value) || !Number.isFinite(at) || at < 0) throw new RangeError(`bad value ${value} at ${at}`);
    };
    return {
      value: 0,
      setValueAtTime: check,
      setTargetAtTime: check,
      exponentialRampToValueAtTime: (value: number, at: number) => {
        check(value, at);
        if (value <= 0) throw new RangeError('an exponential ramp cannot reach zero');
      },
    };
  }
  private node(extra: object = {}) {
    return { connect: (to: unknown) => to, start: () => void this.started++, stop: () => {}, ...extra };
  }
  createGain() {
    return this.node({ gain: this.param() });
  }
  createOscillator() {
    return this.node({ frequency: this.param(), type: 'sine' });
  }
  createBiquadFilter() {
    return this.node({ frequency: this.param(), type: 'lowpass' });
  }
  createBufferSource() {
    return this.node({ buffer: null, loop: false });
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  resume() {
    return Promise.resolve();
  }
  suspend() {
    return Promise.resolve();
  }
}

const NAMES: SoundName[] = [
  'plant', 'water', 'harvest', 'pop', 'cluck', 'moo', 'feed', 'sweep', 'pick', 'crumble', 'coin', 'buy',
  'cook', 'fanfare', 'morning', 'cast', 'splash', 'bite', 'catch', 'miss', 'door', 'talk',
];

beforeEach(() => {
  // Node's own localStorage needs a file to work, so the test brings one of its own.
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the sound engine', () => {
  it('is silent until the player touches the page', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sound = createSound();
    FakeContext.made = undefined as never;
    sound.play('coin');
    expect(FakeContext.made).toBeUndefined();
  });

  it('can make every effect', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sound = createSound();
    sound.unlock();
    for (const name of NAMES) {
      const before = FakeContext.made.started;
      sound.play(name);
      expect(FakeContext.made.started, name).toBeGreaterThan(before);
    }
  });

  it('keeps both tunes going, bar after bar', () => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeContext);
    const sound = createSound();
    sound.unlock();
    for (const music of ['fields', 'home'] as const) {
      sound.setAmbience({ music, rain: true });
      const before = FakeContext.made.started;
      for (let i = 0; i < 200; i++) {
        FakeContext.made.currentTime += 0.2;
        vi.advanceTimersByTime(200);
      }
      expect(FakeContext.made.started - before).toBeGreaterThan(50);
    }
  });

  it('cycles to effects only, then off, and remembers', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sound = createSound();
    sound.cycle();
    expect(sound.mode()).toBe('effects');
    sound.cycle();
    expect(sound.mode()).toBe('off');
    expect(createSound().mode()).toBe('off');
    const before = FakeContext.made.started;
    sound.play('coin');
    expect(FakeContext.made.started).toBe(before);
  });

  it('covers every change the game can report', () => {
    const game = createGameStore();
    const before = game.get();
    game.sleep();
    expect(soundsFor(before, game.get()).every((name) => NAMES.includes(name))).toBe(true);
  });
});
