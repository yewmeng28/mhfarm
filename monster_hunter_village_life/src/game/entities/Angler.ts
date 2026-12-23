/** Fishing from the player's side: the stage it has reached, its sounds, rod, line and catch. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import { fishingPrompt } from '../../app/prompts';
import { sound } from '../../audio/sound';
import { FISH_IDS } from '../../content/fish';
import { carpStirring } from '../../sim/daily';
import { cast, IDLE, reel, step, type Fishing } from '../../sim/fishing';
import type { Point } from '../../sim/movement';
import { rodPose } from '../../sim/rod';
import type { Player } from './Player';

const HEARD = { casting: 'cast', waiting: 'splash', bite: 'bite', caught: 'catch', missed: 'miss' } as const;

export class Angler {
  fishing: Fishing = IDLE;
  private heard: Fishing['phase'] = 'idle';
  private readonly bobber: Phaser.GameObjects.Image;
  private readonly landed: Phaser.GameObjects.Image;
  private readonly tackle: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly game: GameStore,
    /** Where the float lands. */
    private readonly water: Point,
  ) {
    this.bobber = scene.add.image(water.x, water.y, 'bobber', 0).setDepth(water.y).setVisible(false);
    this.landed = scene.add.image(0, 0, 'fish', 0).setOrigin(0.5, 0.5).setDepth(10_000).setVisible(false);
    this.tackle = scene.add.graphics().setDepth(9_999);
  }

  update(seconds: number, walking: boolean): void {
    // Walking away pulls the line in.
    this.fishing = walking ? IDLE : step(this.fishing, seconds);
    // One sound as each stage begins.
    const { phase } = this.fishing;
    if (phase === this.heard) return;
    this.heard = phase;
    if (phase !== 'idle') sound.play(HEARD[phase]);
  }

  prompt(): Prompt {
    return fishingPrompt(
      this.game,
      this.fishing,
      () => (this.fishing = cast(Math.random, this.game.useBait())),
      () => {
        const state = this.game.get();
        this.fishing = reel(this.fishing, Math.random, state.pier, carpStirring(state, state.minutes));
        if (this.fishing.phase === 'caught') this.game.catchFish(this.fishing.fish, this.fishing.size);
      },
    );
  }

  /** The rod in hand, the line, and the float or the fish on the end of it. */
  draw(player: Player): void {
    const { tackle, bobber, landed } = this;
    const { x, y } = player.position;
    const hand = { x: Math.round(x) + 4, y: Math.round(y) - 10 };
    const pose = rodPose(this.fishing, hand, this.water, this.scene.time.now / 1000);
    tackle.clear();
    const fish = this.fishing.phase === 'caught' ? this.fishing.fish : null;
    bobber.setVisible(pose !== null && fish === null);
    landed.setVisible(fish !== null);
    if (!pose) return;
    // Facing the water, the rod held out that way.
    player.face('right');
    const flying = this.fishing.phase === 'casting';
    bobber
      .setFrame(this.fishing.phase === 'bite' ? 1 : 0)
      .setPosition(Math.round(pose.lure.x), Math.round(pose.lure.y))
      // Behind the player while it hangs back over the shoulder.
      .setDepth(!flying ? pose.lure.y : pose.lure.x < x ? y - 1 : 9_999);
    if (fish) landed.setFrame(FISH_IDS.indexOf(fish)).setPosition(Math.round(pose.lure.x), Math.round(pose.lure.y) + 6);

    const grip = { x: hand.x - 3, y: hand.y + 2 };
    const rod = { x: (hand.x + pose.tip.x) / 2, y: (hand.y + pose.tip.y) / 2 - pose.bend };
    // pale bamboo in a dark outline, so it shows against the planks, and a red grip
    this.curve(grip, rod, pose.tip, 0x2b1f33, 3);
    this.curve(grip, rod, pose.tip, 0xf6e6a8, 1);
    this.curve(grip, rod, pose.tip, 0xd5533f, 2, 0.16);
    const sag = { x: (pose.tip.x + pose.lure.x) / 2, y: (pose.tip.y + pose.lure.y) / 2 + pose.sag };
    this.curve(pose.tip, sag, { x: pose.lure.x, y: pose.lure.y - 3 }, 0xeaf8ff, 1);
  }

  /** A curve from a to b through a pull towards c, one world pixel at a time. */
  private curve(a: Point, c: Point, b: Point, colour: number, size: number, to = 1): void {
    const off = size > 2 ? -1 : 0; // wide strokes sit centred on the line
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 1.5) + 4;
    this.tackle.fillStyle(colour);
    for (let i = 0; i <= to * steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = off + Math.round(u * u * a.x + 2 * u * t * c.x + t * t * b.x);
      const y = off + Math.round(u * u * a.y + 2 * u * t * c.y + t * t * b.y);
      this.tackle.fillRect(x, y, size, size);
    }
  }
}
