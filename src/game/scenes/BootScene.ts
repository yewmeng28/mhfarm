import Phaser from 'phaser';
import type { Screen, ScreenStore } from '../../app/screenStore';
import butterfly from '../../assets/sprites/butterfly.png';
import cat from '../../assets/sprites/cat.png';
import duck from '../../assets/sprites/duck.png';
import hen from '../../assets/sprites/hen.png';
import farmer from '../../assets/sprites/farmer.png';
import farmerRain from '../../assets/sprites/farmer-rain.png';
import titleBg from '../../assets/sprites/title-bg.png';
import compost from '../../assets/sprites/compost.png';
import crate from '../../assets/sprites/crate.png';
import egg from '../../assets/sprites/egg.png';
import feeder from '../../assets/sprites/feeder.png';
import bee from '../../assets/sprites/bee.png';
import bobber from '../../assets/sprites/bobber.png';
import flowerbed from '../../assets/sprites/flowerbed.png';
import hive from '../../assets/sprites/hive.png';
import rock from '../../assets/sprites/rock.png';
import signpost from '../../assets/sprites/signpost.png';
import ore from '../../assets/sprites/ore.png';
import plank from '../../assets/sprites/plank.png';
import pastureGround from '../../assets/tilesets/pasture-ground.png';
import haystack from '../../assets/sprites/haystack.png';
import milkBottle from '../../assets/sprites/milk-bottle.png';
import mossoa from '../../assets/sprites/mossoa.png';
import shelter from '../../assets/sprites/shelter.png';
import honeyReady from '../../assets/sprites/honey-ready.png';
import shadow from '../../assets/sprites/shadow.png';
import shadowSmall from '../../assets/sprites/shadow-small.png';
import shadowWide from '../../assets/sprites/shadow-wide.png';
import board from '../../assets/sprites/board.png';
import bunting from '../../assets/sprites/bunting.png';
import festoon from '../../assets/sprites/festoon.png';
import hall from '../../assets/sprites/hall.png';
import inn from '../../assets/sprites/inn.png';
import stallBlue from '../../assets/sprites/stall-blue.png';
import stallGold from '../../assets/sprites/stall-gold.png';
import stallRed from '../../assets/sprites/stall-red.png';
import supperTable from '../../assets/sprites/supper-table.png';
import villageGate from '../../assets/sprites/village-gate.png';
import villageGround from '../../assets/tilesets/village-ground.png';
import keepsakeHoney from '../../assets/sprites/keepsake-honey.png';
import keepsakeLantern from '../../assets/sprites/keepsake-lantern.png';
import keepsakeSupper from '../../assets/sprites/keepsake-supper.png';
import notice from '../../assets/sprites/notice.png';
import villagers from '../../assets/sprites/villagers.png';
import fish from '../../assets/sprites/fish.png';
import fishShadow from '../../assets/sprites/fish-shadow.png';
import ripple from '../../assets/sprites/ripple.png';
import houseGround from '../../assets/tilesets/house-ground.png';
import kitchenGround from '../../assets/tilesets/kitchen-ground.png';
import bed from '../../assets/sprites/bed.png';
import chest from '../../assets/sprites/chest.png';
import counter from '../../assets/sprites/counter.png';
import tengguli from '../../assets/monsters/tengguli.png';
import lomborong from '../../assets/monsters/lomborong.png';
import tingulir from '../../assets/monsters/tingulir.png';
import nawabulanLand from '../../assets/monsters/nawabulan-land.png';
import nawabulanSwim from '../../assets/monsters/nawabulan-swim.png';
import { FRAME } from '../../content/nawabulan';
import nightstand from '../../assets/sprites/nightstand.png';
import tansu from '../../assets/sprites/tansu.png';
import irori from '../../assets/sprites/irori.png';
import teatable from '../../assets/sprites/teatable.png';
import plant from '../../assets/sprites/plant.png';
import kamado from '../../assets/sprites/kamado.png';
import barrel from '../../assets/sprites/barrel.png';
import sacks from '../../assets/sprites/sacks.png';
import firewood from '../../assets/sprites/firewood.png';
import dining from '../../assets/sprites/dining.png';
import basket from '../../assets/sprites/basket.png';
import crates from '../../assets/sprites/crates.png';
import flame from '../../assets/sprites/flame.png';
import steam from '../../assets/sprites/steam.png';
import mineGround1 from '../../assets/tilesets/mine-ground-1.png';
import mineGround2 from '../../assets/tilesets/mine-ground-2.png';
import mineGround3 from '../../assets/tilesets/mine-ground-3.png';
import cart from '../../assets/sprites/cart.png';
import groveGround from '../../assets/tilesets/grove-ground.png';
import streamGround from '../../assets/tilesets/stream-ground.png';
import barrierSide from '../../assets/sprites/barrier-side.png';
import barrier from '../../assets/sprites/barrier.png';
import blossom from '../../assets/sprites/blossom.png';
import farmhouse from '../../assets/sprites/farmhouse.png';
import lantern from '../../assets/sprites/lantern.png';
import pond from '../../assets/sprites/pond.png';
import shed from '../../assets/sprites/shed.png';
import tree from '../../assets/sprites/tree.png';
import well from '../../assets/sprites/well.png';
import groundUrl from '../../assets/tilesets/farm-ground.png';
import tilesUrl from '../../assets/tilesets/farm-tiles.png';
import { PLAYER_FRAME, TILE } from '../../content/farmArt';
import { ANIMAL_SHEETS } from '../../content/spriteSheets';

