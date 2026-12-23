import type { GameState } from '../../app/gameStore';
import sheet from '../../assets/sprites/fish.png';
import { COMMON_FISH, FISH, FISH_IDS, RARE_FISH, type Fish } from '../../content/fish';
import { SALE_PRICES } from '../../sim/fishing';

/** One frame of fish.png, shown at twice its size; a shadow of it until the first is caught. */
function Picture({ fish, known }: { fish: Fish; known: boolean }) {
  return (
    <span
      className={known ? 'fish-art' : 'fish-art unknown'}
      aria-hidden="true"
      style={{ backgroundImage: `url(${sheet})`, backgroundPosition: `${FISH_IDS.indexOf(fish) * -64}px 0` }}
    />
  );
}

export function FishBook({ state, onClose }: { state: GameState; onClose: () => void }) {
  const trophies = RARE_FISH.filter((fish) => state.fishLog[fish]).length;
  return (
    <section className="shop fish-book" aria-labelledby="fish-heading">
      <header>
        <h2 id="fish-heading">Fish book</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      <h3>In your basket</h3>
      <ul>
        {COMMON_FISH.map((fish) => {
          const record = state.fishLog[fish];
          return (
            <li key={fish}>
              <Picture fish={fish} known={record !== undefined || state.creel[fish] > 0} />
              <span>
                <strong>{fish}</strong>
                <small>{record ? `caught ${record.caught} · longest ${record.best}cm` : FISH[fish].about}</small>
              </span>
              <em>×{state.creel[fish]}</em>
            </li>
          );
        })}
      </ul>
      <h3>
        Trophy catalogue ({trophies} of {RARE_FISH.length})
      </h3>
      <ul>
        {RARE_FISH.map((fish) => {
          const record = state.fishLog[fish];
          return (
            <li key={fish}>
              <Picture fish={fish} known={record !== undefined} />
              <span>
                <strong>{record ? fish : '???'}</strong>
                <small>
                  {record
                    ? `longest ${record.best}cm · caught ${record.caught} · first on day ${record.day}`
                    : FISH[fish].about}
                </small>
              </span>
              <em>{SALE_PRICES[fish]}c</em>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
