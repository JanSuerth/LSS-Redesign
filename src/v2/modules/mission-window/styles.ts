import { simLogStyle } from './sim-log-style.ts';
import { plannedStyle } from './planned-needs.ts';
import { situationStyle } from './situation.ts';
import { simFleetStyle } from './sim-fleet.ts';
import { simAaoStyle } from './sim-aao.ts';
import { simHeaderStyle } from './sim-header.ts';
import { simPaneStyle, simPeopleStyle, simStyle, simUnitsStyle } from './sim-style.ts';
import { vehicleStyle } from './vehicle-style.ts';
import { aaoStyle } from './aao-style.ts';
import { dispatchStyle } from './dispatch.ts';
import { catalogStyle } from './catalog.ts';
import { filterCss } from './filters.ts';
import { missionStyle } from './style.ts';

export const missionWindowCss = missionStyle + plannedStyle + situationStyle + filterCss + catalogStyle + dispatchStyle + vehicleStyle + aaoStyle
    + simHeaderStyle + simAaoStyle + simFleetStyle + simStyle + simUnitsStyle + simPeopleStyle + simPaneStyle + simLogStyle;
