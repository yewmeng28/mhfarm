import { useState } from 'react';
import type { GameState } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { isCompact } from '../../app/stage';
import { MAX_TRUST } from '../../content/balance';
import { HERB } from '../../content/crops';
import { formatTime, MINUTES_PER_DAY } from '../../sim/clock';
import { stockOf, tierFor } from '../../sim/orders';
import { Icon } from './Icon';

const KEY = 'mhfarm.hud';

/** The player's last choice; otherwise folded away on short screens. */
function startsCollapsed(): boolean {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved === 'collapsed';
  } catch {
    // Storage can be blocked; fall through to the default.
  }
  return isCompact();
}

function remember(collapsed: boolean) {
  try {
    localStorage.setItem(KEY, collapsed ? 'collapsed' : 'open');
  } catch {
    // Not remembered, which is harmless.
  }
}

export function StatusPanel({ state, area }: { state: GameState; area: string }) {
  const [collapsed, setCollapsed] = useState(startsCollapsed);
  const { minutes, money, order, trust } = state;
  const clock = formatTime(minutes);
  const hour = Math.floor((minutes % MINUTES_PER_DAY) / 60);
  const have = order ? Math.min(stockOf(state, order.item), order.quantity) : 0;
  const due = order
    ? order.urgent
      ? `RUSH: by ${formatTime(order.dueAt).slice(-5)}`
      : `by end of Day ${Math.ceil(order.dueAt / MINUTES_PER_DAY)}`
    : '';
  const resources = [
    { icon: 'herb', label: HERB.name, value: state.produce },
    { icon: 'egg', label: 'Eggs', value: state.eggs },
    { icon: 'seed', label: 'Seeds', value: state.seeds },
    { icon: 'fertiliser', label: 'Fertiliser', value: state.fertiliser },
    { icon: 'fish', label: 'Fish', value: state.fish },
    { icon: 'honey', label: 'Honey', value: state.honey },
  ] as const;

  const toggle = () => {
    remember(!collapsed);
    setCollapsed(!collapsed);
  };

  return (
    <div className={`status-panel${collapsed ? ' collapsed' : ''}`}>
      <button type="button" className="summary" aria-expanded={!collapsed} onClick={toggle}>
        <span>{area}</span>
        <span>
          <Icon name={hour >= 6 && hour < 18 ? 'sun' : 'moon'} />
          {clock}
        </span>
        <span>
          <Icon name="coin" />
          {money}z
        </span>
        {collapsed && order && (
          <span className={order.urgent ? 'pill urgent' : 'pill'}>
            <Icon name={order.item} />
            <span className="sr">Order </span>
            {have}/{order.quantity}
          </span>
        )}
        <span className="chevron" aria-hidden="true" />
        <span className="sr">{collapsed ? 'Show details' : 'Hide details'}</span>
      </button>

      {!collapsed && (
        <>
          <ul className="chips">
            {resources.map(({ icon, label, value }) => (
              <li key={icon} title={label}>
                <Icon name={icon} />
                <span className="sr">{label} </span>
                {value}
              </li>
            ))}
          </ul>
          <div className={order?.urgent ? 'order urgent' : 'order'}>
            {order ? (
              <>
                <p className="order-title">
                  <Icon name={order.item} />
                  <span className="sr">Order: </span>
                  {`${order.quantity} ${itemName(order.item, order.quantity)} for ${order.client}`}
                </p>
                <p className="progress">
                  <span className="bar">
                    <span style={{ width: `${(have / order.quantity) * 100}%` }} />
                  </span>
                  {have}/{order.quantity}
                </p>
                <p>
                  {due} · pays {order.reward}z
                </p>
              </>
            ) : (
              <p>No order until morning</p>
            )}
            <p className="trust">
              <span role="img" aria-label={`Trust ${trust} of ${MAX_TRUST}`}>
                {Array.from({ length: MAX_TRUST }, (_, i) => (
                  <Icon key={i} name={i < trust ? 'heart' : 'heartEmpty'} />
                ))}
              </span>
              {tierFor(trust).name}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
