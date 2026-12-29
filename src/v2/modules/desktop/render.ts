// Renders the layout tree below the game's header. The native panels move into the tiles; nothing is copied.
// Splitters resize tiles, tabs can be dragged to stack or dock a panel, and panels can be removed and added again
// (#169). Every change goes through `onChange`, which updates the draft. While a tab is dragged to a panel's edge, a gap of
// the panel's final size opens there; a grip shows near a splitter and on the tabs, so both read as movable.
import { mapCss, placeMapSearch } from './map.ts';
import { hintsCss } from './hints.ts';
import { addPanel, findStack, gapPreview, insertShare, minimumOf, movePanel, panelsIn, removePanel,
    type Node, type PanelId, type Split, type Stack, type Zone } from './layout.ts';
import { labelOf, panelOf, textOf } from './panels.ts';

/** Height of a stack's tab bar, added to each panel's minimum height. */
const barHeight = 26;
/** Pointer travel before a pressed tab starts to move. */
const dragThreshold = 6;
/** Splitter step for one arrow key press, in pixels. */
const keyStep = 24;
/** Distance from a splitter at which its grip shows, in pixels. */
const gripReach = 18;

const css = `
/* The page does not scroll behind the desktop. Only the viewport clips (html): a clipping body would cut off the
   header's dropdown menus below the header's own height. */
html[data-lssr-desktop="tiled"] { overflow: hidden; }
/* Opaque: the rest of the page (the site footer with its links) stays in the flow behind the desktop. */
#lssr-desktop { position: fixed; inset: var(--lssr-header, 50px) 0 0 0; z-index: 2; display: flex; overflow: auto;
    background: var(--lssr-page, #fff); }
#lssr-desktop .lssr-split { display: flex; flex: 1 1 0; min-width: 0; min-height: 0; }
/* The top tile fills the desktop, also when it is a single stack. */
#lssr-desktop > * { flex: 1 1 0; }
#lssr-desktop .lssr-split[data-direction="column"] { flex-direction: column; }
#lssr-desktop .lssr-splitter { position: relative; z-index: 1; flex: 0 0 1px; background: var(--lssr-line, rgba(127, 127, 127, .35)); touch-action: none; }
#lssr-desktop .lssr-splitter::after { content: ""; position: absolute; inset: 0 -5px; cursor: col-resize; }
#lssr-desktop .lssr-split[data-direction="column"] > .lssr-splitter::after { inset: -5px 0; cursor: row-resize; }
#lssr-desktop .lssr-splitter:hover, #lssr-desktop .lssr-splitter:focus-visible, #lssr-desktop .lssr-splitter[data-active] {
    background: var(--lssr-primary, #428bca); outline: 0; box-shadow: 0 0 0 2px var(--lssr-primary, #428bca); }
#lssr-desktop .lssr-stack { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
/* The tab bar only for a stack of two or more panels; a single panel shows the game's own heading. */
#lssr-desktop .lssr-bar { display: flex; flex: 0 0 auto; align-items: flex-end; min-height: ${barHeight}px; padding: 0 4px 0 34px;
    box-sizing: border-box; border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); }
#lssr-desktop .lssr-tabs { display: flex; flex: 1 1 auto; flex-wrap: wrap; gap: 2px; min-width: 0; }
#lssr-desktop .lssr-tab { min-height: 24px; padding: 2px 10px; border: 0; border-bottom: 2px solid transparent; background: none;
    color: inherit; font: inherit; font-size: 12px; opacity: .7; cursor: pointer; touch-action: none; user-select: none; }
#lssr-desktop .lssr-tab[aria-selected="true"] { border-bottom-color: var(--lssr-primary, #428bca); opacity: 1; }
/* The panel's grip in its top left corner: drag to move the visible panel, press for its menu. The same six dots on
   every panel, without a background of its own; on a single panel it sits on the first line of the game's heading
   (see placeHandles). */
#lssr-desktop .lssr-handle { position: absolute; z-index: 5; top: 0; left: 4px; width: 24px; height: 28px; padding: 0; border: 0;
    border-radius: var(--lssr-radius, 4px); background: none; color: inherit; cursor: grab; touch-action: none; }
#lssr-desktop .lssr-handle::before { content: ""; position: absolute; left: 4px; top: 2px; width: 16px; height: 24px; opacity: .55;
    background: radial-gradient(circle, currentColor 2px, transparent 2.4px) 0 0 / 8px 8px; }
#lssr-desktop[data-editing] .lssr-stack { cursor: pointer; }
#lssr-desktop .lssr-handle:hover, #lssr-desktop .lssr-handle[aria-expanded="true"] { background: rgba(127, 127, 127, .18); }
#lssr-desktop .lssr-handle:hover::before, #lssr-desktop .lssr-handle[aria-expanded="true"]::before { opacity: 1; color: var(--lssr-primary, #428bca); }
#lssr-desktop .lssr-stack[data-stacked] > .lssr-handle { top: -1px; }
/* Room for the grip in the game's own heading, and beside a panel whose heading is not
   shown, for example while the game still loads the buildings. */
#lssr-desktop .lssr-stack:not([data-stacked]) .lssr-headed { padding-left: 34px !important; }
#lssr-desktop .lssr-stack[data-loose]:not([data-stacked]) > .lssr-tile { padding-left: 34px; }
#lssr-desktop .lssr-action, #lssr-add-menu [role="menuitem"] { min-width: 24px; min-height: 24px; padding: 0 6px; border: 0;
    border-radius: var(--lssr-radius, 4px); background: none; color: inherit; font: inherit; line-height: 24px; cursor: pointer; }
#lssr-desktop .lssr-action { opacity: .7; font-size: 16px; }
#lssr-desktop .lssr-action:hover, #lssr-add-menu [role="menuitem"]:hover, #lssr-add-menu [role="menuitem"]:focus {
    background: rgba(127, 127, 127, .2); opacity: 1; }
#lssr-desktop button:focus-visible, #lssr-add-menu button:focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: -2px; opacity: 1; }
/* Each tile is its own layer, so the map's panes and controls never cover the grip. */
#lssr-desktop .lssr-tile { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden;
    container-type: size; isolation: isolate; }
#lssr-desktop .lssr-tile[hidden], #lssr-parked { display: none !important; }
#lssr-desktop .lssr-tile > * { width: auto !important; margin: 0 !important; float: none !important;
    position: relative !important; inset: auto !important; padding: 0 !important; }
#lssr-desktop .lssr-fill { display: flex !important; flex: 1 1 auto; flex-direction: column; min-height: 0;
    height: auto !important; max-height: none !important; margin-bottom: 0 !important; }
#lssr-desktop .lssr-scroll { flex: 1 1 auto; min-height: 0; height: auto !important; max-height: none !important; overflow: auto !important; }
#lssr-desktop .lssr-tile #map { width: 100% !important; height: 100% !important; }
#lssr-desktop .lssr-empty { display: flex; flex: 1 1 auto; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
#lssr-desktop .lssr-empty .lssr-action { padding: 2px 10px; border: 1px solid var(--lssr-field, rgba(127, 127, 127, .5)); font-size: inherit; }
#lssr-add-menu hr { margin: 4px 0; border: 0; border-top: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); }
#lssr-add-menu { position: fixed; z-index: 10000; display: flex; flex-direction: column; min-width: 140px; max-height: calc(100dvh - 8px); overflow: auto; padding: 4px;
    border: 1px solid var(--lssr-field, rgba(127, 127, 127, .5)); border-radius: var(--lssr-radius, 4px); background: var(--lssr-surface, #fff); color: var(--lssr-text, #333);
    box-shadow: 0 4px 12px rgba(0, 0, 0, .25); }
#lssr-add-menu [role="menuitem"] { text-align: left; }
/* Grip on a splitter near the pointer: a 24 px target, drawn as a slim pill. */
#lssr-desktop .lssr-pill { position: absolute; z-index: 2; display: none; left: -12px; width: 24px; height: 44px; cursor: col-resize; }
#lssr-desktop .lssr-split[data-direction="column"] > .lssr-splitter .lssr-pill { left: auto; top: -12px; width: 44px; height: 24px; cursor: row-resize; }
#lssr-desktop .lssr-splitter[data-near] .lssr-pill, #lssr-desktop .lssr-splitter[data-active] .lssr-pill { display: block; }
#lssr-desktop .lssr-pill::before { content: ""; position: absolute; inset: 2px 7px; border: 1px solid var(--lssr-primary, #428bca); border-radius: 999px;
    background: radial-gradient(circle, var(--lssr-primary, #428bca) 1.2px, transparent 1.6px) center / 4px 5px, var(--lssr-surface, #fff);
    box-shadow: 0 1px 4px rgba(0, 0, 0, .25); }
#lssr-desktop .lssr-split[data-direction="column"] > .lssr-splitter .lssr-pill::before { inset: 7px 2px; background-size: 5px 4px, auto; }
#lssr-desktop .lssr-splitter[data-near] { background: var(--lssr-primary, #428bca); }
/* Grip dots on the tabs while the pointer is over a tab bar. */
#lssr-desktop .lssr-grip { display: none; width: 8px; height: 14px; margin-right: 4px; vertical-align: -2px; opacity: .55;
    background: radial-gradient(circle, currentColor 1.2px, transparent 1.6px) 0 0 / 4px 4px; }
@media (hover: hover) {
    #lssr-desktop[data-editing] .lssr-bar:hover .lssr-grip { display: inline-block; }
    #lssr-desktop .lssr-tab { cursor: grab; }
}
#lssr-desktop:not([data-editing]) .lssr-splitter { pointer-events: none; }
#lssr-desktop:not([data-editing]) .lssr-tab { cursor: pointer; touch-action: auto; }
#lssr-desktop:not([data-editing]) .lssr-handle:not(.lssr-edit) { display: none; }
#lssr-desktop[data-editing] .lssr-splitter:not(:hover, :focus-visible, [data-near], [data-active]) {
    background: color-mix(in srgb, var(--lssr-primary) 60%, var(--lssr-line)); }
#lssr-desktop .lssr-handle.lssr-edit { cursor: pointer; touch-action: manipulation; }
#lssr-desktop .lssr-handle.lssr-edit::before { content: "✎"; background: none; font: bold 20px/24px system-ui; opacity: 1; }
/* The place a dragged panel would take, at its final size. */
#lssr-desktop .lssr-gap { display: flex; align-items: center; justify-content: center; margin: 4px; box-sizing: border-box;
    border: 2px dashed var(--lssr-primary, #428bca); border-radius: 6px; background: color-mix(in oklab, var(--lssr-primary, #428bca) 12%, transparent); color: var(--lssr-primary, #428bca); font-weight: bold; overflow: hidden; }
html[data-lssr-dragging] #lssr-desktop .lssr-split > *, html[data-lssr-dragging] #lssr-desktop .lssr-stack {
    transition: flex-grow .18s ease-out, grid-template-columns .18s ease-out, grid-template-rows .18s ease-out; }
@media (prefers-reduced-motion: reduce) {
    html[data-lssr-dragging] #lssr-desktop .lssr-split > *, html[data-lssr-dragging] #lssr-desktop .lssr-stack { transition: none; } }
html[data-lssr-dragging] #lssr-desktop .lssr-tab[data-dragged] { opacity: .35; }
#lssr-drop, #lssr-ghost { position: fixed; z-index: 10000; pointer-events: none; }
#lssr-ghost { left: 0; top: 0; will-change: transform; }
#lssr-drop { box-sizing: border-box; border: 2px solid var(--lssr-primary, #428bca); background: color-mix(in oklab, var(--lssr-primary, #428bca) 20%, transparent); }
#lssr-ghost { padding: 3px 10px; border-radius: var(--lssr-radius, 4px); background: var(--lssr-primary, #428bca); color: var(--lssr-on-primary, #fff); opacity: .9; }
html[data-lssr-dragging], html[data-lssr-dragging] * { cursor: grabbing !important; user-select: none; }
`;

