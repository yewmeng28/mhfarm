/** The village's festivals, held on the board once its projects are done. */
import type { Item } from '../sim/orders';

export const FESTIVAL_IDS = ['supper', 'honey', 'lantern'] as const;
export type FestivalId = (typeof FESTIVAL_IDS)[number];

export interface Festival {
  name: string;
  story: string;
  /** What it asks for, of those the player can make. */
  goods: Item[];
  /** What is won for the home. */
  keepsake: string;
}

/** Held in this order, round and round. */
export const FESTIVALS: Record<FestivalId, Festival> = {
  supper: {
    name: 'Harvest Supper',
    story: 'Long tables in the lane, and everyone eats. The cooks want plenty of everything from the fields and pens.',
    goods: ['herb', 'clearleaf', 'emberleaf', 'egg', 'milk', 'custard'],
    keepsake: 'Straw wreath',
  },
  honey: {
    name: 'Honey Fair',
    story: 'Sweet stalls from one end of the village to the other. Bring honey, and what goes well with it.',
    goods: ['wild', 'jasmine', 'hibiscus', 'torch', 'honeycake', 'egg'],
    keepsake: 'Painted honey jar',
  },
  lantern: {
    name: 'Lantern Night',
    story: 'Lights on every eave and on the water. The village needs food for the watchers and metal for the lamps.',
    goods: ['fish', 'custard', 'honeycake', 'bluemilk', 'sambal', 'tin', 'silver', 'sapphire'],
    keepsake: 'Paper lanterns',
  },
};

/** Scores, worked out as what an order would pay, at which each reward is won. */
export const TIERS = { bronze: 1500, silver: 4000, gold: 8000 };
/** No one kind of good counts for more than this: a third of gold, so it takes at least three. */
export const KIND_CAP = 2700;
/** Days from the last village project to the first notice, then between notices. */
export const FIRST_NOTICE = 2;
export const CYCLE_DAYS = 10;
export const NOTICE_DAYS = 2;
export const OPEN_DAYS = 3;