const sprites = { bed, chest, counter, nightstand, tansu, irori, teatable, plant, kamado, barrel, sacks, firewood, dining, basket, crates, board, bunting, notice, festoon, hall, inn, 'stall-blue': stallBlue, 'stall-gold': stallGold, 'stall-red': stallRed, 'supper-table': supperTable, 'village-gate': villageGate, barrier, 'barrier-side': barrierSide, rock, signpost, compost, crate, egg, feeder, blossom, farmhouse, lantern, pond, shed, tree, well, haystack, shelter, 'milk-bottle': milkBottle, 'honey-ready': honeyReady, shadow, 'shadow-small': shadowSmall, 'shadow-wide': shadowWide };

/** Loads the art, then keeps the active scene in step with the screen store. */
export class BootScene extends Phaser.Scene {
  constructor(private readonly store: ScreenStore) {
    super('boot');
  }

  preload(): void {
    for (const [key, url] of Object.entries({ bee, bobber, butterfly, cat, duck, flowerbed, hen, hive, mossoa, ore, plank, cart, ripple, fish, flame, steam, 'fish-shadow': fishShadow, 'keepsake-supper': keepsakeSupper, 'keepsake-honey': keepsakeHoney, 'keepsake-lantern': keepsakeLantern })) {
      this.load.spritesheet(key, url, ANIMAL_SHEETS[key as keyof typeof ANIMAL_SHEETS]);
    }
    this.load.image('title-bg', titleBg);
    this.load.image('farm-ground', groundUrl);
    for (const [key, url] of Object.entries({ tengguli, lomborong, tingulir })) this.load.spritesheet(key, url, FRAME);
    this.load.spritesheet('nawabulan-land', nawabulanLand, FRAME);
    this.load.spritesheet('nawabulan-swim', nawabulanSwim, FRAME);
    this.load.image('house-ground', houseGround);
    this.load.image('village-ground', villageGround);
    this.load.image('kitchen-ground', kitchenGround);
    this.load.image('stream-ground', streamGround);
    this.load.image('grove-ground', groveGround);
    [mineGround1, mineGround2, mineGround3].forEach((url, i) => this.load.image(`mine-ground-${i + 1}`, url));
    this.load.image('pasture-ground', pastureGround);
    this.load.spritesheet('farm-tiles', tilesUrl, { frameWidth: TILE, frameHeight: TILE });
    this.load.spritesheet('villagers', villagers, { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height });
    this.load.spritesheet('farmer', farmer, { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height });
    this.load.spritesheet('farmer-rain', farmerRain, { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height });
    for (const [key, url] of Object.entries(sprites)) this.load.image(key, url);
  }

  create(): void {
    // Screen names double as scene keys.
    const scenes = this.game.scene;
    let current: Screen = this.store.get();

    this.store.subscribe(() => {
      scenes.stop(current);
      current = this.store.get();
      scenes.start(current);
    });

    this.scene.start(current);
  }
}
