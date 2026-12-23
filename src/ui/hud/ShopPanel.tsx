import type { GameState, GameStore } from '../../app/gameStore';
import { DIG_PRICES, FERTILISER_PRICE, HEN_PRICE, HIVE_PRICES, MAX_HENS, MAX_HIVES, MAX_MOSSOAS, MOSSOA_PRICE, MAX_LEVEL, PIER_PRICES, START_HIVES } from '../../content/balance';
import { CROP_IDS, CROPS } from '../../content/crops';
import { BAIT_IDS, BAITS, COMING_LATER, EXPANSION_IDS, EXPANSIONS, type ExpansionId } from '../../content/shop';
import { Icon, type IconName } from './Icon';

interface Item {
  icon?: IconName;
  name: string;
  detail: string;
  price?: number;
  /** Set instead of a buy button. */
  note?: string;
  buy?: () => void;
}

/** A step up for an area already owned; `price` is missing once there is nothing left to buy. */
function upgrade(state: GameState, area: ExpansionId, name: string, detail: string, price: number | undefined, buy: () => void): Item {
  if (!state.areas.includes(area)) return { name, detail, note: `Needs the ${EXPANSIONS[area].name.toLowerCase()}` };
  return price === undefined ? { name, detail: 'As far as it goes', note: 'Done' } : { name, detail, price, buy };
}

function sections(state: GameState, game: GameStore): { title: string; items: Item[] }[] {
  const days = (minutes: number) => `${minutes / 60}h a stage`;
  return [
    {
      title: 'Seeds',
      items: CROP_IDS.map((id) => ({
        icon: id,
        name: `${CROPS[id].name} seed`,
        detail: `${days(CROPS[id].minutesPerStage)} · orders pay ${CROPS[id].orderPrice}c · you have ${state.seeds[id]}`,
        price: CROPS[id].seedPrice,
        buy: () => game.buySeed(id),
      })),
    },
    {
      title: 'Supplies',
      items: [
        {
          icon: 'fertiliser',
          name: 'Fertiliser',
          detail: `Finishes a growth stage · you have ${state.fertiliser}`,
          price: FERTILISER_PRICE,
          buy: () => game.buyFertiliser(),
        },
        ...BAIT_IDS.map((id): Item => ({
          icon: id,
          name: BAITS[id].name,
          detail: `${BAITS[id].effect} · you have ${state.bait[id]}`,
          ...(state.areas.includes('stream')
            ? { price: BAITS[id].price, buy: () => game.buyBait(id) }
            : { note: 'Needs the lake' }),
        })),
      ],
    },
    {
      title: 'Livestock',
      items: [
        {
          name: `Kukuria chick (${state.hens.length} of ${MAX_HENS})`,
          detail: 'Another egg each morning',
          ...(state.chapter < 1
            ? { note: 'After the first village project' }
            : state.hens.length >= MAX_HENS
              ? { note: 'The pen is full' }
              : { price: HEN_PRICE, buy: () => game.buyHen() }),
        },
        {
          icon: 'milk',
          name: `Another Mossoa (${state.mossoas.length} of ${MAX_MOSSOAS})`,
          detail: 'Twice the milk from the same trough',
          ...(!state.areas.includes('pasture')
            ? { note: 'Needs the pasture' }
            : state.mossoas.length >= MAX_MOSSOAS
              ? { note: 'The herd is full' }
              : { price: MOSSOA_PRICE, buy: () => game.buyMossoa() }),
        },
      ],
    },
    {
      title: 'Upgrades',
      items: [
        upgrade(state, 'grove', `Another hive (${state.hives.length} of ${MAX_HIVES})`, 'More honey each day', HIVE_PRICES[state.hives.length - START_HIVES], () => game.buyHive()),
        upgrade(state, 'stream', `Longer pier (${state.pier} of ${MAX_LEVEL})`, state.pier === 1 ? 'Reaches Giant Gourami' : 'Reaches Marble Goby', PIER_PRICES[state.pier - 1], () => game.extendPier()),
        upgrade(state, 'mine', `Dig deeper (${state.mineDepth} of ${MAX_LEVEL})`, state.mineDepth === 1 ? 'Opens a new chamber with silver' : 'Opens a new chamber with sapphire', DIG_PRICES[state.mineDepth - 1], () => game.digDeeper()),
      ],
    },
    {
      title: 'Land',
      items: [
        ...EXPANSION_IDS.map((id): Item => {
          const { deed, effect, price, requires } = EXPANSIONS[id];
          const base = { name: deed, detail: effect };
          if (state.areas.includes(id)) return { ...base, note: 'Yours' };
          if (price === undefined) return { ...base, note: 'From the village board' };
          if (requires && !state.areas.includes(requires)) {
            return { ...base, note: `After the ${EXPANSIONS[requires].name.toLowerCase()} (${price}c)` };
          }
          return { ...base, price, buy: () => game.buyExpansion(id) };
        }),
        ...COMING_LATER.map((name) => ({ name, detail: 'Not open yet', note: 'Later' })),
      ],
    },
  ];
}

export function ShopPanel({ state, game, onClose }: { state: GameState; game: GameStore; onClose: () => void }) {
  return (
    <section className="shop" aria-labelledby="shop-heading">
      <header>
        <h2 id="shop-heading">Shed shop</h2>
        <span>
          <Icon name="coin" />
          {state.money}c
        </span>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      {sections(state, game).map(({ title, items }) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map(({ icon, name, detail, price, note, buy }) => (
              <li key={name}>
                {icon ? <Icon name={icon} /> : <span className="icon" />}
                <span>
                  <strong>{name}</strong>
                  <small>{detail}</small>
                </span>
                {buy ? (
                  <button type="button" aria-label={`Buy ${name.replace(/ \(.*\)$/, '')}`} disabled={state.money < price!} onClick={buy}>
                    {price}c
                  </button>
                ) : (
                  <em>{note}</em>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
