import { useSyncExternalStore } from 'react';
import { sound, type SoundMode } from '../../audio/sound';
import { Icon, type IconName } from './Icon';

const LOOK: Record<SoundMode, { icon: IconName; label: string }> = {
  all: { icon: 'note', label: 'Sound: music and effects' },
  effects: { icon: 'speaker', label: 'Sound: effects only' },
  off: { icon: 'speakerOff', label: 'Sound: off' },
};

/** Goes round music and effects, effects only, and silence. */
export function SoundButton() {
  const mode = useSyncExternalStore(sound.subscribe, sound.mode);
  const { icon, label } = LOOK[mode];
  return (
    <button type="button" className="book-button sound-button" title={label} onClick={() => sound.cycle()}>
      <Icon name={icon} />
      <span className="sr">{label}</span>
    </button>
  );
}
