// The native overview panels the desktop places. The game's own nodes move into the tiles, so their counters,
// handlers and live updates stay the game's own.

import { wordsFor } from '../../core/words.js';

/**
 * @typedef {object} Panel
 * @property {import('./layout.js').PanelId} id
 * @property {string} node Id of the native panel.
 * @property {string} [body] Id of the native scrolling body. It fills the tile and scrolls there.
 * @property {boolean} [loadsOnScroll] Whether the game loads the body's content on scroll.
 * @property {string} [heading] Id of the native heading, which makes room for the panel's grip.
 * @property {{ width: number, height: number }} minimum Smallest useful tile in pixels, without the tab bar.
 */

/** @type {ReadonlyArray<Panel>} */
export const panels = [
    { id: 'map', node: 'map_outer', minimum: { width: 240, height: 160 } },
    { id: 'missions', node: 'missions_outer', body: 'missions-panel-body', heading: 'missions-panel-head',
        minimum: { width: 260, height: 160 } },
    { id: 'buildings', node: 'buildings_outer', body: 'building_panel_body', heading: 'building_panel_heading', loadsOnScroll: true,
        minimum: { width: 260, height: 160 } },
    { id: 'chat', node: 'chat_outer', body: 'chat_panel_body', heading: 'chat_panel_heading',
        minimum: { width: 220, height: 140 } },
    { id: 'radio', node: 'radio_outer', body: 'radio_panel_body', heading: 'radio_panel_heading',
        minimum: { width: 220, height: 140 } },
];

/** @param {import('./layout.js').PanelId} id */
export function panelOf(id) {
    return panels.find(panel => panel.id === id);
}

/**
 * The tab name in the game's language, English otherwise (locales/*.yml, `desktop.panel`).
 * @param {Panel} panel
 * @param {Document} doc
 */
export function labelOf(panel, doc) {
    return wordsFor(doc, 'desktop')(`panel.${panel.id}`);
}

/**
 * A control text in the game's language, English otherwise (locales/*.yml, `desktop`).
 * @param {Document} doc
 * @param {'remove' | 'add' | 'addNamed' | 'handle' | 'resize' | 'empty'} key
 * @param {Record<string, string>} [values]
 */
export function textOf(doc, key, values = {}) {
    return wordsFor(doc, 'desktop')(key, values);
}
