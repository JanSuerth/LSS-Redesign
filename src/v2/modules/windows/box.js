// The game's window box on the overview (#170). The game reuses one `#lightbox_box` for mission, vehicle and building
// windows and rewrites its inline size and position on every open. This side re-applies the size and position the
// player last gave that window type, moves the box when the frame reports a drag on the window's own header
// or the grip at its start (frame.js), and resizes it from every edge and corner. There is no backdrop: the
// map and the panels stay usable while a window is open.
import { defaultBox, fit, fromShares, minimumSizes, toShares, typeOf } from './geometry.js';
import { handlesCss, placeOf, resizeEdges, savePlace, visibleArea } from './handles.js';

const css = `
#lightbox_background { display: none !important; }
/* A window page with v2's title bar closes from its bar (frame.js); the box's own close stays for every other page. */
#lightbox_box:has(> iframe[data-lssr-bar]:not([style*="display: none"])) > #lightbox_close { display: none !important; }
`;

/**
 * @param {Document} doc
 * @param {import('../../core/storage.js').Store} store
 */
export function startBox(doc, store) {
    const style = doc.createElement('style');
    style.id = 'lssr-windows-style';
    style.textContent = css + handlesCss;
    doc.head.append(style);

    const view = () => ({ width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight });
    const area = () => visibleArea(doc);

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
        savePlace(store, typeNow(), toShares(rectOf(), view()));
    };
    /** The remembered place of the open window's type, or the game's own, moved fully into view. */
    const restore = () => {
        if (!isOpen()) return;
        const type = typeNow();
        const remembered = placeOf(store, type);
        const now = rectOf();
        const rect = fit(remembered ? fromShares(remembered, view()) : defaultBox(area()), area(), minimumSizes[type]);
        if (['x', 'y', 'width', 'height'].some(key => Math.abs(rect[key] - now[key]) >= 1)) place(rect);
    };

    const controls = resizeEdges(doc, { rect: rectOf, place, save }, area, () => minimumSizes[typeNow()]);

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
