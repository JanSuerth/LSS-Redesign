// Inside a game window (#170): the window's own header moves the window, and so does the six-dot grip at its start,
// the same grip the panels have. The page around the frame does the moving (see box.js); this side only reports how
// far the pointer travelled, as an attribute on the frame element, which both sides can read whatever context the
// userscript manager runs them in.

/** @type {Record<string, Record<'move', string>>} */
const words = {
    de: { move: 'Fenster verschieben' },
    en: { move: 'Move window' },
    nl: { move: 'Venster verplaatsen' },
};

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
.lssr-window-header { position: relative; padding-left: 30px !important; cursor: grab; touch-action: none; }
.lssr-window-header :is(${interactive}) { cursor: auto; }
.lssr-window-header :is(a, button, summary, [role="button"]) { cursor: pointer; }
/* The panels' grip: six dots in the header's own text colour, so it shows on a light and on a dark header. */
.lssr-window-header > .lssr-window-grip { position: absolute; z-index: 2; top: 0; left: 3px; width: 24px; height: 28px;
    margin: 0; padding: 0; border: 0; border-radius: 4px; background: none; color: inherit; cursor: grab; }
.lssr-window-header > .lssr-window-grip::before { content: ""; position: absolute; left: 4px; top: 2px; width: 16px;
    height: 24px; opacity: .6; background: radial-gradient(circle, currentColor 2px, transparent 2.4px) 0 0 / 8px 8px; }
.lssr-window-header > .lssr-window-grip:hover { background: rgba(127, 127, 127, .25); }
.lssr-window-header > .lssr-window-grip:hover::before { opacity: 1; }
.lssr-window-header > .lssr-window-grip:focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: -2px; }
/* A page without a mission header (a building, a vehicle): its heading sits below the breadcrumb, so the grip keeps to
   the window's top left corner instead, while the heading still moves the window. */
.lssr-window-header.lssr-window-page { padding-left: 0 !important; }
.lssr-window-header.lssr-window-page > .lssr-window-grip { position: fixed; top: 2px !important; left: 2px; }
html[data-lssr-moving], html[data-lssr-moving] * { cursor: grabbing !important; user-select: none !important; }
`;
    doc.head.append(style);
    const header = headerOf(doc);
    if (!header) return;
    header.classList.add('lssr-window-header');
    const page = !header.matches('.mission_header_info');
    header.classList.toggle('lssr-window-page', page);
    const language = doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
    const label = (words[language] ?? words.en).move;
    const grip = doc.createElement('button');
    grip.type = 'button';
    grip.className = 'lssr-window-grip';
    grip.setAttribute('aria-label', label);
    grip.title = label;
    header.prepend(grip);
    // On the first line of the window's title, as on the panels.
    const placeGrip = () => {
        if (page) return;
        const title = header.matches('h1, h2, h3') ? header : header.querySelector('h1, h2, h3');
        if (!title) return;
        const style = getComputedStyle(title);
        const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
        const centre = title.getBoundingClientRect().top - header.getBoundingClientRect().top
            + parseFloat(style.paddingTop) + line / 2;
        grip.style.top = `${Math.max(0, Math.round(centre - 14))}px`;
    };
    placeGrip();
    addEventListener('resize', placeGrip);
    addEventListener('load', placeGrip);

    let sequence = 0;
    const report = (phase, dx = 0, dy = 0) => {
        sequence += 1;
        frame.setAttribute('data-lssr-move', `${phase} ${Math.round(dx)} ${Math.round(dy)} ${sequence}`);
    };

    header.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const fromGrip = event.target === grip;
        if (!fromGrip && /** @type {Element} */ (event.target).closest(interactive)) return;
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
                if (!fromGrip && Math.hypot(dx, dy) < threshold) return;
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

    // The arrow keys move the window too, by 10px or 50px with Shift.
    grip.addEventListener('keydown', event => {
        const step = event.shiftKey ? 50 : 10;
        const offsets = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        const offset = offsets[event.key];
        if (!offset) return;
        event.preventDefault();
        report('step', offset[0], offset[1]);
    });
}
