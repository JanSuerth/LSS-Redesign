// The native overview panels the desktop places. The game's own nodes move into the tiles, so their counters,
// handlers and live updates stay the game's own.

import { wordsFor } from '../../core/words.ts';

import type { PanelId, Zone } from './layout.ts';

interface Panel {
    id: PanelId;
    /** ID of the native panel. */
    node: string;
    /** ID of the native scrolling body. It fills the tile and scrolls there. */
    body?: string;
    /** Whether the game loads the body's content on scroll. */
    loadsOnScroll?: boolean;
    /** ID of the native heading, which makes room for the panel's grip. */
    heading?: string;
    /** Smallest useful tile in pixels, without the tab bar. */
    minimum: { width: number; height: number };
}

export const panels: readonly Panel[] = [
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

export function panelOf(id: PanelId): Panel {
    return panels.find(panel => panel.id === id)!;
}

/**
 * The tab name in the game's language, English otherwise (locales/*.yml, `desktop.panel`).
 */
export function labelOf(panel: Panel, doc: Document) {
    return wordsFor(doc, 'desktop')(`panel.${panel.id}`);
}

/**
 * A control text in the game's language, English otherwise (locales/*.yml, `desktop`).
 */
export function textOf(doc: Document, key: Zone | 'move' | 'edit' | 'remove' | 'add' | 'addNamed' | 'handle' | 'resize' | 'empty', values: Record<string, string> = {}) {
    return wordsFor(doc, 'desktop')(key, values);
}
