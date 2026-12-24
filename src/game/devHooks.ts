/** What a development preview may change about the game. Unused in the published site. */
import type { AreaId } from '../content/areas';

export interface DevHooks {
  /** Where the preview starts. */
  area: AreaId;
}
