import type { GameState, GameStore } from '../../app/gameStore';
import { FERTILISER_PRICE } from '../../content/balance';
import { CROP_IDS, CROPS } from '../../content/crops';
import { BAIT_IDS, BAITS, COMING_LATER, EXPANSION_IDS, EXPANSIONS } from '../../content/shop';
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
      title: 'Expansions',
      items: [
        ...EXPANSION_IDS.map((id): Item => {
          const { name, effect, price, requires } = EXPANSIONS[id];
          const base = { name, detail: effect };
          if (state.areas.includes(id)) return { ...base, note: 'Yours' };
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
                  <button type="button" aria-label={`Buy ${name}`} disabled={state.money < price!} onClick={buy}>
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
