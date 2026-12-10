// The native overview panels the desktop places. The game's own nodes move into the tiles, so their counters,
// handlers and live updates stay the game's own.

/**
 * @typedef {object} Panel
 * @property {import('./layout.js').PanelId} id
 * @property {string} node Id of the native panel.
 * @property {string} [body] Id of the native scrolling body. It fills the tile and scrolls there.
 * @property {boolean} [loadsOnScroll] Whether the game loads the body's content on scroll.
 * @property {string} [heading] Id of the native heading, which makes room for the panel's grip.
 * @property {{ width: number, height: number }} minimum Smallest useful tile in pixels, without the tab bar.
 * @property {Record<string, string>} label Tab name per game language.
 */

/** @type {ReadonlyArray<Panel>} */
export const panels = [
    { id: 'map', node: 'map_outer', minimum: { width: 240, height: 160 }, label: { de: 'Karte', en: 'Map', nl: 'Kaart' } },
    { id: 'missions', node: 'missions_outer', body: 'missions-panel-body', heading: 'missions-panel-head',
        minimum: { width: 260, height: 160 }, label: { de: 'Einsätze', en: 'Missions', nl: 'Meldingen' } },
    { id: 'buildings', node: 'buildings_outer', body: 'building_panel_body', heading: 'building_panel_heading', loadsOnScroll: true,
        minimum: { width: 260, height: 160 }, label: { de: 'Gebäude', en: 'Buildings', nl: 'Gebouwen' } },
    { id: 'chat', node: 'chat_outer', body: 'chat_panel_body', heading: 'chat_panel_heading',
        minimum: { width: 220, height: 140 }, label: { de: 'Chat', en: 'Chat', nl: 'Chat' } },
    { id: 'radio', node: 'radio_outer', body: 'radio_panel_body', heading: 'radio_panel_heading',
        minimum: { width: 220, height: 140 }, label: { de: 'Funk', en: 'Radio', nl: 'Radio' } },
];

/** @param {import('./layout.js').PanelId} id */
export function panelOf(id) {
    return panels.find(panel => panel.id === id);
}

// The desktop's own controls. Localization moves to the shared files in #161.
const words = {
    de: { remove: '{panel} entfernen', add: 'Panel hinzufügen', addNamed: '+ {panel} hinzufügen',
        handle: '{panel} verschieben oder Menü öffnen', resize: 'Größe ändern', empty: 'Alle Panels sind entfernt.' },
    en: { remove: 'Remove {panel}', add: 'Add panel', addNamed: '+ Add {panel}',
        handle: 'Move {panel} or open its menu', resize: 'Resize', empty: 'All panels are removed.' },
    nl: { remove: '{panel} verwijderen', add: 'Paneel toevoegen', addNamed: '+ {panel} toevoegen',
        handle: '{panel} verplaatsen of menu openen', resize: 'Grootte wijzigen', empty: 'Alle panelen zijn verwijderd.' },
};

/** The game's language, as far as the desktop knows it. */
function languageOf(doc) {
    return doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
}

/**
 * The tab name in the game's language, English otherwise.
 * @param {Panel} panel
 * @param {Document} doc
 */
export function labelOf(panel, doc) {
    return panel.label[languageOf(doc)] ?? panel.label.en;
}

/**
 * A control text in the game's language, English otherwise.
 * @param {Document} doc
 * @param {keyof typeof words.en} key
 * @param {Record<string, string>} [values]
 */
export function textOf(doc, key, values = {}) {
    const text = (words[languageOf(doc)] ?? words.en)[key];
    return text.replace(/\{(\w+)\}/gu, (whole, name) => values[name] ?? whole);
}
