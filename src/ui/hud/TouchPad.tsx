import { useEffect, useState, type PointerEvent } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import { isTurned, toStage } from '../../app/stage';
import { clampToRadius, padDirection } from '../../sim/interaction';

const REACH = 36;
const DEAD_ZONE = 12;
const IDLE = { knob: { x: 0, y: 0 }, direction: { x: 0, y: 0 }, held: false };

/** A joystick: the knob follows the thumb. Shown only on touch screens (see styles.css). */
export function TouchPad({ farm }: { farm: FarmUiStore }) {
  const [stick, setStick] = useState(IDLE);
  const { knob, direction, held } = stick;

  const release = () => {
    farm.setPad({ x: 0, y: 0 });
    setStick(IDLE);
  };
  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const { x, y } = toStage(
      event.clientX - box.left - box.width / 2,
      event.clientY - box.top - box.height / 2,
      isTurned(),
    );
    const next = padDirection(x, y, DEAD_ZONE);
    farm.setPad(next);
    setStick({ knob: clampToRadius(x, y, REACH), direction: next, held: true });
  };

  useEffect(() => () => farm.setPad({ x: 0, y: 0 }), [farm]);

  const lit = { up: direction.y < 0, down: direction.y > 0, left: direction.x < 0, right: direction.x > 0 };

  return (
    <div
      className={held ? 'pad held' : 'pad'}
      aria-label="Movement joystick"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        steer(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons > 0) steer(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {Object.entries(lit).map(([name, on]) => (
        <span key={name} className={on ? `arrow ${name} lit` : `arrow ${name}`} />
      ))}
      <div className="knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
