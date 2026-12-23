import icons from '../../assets/sprites/icons.png';

/** In the order tools/art/generate.mjs writes them. */
const NAMES = ['coin', 'herb', 'egg', 'seed', 'fertiliser', 'sun', 'moon', 'heart', 'heartEmpty', 'fish', 'wild', 'clearleaf', 'emberleaf', 'worm', 'glow', 'jasmine', 'hibiscus', 'torch', 'tin', 'silver', 'sapphire', 'milk', 'custard', 'honeycake', 'bluemilk', 'sambal', 'rain', 'speaker', 'speakerOff', 'note'] as const;
export type IconName = (typeof NAMES)[number];

/** A decorative pixel icon; put the words next to it. */
export function Icon({ name }: { name: IconName }) {
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ backgroundImage: `url(${icons})`, backgroundPosition: `${NAMES.indexOf(name) * -24}px 0` }}
    />
  );
}
