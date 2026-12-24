/** The people who send orders. `look` is their row in villagers.png. */
export interface Villager {
  name: string;
  look: number;
  /** Said while the order is still to be filled. */
  asks: (goods: string, due: string) => string;
  /** Said when the player has what they want. */
  ready: string;
  thanks: string;
  /** Said in passing, with nothing to ask for. */
  greets: string;
}

/** Keyed by the client's name on an order. */
export const VILLAGERS: Record<string, Villager> = {
  'the village cook': {
    name: 'Som the cook',
    look: 0,
    asks: (goods, due) => `My pot is waiting on ${goods}. Could you manage it by ${due}?`,
    ready: 'That smells right. Shall I take it now?',
    thanks: 'Supper is saved. You must come and try it.',
    greets: 'Smell that? Something is always on the boil.',
  },
  'the innkeeper': {
    name: 'Din the innkeeper',
    look: 1,
    asks: (goods, due) => `Guests are on the way, and my larder wants ${goods} by ${due}.`,
    ready: 'You have it already? My guests thank you.',
    thanks: 'A full larder makes a happy inn.',
    greets: 'Every room is taken, and every guest hungry.',
  },
  'the healer': {
    name: 'Ayu the healer',
    look: 2,
    asks: (goods, due) => `I need ${goods} for my remedies by ${due}.`,
    ready: 'Just what I need. May I?',
    thanks: 'Someone will sleep easier tonight.',
    greets: 'Drink plenty, and rest when the rain comes.',
  },
  'the sweet seller': {
    name: 'Mei the sweet seller',
    look: 3,
    asks: (goods, due) => `The children keep asking for sweets. Can you bring ${goods} by ${due}?`,
    ready: 'Oh! You have brought it.',
    thanks: 'The first batch is yours to taste.',
    greets: 'I have sweets cooling. No peeking.',
  },
  'the smith': {
    name: 'Raju the smith',
    look: 4,
    asks: (goods, due) => `My forge wants ${goods} by ${due}.`,
    ready: 'Good. Hand it here.',
    thanks: 'That will make a fine blade. Or a fine ladle.',
    greets: 'The forge is hot. Mind your sleeves.',
  },
  'the jeweller': {
    name: 'Tan the jeweller',
    look: 5,
    asks: (goods, due) => `A customer wants something special: ${goods}, by ${due}.`,
    ready: 'May I see? Yes, that will do nicely.',
    thanks: 'It will shine. Thank you.',
    greets: 'There are pretty stones under that western hill.',
  },
};
