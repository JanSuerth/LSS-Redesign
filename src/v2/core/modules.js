import { provide } from './services.js';
import { storeFor } from './storage.js';

/**
 * An option a module offers in the LSSR window. The settings view and the export are built from these entries,
 * so a module that is not installed adds nothing.
 * @typedef {object} ModuleOption
 * @property {string} key Storage key, unique across modules.
 * @property {'boolean'} type
 * @property {boolean} fallback Value while the player has not chosen one.
 */

/**
 * @typedef {object} ModuleContext
 * @property {import('./page.js').Page} page
 * @property {Document} document
 */

/**
 * What a feature shows in the LSSR window's Features tab (#160): its name and purpose beside its switch, and its own
 * settings below the switch while it is on.
 * @typedef {object} FeatureEntry
 * @property {string} name
 * @property {string} about
 * @property {() => HTMLElement} [settings] Built the first time the feature is on while the tab is open.
 */

/**
 * @typedef {object} FeatureContext
 * @property {Document} document The overview, where the LSSR window is.
 * @property {import('./storage.js').Store} store The store of this game edition.
 */

/**
 * A v2 module. Each module is a folder in src/v2/modules/ and is listed once in src/v2/modules/index.js.
 * @typedef {object} Module
 * @property {string} id
 * @property {ReadonlyArray<import('./page.js').Page>} pages Pages the module runs on.
 * @property {ReadonlyArray<ModuleOption>} [options]
 * @property {(context: FeatureContext) => FeatureEntry} [feature] Makes the module a feature the player turns on in
 *   the Features tab. A feature is off until then and does not start while it is off.
 * @property {Readonly<Record<string, (value: unknown) => import('./storage.js').StorageValue>>} [backup] The storage
 *   keys of the feature's own settings that a backup holds, each with the function that validates a stored value.
 * @property {(context: ModuleContext) => void} start
 */

/** Storage key of a feature's switch, per edition. */
export const featureKey = id => `feature.${id}`;

/**
 * Whether the player turned a feature on in this edition. Features are off by default.
 * @param {import('./storage.js').Store} store
 * @param {string} id
 */
export const featureOn = (store, id) => store.get(featureKey(id)) === true;

/**
 * Checks the module list once, so a duplicate id or option key fails the build's tests instead of a player's game.
 * @param {ReadonlyArray<Module>} modules
 */
export function checkModules(modules) {
    const ids = new Set();
    const keys = new Set();
    for (const module of modules) {
        if (ids.has(module.id)) throw new Error(`Duplicate module id: ${module.id}`);
        ids.add(module.id);
        const own = (module.options ?? []).map(option => option.key);
        if (module.feature) own.push(featureKey(module.id));
        for (const key of own) {
            if (keys.has(key)) throw new Error(`Duplicate option key: ${key}`);
            keys.add(key);
        }
    }
    return modules;
}

/**
 * Starts every module for this page. One failing module does not stop the others. A feature that is off does not
 * start; switching it on applies to pages opened afterwards, such as the next mission window. The features are offered
 * to the LSSR window as the service `features`.
 * @param {ReadonlyArray<Module>} modules
 * @param {ModuleContext} context
 */
export function startModules(modules, context) {
    const features = modules.filter(module => module.feature);
    provide('features', features);
    const store = features.length ? storeFor(context.document.location?.hostname ?? location.hostname) : null;
    for (const module of modules) {
        if (!module.pages.includes(context.page)) continue;
        if (module.feature && !featureOn(/** @type {import('./storage.js').Store} */ (store), module.id)) continue;
        try {
            module.start(context);
        } catch (error) {
            console.error(`LSS-Redesign v2: module ${module.id} failed`, error);
        }
    }
}
