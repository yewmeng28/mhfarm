import { useEffect, useState, type PointerEvent } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import { padDirection } from '../../sim/interaction';

/** Drag from the centre to walk. Shown only on touch screens (see styles.css). */
export function TouchPad({ farm }: { farm: FarmUiStore }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const release = () => {
    farm.setPad({ x: 0, y: 0 });
    setKnob({ x: 0, y: 0 });
  };
  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const direction = padDirection(
      event.clientX - box.left - box.width / 2,
      event.clientY - box.top - box.height / 2,
      12,
    );
    farm.setPad(direction);
    setKnob(direction);
  };

  useEffect(() => () => farm.setPad({ x: 0, y: 0 }), [farm]);

  return (
    <div
      className="pad"
      aria-label="Movement pad"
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
      <div className="knob" style={{ transform: `translate(${knob.x * 32}px, ${knob.y * 32}px)` }} />
    </div>
  );
}
