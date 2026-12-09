// The game's window box on the overview (#170). The game reuses one `#lightbox_box` for mission, vehicle and building
// windows and rewrites its inline size and position on every open. This side re-applies the size and position the
// player last gave that window type, moves the box when the frame reports a drag on the window's own header
// or the grip at its start (frame.js), and resizes it from every edge and corner. There is no backdrop: the
// map and the panels stay usable while a window is open.
import { defaultBox, fit, fromShares, minimumSizes, readPlaces, resizeBox, toShares, typeOf } from './geometry.js';

const edges = /** @type {const} */ (['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']);
const cursors = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize',
    nw: 'nwse-resize', se: 'nwse-resize' };

/** Storage key: `{ version: 1, places: { [type]: shares } }`. */
export const placesKey = 'windows.places';

const css = `
#lightbox_background { display: none !important; }
/* Edges and corners to resize from, half outside the box so they are easy to hit. */
#lightbox_box > .lssr-window-edge { position: absolute; z-index: 1; touch-action: none; }
#lightbox_box > [data-edge="n"], #lightbox_box > [data-edge="s"] { left: 12px; right: 12px; height: 8px; cursor: ns-resize; }
#lightbox_box > [data-edge="e"], #lightbox_box > [data-edge="w"] { top: 12px; bottom: 12px; width: 8px; cursor: ew-resize; }
#lightbox_box > [data-edge="n"] { top: -4px; }
#lightbox_box > [data-edge="s"] { bottom: -4px; }
#lightbox_box > [data-edge="e"] { right: -4px; }
#lightbox_box > [data-edge="w"] { left: -4px; }
#lightbox_box > [data-edge$="e"][data-edge^="n"], #lightbox_box > [data-edge$="w"][data-edge^="n"],
#lightbox_box > [data-edge$="e"][data-edge^="s"], #lightbox_box > [data-edge$="w"][data-edge^="s"] { width: 16px; height: 16px; }
#lightbox_box > [data-edge="ne"] { top: -4px; right: -4px; cursor: nesw-resize; }
#lightbox_box > [data-edge="nw"] { top: -4px; left: -4px; cursor: nwse-resize; }
#lightbox_box > [data-edge="se"] { bottom: -4px; right: -4px; cursor: nwse-resize; }
#lightbox_box > [data-edge="sw"] { bottom: -4px; left: -4px; cursor: nesw-resize; }
html[data-lssr-window-drag], html[data-lssr-window-drag] * { cursor: var(--lssr-window-cursor) !important;
    user-select: none !important; }
html[data-lssr-window-drag] #lightbox_box iframe { pointer-events: none; }
`;

/**
 * @param {Document} doc
 * @param {import('../../core/storage.js').Store} store
 */
