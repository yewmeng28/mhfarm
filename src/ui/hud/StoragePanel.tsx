import type { GameState } from '../../app/gameStore';
import { LAYING_HAPPINESS, MAX_HENS, MAX_HIVES, MAX_MOSSOAS } from '../../content/balance';
import { CROP_IDS, CROPS } from '../../content/crops';
import { COMMON_FISH } from '../../content/fish';
import { HONEY, HONEY_IDS } from '../../content/honey';
import { ORE_IDS, ORES } from '../../content/mine';
import { DISH_IDS, DISHES } from '../../content/recipes';
import { FESTIVAL_IDS, FESTIVALS } from '../../content/festival';
import { BAIT_IDS, BAITS, EXPANSION_IDS, EXPANSIONS } from '../../content/shop';
import { Icon, type IconName } from './Icon';

interface Entry {
  icon?: IconName;
  name: string;
  count: number | string;
}

const mood = (happiness: number) => (happiness >= 75 ? 'delighted' : happiness >= LAYING_HAPPINESS ? 'content' : 'unhappy');

/** Everything the player owns, by kind. */
function shelves(state: GameState): { title: string; entries: Entry[] }[] {
  const land = EXPANSION_IDS.filter((id) => state.areas.includes(id));
  return [
    {
      title: 'Animals',
      entries: [
        { icon: 'egg', name: `Kukuria: ${state.hens.map((h) => `${h.name} (${mood(h.happiness)})`).join(', ')}`, count: `${state.hens.length}/${MAX_HENS}` },
        ...(state.areas.includes('pasture')
          ? [{ icon: 'milk' as const, name: `Mossoa: ${state.mossoas.map((m) => mood(m.happiness)).join(', ')}`, count: `${state.mossoas.length}/${MAX_MOSSOAS}` }]
          : []),
        ...(state.areas.includes('grove') ? [{ icon: 'wild' as const, name: 'Beehives', count: `${state.hives.length}/${MAX_HIVES}` }] : []),
        ...(state.tengguliCalmed
          ? [{ icon: 'heart' as const, name: state.tengguliHelps ? 'Helper: Tengguli (faster bees, gathers honey)' : 'Friend: Tengguli (faster bees)', count: '' }]
          : []),
        ...(state.nawabulanCalmed
          ? [{ icon: 'heart' as const, name: state.nawabulanHelps ? 'Helper: Nawabulan (more fish, waters the beds)' : 'Friend: Nawabulan (more fish)', count: '' }]
          : []),
        ...(state.tingulirCalmed
          ? [{ icon: 'heart' as const, name: state.tingulirHelps ? 'Helper: Tingulir (calms the herd, milks)' : 'Friend: Tingulir (calms the herd)', count: '' }]
          : []),
        ...(state.lomborongCalmed
          ? [{ icon: 'heart' as const, name: state.lomborongHelps ? 'Helper: Lomborong (quicker seams, digs)' : 'Friend: Lomborong (quicker seams)', count: '' }]
          : []),
      ],
    },
    {
      title: 'Crops',
      entries: CROP_IDS.filter((id) => state.discovered.includes(id)).flatMap((id) => [
        { icon: id, name: CROPS[id].name, count: state.nawabulanHelps && state.fine[id] > 0 ? `${state.produce[id]} (${state.fine[id]} fine)` : state.produce[id] },
        { icon: 'seed' as const, name: `${CROPS[id].name} seed`, count: state.seeds[id] },
      ]),
    },
    {
      title: 'Goods',
      entries: [
        { icon: 'egg' as const, name: 'Eggs', count: state.eggs },
        { icon: 'milk' as const, name: 'Milk', count: state.tingulirHelps && state.fine.milk > 0 ? `${state.milk} (${state.fine.milk} fine)` : state.milk },
        ...HONEY_IDS.map((id) => ({
          icon: id,
          name: HONEY[id].name,
          // Which jars are the player's own only matters once someone else gathers too.
          count: state.tengguliHelps && state.fine[id] > 0 ? `${state.honey[id]} (${state.fine[id]} fine)` : state.honey[id],
        })),
        ...COMMON_FISH.map((fish) => ({ icon: 'fish' as const, name: fish, count: state.creel[fish] })),
        ...ORE_IDS.map((id) => ({ icon: id, name: ORES[id].name, count: state.lomborongHelps && state.fine[id] > 0 ? `${state.ore[id]} (${state.fine[id]} fine)` : state.ore[id] })),
      ].filter(({ count }) => count !== 0),
    },
    {
      title: 'Dishes',
      entries: DISH_IDS.filter((id) => state.dishes[id] > 0).map((id) => ({ icon: id, name: DISHES[id].name, count: state.dishes[id] })),
    },
    {
      title: 'Supplies',
      entries: [
        { icon: 'fertiliser', name: 'Fertiliser', count: state.fertiliser },
        ...BAIT_IDS.filter((id) => state.bait[id] > 0).map((id) => ({ icon: id, name: BAITS[id].name, count: state.bait[id] })),
      ],
    },
    { title: 'Land', entries: land.map((id) => ({ name: EXPANSIONS[id].name, count: '' })) },
    // Only once something has been won, so festivals stay a surprise until then.
    ...(Object.keys(state.keepsakes).length === 0
      ? []
      : [
          {
            title: 'Keepsakes',
            entries: FESTIVAL_IDS.filter((id) => state.keepsakes[id]).map((id) => ({
              name: state.keepsakes[id] === 2 ? `Gilded ${FESTIVALS[id].keepsake.toLowerCase()}` : FESTIVALS[id].keepsake,
              count: '',
            })),
          },
        ]),
  ];
}

export function StoragePanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  return (
    <section className="shop storage" aria-labelledby="storage-heading">
      <header>
        <h2 id="storage-heading">Storage chest</h2>
        <span>
          <Icon name="coin" />
          {state.money}c
        </span>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </header>
      {shelves(state).map(({ title, entries }) => (
        <div key={title}>
          <h3>{title}</h3>
          {entries.length === 0 && <p>Nothing yet.</p>}
          <ul>
            {entries.map(({ icon, name, count }) => (
              <li key={name}>
                {icon ? <Icon name={icon} /> : <span className="icon" />}
                <span>{name}</span>
                <em>{count}</em>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
