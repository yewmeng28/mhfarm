/** The fish of the lake. The order here is the frame order of fish.png. */
export const FISH_IDS = ['Snakehead', 'Catfish', 'Giant Gourami', 'Marble Goby', 'Golden Carp'] as const;
export type Fish = (typeof FISH_IDS)[number];

/** Kept in the basket for orders. The rest are sold as trophies the moment they are landed. */
export const COMMON_FISH = ['Snakehead', 'Catfish'] as const;
export type CommonFish = (typeof COMMON_FISH)[number];

export const RARE_FISH = ['Giant Gourami', 'Marble Goby', 'Golden Carp'] as const;

export const FISH: Record<Fish, { size: [min: number, max: number]; about: string }> = {
  Snakehead: { size: [25, 60], about: 'Lurks in the weeds by the pier.' },
  Catfish: { size: [20, 55], about: 'Feels its way along the mud.' },
  'Giant Gourami': { size: [35, 70], about: 'Deeper water: lengthen the pier once.' },
  'Marble Goby': { size: [30, 65], about: 'Deepest water: lengthen the pier twice.' },
  'Golden Carp': { size: [40, 90], about: 'Rare anywhere. Glow bait draws it.' },
};

export interface FishRecord {
  caught: number;
  /** Longest so far, in centimetres. */
  best: number;
  /** The day the first one was landed. */
  day: number;
}

export type FishLog = Readonly<Partial<Record<Fish, FishRecord>>>;
export type Creel = Readonly<Record<CommonFish, number>>;

export const emptyCreel = (): Creel => ({ Snakehead: 0, Catfish: 0 });
