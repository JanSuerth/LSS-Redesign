// Layout presets (#172): the built-in ones, and the player's own, stored per edition with a name. Pure data, without
// the DOM, so the LSSR window and the export can use them alike.
import { defaultPreset, sanitize } from './layout.js';

/**
 * @typedef {import('./layout.js').Node} Node
 * @typedef {{ id: string, name: string, tree: Node }} OwnPreset
 */

const stack = (panels, active = 0) => ({ type: 'stack', panels, active });

/** Built-in presets, in the order the Layout tab lists them. Their names are in locales/*.yml under `lssr.preset`. */
export const builtInPresets = /** @type {const} */ ([
    { id: 'native', tree: () => defaultPreset() },
    { id: 'map-tabs', tree: () => ({ type: 'split', direction: 'row', shares: [2, 1],
        children: [stack(['map']), stack(['missions', 'buildings', 'chat', 'radio'])] }) },
    { id: 'three-columns', tree: () => ({ type: 'split', direction: 'row', shares: [1, 2, 1], children: [
        stack(['missions', 'buildings']),
        stack(['map']),
        { type: 'split', direction: 'column', shares: [1, 1], children: [stack(['chat']), stack(['radio'])] },
    ] }) },
    { id: 'missions-wide', tree: () => ({ type: 'split', direction: 'row', shares: [2, 1], children: [
        stack(['missions']),
        { type: 'split', direction: 'column', shares: [1, 1, 1], children: [stack(['chat']), stack(['radio']),
            stack(['buildings', 'map'])] },
    ] }) },
]);

/** Longest name of an own preset; longer ones are cut. */
export const nameLength = 40;
/** Most own presets kept; a stored list with more is cut. */
export const presetLimit = 30;

/**
 * Own presets from storage or a backup file. Anything this version cannot read is left out, so a damaged entry never
 * breaks the others. Trees are checked against every panel id, not only this page's: a preset keeps a panel this
 * page lacks.
 * @param {unknown} value
 * @param {ReadonlySet<import('./layout.js').PanelId>} known
 * @returns {OwnPreset[]}
 */
export function readPresets(value, known) {
    if (!value || typeof value !== 'object' || /** @type {{ version?: unknown }} */ (value).version !== 1) return [];
    const list = /** @type {{ presets?: unknown }} */ (value).presets;
    if (!Array.isArray(list)) return [];
    /** @type {OwnPreset[]} */
    const result = [];
    const ids = new Set();
    for (const entry of list.slice(0, presetLimit)) {
        if (!entry || typeof entry !== 'object') continue;
        const { id, name, tree } = /** @type {Record<string, unknown>} */ (entry);
        if (typeof id !== 'string' || !/^[\w-]{1,40}$/u.test(id) || ids.has(id)) continue;
        if (typeof name !== 'string' || !name.trim()) continue;
        const checked = sanitize(tree, known);
        if (!checked) continue;
        ids.add(id);
        result.push({ id, name: cleanName(name), tree: checked });
    }
    return result;
}

/** @param {string} name */
export function cleanName(name) {
    return name.replace(/\s+/gu, ' ').trim().slice(0, nameLength);
}

/** A new id that none of the presets has. */
export function newId(presets) {
    const taken = new Set(presets.map(preset => preset.id));
    let id;
    do id = `own-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`; while (taken.has(id));
    return id;
}
