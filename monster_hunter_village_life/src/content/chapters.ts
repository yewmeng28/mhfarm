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
    needs: { herb: 5, egg: 6, coins: 100 },
    opens: 'grove',
    done: 'The bridge is mended. The honey grove is yours to tend.',
  },
];
