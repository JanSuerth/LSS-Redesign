// The panel desktop (#167): the overview's native panels tile the area below the game's header. The player resizes,
// stacks, docks and removes them (#169); the layout is stored per edition and applies live in every open game tab.
import { storeFor } from '../../core/storage.js';
import { defaultPreset, prune, sanitize } from './layout.js';
import { panels } from './panels.js';
import { renderDesktop } from './render.js';

/** Storage key of the layout. The value is `{ version: 1, tree }`; a `null` tree means every panel was removed. */
const layoutKey = 'desktop.layout';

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
        const view = renderDesktop(document, {
            available,
            header: document.querySelector('.navbar-fixed-top') ?? document.getElementById('col_navbar_holder'),
            redrawMap: () => page.map?.invalidateSize?.({ debounceMoveend: true }),
            onChange: tree => store.set(layoutKey, { version: 1, tree }),
        });
        view.show(read(store.get(layoutKey)));
        store.watch(layoutKey, value => view.show(read(value), { keepActive: true }));
    },
};
