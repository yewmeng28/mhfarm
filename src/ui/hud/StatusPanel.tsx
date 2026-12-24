import { useState } from 'react';
import type { GameState } from '../../app/gameStore';
import { itemName, orderGoods } from '../../app/prompts';
import { isCompact } from '../../app/stage';
import { MAX_ORDERS, MAX_TRUST } from '../../content/balance';
import { CROP_IDS, CROPS } from '../../content/crops';
import { HONEY, HONEY_IDS } from '../../content/honey';
import { ORE_IDS, ORES } from '../../content/mine';
import { formatTime, MINUTES_PER_DAY } from '../../sim/clock';
import { dayOf, weatherOn } from '../../sim/daily';
import { heldFor, payFor, readyOrders, stockOf, tierFor } from '../../sim/orders';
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
  const { minutes, money, orders, trust } = state;
  const clock = formatTime(minutes);
  const hour = Math.floor((minutes % MINUTES_PER_DAY) / 60);
  const ready = readyOrders(state).length;
  const rushing = orders.some((order) => order.urgent);
  const due = (order: (typeof orders)[number]) =>
    order.urgent ? `RUSH by ${formatTime(order.dueAt).slice(-5)}` : `Day ${Math.ceil(order.dueAt / MINUTES_PER_DAY)}`;
  const resources = [
    ...CROP_IDS.filter((id) => state.discovered.includes(id)).map((id) => ({ icon: id, label: CROPS[id].name, value: state.produce[id] })),
    { icon: 'egg' as const, label: 'Eggs', value: state.eggs },
    ...(state.areas.includes('pasture') ? [{ icon: 'milk' as const, label: 'Milk', value: state.milk }] : []),
    // Wild honey once there is a grove; the others once there is some.
    ...HONEY_IDS.filter((id) => (id === 'wild' ? state.areas.includes('grove') : state.honey[id] > 0)).map((id) => ({
      icon: id,
      label: HONEY[id].name,
      value: state.honey[id],
    })),
    ...(state.areas.includes('stream') ? [{ icon: 'fish' as const, label: 'Fish', value: stockOf(state, 'fish') }] : []),
    ...ORE_IDS.filter((id) => (id === 'tin' ? state.areas.includes('mine') : state.ore[id] > 0)).map((id) => ({
      icon: id,
      label: ORES[id].name,
      value: state.ore[id],
    })),
    { icon: 'seed' as const, label: 'Seeds', value: CROP_IDS.reduce((sum, id) => sum + state.seeds[id], 0) },
    { icon: 'fertiliser' as const, label: 'Fertiliser', value: state.fertiliser },
  ];

  const toggle = () => {
    remember(!collapsed);
    setCollapsed(!collapsed);
  };

  return (
    <div className={`status-panel${collapsed ? ' collapsed' : ''}`}>
      <button type="button" className="summary" aria-expanded={!collapsed} onClick={toggle}>
        <span>{area}</span>
        <span>
          <Icon name={weatherOn(dayOf(minutes)) === 'rain' ? 'rain' : hour >= 6 && hour < 18 ? 'sun' : 'moon'} />
          {weatherOn(dayOf(minutes)) === 'rain' && <span className="sr">Rain </span>}
          {clock}
        </span>
        <span>
          <Icon name="coin" />
          {money}c
        </span>
        {collapsed && (
          <span className={rushing ? 'pill urgent' : 'pill'}>
            <span className="sr">Orders </span>
            {ready}/{orders.length} ready
          </span>
        )}
        <span className="chevron" aria-hidden="true" />
        <span className="sr">{collapsed ? 'Show details' : 'Hide details'}</span>
      </button>

      {!collapsed && (
        <>
          {state.market && <p className="market">Market day: {itemName(state.market, 2)} pay double</p>}
          <ul className="chips">
            {resources.map(({ icon, label, value }) => (
              <li key={icon} title={label}>
                <Icon name={icon} />
                <span className="sr">{label} </span>
                {value}
              </li>
            ))}
          </ul>
          <div className="order">
            <ul>
              {orders.map((order, index) => {
                const have = Math.min(heldFor(state, order), order.quantity);
                return (
                  <li key={index} className={order.urgent ? 'urgent' : have >= order.quantity ? 'ready' : undefined}>
                    <Icon name={order.item} />
                    <span>
                      <span className="order-title">
                        <span className="sr">Order: </span>
                        {`${orderGoods(order)} for ${order.client}`}
                      </span>
                      <span className="order-detail">
                        {order.fine && 'Special · '}
                        {have}/{order.quantity} · {due(order)} · {payFor(state, order)}c{order.item === state.market && ' ×2 today'}
                      </span>
                      <span className="bar">
                        <span style={{ width: `${(have / order.quantity) * 100}%` }} />
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            {orders.length < MAX_ORDERS && <p className="next-orders">More orders in the morning</p>}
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
