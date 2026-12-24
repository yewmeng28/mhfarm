import type { GameState, GameStore } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { CHAPTERS } from '../../content/chapters';
import { requirements, type Gift } from '../../sim/village';
import { FestivalBoard } from './FestivalBoard';
import { Icon, type IconName } from './Icon';

const iconFor = (gift: Gift): IconName => (gift === 'coins' ? 'coin' : (gift as IconName));
const nameFor = (gift: Gift) => (gift === 'coins' ? 'coins' : itemName(gift, 2));

export function VillagePanel({ state, game, onClose }: { state: GameState; game: GameStore; onClose: () => void }) {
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
        <FestivalBoard state={state} game={game} />
      )}
    </section>
  );
}
