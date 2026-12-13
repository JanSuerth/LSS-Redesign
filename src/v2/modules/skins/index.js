// Skins (#157): the player picks one skin in the LSSR window, and it applies on every page v2 runs on. The body names
// the skin in `data-lssr-skin`; every v2 component reads its colours from the skin's tokens (tokens.js). The SimModus
// skin's look of the overview lives in the sim module, scoped to that attribute.
import { provide } from '../../core/services.js';
import { storeFor } from '../../core/storage.js';
import { controlsCss, missionCss, missionTabsCss, panelHeadCss, windowDepthCss } from './blocks.js';
import { skinOf, skins, tokenCss } from './tokens.js';

/** Storage key of the chosen skin's id. */
export const skinKey = 'skin';

/**
 * What the skins module offers the LSSR window.
 * @typedef {object} SkinService
 * @property {() => ReadonlyArray<import('./tokens.js').Skin>} list
 * @property {() => string} current
 * @property {(id: string) => void} choose
 * @property {(listener: (id: string) => void) => () => void} subscribe
 */

/**
 * Names the skin on a document's body.
 * @param {Document} doc
 * @param {string} id
 */
function mark(doc, id) {
    if (doc.body) doc.body.dataset.lssrSkin = id;
}

/** @type {import('../../core/modules.js').Module} */
export const skinsModule = {
    id: 'skins',
    pages: ['overview', 'mission', 'window', 'other'],
    start({ page, document }) {
        const store = storeFor(location.hostname);
        const overview = page === 'overview';
        const style = document.createElement('style');
        style.id = 'lssr-skins-style';
        // A page in a game window gets the shared blocks too (#182); a page in a tab of its own keeps the game's look.
        if (window.frameElement) document.documentElement.setAttribute('data-lssr-frame', '');
        style.textContent = tokenCss() + controlsCss + missionCss + (overview ? windowDepthCss + panelHeadCss + missionTabsCss : '');
        document.head.append(style);

        let current = skinOf(store.get(skinKey));
        mark(document, current);
        const listeners = new Set();
        const apply = id => {
            current = skinOf(id);
            mark(document, current);
            // The game's open windows are frames of this page: they follow at once.
            for (const frame of document.querySelectorAll('iframe')) {
                try {
                    if (frame.contentDocument?.body?.dataset.lssrSkin) mark(frame.contentDocument, current);
                } catch {
                    // A frame from another origin is never touched.
                }
            }
            for (const listener of listeners) listener(current);
        };
        store.watch(skinKey, apply);
        if (!overview) return;
        /** @type {SkinService} */
        const service = {
            list: () => skins,
            current: () => current,
            choose(id) {
                store.set(skinKey, skinOf(id));
                apply(id);
            },
            subscribe(listener) {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
        };
        provide('skins', service);
    },
};
