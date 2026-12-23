import villagers from '../../assets/sprites/villagers.png';
import { PLAYER_FRAME } from '../../content/farmArt';
import { VILLAGERS } from '../../content/villagers';

const SCALE = 4;
/** Head and shoulders are the top rows of a standing frame. */
const HEAD_ROWS = 19;

/** A villager speaking: their face, name and words. */
export function ChatPanel({ who, line, onClose }: { who: string; line: string; onClose: () => void }) {
  const { name, look } = VILLAGERS[who]!;
  const { width, height, columns } = PLAYER_FRAME;
  const sheetRows = Object.keys(VILLAGERS).length * 4;
  return (
    <section className="message chat" aria-live="polite">
      <span
        className="face"
        aria-hidden="true"
        style={{
          width: width * SCALE,
          height: HEAD_ROWS * SCALE,
          backgroundImage: `url(${villagers})`,
          backgroundSize: `${width * columns * SCALE}px ${height * sheetRows * SCALE}px`,
          backgroundPosition: `0 ${-look * 4 * height * SCALE}px`,
        }}
      />
      <div>
        <p>
          <strong>{name}</strong>
          <br />
          {line}
        </p>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </section>
  );
}
