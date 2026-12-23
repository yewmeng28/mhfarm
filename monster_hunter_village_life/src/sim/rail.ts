/** The ore cart that trundles between the mine's tunnel and the buffer. No Phaser imports. */
import { FEET, type Point, type Rect } from './movement';

/**
 * The track: down from the tunnel at column `x`, a quarter turn of radius `turn`,
 * then east along row `y` to the buffer at `end`.
 */
export interface Track {
  x: number;
  y: number;
  turn: number;
  end: number;
}

export interface Cart {
  /** Pixels travelled from the far end, deep in the tunnel. */
  along: number;
  /** 1 towards the buffer, -1 back into the tunnel. */
  heading: 1 | -1;
  /** Seconds left standing at an end. */
  rest: number;
}

export interface CartPose {
  /** Where the sprite's bottom centre goes. */
  x: number;
  y: number;
  /** Seen from the side rather than end-on. */
  side: boolean;
  /** 0 when swallowed by the tunnel, 1 in the open. */
  visible: number;
}

/** Pixels per second. */
export const CART_SPEED = 20;
const TUNNEL_END = 30; // the row the cart reaches inside the tunnel
const HALF_CART = 13;
const WHEELS_BELOW = 7; // side on, the wheels sit on the nearer rail, below the middle of the track
const BERTH = 6; // how close the player may be before the cart waits

const sections = ({ x, y, turn, end }: Track) => ({
  down: y - turn - TUNNEL_END,
  bend: (turn * Math.PI) / 2,
  across: end - HALF_CART - (x + turn),
});

export const trackLength = (track: Track) => {
  const { down, bend, across } = sections(track);
  return down + bend + across;
};

export function cartPose(track: Track, along: number): CartPose {
  const { x, y, turn } = track;
  const { down, bend } = sections(track);
  let px = x;
  let py = TUNNEL_END + along;
  let lean = 0; // how far round the bend, 0 to 1
  if (along >= down + bend) {
    px = x + turn + (along - down - bend);
    py = y;
    lean = 1;
  } else if (along > down) {
    const angle = (along - down) / turn;
    px = x + turn - Math.cos(angle) * turn;
    py = y - turn + Math.sin(angle) * turn;
    lean = angle / (Math.PI / 2);
  }
  const bottom = py + WHEELS_BELOW * lean;
  return { x: px, y: bottom, side: lean > 0.5, visible: Math.min(1, Math.max(0, (bottom - 40) / 20)) };
}

/** The ground it takes up, which the player cannot walk through. */
export const cartFootprint = ({ x, y }: Point): Rect => ({ x: x - 10, y: y - 8, width: 20, height: 8 });

const nearFeet = (rect: Rect, player: Point) =>
  player.x - FEET.width / 2 < rect.x + rect.width + BERTH &&
  player.x + FEET.width / 2 > rect.x - BERTH &&
  player.y - FEET.height < rect.y + rect.height + BERTH &&
  player.y > rect.y - BERTH;

/** Rolls on, resting at each end. It waits rather than run into the player. */
export function roll(cart: Cart, seconds: number, track: Track, player: Point): Cart {
  if (cart.rest > 0) return { ...cart, rest: cart.rest - seconds };
  const length = trackLength(track);
  const along = Math.min(length, Math.max(0, cart.along + cart.heading * CART_SPEED * seconds));
  if (nearFeet(cartFootprint(cartPose(track, along)), player)) return cart;
  if (along === length) return { along, heading: -1, rest: 3 };
  if (along === 0) return { along, heading: 1, rest: 5 };
  return { ...cart, along };
}
