/** The village square: its people, its board, and what goes up for a festival. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { villagerPrompt } from '../../app/prompts';
import { sound } from '../../audio/sound';
import { TILE } from '../../content/farmArt';
import { PLAYER_FRAME } from '../../content/farmArt';
import { VILLAGERS } from '../../content/villagers';
import { dayOf, weatherOn } from '../../sim/daily';
import { canOffer, today } from '../../sim/festival';
import type { Interactable } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import { isVisitingHour } from '../../sim/visitor';
import { AreaView } from './view';

type Image = Phaser.GameObjects.Image;

/** Where each villager spends the day, by their look. */
const SPOTS: Point[] = [
  { x: 310, y: 196 }, { x: 96, y: 182 }, { x: 366, y: 184 }, { x: 132, y: 240 }, { x: 262, y: 162 }, { x: 190, y: 178 },
];
const BOARD: Point = { x: 14 * TILE, y: 10.25 * TILE };
const FACE = { down: 0, left: 1, right: 2 };

export class VillageView extends AreaView {
  private people: { who: string; look: number; at: Point; sprite: Image; shadow: Image; solid: Rect }[] = [];
  private lanterns: Image[] = [];
  private notice!: Image;

  create(): void {
    const { scene } = this.context;
    this.people = Object.entries(VILLAGERS).map(([who, { look }]) => {
      const at = SPOTS[look]!;
      return {
        who,
        look,
        at,
        sprite: scene.add.image(at.x, at.y, 'villagers', 0).setOrigin(0.5, 1).setDepth(at.y),
        shadow: scene.add.image(at.x, at.y - 1, 'shadow').setDepth(0.5),
        solid: { x: at.x - 5, y: at.y - 6, width: 10, height: 6 },
      };
    });
    // Strung from eave to eave and over the board, while a festival is on.
    this.lanterns = [
      scene.add.image(224, 108, 'festoon').setOrigin(0.5, 0).setDepth(9_000 - 1),
      scene.add.image(BOARD.x, BOARD.y, 'bunting').setOrigin(0.5, 1).setDepth(BOARD.y - 0.1),
    ];
    this.notice = scene.add.image(BOARD.x, BOARD.y - 32, 'notice').setOrigin(0.5, 1).setDepth(10_000);
    this.redraw(this.context.game.get());
  }

  solids(): Rect[] {
    return this.people.map(({ solid }) => solid);
  }

  redraw(state: GameState): void {
    // Out by day; indoors at night and out of the rain.
    const about = isVisitingHour(state.minutes) && weatherOn(dayOf(state.minutes)) !== 'rain';
    const player = this.context.scene && this.playerPosition();
    for (const { look, at, sprite, shadow, solid } of this.people) {
      sprite.setVisible(about);
      shadow.setVisible(about);
      solid.x = about ? at.x - 5 : -1000;
      // They turn to whoever comes by.
      const near = player && Math.hypot(player.x - at.x, player.y - at.y) < 40;
      const facing = near && Math.abs(player.x - at.x) > 10 ? (player.x < at.x ? FACE.left : FACE.right) : FACE.down;
      sprite.setFrame((look * 4 + facing) * PLAYER_FRAME.columns);
    }
    const festive = today(state)?.phase === 'open';
    this.lanterns.forEach((image) => image.setVisible(festive));
    this.notice.setVisible(canOffer(state)).setY(BOARD.y - 30 + Math.round(Math.sin(this.context.scene.time.now / 300)));
  }

  /** Null while the player has not arrived yet. */
  private playerPosition(): Point | null {
    return this.context.player()?.position ?? null;
  }

  place(item: Interactable): Prompt | null {
    return item.id === 'square-board' ? { id: 'festival', label: 'Read the village square board', message: 'festival' } : null;
  }

  nearby(at: Point): Prompt | null {
    const { game, ui } = this.context;
    const found = this.people.find(({ at: spot, sprite }) => sprite.visible && Math.hypot(spot.x - at.x, spot.y - at.y) < 24);
    if (!found) return null;
    return villagerPrompt(game, found.who, (line) => {
      sound.play('talk');
      ui.show({ id: `chat-${found.who}`, label: found.who, message: line });
    });
  }
}
