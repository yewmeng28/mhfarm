import { FEET, type Point, type Rect } from './movement';

export interface Interactable {
  id: string;
  /** Verb phrase for the prompt. */
  label: string;
  message: string;
  /** The player is in reach when their feet overlap one of these, in map pixels. */
  zones: Rect[];
}

export function nearby(position: Point, items: Interactable[]): Interactable | null {
  const left = position.x - FEET.width / 2;
  const top = position.y - FEET.height;
  return (
    items.find(({ zones }) =>
      zones.some(
        (z) => left < z.x + z.width && left + FEET.width > z.x && top < z.y + z.height && position.y > z.y,
      ),
    ) ?? null
  );
}

/** Keeps the joystick knob within `radius` of the centre. */
export function clampToRadius(x: number, y: number, radius: number): Point {
  const distance = Math.hypot(x, y);
  return distance <= radius ? { x, y } : { x: (x / distance) * radius, y: (y / distance) * radius };
}

/** Turns a touch offset from the centre of the pad into 8-way movement. */
export function padDirection(x: number, y: number, deadZone: number): Point {
  if (Math.hypot(x, y) < deadZone) return { x: 0, y: 0 };
  const angle = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
  return { x: Math.round(Math.cos(angle)) || 0, y: Math.round(Math.sin(angle)) || 0 };
}
