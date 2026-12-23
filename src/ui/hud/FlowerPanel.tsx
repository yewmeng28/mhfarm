import type { GameStore } from '../../app/gameStore';
import { FLOWER_IDS, FLOWERS, HONEY } from '../../content/honey';
import { Icon } from './Icon';

/** Choose what to plant beside one hive. */
export function FlowerPanel({ hive, money, game, onClose }: { hive: number; money: number; game: GameStore; onClose: () => void }) {
  return (
    <section className="shop" aria-labelledby="flower-heading">
      <header>
        <h2 id="flower-heading">Plant flowers</h2>
        <span>
          <Icon name="coin" />
          {money}c
        </span>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      <ul>
        {FLOWER_IDS.map((id) => (
          <li key={id}>
            <Icon name={id} />
            <span>
              <strong>{FLOWERS[id].name}</strong>
              <small>
                {HONEY[id].name}, twice as much · orders pay {HONEY[id].orderPrice}c · lasts 3 days
              </small>
            </span>
            <button
              type="button"
              aria-label={`Plant ${FLOWERS[id].name}`}
              disabled={money < FLOWERS[id].price}
              onClick={() => {
                game.plantFlowers(hive, id);
                onClose();
              }}
            >
              {FLOWERS[id].price}c
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
