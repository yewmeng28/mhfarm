import { describe, expect, it } from 'vitest';
import { AREAS } from '../content/areas';
import mineMap from '../content/mineMap.json';
import { blocked, move } from './movement';
import { cartFootprint, cartPose, roll, trackLength, type Cart } from './rail';

const { track } = mineMap;
const length = trackLength(track);
const away = { x: 20, y: 280 };
const start: Cart = { along: 0, heading: 1, rest: 0 };

/** Runs the cart for a while in frame-sized steps. */
function run(cart: Cart, seconds: number, player = away): Cart {
  for (let t = 0; t < seconds; t += 0.05) cart = roll(cart, 0.05, track, player);
  return cart;
}

describe('the ore cart', () => {
  it('follows the track without jumping', () => {
    let last = cartPose(track, 0);
    for (let along = 1; along <= length; along++) {
      const pose = cartPose(track, along);
      expect(Math.hypot(pose.x - last.x, pose.y - last.y), `at ${along}`).toBeLessThan(2);
      last = pose;
    }
  });

  it('is seen end-on going up and down, and from the side going across', () => {
    expect(cartPose(track, 60)).toMatchObject({ x: track.x, side: false });
    expect(cartPose(track, length)).toMatchObject({ side: true });
    expect(cartPose(track, length).x).toBeLessThan(track.end);
  });

  it('disappears into the tunnel', () => {
    expect(cartPose(track, 0).visible).toBe(0);
    expect(cartPose(track, 60).visible).toBe(1);
  });

  it('rolls to the buffer, rests, and comes back', () => {
    const there = run(start, length / 20 + 1);
    expect(there).toMatchObject({ along: length, heading: -1 });
    expect(run(there, 3 + length / 20 + 1)).toMatchObject({ along: 0, heading: 1 });
  });

  it('leaves the way in clear while it rests at the buffer', () => {
    const resting = cartFootprint(cartPose(track, length));
    const arrived = move(AREAS.mine.entries.east!, -1, 0, 2, [resting], { x: 0, y: 0, width: 448, height: 288 });
    expect(arrived.x).toBeLessThan(resting.x);
  });

  it('waits short of a player on the track, and carries on once they leave', () => {
    const player = { x: track.x, y: 120 };
    const waiting = run(start, 20, player);
    expect(cartPose(track, waiting.along).y).toBeLessThan(player.y);
    // Never touching, so the player is not trapped.
    expect(blocked(player, [cartFootprint(cartPose(track, waiting.along))], { x: 0, y: 0, width: 448, height: 288 })).toBe(false);
    expect(run(waiting, 2).along).toBeGreaterThan(waiting.along);
  });
});
