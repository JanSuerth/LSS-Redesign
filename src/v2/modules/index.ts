// The installed modules, in start order. Adding a module means one import and one entry here.
import { checkModules } from '../core/modules.ts';
import { desktop } from './desktop/index.ts';
import { firstResponder } from './first-responder/index.ts';
import { lssr } from './lssr/index.ts';
import { missionFeedback } from './mission-feedback/index.ts';
import { missionWindow } from './mission-window/index.ts';
import { missionFeatures } from './mission-window/replies.ts';
import { names } from './names/index.ts';
import { sim } from './sim/index.ts';
import { skinsModule } from './skins/index.ts';
import { windows } from './windows/index.ts';

export const modules = checkModules([
    skinsModule,
    desktop,
    windows,
    lssr,
    sim,
    firstResponder,
    missionFeedback,
    ...missionFeatures,
    missionWindow,
    names,
]);