type Point = { x: number; y: number };

/** Show an inline gap where space allows, otherwise outline the drop area. */
interface DropTarget {
    target: PanelId;
    zone: Zone;
    /** Same for drops that give the same layout. */
    place: string;
    stack: HTMLElement;
    preview: Node | null;
    box: Record<string, string> | null;
}

export interface Desktop {
    snapshot(): Node | null;
    busy(): boolean;
    edit(enabled: boolean): void;
    root: HTMLElement;
    /** With keepActive, another game tab's layout does not switch the visible panel in this tab. */
    show(tree: Node | null, options?: { keepActive?: boolean }): void;
    /** Disconnects the observers. */
    stop(): void;
}

interface DesktopOptions {
    available: readonly PanelId[];
    header: Element | null;
    redrawMap(): void;
    /** Called with every layout the player makes. */
    onEdit(): void;
    onChange(tree: Node | null): void;
}

interface MenuEntry {
    label: string;
    run(): void;
    separated?: boolean;
}

/** Builds the desktop and places the native panels in it. */
export function renderDesktop(doc: Document, { available, header, redrawMap, onEdit, onChange }: DesktopOptions): Desktop {
    const style = doc.createElement('style');
    style.id = 'lssr-desktop-style';
    style.textContent = css + hintsCss + mapCss;
    doc.head.append(style);

    // The desktop goes into the panels' common parent, as the panels sat there before: the game's delegated handlers
    // on that parent keep working. Found before the panels move.
    const nodes = available.map(id => doc.getElementById(panelOf(id).node)!);
    let parent = nodes[0].parentElement!;
    while (!nodes.every(node => parent.contains(node))) parent = parent.parentElement!;
    let anchor = nodes[0];
    while (anchor.parentElement !== parent) anchor = anchor.parentElement!;

    const root = doc.createElement('div');
    root.id = 'lssr-desktop';
    parent.insertBefore(root, anchor);
    // Removed panels stay in the page, hidden, so the game keeps updating them and its features that use them work.
    const parked = doc.createElement('div');
    parked.id = 'lssr-parked';
    root.after(parked);
    doc.documentElement.dataset.lssrDesktop = 'tiled';

    // Looked up before the panels move into tiles that are not in the document yet.
    const map = doc.getElementById('map');
    if (available.includes('map')) placeMapSearch(doc);
    /** The tile and tab of each panel. They are created once and only move, like the native nodes in them. */
    const entries = new Map(available.map(id => [id, createEntry(doc, id)]));
    const minimum = (id: PanelId) => {
        const { width, height } = panelOf(id).minimum;
        return { width, height: height + barHeight };
    };
    let editing = false;
    let tree: Node | null = null;
    /** The layout node of each split element, for the drop preview. */
    const splitNodes = new WeakMap<HTMLElement, Split>();
    let suppressClick = false;
    // The editor owns the draft until save or cancel. Do not replace it during a pointer gesture.
    let busy = false;

    const visibleIds = () => [...entries].filter(([, entry]) => entry.tile.isConnected && !entry.tile.hidden && root.contains(entry.tile))
        .map(([id]) => id);

    /** Shows a draft change, then focuses the supplied panel’s grip. */
    const commit = (next: Node | null, focus?: PanelId) => {
        show(next);
        onChange(tree);
        if (focus) handleOf(focus)?.focus();
        else if (!tree) root.querySelector('button')?.focus();
    };

    const show: Desktop['show'] = (next, { keepActive = false } = {}) => {
        closeMenu();
        if (keepActive && next) {
            next = structuredClone(next);
            for (const id of visibleIds()) {
                const stack = findStack(next, id);
                if (stack) stack.active = stack.panels.indexOf(id);
            }
        }
        tree = next;
        paint(tree);
    };

    /**
     * Places the tiles for a layout: the shown tree, or a drop preview while a tab is dragged.
     */
    const paint = (layout: Node | null) => {
        const focused = doc.activeElement instanceof HTMLElement && root.contains(doc.activeElement) ? doc.activeElement : null;
        // Moving a scrolling body resets its position.
        const scrolled = [...entries.values()].flatMap(({ tile }) => [...tile.querySelectorAll('.lssr-scroll')])
            .map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }));
        const shown = new Set(panelsIn(layout));
        for (const [id, entry] of entries) if (!shown.has(id)) parked.append(entry.tile);
        root.replaceChildren(layout ? renderNode(layout) : renderEmpty());
        if (!editing) {
            const pencil = root.querySelector<HTMLElement>('.lssr-stack[data-active="map"] > .lssr-handle')
                ?? root.querySelector<HTMLElement>('.lssr-handle');
            pencil?.classList.add('lssr-edit');
        }
        placeHandles();
        for (const { element, top, left } of scrolled) {
            element.scrollTop = top;
            element.scrollLeft = left;
        }
        if (focused?.isConnected) focused.focus({ preventScroll: true });
    };

    const hiddenPanels = () => available.filter(id => !panelsIn(tree).includes(id));

    /**
     * Puts the grip of each single panel on the first line of the game's heading, so it lines up with the title, or
     * makes room beside it while that heading is not shown. All positions are read before any is set.
     */
    const placeHandles = () => {
        const places = [...root.querySelectorAll<HTMLElement>('.lssr-stack:not([data-stacked])')].map(stack => {
            const handle = stack.querySelector<HTMLElement>(':scope > .lssr-handle')!;
            const { heading } = panelOf(stack.dataset.active as PanelId);
            const element = heading ? stack.querySelector(`#${heading}`) : null;
            const box = element?.getBoundingClientRect();
            if (!element || !box?.height) return { stack, handle, top: '', loose: Boolean(heading) };
            const style = getComputedStyle(element);
            const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
            // A head that centres its row (the skins' shared head) has its title in the middle of its box.
            const centred = /flex|grid/u.test(style.display) && style.alignItems === 'center';
            const top = parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
            const inner = box.height - top - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth);
            // The station actions can wrap onto a separate row below the title and grip.
            const title = element.querySelector(':scope > #building-list-header-title')?.getBoundingClientRect();
            const middle = title?.height ? title.top + title.height / 2 : box.top + top + (centred ? inner / 2 : line / 2);
            const centre = middle - stack.getBoundingClientRect().top;
            return { stack, handle, top: `${Math.max(0, Math.round(centre - 14))}px`, loose: false };
        });
        for (const { stack, handle, top, loose } of places) {
            handle.style.top = top;
            stack.toggleAttribute('data-loose', loose);
        }
    };
    /** The grip of the stack that shows a panel. */
    const handleOf = (id: PanelId) => root.querySelector<HTMLElement>(`.lssr-stack[data-active="${id}"] > .lssr-handle`);

    const renderNode = (node: Node): HTMLElement => {
        const element = node.type === 'split' ? renderSplit(node) : renderStack(node);
        element.style.minWidth = `${minimumOf(node, 'width', minimum)}px`;
        element.style.minHeight = `${minimumOf(node, 'height', minimum)}px`;
        return element;
    };

    const renderSplit = (node: Split) => {
        const split = doc.createElement('div');
        split.className = 'lssr-split';
        split.dataset.direction = node.direction;
        const children = node.children.map((child, index) => {
            const element = renderNode(child);
            element.style.flex = `${node.shares[index]} 1 0`;
            return element;
        });
        children.forEach((element, index) => {
            if (index) split.append(splitter(node, index - 1, children));
            split.append(element);
        });
        splitNodes.set(split, node);
        return split;
    };

    /**
     * Resizes the two tiles beside it. Their shares change so that their sizes follow the pointer; the other tiles of
     * the split keep their size. Neither tile goes below its minimum.
     */
    const splitter = (node: Split, index: number, children: HTMLElement[]) => {
        const element = doc.createElement('div');
        element.className = 'lssr-splitter';
        if (!editing) return element;
        element.tabIndex = 0;
        element.setAttribute('role', 'separator');
        element.setAttribute('aria-orientation', node.direction === 'row' ? 'vertical' : 'horizontal');
        element.setAttribute('aria-label', textOf(doc, 'resize'));
        element.setAttribute('aria-valuemin', '0');
        element.setAttribute('aria-valuemax', '100');
        const axis = node.direction === 'row' ? 'width' : 'height';
        const updateValue = () => {
            const [first, second] = [node.shares[index], node.shares[index + 1]];
            element.setAttribute('aria-valuenow', String(Math.round(100 * first / (first + second))));
        };
        updateValue();
        const pill = doc.createElement('span');
        pill.className = 'lssr-pill';
        element.append(pill);

        /** Measures both tiles and returns a function that sets the first one's size in pixels. */
        const measure = () => {
            // Flex may have clamped a sibling to its minimum. Base the gesture on the actual
            // sizes so the first step moves immediately without shifting another divider.
            const sizes = children.map(child => child.getBoundingClientRect()[axis]);
            const start = sizes[index];
            const total = start + sizes[index + 1];
            const scale = sizes.length / sizes.reduce((sum, size) => sum + size, 0);
            const low = minimumOf(node.children[index], axis, minimum);
            const high = total - minimumOf(node.children[index + 1], axis, minimum);
            let last = start;
            return {
                start,
                resize(size: number) {
                    if (low > high || total <= 0) return;
                    const clamped = Math.min(Math.max(size, low), high);
                    if (clamped === last) return;
                    last = clamped;
                    sizes[index] = clamped;
                    sizes[index + 1] = total - clamped;
                    children.forEach((child, position) => {
                        node.shares[position] = sizes[position] * scale;
                        child.style.flexGrow = String(node.shares[position]);
                        const divider = child.nextElementSibling;
                        if (divider) divider.setAttribute('aria-valuenow', String(Math.round(100 * sizes[position] / (sizes[position] + sizes[position + 1]))));
                    });
                },
            };
        };

        element.addEventListener('pointerdown', event => {
            if (event.button !== 0 || busy) return;
            event.preventDefault();
            busy = true;
            element.setPointerCapture(event.pointerId);
            element.dataset.active = '';
            const origin = axis === 'width' ? event.clientX : event.clientY;
            const { start, resize } = measure();
            // Resized once per frame, however often the pointer reports.
            let position = origin;
            let moveFrame = 0;
            const apply = () => {
                moveFrame = 0;
                resize(start + position - origin);
            };
            const move = (moveEvent: PointerEvent) => {
                // A release the splitter never got (outside the window, another app) ends the resize here.
                if (!moveEvent.buttons) return end();
                position = axis === 'width' ? moveEvent.clientX : moveEvent.clientY;
                moveFrame ||= requestAnimationFrame(apply);
            };
            // Every way a press can end, so a splitter never stays pressed and blocks the desktop: a release or cancel
            // anywhere (the document listens in the capture phase, also after the splitter lost its pointer capture),
            // a move without a pressed button, and the window losing the focus.
            const view = doc.defaultView!;
            const pointer = event.pointerId;
            const mine = (handler: (event: PointerEvent) => void) => (pointerEvent: PointerEvent) => {
                if (pointerEvent.pointerId === pointer) handler(pointerEvent);
            };
            const onMove = mine(move);
            const onEnd = mine(() => end());
            const end = () => {
                if (moveFrame) {
                    cancelAnimationFrame(moveFrame);
                    apply();
                }
                doc.removeEventListener('pointermove', onMove, true);
                doc.removeEventListener('pointerup', onEnd, true);
                doc.removeEventListener('pointercancel', onEnd, true);
                view.removeEventListener('blur', end);
                delete element.dataset.active;
                onChange(tree);
                busy = false;
            };
            doc.addEventListener('pointermove', onMove, true);
            doc.addEventListener('pointerup', onEnd, true);
            doc.addEventListener('pointercancel', onEnd, true);
            view.addEventListener('blur', end);
        });
        element.addEventListener('keydown', event => {
            const keys: Record<string, number | undefined> = axis === 'width' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
            const step = keys[event.key];
            if (!step) return;
            event.preventDefault();
            const { start, resize } = measure();
            resize(start + step * keyStep);
            onChange(tree);
        });
        return element;
    };

    const renderStack = (stack: Stack) => {
        const element = doc.createElement('div');
        element.className = 'lssr-stack';
        const stacked = stack.panels.length > 1;
        if (stacked) element.dataset.stacked = '';
        const handle = doc.createElement('button');
        handle.type = 'button';
        handle.className = 'lssr-handle';
        if (editing) {
            handle.setAttribute('aria-haspopup', 'menu');
            handle.setAttribute('aria-expanded', 'false');
        }
        element.append(handle);
        const tabs = doc.createElement('div');
        tabs.className = 'lssr-tabs';
        tabs.setAttribute('role', 'tablist');
        if (stacked) {
            const bar = doc.createElement('div');
            bar.className = 'lssr-bar';
            bar.append(tabs);
            element.append(bar);
        }

        const select = (index: number) => {
            stack.active = index;
            stack.panels.forEach((id, position) => {
                const { tile, tab } = entries.get(id)!;
                const selected = position === index;
                tile.hidden = !selected;
                tab.setAttribute('aria-selected', String(selected));
                tab.tabIndex = selected ? 0 : -1;
            });
            element.dataset.active = stack.panels[index];
            if (element.isConnected) placeHandles();
            const label = editing ? textOf(doc, 'handle', { panel: labelOf(panelOf(stack.panels[index]), doc) }) : textOf(doc, 'edit');
            handle.setAttribute('aria-label', label);
            handle.title = label;
            // The game loads some lists on scroll, which a hidden panel never gets.
            const { body, loadsOnScroll } = panelOf(stack.panels[index]);
            if (loadsOnScroll && body) doc.getElementById(body)?.dispatchEvent(new Event('scroll'));
        };

        // A press on the grip opens the panel's menu; dragging it moves the visible panel like its tab.
        if (editing) handle.addEventListener('pointerdown', event => dragTab(event, stack.panels[stack.active], handle));
        const panelOptions = () => {
            if (!editing) return onEdit();
            if (suppressClick) {
                suppressClick = false;
                return;
            }
            const id = stack.panels[stack.active];
            const name = labelOf(panelOf(id), doc);
            // Offer the same destinations without requiring a drag (keyboard and touch).
            const targets = panelsIn(tree).filter(target => target !== id);
            const move = textOf(doc, 'move', { panel: name });
            const chooseTarget = () => openMenu(handle, move, targets.map(target => {
                const panel = labelOf(panelOf(target), doc);
                const zones: Zone[] = ['left', 'right', 'top', 'bottom'];
                if (!stack.panels.includes(target)) zones.unshift('center');
                return { label: panel, run: () => openMenu(handle, move, zones.map(zone => ({
                    label: textOf(doc, zone, { panel }),
                    run: () => { if (tree) commit(movePanel(tree, id, target, zone), id); },
                }))) };
            }));
            openMenu(handle, textOf(doc, 'handle', { panel: name }), [
                ...(targets.length ? [{ label: move, run: chooseTarget }] : []),
                { label: textOf(doc, 'remove', { panel: name }), run: () => {
                    const next = removePanel(tree, id);
                    // The focus stays in the same place: on the stack's next panel, or on the first panel of the desktop.
                    const neighbour = stack.panels[stack.active + 1] ?? stack.panels[stack.active - 1] ?? panelsIn(next)[0];
                    commit(next, neighbour);
                } },
                ...hiddenPanels().map(hidden => ({ label: textOf(doc, 'addNamed', { panel: labelOf(panelOf(hidden), doc) }), separated: true,
                    run: () => commit(addPanel(tree, hidden, id), hidden) })),
            ]);
        };
        handle.addEventListener('click', panelOptions);
        if (editing) {
            // Inert native controls retarget clicks to their stack. Tabs and the grip have their own handlers.
            element.addEventListener('pointerdown', event => {
                if (event.target === element) suppressClick = false;
            });
            element.addEventListener('click', event => {
                if (event.target === element) panelOptions();
            });
        }

        stack.panels.forEach((id, index) => {
            const { tab, tile } = entries.get(id)!;
            tab.onclick = () => {
                if (suppressClick) {
                    suppressClick = false;
                    return;
                }
                select(index);
                onChange(tree);
            };
            tab.onpointerdown = editing ? event => dragTab(event, id, tab) : null;
            tile.setAttribute('role', stacked ? 'tabpanel' : 'region');
            if (stacked) {
                tabs.append(tab);
                tile.removeAttribute('aria-label');
                tile.setAttribute('aria-labelledby', tab.id);
            } else {
                tile.removeAttribute('aria-labelledby');
                tile.setAttribute('aria-label', labelOf(panelOf(id), doc));
            }
            element.append(tile);
        });
        tabs.addEventListener('keydown', event => {
            const steps: Record<string, number | undefined> = { ArrowLeft: -1, ArrowRight: 1 };
            const step = steps[event.key];
            if (!step) return;
            const index = (stack.active + step + stack.panels.length) % stack.panels.length;
            select(index);
            entries.get(stack.panels[index])!.tab.focus();
            onChange(tree);
        });
        select(stack.active);
        return element;
    };

    const renderEmpty = () => {
        const element = doc.createElement('div');
        element.className = 'lssr-empty';
        const text = doc.createElement('p');
        text.textContent = textOf(doc, 'empty');
        const add = doc.createElement('button');
        add.type = 'button';
        add.className = 'lssr-action';
        if (!editing) {
            add.textContent = textOf(doc, 'edit');
            add.classList.add('lssr-edit');
            add.onclick = onEdit;
            element.append(text, add);
            return element;
        }
        add.textContent = `+ ${textOf(doc, 'add')}`;
        add.setAttribute('aria-haspopup', 'menu');
        add.setAttribute('aria-expanded', 'false');
        add.addEventListener('click', () => openMenu(add, textOf(doc, 'add'), hiddenPanels().map(id => ({
            label: labelOf(panelOf(id), doc), run: () => commit(addPanel(tree, id), id) }))));
        element.append(text, add);
        return element;
    };

    let menu: HTMLElement | null = null;
    let opener: HTMLButtonElement | null = null;
    function closeMenu(returnFocus = false) {
        if (!menu) return;
        menu.remove();
        menu = null;
        opener?.setAttribute('aria-expanded', 'false');
        if (returnFocus) opener?.focus();
        opener = null;
    }

    /**
     * Opens a menu below a button. A second press on the button closes it; arrow keys move, Escape and Tab close it.
     */
    function openMenu(button: HTMLButtonElement, label: string, entries: MenuEntry[]) {
        if (menu && opener === button) return closeMenu(true);
        closeMenu();
        opener = button;
        const opened = doc.createElement('div');
        menu = opened;
        menu.id = 'lssr-add-menu';
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-label', label);
        let separated = false;
        const items = entries.map(entry => {
            const item = doc.createElement('button');
            item.type = 'button';
            item.setAttribute('role', 'menuitem');
            item.tabIndex = -1;
            item.textContent = entry.label;
            item.addEventListener('click', () => {
                closeMenu();
                entry.run();
            });
            // One line between the panel's own entry and the panels to add.
            if (entry.separated && !separated) {
                separated = true;
                opened.append(Object.assign(doc.createElement('hr'), { role: 'separator' }));
            }
            opened.append(item);
            return item;
        });
        menu.addEventListener('keydown', event => {
            const position = items.indexOf(doc.activeElement as HTMLButtonElement);
            const steps: Record<string, number | undefined> = { ArrowDown: 1, ArrowUp: -1 };
            const step = steps[event.key];
            if (step) items[(position + step + items.length) % items.length].focus();
            else if (event.key === 'Escape' || event.key === 'Tab') closeMenu(true);
            else return;
            event.preventDefault();
        });
        doc.body.append(menu);
        const place = button.getBoundingClientRect();
        const width = menu.offsetWidth;
        menu.style.left = `${Math.max(4, Math.min(place.left, doc.documentElement.clientWidth - width - 4))}px`;
        menu.style.top = `${Math.max(4, Math.min(place.bottom + 2, doc.documentElement.clientHeight - menu.offsetHeight - 4))}px`;
        button.setAttribute('aria-expanded', 'true');
        items[0]?.focus();
    }
    const outside = (event: PointerEvent) => {
        const target = event.target instanceof Element ? event.target : null;
        if (menu && !menu.contains(target) && !opener?.contains(target) && target !== opener?.parentElement) closeMenu();
    };
    doc.addEventListener('pointerdown', outside, true);

    /** Undoes the open gap: removes it and restores the sizes it changed. */
    let clearGap = () => {};

    /**
     * Opens the gap of a dock drop in the page as it is, without moving the native panels: in a split of the same
     * direction it becomes one more tile; otherwise the target stack lays itself out as a grid with the gap beside it.
     * The tiles grow from their current sizes to their final ones.
     */
    const openGap = (drop: DropTarget, id: PanelId) => {
        const gap = doc.createElement('div');
        gap.className = 'lssr-gap';
        gap.textContent = labelOf(panelOf(id), doc);
        const { stack, zone } = drop;
        const direction = zone === 'left' || zone === 'right' ? 'row' : 'column';
        const before = zone === 'left' || zone === 'top';
        const parent = stack.parentElement;
        const split = parent ? splitNodes.get(parent) : undefined;
        const restore: Array<() => void> = [() => gap.remove()];
        const later: Array<() => void> = [];
        if (parent && split?.direction === direction) {
            const tiles = [...parent.children].filter(element => !element.classList.contains('lssr-splitter')) as HTMLElement[];
            const index = tiles.indexOf(stack) + (before ? 0 : 1);
            const shares = insertShare(split.shares, index);
            parent.insertBefore(gap, tiles[index] ?? null);
            tiles.splice(index, 0, gap);
            gap.style.flexGrow = '0';
            tiles.forEach((element, position) => {
                const grow = element.style.flexGrow;
                if (element !== gap) restore.push(() => { element.style.flexGrow = grow; });
                later.push(() => { element.style.flexGrow = String(shares[position]); });
            });
        } else {
            const style = stack.getAttribute('style');
            restore.push(() => stack.setAttribute('style', style ?? ''));
            const parts = [...stack.querySelectorAll<HTMLElement>(':scope > .lssr-bar, :scope > .lssr-tile')];
            restore.push(() => parts.forEach(part => { part.style.gridArea = ''; }));
            const tracks = (open: string, rest: string) => (before ? `${open} ${rest}` : `${rest} ${open}`);
            stack.style.display = 'grid';
            if (direction === 'row') {
                stack.style.gridTemplateRows = 'auto 1fr';
                stack.style.gridTemplateColumns = tracks('0fr', '1fr');
                later.push(() => { stack.style.gridTemplateColumns = tracks('1fr', '1fr'); });
                const column = before ? 2 : 1;
                parts.forEach(part => { part.style.gridArea = `${part.classList.contains('lssr-bar') ? 1 : 2} / ${column}`; });
                gap.style.gridArea = `1 / ${before ? 1 : 2} / 3`;
            } else {
                // Rows: the gap above the bar and tile, or below them.
                stack.style.gridTemplateColumns = '1fr';
                stack.style.gridTemplateRows = before ? '0fr auto 1fr' : 'auto 1fr 0fr';
                later.push(() => { stack.style.gridTemplateRows = before ? '1fr auto 1fr' : 'auto 1fr 1fr'; });
                const offset = before ? 1 : 0;
                parts.forEach(part => { part.style.gridArea = `${(part.classList.contains('lssr-bar') ? 1 : 2) + offset} / 1`; });
                gap.style.gridArea = `${before ? 1 : 3} / 1`;
            }
            stack.append(gap);
        }
        // Two frames: the start sizes are laid out before the final ones, so the change animates.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (gap.isConnected) later.forEach(apply => apply());
        }));
        clearGap = () => {
            restore.forEach(apply => apply());
            clearGap = () => {};
        };
    };

    /**
     * Keeps every visible panel at its size while a tab is dragged. The tiles still move and a gap still opens, but the
     * panels inside are only clipped, not laid out again, and the map does not redraw; both happen once on the drop.
     */
    const frozenProperties = ['width', 'height', 'flex', 'contain'];
    /** The native panels' own inline values of the frozen properties, restored on the drop. */
    let frozen: Array<{ node: HTMLElement; values: ReadonlyArray<readonly [string, string, string]> }> = [];
    const freeze = () => {
        const nodes = [...entries.values()].filter(({ tile }) => !tile.hidden && root.contains(tile))
            .map(({ tile }) => tile.firstElementChild as HTMLElement | null).filter(node => node !== null);
        // All sizes are read before the first one is set, so the page is laid out once.
        const sizes = nodes.map(node => node.getBoundingClientRect());
        frozen = nodes.map(node => ({ node, values: frozenProperties.map(property =>
            [property, node.style.getPropertyValue(property), node.style.getPropertyPriority(property)] as const) }));
        nodes.forEach((node, index) => {
            node.style.setProperty('width', `${sizes[index].width}px`, 'important');
            node.style.setProperty('height', `${sizes[index].height}px`, 'important');
            node.style.setProperty('flex', 'none', 'important');
            node.style.setProperty('contain', 'strict');
        });
    };
    const thaw = () => {
        for (const { node, values } of frozen) {
            for (const [property, value, priority] of values) {
                if (value) node.style.setProperty(property, value, priority);
                else node.style.removeProperty(property);
            }
        }
        frozen = [];
    };

    /**
     * Drags a tab with mouse, touch or pen. Below the threshold the press stays a click. Over a stack, its tab bar and
     * centre stack the panel there; its outer quarters dock the panel on that side. Escape cancels.
     */
    function dragTab(event: PointerEvent, id: PanelId, source: HTMLButtonElement) {
        suppressClick = false;
        if (event.button !== 0 || busy) return;
        busy = true;
        const tab = entries.get(id)!.tab;
        const pointer = event.pointerId;
        const origin = { x: event.clientX, y: event.clientY };
        let dragging = false;
        let drop: DropTarget | null = null;
        /** The drop the page shows, so the layout is only redrawn when it changes. */
        let shownKey = '';
        let ghost: HTMLDivElement | null = null;
        let indicator: HTMLDivElement | null = null;
        /** The latest pointer position; handled once per frame, however often the pointer reports. */
        let point: Point | null = null;
        let moveFrame = 0;

        // The tiles move while a gap opens, which would end a pointer capture on the tab: the document listens instead.
        const move = (moveEvent: PointerEvent) => {
            if (moveEvent.pointerId !== pointer) return;
            // A release the page never reported (outside the window) ends the drag where the pointer was.
            if (!moveEvent.buttons) {
                finish(true);
                return;
            }
            if (!dragging) {
                if (Math.hypot(moveEvent.clientX - origin.x, moveEvent.clientY - origin.y) < dragThreshold) return;
                dragging = true;
                closeMenu();
                hideGrips();
                freeze();
                doc.documentElement.dataset.lssrDragging = '';
                tab.dataset.dragged = '';
                source.dataset.dragged = '';
                ghost = Object.assign(doc.createElement('div'), { id: 'lssr-ghost', textContent: labelOf(panelOf(id), doc) });
                indicator = Object.assign(doc.createElement('div'), { id: 'lssr-drop', hidden: true });
                doc.body.append(ghost, indicator);
            }
            point = { x: moveEvent.clientX, y: moveEvent.clientY };
            moveFrame ||= requestAnimationFrame(update);
        };
        const update = () => {
            moveFrame = 0;
            if (!point || !ghost || !indicator) return;
            ghost.style.transform = `translate(${point.x + 12}px, ${point.y + 12}px)`;
            drop = dropAt(point.x, point.y, id, drop);
            const key = drop ? drop.place : '';
            if (key !== shownKey) {
                shownKey = key;
                clearGap();
                if (drop?.preview) openGap(drop, id);
            }
            // Without a gap, outline the target stack or edge.
            indicator.hidden = !drop || Boolean(drop.preview);
            if (drop && !drop.preview) Object.assign(indicator.style, drop.box);
        };
        const finish = (commitDrop: boolean) => {
            cancelAnimationFrame(moveFrame);
            // A release between two frames lands where the pointer is now.
            if (dragging && point && moveFrame) update();
            moveFrame = 0;
            doc.removeEventListener('pointermove', move, true);
            doc.removeEventListener('pointerup', up, true);
            doc.removeEventListener('pointercancel', cancel, true);
            doc.removeEventListener('keydown', escape, true);
            doc.defaultView?.removeEventListener('blur', cancel);
            ghost?.remove();
            indicator?.remove();
            delete tab.dataset.dragged;
            delete source.dataset.dragged;
            delete doc.documentElement.dataset.lssrDragging;
            busy = false;
            // The click that follows the release is part of the drag, also a cancelled one, not a tab choice. The next
            // press clears it in case no click follows.
            if (dragging) suppressClick = true;
            const next = dragging && commitDrop && drop && tree ? movePanel(tree, id, drop.target, drop.zone) : tree;
            clearGap();
            if (next !== tree) {
                commit(next, id);
                thaw();
                return;
            }
            thaw();
        };
        const up = (upEvent: PointerEvent) => {
            if (upEvent.pointerId === pointer) finish(true);
        };
        const cancel = (cancelEvent: Event) => {
            if (!(cancelEvent instanceof PointerEvent) || cancelEvent.pointerId === pointer) finish(false);
        };
        const escape = (keyEvent: KeyboardEvent) => {
            if (keyEvent.key !== 'Escape') return;
            keyEvent.preventDefault();
            finish(false);
        };
        // Capture phase: the map and other game parts stop pointer events from bubbling, which would hide the release.
        doc.addEventListener('pointermove', move, true);
        doc.addEventListener('pointerup', up, true);
        doc.addEventListener('pointercancel', cancel, true);
        doc.addEventListener('keydown', escape, true);
        doc.defaultView?.addEventListener('blur', cancel);
    }

    /**
     * The drop under the pointer. Over a stack's tab bar or centre the panel would stack there; over its outer quarters
     * it would dock on that side, previewed as a gap of its final size. While the pointer is in the open gap, the drop
     * stays, so the tiles moving aside do not switch it. A dock that would not fit the minimum sizes is not offered.
     */
    function dropAt(x: number, y: number, id: PanelId, current: DropTarget | null): DropTarget | null {
        const hit = doc.elementFromPoint(x, y);
        if (current?.preview && hit?.closest('.lssr-gap')) return current;
        const stack = hit?.closest('.lssr-stack');
        if (!tree || !hit || !(stack instanceof HTMLElement) || !root.contains(stack)) return null;
        const box = stack.getBoundingClientRect();
        const target = stack.dataset.active as PanelId;
        let zone: Zone = 'center';
        if (!hit.closest('.lssr-bar')) {
            const distances = { left: (x - box.left) / box.width, right: (box.right - x) / box.width,
                top: (y - box.top) / box.height, bottom: (box.bottom - y) / box.height };
            const [nearest, distance] = Object.entries(distances).sort((a, b) => a[1] - b[1])[0];
            if (distance < 0.25) zone = nearest as Zone;
        }
        if (zone === 'center') {
            if (movePanel(tree, id, target, zone) === tree) return null;
            return { target, zone, stack, place: `stack:${target}`, preview: null, box: { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` } };
        }
        const preview = gapPreview(tree, id, target, zone);
        if (!preview) return null;
        const fits = (layout: Node) => minimumOf(layout, 'width', minimum) <= root.clientWidth
            && minimumOf(layout, 'height', minimum) <= root.clientHeight;
        if (!fits(preview)) {
            // The preview retains the source tile. A move can still fit once that tile leaves.
            if (!fits(movePanel(tree, id, target, zone))) return null;
            const width = zone === 'left' || zone === 'right' ? box.width / 2 : box.width;
            const height = zone === 'top' || zone === 'bottom' ? box.height / 2 : box.height;
            return { target, zone, stack, place: `edge:${target}:${zone}`, preview: null, box: {
                left: `${zone === 'right' ? box.right - width : box.left}px`,
                top: `${zone === 'bottom' ? box.bottom - height : box.top}px`,
                width: `${width}px`, height: `${height}px`,
            } };
        }
        // The right edge of one tile and the left edge of its neighbour are the same place. The open gap stays, so the
        // pointer reaching the neighbour while the tiles move aside does not switch it.
        const place = `gap:${shape(preview)}`;
        if (current?.place === place) return current;
        return { target, zone, stack, place, preview, box: null };
    }

    /** Shows the grip of the splitter near the pointer, at the pointer's height (or position along a row splitter). */
    let gripFrame = 0;
    let gripPoint: Point | null = null;
    const hideGrips = () => {
        for (const element of root.querySelectorAll('.lssr-splitter[data-near]')) element.removeAttribute('data-near');
    };
    const placeGrip = () => {
        gripFrame = 0;
        hideGrips();
        if (!editing || !gripPoint || busy) return;
        const { x, y } = gripPoint;
        let best = null;
        for (const element of root.querySelectorAll('.lssr-splitter')) {
            const box = element.getBoundingClientRect();
            const vertical = element.getAttribute('aria-orientation') === 'vertical';
            const distance = vertical ? Math.abs(x - box.left) : Math.abs(y - box.top);
            const along = vertical ? y >= box.top && y <= box.bottom : x >= box.left && x <= box.right;
            if (along && distance <= gripReach && (!best || distance < best.distance)) best = { element, box, vertical, distance };
        }
        if (!best) return;
        const { element, box, vertical } = best;
        const pill = element.querySelector<HTMLElement>('.lssr-pill')!;
        element.setAttribute('data-near', '');
        if (vertical) pill.style.top = `${Math.min(Math.max(y - box.top - 22, 0), box.height - 44)}px`;
        else pill.style.left = `${Math.min(Math.max(x - box.left - 22, 0), box.width - 44)}px`;
    };
    root.addEventListener('pointermove', event => {
        if (!editing || event.pointerType !== 'mouse') return;
        gripPoint = { x: event.clientX, y: event.clientY };
        gripFrame ||= requestAnimationFrame(placeGrip);
    });
    root.addEventListener('pointerleave', () => {
        gripPoint = null;
        gripFrame ||= requestAnimationFrame(placeGrip);
    });

    // The header keeps its own height; the desktop starts below it.
    const placeBelowHeader = () => {
        const bottom = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
        doc.documentElement.style.setProperty('--lssr-header', `${bottom}px`);
    };
    placeBelowHeader();
    const headerObserver = new ResizeObserver(placeBelowHeader);
    // A heading can wrap when its tile changes width, and the game shows some only once their panel has loaded.
    let handleFrame = 0;
    const handleObserver = new ResizeObserver(() => {
        handleFrame ||= requestAnimationFrame(() => {
            handleFrame = 0;
            if (!busy) placeHandles();
        });
    });
    handleObserver.observe(root);
    available.forEach((id, index) => {
        const { heading } = panelOf(id);
        const element = heading && nodes[index].querySelector(`#${heading}`);
        if (element) handleObserver.observe(element);
    });
    if (header) headerObserver.observe(header);

    // The map redraws once per frame after its tile changes size, also when it comes back after being removed, so its
    // tiles and click positions stay right.
    let frame = 0;
    const mapObserver = new ResizeObserver(() => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            redrawMap();
        });
    });
    if (map) mapObserver.observe(map);

    return {
        root,
        snapshot: () => structuredClone(tree),
        busy: () => busy,
        edit(enabled) {
            editing = enabled;
            suppressClick = false;
            root.toggleAttribute('data-editing', enabled);
            for (const { tile } of entries.values()) tile.inert = enabled;
        },
        show,
        stop() {
            closeMenu();
            headerObserver.disconnect();
            handleObserver.disconnect();
            cancelAnimationFrame(handleFrame);
            mapObserver.disconnect();
            doc.removeEventListener('pointerdown', outside, true);
            cancelAnimationFrame(frame);
            cancelAnimationFrame(gripFrame);
        },
    };
}

