import type { Area, AreaId } from '../../content/areas';
import { FarmView } from './farm';
import { GroveView } from './grove';
import { HouseView } from './house';
import { KitchenView } from './kitchen';
import { LakeView } from './lake';
import { MineView } from './mine';
import { PastureView } from './pasture';
import { VillageView } from './village';
import { AreaView, type AreaContext } from './view';

export type { AreaContext, AreaView };

const VIEWS: Record<AreaId, typeof AreaView> = {
  farm: FarmView,
  pasture: PastureView,
  stream: LakeView,
  grove: GroveView,
  mine: MineView,
  house: HouseView,
  kitchen: KitchenView,
  village: VillageView,
};

export const createView = (area: Area, context: AreaContext): AreaView => new VIEWS[area.id](context, area);
