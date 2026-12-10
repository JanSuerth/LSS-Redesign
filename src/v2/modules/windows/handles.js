// What every free window shares (#170, #171): the edges and corners to resize from, a pointer that moves or resizes a
// box once per frame, and the remembered places per window type.
import { readPlaces, resizeBox } from './geometry.js';

/** Storage key: `{ version: 1, places: { [type]: shares } }`. */
export const placesKey = 'windows.places';

const edges = /** @type {const} */ (['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']);
const cursors = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize',
    nw: 'nwse-resize', se: 'nwse-resize' };

/** Edges and corners, half outside the box so they are easy to hit, and the cursor while one is dragged. */
export const handlesCss = `
.lssr-window-edge { position: absolute; z-index: 3; touch-action: none; }
.lssr-window-edge:is([data-edge="n"], [data-edge="s"]) { left: 12px; right: 12px; height: 8px; cursor: ns-resize; }
.lssr-window-edge:is([data-edge="e"], [data-edge="w"]) { top: 12px; bottom: 12px; width: 8px; cursor: ew-resize; }
.lssr-window-edge:is([data-edge="ne"], [data-edge="nw"], [data-edge="se"], [data-edge="sw"]) { width: 16px; height: 16px; }
.lssr-window-edge:is([data-edge="n"], [data-edge="ne"], [data-edge="nw"]) { top: -4px; }
.lssr-window-edge:is([data-edge="s"], [data-edge="se"], [data-edge="sw"]) { bottom: -4px; }
.lssr-window-edge:is([data-edge="e"], [data-edge="ne"], [data-edge="se"]) { right: -4px; }
.lssr-window-edge:is([data-edge="w"], [data-edge="nw"], [data-edge="sw"]) { left: -4px; }
.lssr-window-edge:is([data-edge="ne"], [data-edge="sw"]) { cursor: nesw-resize; }
.lssr-window-edge:is([data-edge="nw"], [data-edge="se"]) { cursor: nwse-resize; }
html[data-lssr-window-drag], html[data-lssr-window-drag] * { cursor: var(--lssr-window-cursor) !important;
    user-select: none !important; }
html[data-lssr-window-drag] iframe { pointer-events: none; }
`;

/**
 * @typedef {import('./geometry.js').Box} Box
 * @typedef {object} Placer
 * @property {() => Box} rect The box now.
 * @property {(rect: Box) => void} place
 * @property {() => void} save
 */

/**
 * Follows one pointer from a control, once per frame, then saves the place.
 * @param {Document} doc
 * @param {HTMLElement} control
 * @param {string} cursor
 * @param {Placer} placer
 * @param {(start: Box, dx: number, dy: number) => Box} next
 */
export function track(doc, control, cursor, placer, next) {
    control.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        control.setPointerCapture(event.pointerId);
        const start = placer.rect();
        const startX = event.clientX;
        const startY = event.clientY;
        const root = doc.documentElement;
        root.style.setProperty('--lssr-window-cursor', cursor);
        root.setAttribute('data-lssr-window-drag', '');
        let request = 0;
        let latest = event;
        const apply = () => placer.place(next(start, latest.clientX - startX, latest.clientY - startY));
        const move = moveEvent => {
            latest = moveEvent;
            request ||= requestAnimationFrame(() => {
                request = 0;
                apply();
            });
        };
        const end = () => {
            control.removeEventListener('pointermove', move);
            control.removeEventListener('pointerup', end);
            control.removeEventListener('pointercancel', end);
            control.removeEventListener('lostpointercapture', end);
            if (request) apply();
            cancelAnimationFrame(request);
            request = 0;
            root.removeAttribute('data-lssr-window-drag');
            placer.save();
        };
        control.addEventListener('pointermove', move);
        control.addEventListener('pointerup', end);
        control.addEventListener('pointercancel', end);
        control.addEventListener('lostpointercapture', end);
    });
}

/**
 * The eight edges and corners a box resizes from. The caller appends them to the box.
 * @param {Document} doc
 * @param {Placer} placer
 * @param {() => Box} area The visible area below the header.
 * @param {() => { width: number, height: number }} minimum
 * @returns {HTMLElement[]}
 */
export function resizeEdges(doc, placer, area, minimum) {
    return edges.map(edge => {
        const zone = doc.createElement('div');
        zone.className = 'lssr-window-edge';
        zone.dataset.edge = edge;
        zone.setAttribute('aria-hidden', 'true');
        track(doc, zone, cursors[edge], placer, (start, dx, dy) => resizeBox(start, edge, dx, dy, area(), minimum()));
        return zone;
    });
}

/**
 * The visible area below the game's header.
 * @param {Document} doc
 * @returns {Box}
 */
export function visibleArea(doc) {
    const root = doc.documentElement;
    const header = parseFloat(getComputedStyle(root).getPropertyValue('--lssr-header'))
        || Math.max(0, doc.querySelector('.navbar-fixed-top')?.getBoundingClientRect().bottom ?? 0);
    return { x: 0, y: header, width: root.clientWidth, height: Math.max(0, root.clientHeight - header) };
}

/**
 * The remembered place of a window type, read fresh, so places another window or tab saved are never lost.
 * @param {import('../../core/storage.js').Store} store
 * @param {import('./geometry.js').WindowType} type
 */
export function placeOf(store, type) {
    return readPlaces(store.get(placesKey))[type];
}

/**
 * @param {import('../../core/storage.js').Store} store
 * @param {import('./geometry.js').WindowType} type
 * @param {import('./geometry.js').Shares} shares
 */
export function savePlace(store, type, shares) {
    store.set(placesKey, { version: 1, places: { ...readPlaces(store.get(placesKey)), [type]: shares } });
}
