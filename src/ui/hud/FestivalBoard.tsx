/** The village board once its projects are done: the next festival, or the one on now. */
import type { GameState, GameStore } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { FESTIVALS, KIND_CAP, TIERS } from '../../content/festival';
import { dayOf } from '../../sim/daily';
import { offers, payFor, scoreOf, today, wanted } from '../../sim/festival';
import { nextNotice } from '../../sim/festivalDays';
import { Icon } from './Icon';

export function FestivalBoard({ state, game }: { state: GameState; game: GameStore }) {
  const festival = today(state);
  if (!festival) {
    return <p>No festival just now. The next one will be announced on day {nextNotice(state.festivalsFrom, dayOf(state.minutes))}.</p>;
  }
  const { name, story, goods, keepsake } = FESTIVALS[festival.id];
  if (festival.phase === 'notice') {
    return (
      <>
        <h3>
          {name}: opens on day {festival.opens}
        </h3>
        <p>{story}</p>
        <p>It will be asking for: {wanted(state, festival.id).map((item) => itemName(item, 2)).join(', ')}.</p>
      </>
    );
  }
  const score = scoreOf(state, festival.n);
  const won = state.keepsakes[festival.id] ?? 0;
  const rewards = [
    { at: TIERS.bronze, label: 'Bronze: coins worth half your score' },
    { at: TIERS.silver, label: `Silver: ${keepsake}` },
    { at: TIERS.gold, label: `Gold: gilded ${keepsake.toLowerCase()}` },
  ];
  return (
    <>
      <h3>
        {name}: until day {festival.closes}
      </h3>
      <p>{story}</p>
      <p>
        <strong>Score {score}</strong>
        {score >= TIERS.bronze && ` · ${payFor(score)}c paid`}
      </p>
      <span className="bar tiers" role="img" aria-label={`${score} of ${TIERS.gold}`}>
        <span style={{ width: `${Math.min(100, (score / TIERS.gold) * 100)}%` }} />
        {[TIERS.bronze, TIERS.silver].map((at) => (
          <i key={at} style={{ left: `${(at / TIERS.gold) * 100}%` }} />
        ))}
      </span>
      <ul className="rewards">
        {rewards.map(({ at, label }, i) => (
          <li key={at} className={score >= at || (i > 0 && won >= i) ? 'won' : undefined}>
            <span>
              {label} <small>at {at}</small>
            </span>
          </li>
        ))}
      </ul>
      <p>Each kind counts up to {KIND_CAP}. Fine goods score double.</p>
      <ul>
        {offers(state, festival).map(({ item, points, ordinary, fine }) => (
          <li key={item}>
            <Icon name={item} />
            <span>
              <strong>{itemName(item, 2)}</strong>
              <small>
                {points}/{KIND_CAP}
              </small>
            </span>
            {points >= KIND_CAP ? (
              <em>Done</em>
            ) : (
              <>
                {fine > 0 && (
                  <button type="button" aria-label={`Give fine ${itemName(item, 2)}`} onClick={() => game.offerToFestival(item, true)}>
                    Fine {fine}
                  </button>
                )}
                <button type="button" aria-label={`Give ${itemName(item, 2)}`} disabled={ordinary <= 0} onClick={() => game.offerToFestival(item, false)}>
                  Give {ordinary > 0 ? ordinary : ''}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {goods.length > 0 && score < TIERS.bronze && <p>Coins are paid once you reach Bronze.</p>}
    </>
  );
}
