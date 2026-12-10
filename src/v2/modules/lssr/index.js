// The LSSR window (#171): one item in the game's header opens our settings in a free window, with the tabs Layout,
// Redesign, Features and Backup. Layout holds the presets and panels, Backup the export (#172); Redesign and Features
// follow with the modules that offer options.
import { storeFor } from '../../core/storage.js';
import { createHeaderItem, createLssrWindow } from './window.js';
import { wordsFor } from '../../core/words.js';

/** @type {import('../../core/modules.js').Module} */
export const lssr = {
    id: 'lssr',
    pages: ['overview'],
    start({ document }) {
        const t = wordsFor(document, 'lssr');
        const link = createHeaderItem(document, t);
        /** @type {ReturnType<typeof createLssrWindow> | null} */
        let window = null;
        link.addEventListener('click', event => {
            event.preventDefault();
            // Built on the first open, so the overview starts without it.
            if (!window) {
                window = createLssrWindow(document, storeFor(location.hostname), t);
                window.onToggle(open => link.setAttribute('aria-expanded', String(open)));
            }
            window.toggle(link);
        });
    },
};
