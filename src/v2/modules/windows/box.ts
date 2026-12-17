// The game's window box on the overview (#170). The game reuses one `#lightbox_box` for mission, vehicle and building
// windows and rewrites its inline size and position on every open. This side re-applies the size and position the
// player last gave that window type, moves the box when the frame reports a drag on the window's own header
// or the grip at its start (frame.ts), and resizes it from every edge and corner. There is no backdrop: the
// map and the panels stay usable while a window is open.
import type { Store } from '../../core/storage.ts';
import { defaultBox, fit, fromShares, minimumSizes, toShares, typeOf, type Box } from './geometry.ts';
import { handlesCss, placeOf, resizeEdges, savePlace, visibleArea } from './handles.ts';

const css = `
#lightbox_background { display: none !important; }
/* A window page with v2's title bar closes from its bar (frame.ts); the box's own close stays for every other page. */
#lightbox_box:has(> iframe[data-lssr-bar]:not([style*="display: none"])) > #lightbox_close { display: none !important; }
`;

export function startBox(doc: Document, store: Store) {
    const style = doc.createElement('style');
    style.id = 'lssr-windows-style';
    style.textContent = css + handlesCss;
    doc.head.append(style);

    const view = () => ({ width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight });
    const area = () => visibleArea(doc);

    let box: HTMLElement;
    let observer: MutationObserver | undefined;
    let moveStart: { frame: Element; rect: Box } | null = null;

    const frameOf = () => [...box.querySelectorAll<HTMLIFrameElement>(':scope > iframe')]
        .filter(frame => frame.style.display !== 'none').at(-1) ?? null;
    const isOpen = () => box.isConnected && box.style.display !== 'none' && getComputedStyle(box).display !== 'none';
    const typeNow = () => typeOf(frameOf()?.getAttribute('src'));
    const rectOf = (): Box => {
        const { left, top, width, height } = box.getBoundingClientRect();
        return { x: left, y: top, width, height };
    };

    // The game can rewrite or replace a frame without changing its box.
    const fitFrames = () => {
        const width = box.clientWidth + 'px';
        const height = box.clientHeight + 'px';
        for (const frame of box.querySelectorAll<HTMLIFrameElement>(':scope > iframe')) {
            if (frame.style.width !== width) frame.style.width = width;
            if (frame.style.height !== height) frame.style.height = height;
        }
        observer?.takeRecords();
    };
    /** Sets the box and lets the frames follow it; our own changes are not mistaken for the game's. */
    const place = (rect: Box) => {
        Object.assign(box.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        fitFrames();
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
        if ((['x', 'y', 'width', 'height'] as const).some(key => Math.abs(rect[key] - now[key]) >= 1)) place(rect);
        else fitFrames();
    };

    const controls = resizeEdges(doc, { rect: rectOf, place, save }, area, () => minimumSizes[typeNow()]);

    /** A move from the window's header or grip, reported by the frame as `phase dx dy sequence`. */
    const moved = (frame: Element) => {
        const [phase, dx, dy] = (frame.getAttribute('data-lssr-move') ?? '').split(' ');
        // A key press is one whole move.
        if (frame !== frameOf() || !isOpen()) return;
        if (phase === 'start' || phase === 'step') moveStart = { frame, rect: rectOf() };
        if (moveStart?.frame !== frame) return;
        const start = moveStart.rect;
        const rect = fit({ ...start, x: start.x + Number(dx), y: start.y + Number(dy) }, area(),
            minimumSizes[typeNow()]);
        place(rect);
        if (phase === 'end' || phase === 'cancel' || phase === 'step') {
            moveStart = null;
            save();
        }
    };

    const adopt = (element: HTMLElement) => {
        box = element;
        observer = new MutationObserver(records => {
            // Closing, navigating or swapping a frame mid-drag can lose the final pointer report.
            if (moveStart && (!isOpen() || frameOf() !== moveStart.frame || records.some(record =>
                record.target === moveStart?.frame && (record.attributeName === 'src' || record.attributeName === 'data-lssr-bar')))) {
                moveStart = null;
            }
            let rewritten = false;
            for (const record of records) {
                if (record.attributeName === 'data-lssr-move') moved(record.target as Element);
                else rewritten = true;
            }
            if (controls.some(control => control.parentElement !== box)) box.append(...controls);
            if (rewritten && !moveStart) restore();
        });
        observer.observe(box, { attributes: true, attributeFilter: ['style', 'src', 'data-lssr-bar', 'data-lssr-move'], subtree: true, childList: true });
        box.append(...controls);
        observer.takeRecords();
        restore();
    };

    // The usual case is one reused box. Watch only direct body children for a new one.
    const findBox = () => {
        if (observer && box.isConnected) return;
        observer?.disconnect();
        observer = undefined;
        moveStart = null;
        const created = doc.getElementById('lightbox_box');
        if (created) adopt(created);
    };
    findBox();
    new MutationObserver(findBox).observe(doc.body, { childList: true });
    addEventListener('resize', () => {
        if (box && !moveStart) restore();
    });
}
