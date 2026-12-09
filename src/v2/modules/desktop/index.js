// The panel desktop (#167): the overview's native panels tile the area below the game's header. The player resizes,
// stacks, docks and removes them (#169); the layout is stored per edition and applies live in every open game tab.
import { provide } from '../../core/services.js';
import { storeFor } from '../../core/storage.js';
import { addPanel, defaultPreset, panelsIn, prune, removePanel, sanitize } from './layout.js';
import { labelOf, panelOf, panels } from './panels.js';
import { renderDesktop } from './render.js';

/** Storage key of the layout. The value is `{ version: 1, tree }`; a `null` tree means every panel was removed. */
const layoutKey = 'desktop.layout';

/**
 * What the desktop offers other modules (core/services.js): its panels, to show or hide them, and the default layout.
 * @typedef {object} DesktopService
 * @property {() => Array<{ id: import('./layout.js').PanelId, label: string, shown: boolean }>} panels
 * @property {(id: import('./layout.js').PanelId, visible: boolean) => void} show
 * @property {() => void} reset
 * @property {(listener: () => void) => () => void} subscribe
 */

/** @type {import('../../core/modules.js').Module} */
export const desktop = {
    id: 'desktop',
    pages: ['overview'],
    start({ document }) {
        const available = panels.filter(panel => document.getElementById(panel.node)).map(panel => panel.id);
        if (!available.length) return;
        const availableSet = new Set(available);
        const store = storeFor(location.hostname);
        // Without a stored layout, or with one this version cannot read, the default preset applies. Only a stored
        // `null` tree is the empty desktop.
        const read = value => {
            if (value && typeof value === 'object' && value.version === 1) {
                if (value.tree === null) return null;
                const tree = sanitize(value.tree, availableSet);
                if (tree) return tree;
            }
            return prune(defaultPreset(), availableSet);
        };
        const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
        /** The layout shown now, and who wants to know when it changes (the LSSR window). */
        let current = read(store.get(layoutKey));
        /** @type {Set<() => void>} */
        const listeners = new Set();
        const changed = tree => {
            current = tree;
            for (const listener of listeners) listener();
        };
        const view = renderDesktop(document, {
            available,
            header: document.querySelector('.navbar-fixed-top') ?? document.getElementById('col_navbar_holder'),
            redrawMap: () => page.map?.invalidateSize?.({ debounceMoveend: true }),
            onChange: tree => {
                store.set(layoutKey, { version: 1, tree });
                changed(tree);
            },
        });
        view.show(current);
        store.watch(layoutKey, value => {
            const tree = read(value);
            view.show(tree, { keepActive: true });
            changed(tree);
        });
        /** Applies a layout from outside the desktop, as a player's own change. */
        const apply = tree => {
            view.show(tree, { keepActive: true });
            store.set(layoutKey, { version: 1, tree });
            changed(tree);
        };
        provide('desktop', /** @type {DesktopService} */ ({
            panels: () => {
                const shown = current ? panelsIn(current) : [];
                return available.map(id => ({ id, label: labelOf(panelOf(id), document), shown: shown.includes(id) }));
            },
            show(id, visible) {
                const shown = current ? panelsIn(current).includes(id) : false;
                if (visible === shown) return;
                apply(visible ? addPanel(current, id) : removePanel(current, id));
            },
            reset: () => apply(prune(defaultPreset(), availableSet)),
            subscribe(listener) {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
        }));
    },
};
