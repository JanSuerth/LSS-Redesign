// Inside a game window (#170): the window's own header moves the window. The page around the frame does the moving
// (see box.js); this side only reports how far the pointer travelled, as an attribute on the frame element, which
// both sides can read whatever context the userscript manager runs them in.

/** Where a drag never starts, so links, buttons and fields keep their single native action. */
const interactive = 'a, button, input, select, textarea, label, summary, [role="button"], [contenteditable], [tabindex]';
/** Pointer travel before a press on the header becomes a move, so a plain click still selects text or does nothing. */
const threshold = 4;

/**
 * The window's own header: the mission header, or the page's first heading.
 * @param {Document} doc
 * @returns {HTMLElement | null}
 */
export function headerOf(doc) {
    return doc.querySelector('.mission_header_info')
        ?? doc.querySelector('#iframe-inside-container h1, #iframe-inside-container h2, h1');
}

/**
 * @param {Document} doc
 * @param {HTMLIFrameElement} frame This document's frame element in the game page.
 */
export function startFrame(doc, frame) {
    const style = doc.createElement('style');
    // The game sizes the page to the window once, from the box it computes on open, which is far too small below
    // the panel desktop. The page follows its frame instead, leaving the same 32px the game leaves (measured live).
    style.textContent = `
#iframe-inside-container { width: auto !important; height: calc(100vh - 32px) !important; }
.lssr-window-header { cursor: grab; touch-action: none; }
.lssr-window-header :is(${interactive}) { cursor: auto; }
.lssr-window-header :is(a, button, summary, [role="button"]) { cursor: pointer; }
html[data-lssr-moving], html[data-lssr-moving] * { cursor: grabbing !important; user-select: none !important; }
`;
    doc.head.append(style);
    const header = headerOf(doc);
    if (!header) return;
    header.classList.add('lssr-window-header');

    let sequence = 0;
    const report = (phase, dx = 0, dy = 0) => {
        sequence += 1;
        frame.setAttribute('data-lssr-move', `${phase} ${Math.round(dx)} ${Math.round(dy)} ${sequence}`);
    };

    header.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        if (/** @type {Element} */ (event.target).closest(interactive)) return;
        // Screen coordinates stay put while the frame moves under the pointer; client coordinates would not.
        const startX = event.screenX;
        const startY = event.screenY;
        const id = event.pointerId;
        let moving = false;
        let frameRequest = 0;
        let last = { dx: 0, dy: 0 };
        const move = moveEvent => {
            if (moveEvent.pointerId !== id) return;
            const dx = moveEvent.screenX - startX;
            const dy = moveEvent.screenY - startY;
            if (!moving) {
                if (Math.hypot(dx, dy) < threshold) return;
                moving = true;
                header.setPointerCapture(id);
                doc.documentElement.setAttribute('data-lssr-moving', '');
                doc.getSelection()?.removeAllRanges();
                report('start');
            }
            moveEvent.preventDefault();
            last = { dx, dy };
            frameRequest ||= requestAnimationFrame(() => {
                frameRequest = 0;
                report('move', last.dx, last.dy);
            });
        };
        const end = endEvent => {
            if (endEvent.pointerId !== id) return;
            doc.removeEventListener('pointermove', move, true);
            doc.removeEventListener('pointerup', end, true);
            doc.removeEventListener('pointercancel', end, true);
            if (!moving) return;
            cancelAnimationFrame(frameRequest);
            doc.documentElement.removeAttribute('data-lssr-moving');
            report(endEvent.type === 'pointercancel' ? 'cancel' : 'end', last.dx, last.dy);
            // The press that moved the window is not also a click on the header.
            const swallow = click => click.stopPropagation();
            doc.addEventListener('click', swallow, { capture: true, once: true });
            setTimeout(() => doc.removeEventListener('click', swallow, true), 0);
        };
        doc.addEventListener('pointermove', move, true);
        doc.addEventListener('pointerup', end, true);
        doc.addEventListener('pointercancel', end, true);
    });
}
