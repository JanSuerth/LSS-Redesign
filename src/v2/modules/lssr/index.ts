// The header item opens the LSSR settings window on demand (#171, #271).
import type { Module } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { createHeaderItem, createLssrWindow } from './window.ts';
import { wordsFor } from '../../core/words.ts';

export const lssr: Module = {
    id: 'lssr',
    pages: ['overview'],
    start({ document }) {
        const t = wordsFor(document, 'lssr');
        const link = createHeaderItem(document, t);
        let window: ReturnType<typeof createLssrWindow> | null = null;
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
