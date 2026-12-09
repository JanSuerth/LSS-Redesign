// The game's window box on the overview (#170). The game reuses one `#lightbox_box` for mission, vehicle and building
// windows and rewrites its inline size and position on every open. This side re-applies the size and position the
// player last gave that window type, moves the box when the frame reports a drag on the window's own header
// (frame.js), and adds a resize grip in the bottom right corner. There is no backdrop: the map and the panels stay
// usable while a window is open.
import { defaultBox, fit, fromShares, minimumSizes, readPlaces, toShares, typeOf } from './geometry.js';

/** Storage key: `{ version: 1, places: { [type]: shares } }`. */
export const placesKey = 'windows.places';

const css = `
#lightbox_background { display: none !important; }
#lightbox_box > .lssr-window-resize { position: absolute; right: 0; bottom: 0; z-index: 1; width: 18px; height: 18px;
    cursor: nwse-resize; touch-action: none; color: #888;
    background: linear-gradient(135deg, transparent 55%, currentColor 55% 62%, transparent 62% 72%, currentColor 72% 79%,
        transparent 79%); }
#lightbox_box > .lssr-window-resize:hover { color: #428bca; }
html[data-lssr-resizing], html[data-lssr-resizing] * { cursor: nwse-resize !important; user-select: none !important; }
html[data-lssr-resizing] #lightbox_box iframe { pointer-events: none; }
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

    const grip = doc.createElement('div');
    grip.className = 'lssr-window-resize';
    grip.setAttribute('aria-hidden', 'true');
    grip.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        grip.setPointerCapture(event.pointerId);
        const start = rectOf();
        const type = typeNow();
        const startX = event.clientX;
        const startY = event.clientY;
        doc.documentElement.setAttribute('data-lssr-resizing', '');
        let request = 0;
        let latest = event;
        const move = moveEvent => {
            latest = moveEvent;
            request ||= requestAnimationFrame(() => {
                request = 0;
                const visible = area();
                // Only the size changes; the top left corner stays where it is.
                const maximum = { ...visible, x: start.x, y: start.y,
                    width: visible.x + visible.width - start.x, height: visible.y + visible.height - start.y };
                place(fit({ x: start.x, y: start.y, width: start.width + latest.clientX - startX,
                    height: start.height + latest.clientY - startY }, maximum, minimumSizes[type]));
            });
        };
        const end = () => {
            grip.removeEventListener('pointermove', move);
            grip.removeEventListener('pointerup', end);
            grip.removeEventListener('pointercancel', end);
            grip.removeEventListener('lostpointercapture', end);
            cancelAnimationFrame(request);
            doc.documentElement.removeAttribute('data-lssr-resizing');
            save();
        };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', end);
        grip.addEventListener('pointercancel', end);
        grip.addEventListener('lostpointercapture', end);
    });

    /** A drag on the window's own header, reported by the frame as `phase dx dy sequence`. */
    const moved = frame => {
        const [phase, dx, dy] = (frame.getAttribute('data-lssr-move') ?? '').split(' ');
        if (phase === 'start') moveStart = rectOf();
        if (!moveStart) return;
        const rect = fit({ ...moveStart, x: moveStart.x + Number(dx), y: moveStart.y + Number(dy) }, area(),
            minimumSizes[typeNow()]);
        place(rect);
        if (phase === 'end' || phase === 'cancel') {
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
            if (!grip.isConnected || grip.parentElement !== box) box.append(grip);
            if (rewritten && !moveStart) restore();
        });
        observer.observe(box, { attributes: true, attributeFilter: ['style', 'src', 'data-lssr-move'], subtree: true, childList: true });
        box.append(grip);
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
