// The native overview panels the desktop places. The game's own nodes move into the tiles, so their counters,
// handlers and live updates stay the game's own.

/**
 * @typedef {object} Panel
 * @property {import('./layout.js').PanelId} id
 * @property {string} node Id of the native panel.
 * @property {string} [body] Id of the native scrolling body, if the game loads content on scroll.
 * @property {Record<string, string>} label Tab name per game language.
 */

/** @type {ReadonlyArray<Panel>} */
export const panels = [
    { id: 'map', node: 'map_outer', label: { de: 'Karte', en: 'Map', nl: 'Kaart' } },
    { id: 'missions', node: 'missions_outer', label: { de: 'Einsätze', en: 'Missions', nl: 'Meldingen' } },
    { id: 'buildings', node: 'buildings_outer', body: 'building_panel_body', label: { de: 'Gebäude', en: 'Buildings', nl: 'Gebouwen' } },
    { id: 'chat', node: 'chat_outer', label: { de: 'Chat', en: 'Chat', nl: 'Chat' } },
    { id: 'radio', node: 'radio_outer', label: { de: 'Funk', en: 'Radio', nl: 'Radio' } },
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
