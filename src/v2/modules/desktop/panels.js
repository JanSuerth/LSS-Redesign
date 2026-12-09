// The native overview panels the desktop places. The game's own nodes move into the tiles, so their counters,
// handlers and live updates stay the game's own.

/**
 * @typedef {object} Panel
 * @property {import('./layout.js').PanelId} id
 * @property {string} node Id of the native panel.
 * @property {string} [body] Id of the native scrolling body. It fills the tile and scrolls there.
 * @property {boolean} [loadsOnScroll] Whether the game loads the body's content on scroll.
 * @property {Record<string, string>} label Tab name per game language.
 */

/** @type {ReadonlyArray<Panel>} */
export const panels = [
    { id: 'map', node: 'map_outer', label: { de: 'Karte', en: 'Map', nl: 'Kaart' } },
    { id: 'missions', node: 'missions_outer', body: 'missions-panel-body', label: { de: 'Einsätze', en: 'Missions', nl: 'Meldingen' } },
    { id: 'buildings', node: 'buildings_outer', body: 'building_panel_body', loadsOnScroll: true, label: { de: 'Gebäude', en: 'Buildings', nl: 'Gebouwen' } },
    { id: 'chat', node: 'chat_outer', body: 'chat_panel_body', label: { de: 'Chat', en: 'Chat', nl: 'Chat' } },
    { id: 'radio', node: 'radio_outer', body: 'radio_panel_body', label: { de: 'Funk', en: 'Radio', nl: 'Radio' } },
];

/**
 * The tab name in the game's language, English otherwise. Localization moves to the shared files in #161.
 * @param {Panel} panel
 * @param {Document} doc
 */
export function labelOf(panel, doc) {
    const language = doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
    return panel.label[language] ?? panel.label.en;
}
