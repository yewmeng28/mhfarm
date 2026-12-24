/** The creatures drawn by Beast: how each moves, and when it is about. */
import type { GameState } from '../../app/gameStore';
import { LOMBORONG } from '../../content/lomborong';
import { TENGGULI } from '../../content/tengguli';
import { TINGULIR } from '../../content/tingulir';
import { dayOf, lomborongAbout, tengguliAbout, tingulirAbout } from '../../sim/daily';
import type { Rect } from '../../sim/movement';
import { isVisitingHour } from '../../sim/visitor';

export interface BeastKind {
  name: string;
  texture: string;
  area: Rect;
  speed: number;
  helperSpeed: number;
  notice: number;
  idle: number[];
  blink: number;
  walk: number[];
  alert: number[];
  /** Frames at its work; without them it simply stands there. */
  work?: number[];
  about: (state: GameState) => boolean;
  calmed: (state: GameState) => boolean;
  helps: (state: GameState) => boolean;
}

export const TENGGULI_KIND: BeastKind = {
  name: 'Tengguli',
  texture: 'tengguli',
  ...TENGGULI,
  // A friend calls by daylight; wild, it is about all hours of its days.
  about: ({ minutes, tengguliCalmed }) => tengguliAbout(dayOf(minutes)) && (!tengguliCalmed || isVisitingHour(minutes)),
  calmed: (state) => state.tengguliCalmed,
  helps: (state) => state.tengguliHelps,
};

export const TINGULIR_KIND: BeastKind = {
  name: 'Tingulir',
  texture: 'tingulir',
  ...TINGULIR,
  about: ({ minutes }) => tingulirAbout(dayOf(minutes)),
  calmed: (state) => state.tingulirCalmed,
  helps: (state) => state.tingulirHelps,
};

export const LOMBORONG_KIND: BeastKind = {
  name: 'Lomborong',
  texture: 'lomborong',
  ...LOMBORONG,
  about: ({ minutes }) => lomborongAbout(dayOf(minutes)),
  calmed: (state) => state.lomborongCalmed,
  helps: (state) => state.lomborongHelps,
};
