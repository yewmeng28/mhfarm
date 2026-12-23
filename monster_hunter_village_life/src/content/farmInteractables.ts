import type { Interactable } from '../sim/interaction';
import type { Rect } from '../sim/movement';
import { farmMap, TILE } from './farmArt';

const REACH = 8;

/** Where an object's sprite is anchored (bottom centre), in map pixels. */
function anchor(key: string) {
  const object = farmMap.objects.find((o) => o.key === key);
  if (!object) throw new Error(`No "${key}" on the farm map`);
  return { x: object.x * TILE, y: object.y * TILE };
}

/** A strip in front of a door. */
function doorstep(key: string): Rect {
  const { x, y } = anchor(key);
  return { x: x - 10, y, width: 20, height: 10 };
}

/** Anywhere around a footprint of the given size. */
function around(key: string, width: number, height: number): Rect {
  const { x, y } = anchor(key);
  return { x: x - width / 2 - REACH, y: y - height - REACH, width: width + REACH * 2, height: height + REACH * 2 };
}

export const farmInteractables: Interactable[] = [
  // What these three offer depends on the game state: see app/prompts.ts.
  { id: 'feeder', label: 'Feeder', message: '', zones: [around('feeder', 20, 8)] },
  { id: 'compost', label: 'Compost bin', message: '', zones: [around('compost', 16, 8)] },
  { id: 'board', label: 'Village board', message: '', zones: [around('board', 26, 6)] },
  { id: 'crate', label: 'Order crate', message: '', zones: [around('crate', 16, 10)] },
  {
    id: 'cat',
    label: 'Pet the cat',
    message: 'The cat purrs without opening its eyes.',
    zones: [{ x: 122, y: 99, width: 18, height: 10 }],
  },
  {
    id: 'farmhouse',
    label: 'Sleep until morning',
    message: 'Your new home.',
    zones: [doorstep('farmhouse')],
  },
  {
    id: 'shed',
    label: 'Look in the shed',
    message: 'An empty storage shed, ready for tools and harvests.',
    zones: [doorstep('shed')],
  },
  {
    id: 'well',
    label: 'Look into the well',
    message: 'Clear, cold water. Good water for the herb patch.',
    zones: [around('well', 28, 14)],
  },
  {
    id: 'pond',
    label: 'Look at the pond',
    message: 'Lily pads drift on the still water.',
    zones: [around('pond', 92, 58)],
  },
];
