import { useEffect, useState } from 'react';
import { formatTime, MINUTES_PER_DAY, nextMorning } from '../../sim/clock';
import sleepArt from '../../assets/sprites/sleep.png';

const DURATION = 4500;
/** By now the screen has faded fully to black. */
const DARK_AFTER = 600;
const TIPS = [
  'A watered crop grows overnight. Water before you turn in.',
  'Fertiliser finishes a growth stage at once. Save some for rush orders.',
  'Fed hens lay in the morning. Unhappy ones do not.',
  'Cleaning the pen gives you fertiliser.',
  'Check the order due date before you go to sleep.',
  'The village board says what the village needs next.',
  'Export your save now and then, from the main menu.',
];

const dayOf = (minutes: number) => Math.floor(minutes / MINUTES_PER_DAY) + 1;
const timeOf = (minutes: number) => formatTime(minutes).slice(-5);

interface Props {
  /** The clock when the player turned in. */
  minutes: number;
  /** Called once nothing behind the screen can be seen. */
  onDark: () => void;
  onWake: () => void;
}

/** The night, shown as a loading-style screen with a picture and a tip. */
export function SleepScreen({ minutes, onDark, onWake }: Props) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  // Held from the start: the clock moves on behind the screen.
  const [from] = useState(minutes);
  const to = nextMorning(from);

  useEffect(() => {
    const dark = setTimeout(onDark, DARK_AFTER);
    const wake = setTimeout(onWake, DURATION);
    return () => {
      clearTimeout(dark);
      clearTimeout(wake);
    };
  }, [onDark, onWake]);

  return (
    <button type="button" className="sleep" onClick={onWake}>
      <span className="sleep-art" style={{ backgroundImage: `url(${sleepArt})` }} />
      <span className="zzz" aria-hidden="true">
        <i>z</i>
        <i>z</i>
        <i>Z</i>
      </span>
      <strong>{dayOf(from) === dayOf(to) ? `Day ${dayOf(to)}` : `Day ${dayOf(from)} → Day ${dayOf(to)}`}</strong>
      <span>
        {timeOf(from)} → {timeOf(to)}
      </span>
      <span className="tip">{tip}</span>
      <span className="loading" style={{ animationDuration: `${DURATION}ms` }} />
    </button>
  );
}
