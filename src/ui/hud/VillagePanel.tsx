import type { GameState, GameStore } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { CHAPTERS } from '../../content/chapters';
import { requirements, type Gift } from '../../sim/village';
import { FESTIVALS } from '../../content/festival';
import { today } from '../../sim/festival';
import { FestivalBoard } from './FestivalBoard';
import { Icon, type IconName } from './Icon';

const iconFor = (gift: Gift): IconName => (gift === 'coins' ? 'coin' : (gift as IconName));
/** What the farm board says once the projects are done. */
function festivalNews(state: GameState): string {
  const festival = today(state);
  if (!festival) return 'Nothing more to build. Watch the morning news for word of the next festival.';
  const { name } = FESTIVALS[festival.id];
  return festival.phase === 'open' ? `The ${name} is on in the village square, through the gate.` : `The ${name} opens in the village square on day ${festival.opens}.`;
}

const nameFor = (gift: Gift) => (gift === 'coins' ? 'coins' : itemName(gift, 2));

/** The board on the farm posts the village's projects; the one in the square holds its festivals. */
export function VillagePanel({ state, game, onClose, square = false }: { state: GameState; game: GameStore; onClose: () => void; square?: boolean }) {
  const chapter = CHAPTERS[state.chapter];
  const finished = CHAPTERS[state.chapter - 1];
  return (
    <section className="shop" aria-labelledby="village-heading">
      <header>
        <h2 id="village-heading">Village board</h2>
        <span>
          <Icon name="coin" />
          {state.money}c
        </span>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      {square ? (
        chapter ? (
          <p>Nothing is posted here yet. See to the board on your farm first.</p>
        ) : (
          <FestivalBoard state={state} game={game} />
        )
      ) : (
        <>
      {finished && <p className="done">{finished.done}</p>}
      {chapter ? (
        <>
          <h3>
            Chapter {state.chapter + 1}: {chapter.title}
          </h3>
          <p>{chapter.story}</p>
          <ul>
            {requirements(state).map(({ gift, need, given, have }) => {
              const ready = Math.min(have, need - given);
              return (
                <li key={gift}>
                  <Icon name={iconFor(gift)} />
                  <span>
                    <strong>
                      {nameFor(gift)} {given}/{need}
                    </strong>
                    <small>you have {have}</small>
                  </span>
                  {given >= need ? (
                    <em>Done</em>
                  ) : (
                    <button type="button" aria-label={`Give ${nameFor(gift)}`} disabled={ready <= 0} onClick={() => game.give(gift)}>
                      Give {ready > 0 ? ready : ''}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p>{festivalNews(state)}</p>
      )}
        </>
      )}
    </section>
  );
}
