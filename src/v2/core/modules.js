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
 * A v2 module. Each module is a folder in src/v2/modules/ and is listed once in src/v2/modules/index.js.
 * @typedef {object} Module
 * @property {string} id
 * @property {ReadonlyArray<import('./page.js').Page>} pages Pages the module runs on.
 * @property {ReadonlyArray<ModuleOption>} [options]
 * @property {(context: ModuleContext) => void} start
 */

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
        for (const option of module.options ?? []) {
            if (keys.has(option.key)) throw new Error(`Duplicate option key: ${option.key}`);
            keys.add(option.key);
        }
    }
    return modules;
}

/**
 * Starts every module for this page. One failing module does not stop the others.
 * @param {ReadonlyArray<Module>} modules
 * @param {ModuleContext} context
 */
export function startModules(modules, context) {
    for (const module of modules) {
        if (!module.pages.includes(context.page)) continue;
        try {
            module.start(context);
        } catch (error) {
            console.error(`LSS-Redesign v2: module ${module.id} failed`, error);
        }
    }
}
