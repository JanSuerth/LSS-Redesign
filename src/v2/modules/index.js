// The installed modules, in start order. Adding a module means one import and one entry here.
import { checkModules } from '../core/modules.js';
import { desktop } from './desktop/index.js';
import { windows } from './windows/index.js';

export const modules = checkModules([
    desktop,
    windows,
]);
