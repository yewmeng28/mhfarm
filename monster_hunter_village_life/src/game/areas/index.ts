import type { Area, AreaId } from '../../content/areas';
import { FarmView } from './farm';
import { GroveView } from './grove';
import { HouseView } from './house';
import { LakeView } from './lake';
import { MineView } from './mine';
import { PastureView } from './pasture';
import { AreaView, type AreaContext } from './view';

export type { AreaContext, AreaView };

const VIEWS: Record<AreaId, typeof AreaView> = {
  farm: FarmView,
  pasture: PastureView,
  stream: LakeView,
  grove: GroveView,
  mine: MineView,
  house: HouseView,
  // Everything in the kitchen is a fixed place, so it needs nothing of its own.
  kitchen: AreaView,
};

export const createView = (area: Area, context: AreaContext): AreaView => new VIEWS[area.id](context, area);
