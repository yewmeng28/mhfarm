import type { GameState } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { dayOf, headlines, weatherOn } from '../../sim/daily';
import { Icon } from './Icon';

/** What is different about today, shown on waking. */
export function NewsPanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const day = dayOf(state.minutes);
  return (
    <section className="message news" aria-labelledby="news-heading" aria-live="polite">
      <h2 id="news-heading">
        <Icon name={weatherOn(day) === 'rain' ? 'rain' : 'sun'} />
        Morning of day {day}
      </h2>
      {headlines(state, (item) => itemName(item, 2)).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <button type="button" onClick={onClose}>
        Start the day
      </button>
    </section>
  );
}
