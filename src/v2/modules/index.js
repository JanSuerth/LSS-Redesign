// The installed modules, in start order. Adding a module means one import and one entry here.
import { checkModules } from '../core/modules.js';
import { desktop } from './desktop/index.js';
import { firstResponder } from './first-responder/index.js';
import { lssr } from './lssr/index.js';
import { missionFeedback } from './mission-feedback/index.js';
import { names } from './names/index.js';
import { sim } from './sim/index.js';
import { skinsModule } from './skins/index.js';
import { windows } from './windows/index.js';

export const modules = checkModules([
    skinsModule,
    desktop,
    windows,
    lssr,
    sim,
    firstResponder,
    missionFeedback,
    names,
]);
