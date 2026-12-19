// Inside a game window (#170, #182): the window's title bar moves the window, and so does the six-dot grip at its
// start, the same bar and grip as the LSSR window. The page around the frame does the moving (see box.ts); this side
// only reports how far the pointer travelled, as an attribute on the frame element, which both sides can read
// whatever context the userscript manager runs them in.

import { wordsFor } from '../../core/words.ts';
import { barCss } from '../skins/blocks.ts';

/** Where a drag never starts, so links, buttons and fields keep their single native action. */
const interactive = 'a, button, input, select, textarea, label, summary, [role="button"], [contenteditable], [tabindex]';

/** Pointer travel before a press on the bar becomes a move, so a plain click does nothing. */
const threshold = 4;

/** The page's own title: the mission's, or the page's first heading. */
export function headingOf(doc: Document): HTMLElement | null {
    return doc.getElementById('missionH1')
        ?? doc.querySelector('#iframe-inside-container h1, #iframe-inside-container h2, h1');
}

export function startFrame(doc: Document, frame: Element) {
    const style = doc.createElement('style');
    // The game sizes the page to the window once, from the box it computes on open, which is far too small below
    // the panel desktop. The page follows its frame instead, leaving the same 32px the game leaves (measured live),
    // below the title bar.
    style.textContent = `${barCss}
#iframe-inside-container { width: auto !important; height: calc(100vh - 32px - var(--lssr-size-head, 39px)) !important; }
/* SCEditor measures the forum reply while the game window can still be 98px wide. Let its flex
   container follow the space beside the label instead of keeping that initial inline width. */
#iframe-inside-container .alliance_post_content > .sceditor-container:not(.sceditor-maximize) { width: auto !important; }
/* Fixed to the window's top edge, across its full width, whatever spacing the page gives its body. */
.lssr-frame-bar { position: fixed; inset: 0 0 auto; z-index: 1040; }
body:has(> .lssr-frame-bar) { margin-top: 0 !important; padding-top: var(--lssr-size-head, 39px) !important; }
/* The bar carries the window's close button and title; the game's own stay in the page for its scripts and for
   assistive technology. */
#lightbox_close_inside.close { display: none !important; }
/* The breadcrumb only repeats what the window already shows: its last item is the bar's title, and the page links
   its other items again (a vehicle's station, for example). */
.breadcrumb { display: none !important; }
body:has(> .lssr-frame-bar):has(.breadcrumb) { padding-top: calc(var(--lssr-size-head, 39px) + 10px) !important; }
.lssr-bar-source { position: absolute !important; width: 1px !important; height: 1px !important; overflow: hidden !important;
    clip-path: inset(50%) !important; white-space: nowrap !important; }
html[data-lssr-moving], html[data-lssr-moving] * { cursor: grabbing !important; user-select: none !important; }
`;
    doc.head.append(style);
    const t = wordsFor(doc, 'windows');

    // One title bar for every window (#182): the grip, the page's title, and the close button.
    const header = doc.createElement('div');
    header.className = 'lssr-bar lssr-frame-bar';
    const grip = Object.assign(doc.createElement('button'), { type: 'button', className: 'lssr-window-grip lssr-bar-grip', title: t('move') });
    grip.setAttribute('aria-label', t('move'));
    const title = Object.assign(doc.createElement('span'), { className: 'lssr-bar-title' });
    const close = Object.assign(doc.createElement('button'), { type: 'button', className: 'lssr-bar-close', title: t('close') });
    close.setAttribute('aria-label', t('close'));
    close.innerHTML = '<span aria-hidden="true">×</span>';
    header.append(grip, title, close);
    doc.body.prepend(header);

    const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/gu, ' ').trim();
    // A page with its own navigation (the alliance pages) marks the item that links this page as the current one.
    const here = location.pathname;
    const navigation = [...doc.querySelectorAll<HTMLAnchorElement>('.navbar:not(.navbar-fixed-bottom) .navbar-nav a[href]')]
        .map(link => ({ link, path: new URL(link.href, location.href).pathname }));
    // The alliance's start page opens as /verband but its navigation links it as /alliances/<id>.
    const current = (navigation.filter(({ path }) => path === here || here.startsWith(`${path}/`))
        .sort((a, b) => b.path.length - a.path.length)[0]
        ?? (here === '/verband' ? navigation.find(({ path }) => /^\/alliances\/\d+$/u.test(path)) : undefined))?.link;
    current?.setAttribute('aria-current', 'page');
    const heading = headingOf(doc);
    if (navigation.some(({ path }) => /^\/(?:verband|alliances?)(?:\/|$)/u.test(path))) {
        // The alliance's pages: the bar names the section once; the navigation below names the page.
        title.textContent = t('alliance');
    } else if (heading) {
        // The heading stays where it is for assistive technology; the bar shows its text once.
        // Profile headings include CSS for the icon. Keep the original casing even when CSS uppercases the title.
        let label = heading;
        if (heading.querySelector('style, script')) {
            label = heading.cloneNode(true) as HTMLElement;
            label.querySelectorAll('style, script').forEach(node => node.remove());
        }
        title.textContent = clean(label.textContent);
        title.setAttribute('aria-hidden', 'true');
        const tip = heading.getAttribute('data-original-title') || heading.getAttribute('title');
        if (tip) title.title = tip;
        heading.classList.add('lssr-bar-source');
    } else {
        // A page without a heading names itself by its navigation's current item or brand, else the document title.
        const brand = doc.querySelector('.navbar:not(.navbar-fixed-bottom) .navbar-brand');
        title.textContent = clean(current?.textContent) || clean(brand?.textContent) || doc.title;
    }

    // The bar's close is the game's: the one inside the page, or the one on its window box.
    const parent = frame.ownerDocument;
    close.addEventListener('click', () => {
        const native = doc.getElementById('lightbox_close_inside') ?? parent.getElementById('lightbox_close');
        native?.click();
    });
    frame.setAttribute('data-lssr-bar', '');
    addEventListener('pagehide', () => frame.removeAttribute('data-lssr-bar'));

    let sequence = 0;
    const report = (phase: 'start' | 'move' | 'cancel' | 'end' | 'step', dx = 0, dy = 0) => {
        sequence += 1;
        frame.setAttribute('data-lssr-move', `${phase} ${Math.round(dx)} ${Math.round(dy)} ${sequence}`);
    };

    header.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const fromGrip = event.target === grip;
        if (!fromGrip && (event.target as Element | null)?.closest(interactive)) return;
        // Screen coordinates stay put while the frame moves under the pointer; client coordinates would not.
        const startX = event.screenX;
        const startY = event.screenY;
        const id = event.pointerId;
        let moving = false;
        let frameRequest = 0;
        let last = { dx: 0, dy: 0 };
        const move = (moveEvent: PointerEvent) => {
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
        const end = (endEvent: PointerEvent) => {
            if (endEvent.pointerId !== id) return;
            // Touch can transfer capture from the grip to the header during a normal drag.
            if (endEvent.type === 'lostpointercapture' && endEvent.target !== header) return;
            header.removeEventListener('lostpointercapture', end);
            doc.removeEventListener('pointermove', move, true);
            doc.removeEventListener('pointerup', end, true);
            doc.removeEventListener('pointercancel', end, true);
            if (!moving) return;
            cancelAnimationFrame(frameRequest);
            doc.documentElement.removeAttribute('data-lssr-moving');
            report(endEvent.type === 'pointerup' ? 'end' : 'cancel', last.dx, last.dy);
            // The press that moved the window is not also a click on the header.
            const swallow = (click: MouseEvent) => click.stopPropagation();
            doc.addEventListener('click', swallow, { capture: true, once: true });
            setTimeout(() => doc.removeEventListener('click', swallow, true), 0);
        };
        header.addEventListener('lostpointercapture', end);
        doc.addEventListener('pointermove', move, true);
        doc.addEventListener('pointerup', end, true);
        doc.addEventListener('pointercancel', end, true);
    });

    // The arrow keys move the window too, by 10px or 50px with Shift.
    grip.addEventListener('keydown', event => {
        const step = event.shiftKey ? 50 : 10;
        const offsets: Partial<Record<string, readonly [number, number]>> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        const offset = offsets[event.key];
        if (!offset) return;
        event.preventDefault();
        report('step', offset[0], offset[1]);
    });
}
