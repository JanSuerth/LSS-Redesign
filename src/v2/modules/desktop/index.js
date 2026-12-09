// The panel desktop (#167): the overview's native panels tile the area below the game's header.
// This step (#168) renders the built-in default preset; resizing, stacking and removing follow in #169.
import { defaultPreset, prune } from './layout.js';
import { panels } from './panels.js';
import { renderDesktop } from './render.js';

/** @type {import('../../core/modules.js').Module} */
export const desktop = {
    id: 'desktop',
    pages: ['overview'],
    start({ document }) {
        const available = new Set(panels.filter(panel => document.getElementById(panel.node)).map(panel => panel.id));
        const tree = prune(defaultPreset(), available);
        if (!tree) return;
        const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
        renderDesktop(document, tree, {
            header: document.querySelector('.navbar-fixed-top') ?? document.getElementById('col_navbar_holder'),
            redrawMap: () => page.map?.invalidateSize?.({ debounceMoveend: true }),
        });
    },
};
