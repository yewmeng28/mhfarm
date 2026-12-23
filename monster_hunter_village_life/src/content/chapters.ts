/** The village's projects, one chapter at a time. Each takes goods and coins and opens something. */
import type { Gift } from '../sim/village';
import type { ExpansionId } from './shop';

export interface Chapter {
  title: string;
  story: string;
  needs: Partial<Record<Gift, number>>;
  opens: ExpansionId;
  done: string;
}

export const CHAPTERS: Chapter[] = [
  {
    title: 'Homestead',
    story: 'The bridge to the honey grove has fallen in. Feed the workers and pay for the timber, and they will mend it.',
    needs: { herb: 15, egg: 20, coins: 400 },
    opens: 'grove',
    done: 'The bridge is mended, and the honey grove is yours. The builders saw something large sniffing round the hives. It may like sweet things.',
  },
  {
    title: 'Still water',
    story: 'The old jetty on the lake has rotted. The builders want feeding, honey for their sweets, and new timber.',
    needs: { herb: 20, egg: 24, wild: 12, coins: 900 },
    opens: 'stream',
    done: 'The jetty stands again. The lake is open for fishing.',
  },
];