/**
 * A layout's arrangement without sizes, to compare drop places.
 */
function shape(node: Node): string {
    if (node.type === 'stack') return `${node.gap ? '+' : ''}${node.panels.join(',')}`;
    return `${node.direction}(${node.children.map(shape).join('|')})`;
}

/**
 * The tile and tab of one panel. The native node moves into the tile.
 */
function createEntry(doc: Document, id: PanelId) {
    const panel = panelOf(id);
    const tile = doc.createElement('div');
    tile.className = 'lssr-tile';
    tile.id = `lssr-tile-${id}`;
    tile.dataset.panel = id;
    const node = doc.getElementById(panel.node)!;
    // Looked up before the move: the tile is not in the document yet.
    const body = panel.body ? doc.getElementById(panel.body) : null;
    if (panel.heading) doc.getElementById(panel.heading)?.classList.add('lssr-headed');
    tile.append(node);
    fill(node, body);
    const tab = doc.createElement('button');
    tab.type = 'button';
    tab.className = 'lssr-tab';
    tab.id = `lssr-tab-${id}`;
    tab.dataset.panel = id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', tile.id);
    const grip = doc.createElement('span');
    grip.className = 'lssr-grip';
    grip.setAttribute('aria-hidden', 'true');
    tab.append(grip, labelOf(panel, doc));
    return { tile, tab };
}

/**
 * Lets a native panel fill its tile: every element from the tile down to the scrolling body becomes a flex column, and
 * the body scrolls. Only this chain is touched, so the panel's own entries keep their native layout. A panel without
 * a scrolling body (the map) fills the tile itself.
 */
function fill(node: HTMLElement, body: HTMLElement | null) {
    node.classList.add('lssr-fill');
    if (!body || !node.contains(body) || body === node) return;
    body.classList.add('lssr-scroll');
    for (let element = body.parentElement; element && element !== node; element = element.parentElement) element.classList.add('lssr-fill');
}

