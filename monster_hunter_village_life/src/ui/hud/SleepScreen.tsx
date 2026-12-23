import { useEffect, useState } from 'react';
import sleepArt from '../../assets/sprites/sleep.png';

const DURATION = 4500;
const TIPS = [
  'A watered crop grows overnight. Water before you turn in.',
  'Fertiliser finishes a growth stage at once. Save some for rush orders.',
  'Fed hens lay in the morning. Unhappy ones do not.',
  'Cleaning the pen gives you fertiliser.',
  'Check the order due date before you go to sleep.',
  'The village board says what the village needs next.',
  'Export your save now and then, from the main menu.',
];

/** The night, shown as a loading-style screen with a picture and a tip. */
export function SleepScreen({ day, onWake }: { day: number; onWake: () => void }) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);

  useEffect(() => {
    const timer = setTimeout(onWake, DURATION);
    return () => clearTimeout(timer);
  }, [onWake]);

  return (
    <button type="button" className="sleep" onClick={onWake}>
      <span className="sleep-art" style={{ backgroundImage: `url(${sleepArt})` }} />
      <span className="zzz" aria-hidden="true">
        <i>z</i>
        <i>z</i>
        <i>Z</i>
      </span>
      <strong>Day {day}</strong>
      <span className="tip">{tip}</span>
      <span className="loading" style={{ animationDuration: `${DURATION}ms` }} />
    </button>
  );
}
