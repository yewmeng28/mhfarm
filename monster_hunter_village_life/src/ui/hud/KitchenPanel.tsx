import type { GameState, GameStore } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { DISH_IDS, DISHES } from '../../content/recipes';
import { canCook, ingredients } from '../../sim/cooking';
import { Icon } from './Icon';

export function KitchenPanel({ state, game, onClose }: { state: GameState; game: GameStore; onClose: () => void }) {
  return (
    <section className="shop kitchen" aria-labelledby="kitchen-heading">
      <header>
        <h2 id="kitchen-heading">Kitchen</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      <ul>
        {DISH_IDS.map((id) => (
          <li key={id}>
            <Icon name={id} />
            <span>
              <strong>
                {DISHES[id].name} · you have {state.dishes[id]}
              </strong>
              <small>
                {ingredients(state, id)
                  .map(({ item, need, have }) => `${need} ${itemName(item, need)} (${have})`)
                  .join(' + ')}{' '}
                · orders pay {DISHES[id].price}c
              </small>
            </span>
            <button type="button" aria-label={`Cook ${DISHES[id].name}`} disabled={!canCook(state, id)} onClick={() => game.cook(id)}>
              Cook
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
