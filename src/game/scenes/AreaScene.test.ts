/**
 * How every area behaves: what each spot offers, where walking stops, and how the longer
 * activities run. The snapshot is a record, so a failure means behaviour changed. If the change
 * was meant, look over the differences and then run `npx vitest run src/game -u`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../../app/gameStore';
import { heldKeys } from '../../app/heldKeys';
import type { AreaId } from '../../content/areas';
import { SCENARIOS } from '../../dev/scenarios';
import { openArea, seeded } from './sceneHarness';
import type { Point } from '../../sim/movement';

vi.mock('phaser', async () => (await import('./sceneHarness')).fakePhaser);

const from = (id: string) => SCENARIOS.find((s) => s.id === id)!.state();
const CASES: [name: string, area: AreaId, state: () => GameState][] = [
  ['a new farm', 'farm', newGame],
  ['a ripe farm', 'farm', () => from('harvest')],
  ['a farm with a visitor', 'farm', () => from('village')],
  ['a rainy farm', 'farm', () => from('rain')],
  ['the pasture', 'pasture', () => from('pasture')],
  ['the lake', 'stream', () => from('fishing')],
  ['the lake, fished out', 'stream', () => ({ ...from('fishing'), fishLeft: 0 })],
  ['the grove', 'grove', () => from('honey')],
  ['the grove with a friend', 'grove', () => ({ ...from('honey'), tengguliCalmed: true })],
  ['the shallow mine', 'mine', () => ({ ...from('mine'), mineDepth: 1 })],
  ['the mine', 'mine', () => from('mine')],
  ['the house', 'house', () => from('house')],
  ['the kitchen', 'kitchen', () => from('kitchen')],
];

beforeEach(() => void vi.spyOn(Math, 'random').mockImplementation(seeded()));
afterEach(() => void vi.restoreAllMocks());

describe.each(CASES)('%s', (_name, area, state) => {
  it('offers the same things in the same places', async () => {
    const { offerAt, frames } = await openArea(area, state());
    frames(30);
    const offered: Record<string, number> = {};
    for (let y = 6; y < 288; y += 6) {
      for (let x = 6; x < 448; x += 6) {
        const offer = offerAt({ x, y });
        if (offer) offered[offer] = (offered[offer] ?? 0) + 1;
      }
    }
    expect(offered).toMatchSnapshot();
  });

  it('stops the player in the same places', async () => {
    const ends: string[] = [];
    for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const { ui, player, frames, fake } = await openArea(area, state());
      ui.setPad({ x: x!, y: y! });
      for (let i = 0; i < 400 && !fake.restarts.length; i++) frames(1);
      const at = player().position;
      ends.push(fake.restarts.length ? `left ${JSON.stringify(fake.restarts[0])}` : `${Math.round(at.x)},${Math.round(at.y)}`);
    }
    expect(ends).toMatchSnapshot();
  });
});

describe('the longer activities', () => {
  it('fishes: cast, wait, bite, pull, land', async () => {
    const { offerAt, frames, ui, game, fake } = await openArea('stream', from('fishing'));
    const spot = { x: 310, y: 150 };
    const story = [offerAt(spot)];
    ui.interact();
    for (let i = 0; i < 1200; i++) {
      frames(1);
      const label = ui.get().near?.label ?? '';
      if (label !== story[story.length - 1]!.replace(/( \|.*| !| …)$/, '')) {
        story.push(label);
        if (label === 'Reel it in!') ui.interact();
      }
      if (/cm/.test(label)) break;
    }
    frames(10);
    const tackle = fake.things.filter((d) => ['(graphics)', 'bobber', 'fish', 'fish-shadow'].includes(d.key) && d.visible);
    expect({ story, left: game.get().fishLeft, drawn: tackle.map((d) => `${d.key} ${d.ink > 0 ? 'inked ' : ''}${d.frame}`) }).toMatchSnapshot();
  });

  it('mines: a rock shows each blow, and throws chips', async () => {
    const { frames, game, fake } = await openArea('mine', from('mine'));
    const seen: string[] = [];
    for (let blow = 0; blow < 3; blow++) {
      const chips = fake.things.filter((d) => d.key === '(rectangle)').length;
      game.strike(0);
      frames(1);
      const rock = fake.things.filter((d) => d.key === 'ore')[0]!;
      seen.push(`frame ${rock.frame}, ${fake.things.filter((d) => d.key === '(rectangle)').length - chips} chips`);
    }
    expect(seen).toMatchSnapshot();
  });

  it('brings in animals bought while standing there', async () => {
    const farm = await openArea('farm', { ...from('shop'), chapter: 1 });
    farm.game.buyHen();
    farm.frames(1);
    expect(farm.fake.things.filter((d) => d.key === 'hen')).toHaveLength(5);
  });

  it('takes down a gate as soon as the land is bought', async () => {
    const farm = await openArea('farm', { ...from('shop'), areas: ['grove'], chapter: 1 });
    const gates = () => farm.fake.things.filter((d) => d.key.startsWith('barrier') && d.visible).length;
    farm.frames(1);
    const shut = gates();
    farm.game.buyExpansion('pasture');
    farm.frames(1);
    expect([shut, gates()]).toEqual([3, 2]);
  });

  it('turns in from the bed, and the night waits for the dark', async () => {
    const { offerAt, ui, game } = await openArea('house', newGame());
    expect(offerAt({ x: 132, y: 140 })).toBe('Sleep until morning !');
    ui.interact();
    expect([ui.get().sleeping, game.get().minutes]).toEqual([true, 360]);
    ui.darken();
    expect(game.get().minutes).toBe(1800);
  });

  it('goes on sprinting into the next area while Shift is still held', async () => {
    vi.spyOn(heldKeys, 'has').mockImplementation((keyCode) => keyCode === 16);
    const { scene } = await openArea('grove', newGame());
    const keys = (scene as unknown as { keys: Record<string, { isDown: boolean }> }).keys;
    expect([keys.shift!.isDown, keys.up!.isDown]).toEqual([true, false]);
  });

  it('wears a raincoat out in the rain, and gets no callers', async () => {
    const wet = from('rain');
    const orders = from('village').orders;
    const farm = await openArea('farm', { ...wet, orders });
    farm.frames(2);
    const shown = (key: string) => farm.fake.things.filter((d) => d.key === key && d.visible).length;
    expect([shown('farmer-rain'), shown('farmer'), shown('villagers')]).toEqual([1, 0, 0]);
    const home = await openArea('house', wet);
    home.frames(2);
    expect(home.fake.things.some((d) => d.key === 'farmer-rain')).toBe(false);
  });

  it('finds Tengguli in the grove on some days and not on others', async () => {
    const seen = async (day: number) => {
      const grove = await openArea('grove', { ...from('honey'), minutes: (day - 1) * 1440 + 8 * 60 });
      grove.frames(2);
      return grove.fake.things.some((d) => d.key === 'tengguli' && d.visible);
    };
    expect([await seen(1), await seen(5)]).toEqual([true, false]);
  });

  it('has a helping Tengguli walk to each ripe hive and clear it', async () => {
    const grove = await openArea('grove', from('helper'));
    grove.frames(1);
    const beast = () => grove.fake.things.find((d) => d.key === 'tengguli')!;
    // It is at the first hive as the player walks in.
    expect([Math.round(beast().x), Math.round(beast().y)]).toEqual([224, 134]);
    const full = () => grove.game.get().hives.filter((hive) => hive.honey > 0).length;
    const before = full();
    // Half a game hour, which is half a real minute.
    grove.frames(31, 1000);
    expect(full()).toBe(before - 1);
    expect(grove.game.get().honeyByHand).toBe(from('helper').honeyByHand);
    // On to the next one, across the path.
    grove.frames(600);
    expect(beast().flipX).toBe(true);
  });

  it('wins Tengguli over as a helper with a second cake', async () => {
    const { offerAt, ui, game, scene } = await openArea('grove', from('recruit'));
    scene.update(0, 16);
    const beast = (scene as unknown as { view: { tengguli: { state: Point } } }).view.tengguli.state;
    expect(offerAt({ x: beast.x, y: beast.y - 10 })).toBe('Offer Tengguli a honey cake: it wants to help !');
    ui.interact();
    expect(game.get().tengguliHelps).toBe(true);
  });

  it('has Nawabulan climb ashore, where chilli fish wins it over', async () => {
    const lake = await openArea('stream', from('serpent'));
    const beast = () => lake.fake.things.find((d) => d.key.startsWith('nawabulan') && d.alpha === 1 && d.visible);
    lake.frames(1);
    expect([beast()!.key, beast()!.y > 200]).toEqual(['nawabulan-swim', true]);
    // A quarter of a minute afloat, then the dive, the swim across and the climb.
    lake.frames(400, 50);
    expect([beast()!.key, beast()!.x < 200]).toEqual(['nawabulan-land', true]);
    expect(lake.offerAt({ x: beast()!.x, y: beast()!.y - 10 })).toBe('Offer Nawabulan chilli fish !');
    const { fishLeft } = lake.game.get();
    lake.ui.interact();
    expect([lake.game.get().nawabulanCalmed, lake.game.get().fishLeft]).toEqual([true, fishLeft + 2]);
  });

  it('shows no serpent on the days it stays away', async () => {
    const lake = await openArea('stream', { ...from('serpent'), minutes: 1 * 1440 + 8 * 60 });
    lake.frames(2);
    expect(lake.fake.things.some((d) => d.key.startsWith('nawabulan') && d.visible)).toBe(false);
  });

  it('splashes the beds Nawabulan waters from afar', async () => {
    const farm = await openArea('farm', from('waterer'));
    const drops = () => farm.fake.things.filter((d) => d.key === '(rectangle)' && d.color === 0xbfe4ff).length;
    farm.frames(2);
    expect(drops()).toBe(0);
    // Ten game minutes, past the half hour.
    farm.frames(10, 1000);
    expect(drops()).toBe(4 * 5);
  });

  it('tucks the farmer’s feet under the bed frame when standing beside it', async () => {
    const { player, frames, fake } = await openArea('house', newGame());
    const copies = () => fake.things.filter((d) => d.key === 'bed');
    const stand = (x: number, y: number) => {
      player().position = { x, y };
      frames(1, 0);
      return copies()[0]!;
    };
    const farmer = () => fake.things.find((d) => d.key === 'farmer')!;
    // The bed is centred on x 104; its picture runs from y 90 to 152.
    const right = stand(130, 134);
    expect([right.visible, right.crop, right.depth > farmer().depth]).toEqual([true, [40, 39, 6, 5], true]);
    expect(stand(78, 134).crop).toEqual([0, 39, 6, 5]);
    // Beyond the headboard, past the foot, or across the room, nothing covers them.
    expect([stand(130, 100).visible, stand(104, 170).visible, stand(220, 134).visible]).toEqual([false, false, false]);
  });

  it('calls the player to the village gate while a festival is on', async () => {
    const calls = async (state: GameState) => {
      const farm = await openArea('farm', state);
      farm.frames(1);
      // The gate stands at x 256; its mark bobs about fifty pixels above the foot.
      return farm.fake.things.some((d) => d.key === 'notice' && d.visible && d.x === 256);
    };
    expect([await calls(from('festival')), await calls(newGame())]).toEqual([true, false]);
  });

  it('shows at home the keepsakes that have been won, plain or gilded', async () => {
    const hung = async (state: GameState) => {
      const home = await openArea('house', state);
      return home.fake.things.filter((d) => d.key.startsWith('keepsake-')).map((d) => `${d.key.slice(9)} ${d.frame}`);
    };
    expect(await hung(newGame())).toEqual([]);
    expect(await hung(from('keepsakes'))).toEqual(['supper 0', 'honey 1', 'lantern 0']);
  });

  it('has the villagers out by day, and indoors at night and in the rain', async () => {
    const out = async (state: GameState) => {
      const square = await openArea('village', state);
      square.frames(1);
      return square.fake.things.filter((d) => d.key === 'villagers' && d.visible).length;
    };
    const day = from('square');
    expect([await out(day), await out({ ...day, minutes: day.minutes + 13 * 60 }), await out(from('rain'))]).toEqual([6, 0, 0]);
  });

  it('opens the festival board in the square, under lanterns, and lets villagers be talked to', async () => {
    const square = await openArea('village', from('square'));
    square.frames(1);
    expect(square.fake.things.filter((d) => ['festoon', 'bunting'].includes(d.key) && d.visible)).toHaveLength(2);
    expect(square.offerAt({ x: 224, y: 176 })).toBe('Read the village square board …');
    expect(square.offerAt({ x: 320, y: 204 })).toContain('Talk to Som the cook');
    square.ui.interact();
    expect(square.ui.get().open).toMatchObject({ id: 'chat-the village cook' });
  });

  it('takes an order from a villager met in the square', async () => {
    const state: GameState = { ...from('square'), orders: [{ client: 'the innkeeper', item: 'egg', quantity: 3, dueAt: 99_999, reward: 60, urgent: false }] };
    const square = await openArea('village', state);
    square.frames(1);
    expect(square.offerAt({ x: 96, y: 196 })).toContain('Hand over 3 eggs (60c)');
    square.ui.interact();
    expect(square.game.get().orders).toEqual([]);
  });

  it('has a helping Tingulir walk to a Mossoa and milk it', async () => {
    const pasture = await openArea('pasture', from('milker'));
    pasture.frames(2);
    const beast = () => pasture.fake.things.find((d) => d.key === 'tingulir')!;
    const full = () => pasture.game.get().mossoas.filter((m) => m.milkReady).length;
    expect([beast().visible, full()]).toEqual([true, 2]);
    pasture.frames(12, 1000);
    expect([full(), pasture.game.get().milkByHand]).toEqual([1, 0]);
  });

  it('has a helping Lomborong break rocks', async () => {
    const mine = await openArea('mine', from('miner'));
    mine.frames(2);
    const resting = () => mine.game.get().rocks.filter((rock) => rock.wait > 0).length;
    const before = resting();
    mine.frames(12, 1000);
    expect(resting()).toBe(before + 1);
    expect(mine.fake.things.find((d) => d.key === 'lomborong')!.visible).toBe(true);
  });
});
