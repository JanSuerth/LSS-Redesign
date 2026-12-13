// Free, resizable game windows (#170). On the overview the game's window box keeps the place the player gave each
// window type; inside a window its own header moves it.
import { storeFor } from '../../core/storage.js';
import { startBox } from './box.js';
import { startFrame } from './frame.js';

/** @type {import('../../core/modules.js').Module} */
export const windows = {
    id: 'windows',
    pages: ['overview', 'mission', 'window', 'other'],
    start({ page, document }) {
        if (page === 'overview') {
            startBox(document, storeFor(location.hostname));
            return;
        }
        // Only a page shown in the game's window box, not one opened in a tab of its own.
        const frame = window.frameElement;
        if (!frame?.matches('#lightbox_box > iframe')) return;
        // Unlisted routes also use the game's window container and inherit its undersized inline dimensions.
        if (page === 'other' && !document.getElementById('iframe-inside-container')) return;
        startFrame(document, /** @type {HTMLIFrameElement} */ (frame));
    },
};
