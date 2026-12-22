/**
 * The "stage" is the area the game is drawn in. It is always landscape on a phone: held
 * upright, the stage is turned a quarter turn, because iPhones cannot lock rotation.
 */
export interface Stage {
  turned: boolean;
  width: number;
  height: number;
  /** Small screens use the tighter layout. */
  compact: boolean;
}

export function stageFor(width: number, height: number, uprightPhone: boolean): Stage {
  const turned = uprightPhone && height > width;
  const stage = turned ? { width: height, height: width } : { width, height };
  return { turned, ...stage, compact: stage.width <= 600 || stage.height <= 500 };
}

/** Turns an offset measured on the screen into one measured on the stage. */
export const toStage = (x: number, y: number, turned: boolean) => (turned ? { x: y, y: -x || 0 } : { x, y });

/** Tells the stylesheet, and anything else that asks, how the stage is laid out. */
export function markStage({ turned, width, height, compact }: Stage, root = document.documentElement): void {
  root.classList.toggle('turned', turned);
  root.classList.toggle('compact', compact);
  root.style.setProperty('--stage-width', `${width}px`);
  root.style.setProperty('--stage-height', `${height}px`);
}

export const isTurned = (): boolean => document.documentElement.classList.contains('turned');
export const isCompact = (): boolean => document.documentElement.classList.contains('compact');
