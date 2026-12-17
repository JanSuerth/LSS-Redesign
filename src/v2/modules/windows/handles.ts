// What every free window shares (#170, #171): the edges and corners to resize from, a pointer that moves or resizes a
// box once per frame, and the remembered places per window type.
import type { Store } from '../../core/storage.ts';
import { readPlaces, resizeBox, type Box, type Edge, type Shares, type WindowType } from './geometry.ts';

/** Storage key: `{ version: 1, places: { [type]: shares } }`. */
export const placesKey = 'windows.places';

const edges: readonly Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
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

interface Placer {
    /** The box now. */
    rect: () => Box;
    place: (rect: Box) => void;
    save: () => void;
}

/** Follows one pointer from a control, once per frame, then saves the place. */
export function track(doc: Document, control: HTMLElement, cursor: string, placer: Placer,
    next: (start: Box, dx: number, dy: number) => Box) {
    control.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        control.setPointerCapture(event.pointerId);
        const parent = control.parentElement;
        const start = placer.rect();
        const startX = event.clientX;
        const startY = event.clientY;
        const root = doc.documentElement;
        root.style.setProperty('--lssr-window-cursor', cursor);
        root.setAttribute('data-lssr-window-drag', '');
        let request = 0;
        let latest = event;
        const current = () => control.isConnected && control.parentElement === parent;
        const apply = () => {
            if (current()) placer.place(next(start, latest.clientX - startX, latest.clientY - startY));
        };
        const move = (moveEvent: PointerEvent) => {
            if (moveEvent.pointerId !== event.pointerId) return;
            latest = moveEvent;
            request ||= requestAnimationFrame(() => {
                request = 0;
                apply();
            });
        };
        // Removing the box retargets lostpointercapture to the document.
        const end = (up: PointerEvent) => {
            if (up.pointerId !== event.pointerId) return;
            control.removeEventListener('pointermove', move);
            doc.removeEventListener('pointerup', end, true);
            doc.removeEventListener('pointercancel', end, true);
            doc.removeEventListener('lostpointercapture', end, true);
            if (request) apply();
            cancelAnimationFrame(request);
            request = 0;
            root.removeAttribute('data-lssr-window-drag');
            if (current()) placer.save();
        };
        control.addEventListener('pointermove', move);
        doc.addEventListener('pointerup', end, true);
        doc.addEventListener('pointercancel', end, true);
        doc.addEventListener('lostpointercapture', end, true);
    });
}

/** The eight edges and corners a box resizes from. The caller appends them to the box. */
export function resizeEdges(doc: Document, placer: Placer, area: () => Box, minimum: () => Pick<Box, 'width' | 'height'>) {
    return edges.map(edge => {
        const zone = doc.createElement('div');
        zone.className = 'lssr-window-edge';
        zone.dataset.edge = edge;
        zone.setAttribute('aria-hidden', 'true');
        track(doc, zone, cursors[edge], placer, (start, dx, dy) => resizeBox(start, edge, dx, dy, area(), minimum()));
        return zone;
    });
}

/** The visible area below the game's header. */
export function visibleArea(doc: Document): Box {
    const root = doc.documentElement;
    const header = parseFloat(getComputedStyle(root).getPropertyValue('--lssr-header'))
        || Math.max(0, doc.querySelector('.navbar-fixed-top')?.getBoundingClientRect().bottom ?? 0);
    return { x: 0, y: header, width: root.clientWidth, height: Math.max(0, root.clientHeight - header) };
}

/** The remembered place of a window type, read fresh, so places another window or tab saved are never lost. */
export function placeOf(store: Store, type: WindowType) {
    return readPlaces(store.get(placesKey))[type];
}

export function savePlace(store: Store, type: WindowType, shares: Shares) {
    store.set(placesKey, { version: 1, places: { ...readPlaces(store.get(placesKey)), [type]: shares } });
}
