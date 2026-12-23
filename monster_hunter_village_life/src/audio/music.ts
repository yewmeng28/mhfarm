/**
 * The background music: original pieces written for this game, in a calm mountain-village mood.
 * A breathy flute sings over plucked strings in three time. Notes are MIDI numbers; 0 is a rest.
 */
export interface Tune {
  /** Seconds a beat lasts. */
  beat: number;
  /** Beats to a bar. */
  beats: number;
  /** One chord a bar, plucked from the bottom up. */
  chords: number[][];
  /** [note, beats held]. */
  melody: [note: number, beats: number][];
}

// D major pentatonic throughout: D E F# A B.
const D = [50, 57, 62, 66];
const Bm = [47, 54, 59, 62];
const G = [43, 50, 55, 59];
const A = [45, 52, 57, 64];
const Em = [52, 59, 64, 67];

export const MUSIC: Record<'home' | 'fields', Tune> = {
  /** Slow, for the house and the evening. */
  home: {
    beat: 0.68,
    beats: 3,
    chords: [D, Bm, G, A, D, G, A, D],
    melody: [
      [74, 2], [76, 1], [78, 2], [76, 1], [74, 1], [71, 2], [69, 3],
      [74, 1], [76, 1], [78, 1], [81, 2], [78, 1], [76, 2], [71, 1], [74, 3],
    ],
  },
  /** A little brighter, for working outdoors. */
  fields: {
    beat: 0.5,
    beats: 3,
    chords: [D, D, Bm, Bm, G, G, A, A, D, Bm, Em, A, G, A, D, D],
    melody: [
      [69, 1], [74, 1], [76, 1], [78, 3], [81, 2], [78, 1], [76, 3],
      [74, 1], [71, 1], [74, 1], [76, 2], [74, 1], [71, 3], [0, 3],
      [78, 2], [81, 1], [83, 2], [81, 1], [78, 1], [76, 1], [74, 1], [76, 3],
      [71, 2], [74, 1], [76, 2], [69, 1], [74, 3], [0, 3],
    ],
  },
};
