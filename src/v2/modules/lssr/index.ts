// The header item opens the LSSR settings window on demand (#171, #271), or once by itself for new release notes (#159).
import type { Module } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { showNewChanges } from './changelog.ts';
import { createHeaderItem, createLssrWindow } from './window.ts';
import { wordsFor } from '../../core/words.ts';

export const lssr: Module = {
    id: 'lssr',
    pages: ['overview'],
    start({ document }) {
        const t = wordsFor(document, 'lssr');
        const link = createHeaderItem(document, t);
        const store = storeFor(location.hostname);
        let window: ReturnType<typeof createLssrWindow> | null = null;
        // Built on the first open, so the overview starts without it.
        const getWindow = () => {
            if (!window) {
                window = createLssrWindow(document, store, t);
                window.onToggle(open => link.setAttribute('aria-expanded', String(open)));
            }
            return window;
        };
        link.addEventListener('click', event => {
            event.preventDefault();
            getWindow().toggle(link);
        });
        // A window the player already opened stays on its tab.
        showNewChanges(document, store, () => {
            if (!window) getWindow().openChangelog(link);
        });
    },
};