export function startBox(doc, store) {
    const style = doc.createElement('style');
    style.id = 'lssr-windows-style';
    style.textContent = css;
    doc.head.append(style);

    let places = readPlaces(store.get(placesKey));
    store.watch(placesKey, value => { places = readPlaces(value); });

    const view = () => ({ width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight });
    /** The visible area below the header. */
    const area = () => {
        const root = doc.documentElement;
        const header = parseFloat(getComputedStyle(root).getPropertyValue('--lssr-header'))
            || Math.max(0, doc.querySelector('.navbar-fixed-top')?.getBoundingClientRect().bottom ?? 0);
        return { x: 0, y: header, width: root.clientWidth, height: Math.max(0, root.clientHeight - header) };
    };

    let box = /** @type {HTMLElement | null} */ (null);
    /** @type {MutationObserver | null} */
    let observer = null;
    let moveStart = /** @type {import('./geometry.js').Box | null} */ (null);

    const frameOf = () => /** @type {HTMLIFrameElement[]} */ ([...box.querySelectorAll(':scope > iframe')])
        .filter(frame => frame.style.display !== 'none').at(-1) ?? null;
    const isOpen = () => box.isConnected && box.style.display !== 'none' && getComputedStyle(box).display !== 'none';
    const typeNow = () => typeOf(frameOf()?.getAttribute('src'));
    const rectOf = () => {
        const { left, top, width, height } = box.getBoundingClientRect();
        return { x: left, y: top, width, height };
    };

    /** Sets the box and lets the frames follow it; our own changes are not mistaken for the game's. */
    const place = rect => {
        Object.assign(box.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        const border = box.offsetWidth - box.clientWidth;
        const borderY = box.offsetHeight - box.clientHeight;
        for (const frame of /** @type {NodeListOf<HTMLElement>} */ (box.querySelectorAll(':scope > iframe'))) {
            const width = rect.width - border;
            const height = rect.height - borderY;
            Object.assign(frame.style, { width: `${width}px`, height: `${height}px` });
        }
        observer.takeRecords();
    };
    const save = () => {
        places = { ...places, [typeNow()]: toShares(rectOf(), view()) };
        store.set(placesKey, { version: 1, places });
    };
    /** The remembered place of the open window's type, or the game's own, moved fully into view. */
    const restore = () => {
        if (!isOpen()) return;
        const type = typeNow();
        const remembered = places[type];
        const now = rectOf();
        const rect = fit(remembered ? fromShares(remembered, view()) : defaultBox(area()), area(), minimumSizes[type]);
        if (['x', 'y', 'width', 'height'].some(key => Math.abs(rect[key] - now[key]) >= 1)) place(rect);
    };

    /**
     * Follows one pointer from a control on the box, once per frame, then saves the place.
     * @param {HTMLElement} control
     * @param {string} cursor
     * @param {(start: import('./geometry.js').Box, dx: number, dy: number) => import('./geometry.js').Box} next
     */
    const track = (control, cursor, next) => control.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        control.setPointerCapture(event.pointerId);
        const start = rectOf();
        const startX = event.clientX;
        const startY = event.clientY;
        const root = doc.documentElement;
        root.style.setProperty('--lssr-window-cursor', cursor);
        root.setAttribute('data-lssr-window-drag', '');
        let request = 0;
        let latest = event;
        const move = moveEvent => {
            latest = moveEvent;
            request ||= requestAnimationFrame(() => {
                request = 0;
                place(next(start, latest.clientX - startX, latest.clientY - startY));
            });
        };
        const end = () => {
            control.removeEventListener('pointermove', move);
            control.removeEventListener('pointerup', end);
            control.removeEventListener('pointercancel', end);
            control.removeEventListener('lostpointercapture', end);
            cancelAnimationFrame(request);
            if (request) place(next(start, latest.clientX - startX, latest.clientY - startY));
            request = 0;
            root.removeAttribute('data-lssr-window-drag');
            save();
        };
        control.addEventListener('pointermove', move);
        control.addEventListener('pointerup', end);
        control.addEventListener('pointercancel', end);
        control.addEventListener('lostpointercapture', end);
    });
    const controls = edges.map(edge => {
        const zone = doc.createElement('div');
        zone.className = 'lssr-window-edge';
        zone.dataset.edge = edge;
        zone.setAttribute('aria-hidden', 'true');
        track(zone, cursors[edge], (start, dx, dy) => resizeBox(start, edge, dx, dy, area(), minimumSizes[typeNow()]));
        return zone;
    });

    /** A move from the window's header or grip, reported by the frame as `phase dx dy sequence`. */
    const moved = frame => {
        const [phase, dx, dy] = (frame.getAttribute('data-lssr-move') ?? '').split(' ');
        // A key press is one whole move.
        if (phase === 'start' || phase === 'step') moveStart = rectOf();
        if (!moveStart) return;
        const rect = fit({ ...moveStart, x: moveStart.x + Number(dx), y: moveStart.y + Number(dy) }, area(),
            minimumSizes[typeNow()]);
        place(rect);
        if (phase === 'end' || phase === 'cancel' || phase === 'step') {
            moveStart = null;
            save();
        }
    };

    const adopt = element => {
        box = element;
        observer = new MutationObserver(records => {
            let rewritten = false;
            for (const record of records) {
                if (record.attributeName === 'data-lssr-move') moved(/** @type {HTMLElement} */ (record.target));
                else rewritten = true;
            }
            if (controls.some(control => control.parentElement !== box)) box.append(...controls);
            if (rewritten && !moveStart) restore();
        });
        observer.observe(box, { attributes: true, attributeFilter: ['style', 'src', 'data-lssr-move'], subtree: true, childList: true });
        box.append(...controls);
        observer.takeRecords();
        restore();
    };

    const existing = doc.getElementById('lightbox_box');
    if (existing) adopt(existing);
    else {
        // The game creates the box on the first open.
        const waiting = new MutationObserver(() => {
            const created = doc.getElementById('lightbox_box');
            if (!created) return;
            waiting.disconnect();
            adopt(created);
        });
        waiting.observe(doc.body, { childList: true });
    }
    addEventListener('resize', () => {
        if (box && !moveStart) restore();
    });
}
