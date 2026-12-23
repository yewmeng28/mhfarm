/**
 * All the game's audio, synthesised in the browser: no sound files. Does nothing where Web Audio
 * is missing, and stays quiet until the player first touches the page, as browsers require.
 */
import type { SoundName } from './events';
import { MUSIC, type Tune } from './music';

export type SoundMode = 'all' | 'effects' | 'off';
export interface Ambience {
  music: keyof typeof MUSIC;
  rain: boolean;
}

const KEY = 'mhfarm.sound';
const NEXT: Record<SoundMode, SoundMode> = { all: 'effects', effects: 'off', off: 'all' };
const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Voice {
  wave?: OscillatorType;
  level?: number;
  attack?: number;
  /** Where the pitch ends up, in Hz. */
  to?: number;
  /** Seconds from now. */
  wait?: number;
  vibrato?: boolean;
}

function savedMode(): SoundMode {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'effects' || saved === 'off') return saved;
  } catch {
    // Storage can be blocked; sound is simply on.
  }
  return 'all';
}

export function createSound() {
  let context: AudioContext | null = null;
  let effects: GainNode;
  let music: GainNode;
  let weather: GainNode;
  let noise: AudioBuffer;
  let mode = savedMode();
  let ambience: Ambience = { music: 'fields', rain: false };
  /** When the next bar and the next note of the tune are due, in context time. */
  let playing: { tune: keyof typeof MUSIC; bar: number; barAt: number; note: number; noteAt: number } | null = null;
  const listeners = new Set<() => void>();

  const tone = (into: AudioNode, hz: number, seconds: number, voice: Voice = {}) => {
    const { wave = 'sine', level = 0.2, attack = 0.008, to, wait = 0, vibrato } = voice;
    const at = context!.currentTime + wait;
    const osc = context!.createOscillator();
    const gain = context!.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
    if (vibrato) {
      const wobble = context!.createOscillator();
      const depth = context!.createGain();
      wobble.frequency.value = 5;
      depth.gain.value = hz * 0.006;
      wobble.connect(depth).connect(osc.frequency);
      wobble.start(at);
      wobble.stop(at + seconds);
    }
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(into);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  };

  /** A burst of filtered noise: water, earth, breath. */
  const hiss = (into: AudioNode, hz: number, seconds: number, level: number, wait = 0, to?: number) => {
    const at = context!.currentTime + wait;
    const source = context!.createBufferSource();
    const filter = context!.createBiquadFilter();
    const gain = context!.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(hz, at);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(into);
    source.start(at, Math.random());
    source.stop(at + seconds + 0.02);
  };

  const run = (notes: number[], step: number, voice: Voice, length = 0.25) =>
    notes.forEach((note, i) => tone(effects, pitch(note), length, { ...voice, wait: i * step }));

  const SOUNDS: Record<SoundName, () => void> = {
    plant: () => { hiss(effects, 500, 0.12, 0.5); tone(effects, 180, 0.12, { to: 90, level: 0.25 }); },
    water: () => { for (let i = 0; i < 6; i++) hiss(effects, 1800 + Math.random() * 900, 0.09, 0.25, i * 0.045); },
    harvest: () => run([74, 78, 81], 0.06, { wave: 'triangle' }),
    pop: () => tone(effects, 420, 0.1, { to: 900, level: 0.3 }),
    cluck: () => [0, 0.11].forEach((wait) => tone(effects, 620, 0.08, { wave: 'square', to: 380, level: 0.08, wait })),
    moo: () => tone(effects, 150, 0.7, { wave: 'sawtooth', to: 110, level: 0.12, attack: 0.12, vibrato: true }),
    feed: () => [0, 0.08, 0.17].forEach((wait) => hiss(effects, 900, 0.07, 0.35, wait)),
    sweep: () => [0, 0.22].forEach((wait) => hiss(effects, 2500, 0.18, 0.25, wait, 800)),
    pick: () => { tone(effects, 2100, 0.12, { wave: 'triangle', to: 1700, level: 0.18 }); hiss(effects, 3500, 0.05, 0.4); },
    crumble: () => [0, 0.05, 0.12, 0.2].forEach((wait) => hiss(effects, 400 + Math.random() * 500, 0.14, 0.5, wait)),
    coin: () => run([83, 88], 0.08, { wave: 'square', level: 0.07 }, 0.22),
    buy: () => run([76, 71], 0.08, { wave: 'triangle', level: 0.16 }),
    cook: () => { hiss(effects, 3000, 0.6, 0.2, 0, 1200); run([69, 74, 78], 0.12, { wave: 'sine' }, 0.3); },
    fanfare: () => run([69, 74, 78, 81, 86], 0.13, { wave: 'triangle', level: 0.2 }, 0.5),
    morning: () => run([74, 78, 81, 86], 0.22, { wave: 'sine', level: 0.16 }, 0.9),
    cast: () => hiss(effects, 700, 0.4, 0.3, 0.3, 3500),
    splash: () => { hiss(effects, 1200, 0.25, 0.45, 0, 500); tone(effects, 500, 0.12, { to: 200, level: 0.15 }); },
    bite: () => run([86, 86], 0.12, { wave: 'square', level: 0.08 }, 0.09),
    catch: () => { hiss(effects, 1500, 0.3, 0.35); run([74, 81, 86], 0.09, { wave: 'triangle' }, 0.3); },
    miss: () => run([66, 62], 0.14, { wave: 'triangle', level: 0.14 }),
    door: () => { hiss(effects, 250, 0.2, 0.5); tone(effects, 130, 0.16, { level: 0.2 }); },
    talk: () => run([72, 76], 0.07, { wave: 'triangle', level: 0.1 }, 0.1),
  };

  /** Queues the music a little ahead of time. */
  const schedule = () => {
    if (!context || mode !== 'all' || context.state !== 'running') return;
    const now = context.currentTime;
    if (playing?.tune !== ambience.music) playing = { tune: ambience.music, bar: 0, barAt: now + 0.2, note: 0, noteAt: now + 0.2 };
    const tune: Tune = MUSIC[playing.tune];
    // A tab left in the background resumes from now rather than catching up.
    if (playing.barAt < now - 1) playing = { ...playing, barAt: now + 0.1, noteAt: now + 0.1, bar: 0, note: 0 };

    while (playing.barAt < now + 1) {
      const chord = tune.chords[playing.bar % tune.chords.length]!;
      const wait = playing.barAt - now;
      // A soft drone under the bar, and the strings plucked one a beat.
      tone(music, pitch(chord[0]! - 12), tune.beat * tune.beats, { level: 0.09, attack: 0.3, wait });
      for (let beat = 0; beat < tune.beats; beat++) {
        const note = chord[1 + (beat % (chord.length - 1))]!;
        tone(music, pitch(note), 1.3, { wave: 'triangle', level: 0.11, wait: wait + beat * tune.beat });
      }
      playing.bar++;
      playing.barAt += tune.beat * tune.beats;
    }
    while (playing.noteAt < now + 1) {
      const [note, beats] = tune.melody[playing.note % tune.melody.length]!;
      const seconds = beats * tune.beat;
      const wait = playing.noteAt - now;
      if (note) {
        tone(music, pitch(note), seconds * 1.05, { level: 0.13, attack: 0.09, wait, vibrato: true });
        // the breath at the start of each note
        hiss(music, pitch(note) * 2, 0.12, 0.05, Math.max(0, wait));
      }
      playing.note++;
      playing.noteAt += seconds;
    }
  };

  const apply = () => {
    if (!context) return;
    const now = context.currentTime;
    effects.gain.setTargetAtTime(mode === 'off' ? 0 : 0.7, now, 0.05);
    music.gain.setTargetAtTime(mode === 'all' ? 0.55 : 0, now, 0.3);
    weather.gain.setTargetAtTime(mode !== 'off' && ambience.rain ? 0.09 : 0, now, 0.6);
  };

  /** Browsers only let sound start from a tap or a key press. */
  const unlock = () => {
    const Context = typeof window === 'undefined' ? undefined : window.AudioContext;
    if (!Context) return;
    if (!context) {
      context = new Context();
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const bus = () => {
        const gain = context!.createGain();
        gain.gain.value = 0;
        gain.connect(context!.destination);
        return gain;
      };
      [effects, music, weather] = [bus(), bus(), bus()];
      // Rain: noise, round and round.
      const rain = context.createBufferSource();
      const soften = context.createBiquadFilter();
      soften.type = 'lowpass';
      soften.frequency.value = 2400;
      rain.buffer = noise;
      rain.loop = true;
      rain.connect(soften).connect(weather);
      rain.start();
      window.setInterval(schedule, 200);
      // Nothing should play on while the game is put away.
      document.addEventListener('visibilitychange', () => void (document.hidden ? context!.suspend() : context!.resume()));
    }
    if (context.state === 'suspended') void context.resume();
    apply();
  };

  return {
    unlock,
    mode: (): SoundMode => mode,
    /** Everything, effects only, then silence. */
    cycle(): void {
      mode = NEXT[mode];
      try {
        localStorage.setItem(KEY, mode);
      } catch {
        // Not remembered, which is harmless.
      }
      unlock();
      apply();
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    play(name: SoundName): void {
      if (context && mode !== 'off' && context.state === 'running') SOUNDS[name]();
    },
    setAmbience(next: Ambience): void {
      if (next.music === ambience.music && next.rain === ambience.rain) return;
      ambience = next;
      apply();
    },
  };
}

export const sound = createSound();
