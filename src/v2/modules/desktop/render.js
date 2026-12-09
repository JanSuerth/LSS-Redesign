// Renders the layout tree below the game's header. The native panels move into the tiles; nothing is copied.
// Splitters resize tiles, tabs can be dragged to stack or dock a panel, and panels can be removed and added again
// (#169). Every change goes through `onChange`, which stores it.
import { addPanel, findStack, minimumOf, movePanel, panelsIn, removePanel } from './layout.js';
import { labelOf, panelOf, textOf } from './panels.js';

/** Height of a stack's tab bar, added to each panel's minimum height. */
const barHeight = 30;
/** Pointer travel before a pressed tab starts to move. */
const dragThreshold = 6;
/** Splitter step for one arrow key press, in pixels. */
const keyStep = 24;

const css = `
html[data-lssr-desktop="tiled"], html[data-lssr-desktop="tiled"] body { overflow: hidden; }
/* Opaque: the rest of the page (the site footer with its links) stays in the flow behind the desktop. */
#lssr-desktop { position: fixed; inset: var(--lssr-header, 50px) 0 0 0; z-index: 2; display: flex; overflow: hidden;
    background: var(--lssr-page, #fff); }
#lssr-desktop .lssr-split { display: flex; flex: 1 1 0; min-width: 0; min-height: 0; }
/* The top tile fills the desktop, also when it is a single stack. */
#lssr-desktop > * { flex: 1 1 0; }
#lssr-desktop .lssr-split[data-direction="column"] { flex-direction: column; }
#lssr-desktop .lssr-splitter { position: relative; z-index: 1; flex: 0 0 1px; background: rgba(127, 127, 127, .35); touch-action: none; }
#lssr-desktop .lssr-splitter::after { content: ""; position: absolute; inset: 0 -5px; cursor: col-resize; }
#lssr-desktop .lssr-split[data-direction="column"] > .lssr-splitter::after { inset: -5px 0; cursor: row-resize; }
#lssr-desktop .lssr-splitter:hover, #lssr-desktop .lssr-splitter:focus-visible, #lssr-desktop .lssr-splitter[data-active] {
    background: #428bca; outline: 0; box-shadow: 0 0 0 2px #428bca; }
#lssr-desktop .lssr-stack { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
#lssr-desktop .lssr-bar { display: flex; flex: 0 0 auto; align-items: flex-end; gap: 4px; min-height: ${barHeight}px; padding: 0 4px;
    box-sizing: border-box; border-bottom: 1px solid rgba(127, 127, 127, .35); }
#lssr-desktop .lssr-tabs { display: flex; flex: 1 1 auto; flex-wrap: wrap; gap: 2px; min-width: 0; }
#lssr-desktop .lssr-tab { min-height: 28px; padding: 3px 10px; border: 0; border-bottom: 2px solid transparent; background: none;
    color: inherit; font: inherit; opacity: .7; cursor: pointer; touch-action: none; user-select: none; }
#lssr-desktop .lssr-tab[aria-selected="true"] { border-bottom-color: currentColor; opacity: 1; }
#lssr-desktop .lssr-actions { display: flex; flex: 0 0 auto; align-self: center; gap: 2px; }
#lssr-desktop .lssr-action, #lssr-add-menu [role="menuitem"] { min-width: 24px; min-height: 24px; padding: 0 6px; border: 0;
    border-radius: 3px; background: none; color: inherit; font: inherit; line-height: 24px; cursor: pointer; }
#lssr-desktop .lssr-action { opacity: .7; font-size: 16px; }
#lssr-desktop .lssr-action:hover, #lssr-add-menu [role="menuitem"]:hover, #lssr-add-menu [role="menuitem"]:focus {
    background: rgba(127, 127, 127, .2); opacity: 1; }
#lssr-desktop button:focus-visible, #lssr-add-menu button:focus-visible { outline: 2px solid #428bca; outline-offset: -2px; opacity: 1; }
#lssr-desktop .lssr-tile { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden;
    container-type: size; }
#lssr-desktop .lssr-tile[hidden], #lssr-parked { display: none !important; }
#lssr-desktop .lssr-tile > * { width: auto !important; margin: 0 !important; float: none !important;
    position: relative !important; inset: auto !important; padding: 0 !important; }
#lssr-desktop .lssr-fill { display: flex !important; flex: 1 1 auto; flex-direction: column; min-height: 0;
    height: auto !important; max-height: none !important; margin-bottom: 0 !important; }
#lssr-desktop .lssr-scroll { flex: 1 1 auto; min-height: 0; height: auto !important; max-height: none !important; overflow: auto !important; }
#lssr-desktop .lssr-tile #map { width: 100% !important; height: 100% !important; }
#lssr-desktop .lssr-empty { display: flex; flex: 1 1 auto; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
#lssr-desktop .lssr-empty .lssr-action { padding: 2px 10px; border: 1px solid rgba(127, 127, 127, .5); font-size: inherit; }
#lssr-add-menu { position: fixed; z-index: 10000; display: flex; flex-direction: column; min-width: 140px; padding: 4px;
    border: 1px solid rgba(127, 127, 127, .5); border-radius: 4px; background: var(--lssr-page, #fff); color: var(--lssr-text, #333);
    box-shadow: 0 4px 12px rgba(0, 0, 0, .25); }
#lssr-add-menu [role="menuitem"] { text-align: left; }
#lssr-drop, #lssr-ghost { position: fixed; z-index: 10000; pointer-events: none; }
#lssr-drop { box-sizing: border-box; border: 2px solid #428bca; background: rgba(66, 139, 202, .2); }
#lssr-ghost { padding: 3px 10px; border-radius: 3px; background: #428bca; color: #fff; opacity: .9; }
html[data-lssr-dragging], html[data-lssr-dragging] * { cursor: grabbing !important; user-select: none; }
`;

/**
 * @typedef {import('./layout.js').Node} Node
 * @typedef {import('./layout.js').PanelId} PanelId
 */

/**
 * @typedef {object} Desktop
 * @property {HTMLElement} root
 * @property {(tree: Node | null, options?: { keepActive?: boolean }) => void} show Shows a layout. With `keepActive`,
 *   a stack keeps showing the panel this tab shows, so another game tab's choice of visible panel does not switch it.
 * @property {() => void} stop Disconnects the observers.
 */

/**
 * Builds the desktop and places the native panels in it.
 * @param {Document} doc
 * @param {object} options
 * @param {ReadonlyArray<PanelId>} options.available Panels this page has.
 * @param {Element | null} options.header
 * @param {() => void} options.redrawMap
 * @param {(tree: Node | null) => void} options.onChange Called with every layout the player makes.
 * @returns {Desktop}
 */
export function renderDesktop(doc, { available, header, redrawMap, onChange }) {
    const style = doc.createElement('style');
    style.id = 'lssr-desktop-style';
    style.textContent = css;
    doc.head.append(style);

    // The desktop goes into the panels' common parent, as the panels sat there before: the game's delegated handlers
    // on that parent keep working. Found before the panels move.
    const nodes = available.map(id => doc.getElementById(panelOf(id).node));
    let parent = nodes[0].parentElement;
    while (!nodes.every(node => parent.contains(node))) parent = parent.parentElement;
    let anchor = nodes[0];
    while (anchor.parentElement !== parent) anchor = anchor.parentElement;

    const root = doc.createElement('div');
    root.id = 'lssr-desktop';
    const colors = pageColors(doc);
    doc.documentElement.style.setProperty('--lssr-page', colors.background);
    doc.documentElement.style.setProperty('--lssr-text', colors.text);
    parent.insertBefore(root, anchor);
    // Removed panels stay in the page, hidden, so the game keeps updating them and its features that use them work.
    const parked = doc.createElement('div');
    parked.id = 'lssr-parked';
    root.after(parked);
    doc.documentElement.dataset.lssrDesktop = 'tiled';

    // Looked up before the panels move into tiles that are not in the document yet.
    const map = doc.getElementById('map');
    /** The tile and tab of each panel. They are created once and only move, like the native nodes in them. */
    const entries = new Map(available.map(id => [id, createEntry(doc, id)]));
    const minimum = id => {
        const { width, height } = panelOf(id).minimum;
        return { width, height: height + barHeight };
    };
    /** @type {Node | null} */
    let tree = null;
    let suppressClick = false;
    /** While a splitter or tab is dragged, a layout from another game tab waits until the drag ends. */
    let busy = false;
    /** @type {{ tree: Node | null } | null} */
    let pending = null;
    const settle = () => {
        busy = false;
        if (!pending) return;
        const next = pending.tree;
        pending = null;
        show(next, { keepActive: true });
    };

    const visibleIds = () => [...entries].filter(([, entry]) => entry.tile.isConnected && !entry.tile.hidden && root.contains(entry.tile))
        .map(([id]) => id);

    /** @param {Node | null} next @param {PanelId} [focus] Panel whose tab gets the focus afterwards. */
    const commit = (next, focus) => {
        show(next);
        onChange(tree);
        if (focus) entries.get(focus)?.tab.focus();
        else if (!tree) root.querySelector('button')?.focus();
    };

    /** @type {Desktop['show']} */
    const show = (next, { keepActive = false } = {}) => {
        if (busy && keepActive) {
            pending = { tree: next };
            return;
        }
        closeMenu();
        if (keepActive && next) {
            next = structuredClone(next);
            for (const id of visibleIds()) {
                const stack = findStack(next, id);
                if (stack) stack.active = stack.panels.indexOf(id);
            }
        }
        tree = next;
        const focused = doc.activeElement instanceof HTMLElement && root.contains(doc.activeElement) ? doc.activeElement : null;
        // Moving a scrolling body resets its position.
        const scrolled = [...entries.values()].flatMap(({ tile }) => [...tile.querySelectorAll('.lssr-scroll')])
            .map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }));
        const shown = new Set(panelsIn(tree));
        for (const [id, entry] of entries) if (!shown.has(id)) parked.append(entry.tile);
        root.replaceChildren(tree ? renderNode(tree) : renderEmpty());
        for (const { element, top, left } of scrolled) {
            element.scrollTop = top;
            element.scrollLeft = left;
        }
        if (focused?.isConnected) focused.focus({ preventScroll: true });
    };

    const hiddenPanels = () => available.filter(id => !panelsIn(tree).includes(id));

    /** @param {Node} node @returns {HTMLElement} */
    const renderNode = node => {
        const element = node.type === 'split' ? renderSplit(node) : renderStack(node);
        element.style.minWidth = `${minimumOf(node, 'width', minimum)}px`;
        element.style.minHeight = `${minimumOf(node, 'height', minimum)}px`;
        return element;
    };

    /** @param {import('./layout.js').Split} node */
    const renderSplit = node => {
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
        return split;
    };

    /**
     * Resizes the two tiles beside it. Their shares change so that their sizes follow the pointer; the other tiles of
     * the split keep their size. Neither tile goes below its minimum.
     * @param {import('./layout.js').Split} node
     * @param {number} index The tile before the splitter.
     * @param {HTMLElement[]} children
     */
    const splitter = (node, index, children) => {
        const element = doc.createElement('div');
        element.className = 'lssr-splitter';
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

        /** Measures both tiles and returns a function that sets the first one's size in pixels. */
        const measure = () => {
            const [before, after] = [children[index], children[index + 1]];
            const start = before.getBoundingClientRect()[axis];
            const total = start + after.getBoundingClientRect()[axis];
            const low = minimumOf(node.children[index], axis, minimum);
            const high = total - minimumOf(node.children[index + 1], axis, minimum);
            const sum = node.shares[index] + node.shares[index + 1];
            return {
                start,
                resize(size) {
                    if (low > high || total <= 0) return;
                    const clamped = Math.min(Math.max(size, low), high);
                    node.shares[index] = sum * clamped / total;
                    node.shares[index + 1] = sum - node.shares[index];
                    before.style.flexGrow = String(node.shares[index]);
                    after.style.flexGrow = String(node.shares[index + 1]);
                    updateValue();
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
            const move = moveEvent => resize(start + (axis === 'width' ? moveEvent.clientX : moveEvent.clientY) - origin);
            const end = () => {
                element.removeEventListener('pointermove', move);
                element.removeEventListener('pointerup', end);
                element.removeEventListener('pointercancel', end);
                delete element.dataset.active;
                onChange(tree);
                settle();
            };
            element.addEventListener('pointermove', move);
            element.addEventListener('pointerup', end);
            element.addEventListener('pointercancel', end);
        });
        element.addEventListener('keydown', event => {
            const keys = axis === 'width' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
            const step = keys[event.key];
            if (!step) return;
            event.preventDefault();
            const { start, resize } = measure();
            resize(start + step * keyStep);
            onChange(tree);
        });
        return element;
    };

    /** @param {import('./layout.js').Stack} stack */
    const renderStack = stack => {
        const element = doc.createElement('div');
        element.className = 'lssr-stack';
        const bar = doc.createElement('div');
        bar.className = 'lssr-bar';
        const tabs = doc.createElement('div');
        tabs.className = 'lssr-tabs';
        tabs.setAttribute('role', 'tablist');
        const actions = doc.createElement('div');
        actions.className = 'lssr-actions';
        bar.append(tabs, actions);
        element.append(bar);

        const select = index => {
            stack.active = index;
            stack.panels.forEach((id, position) => {
                const { tile, tab } = entries.get(id);
                const selected = position === index;
                tile.hidden = !selected;
                tab.setAttribute('aria-selected', String(selected));
                tab.tabIndex = selected ? 0 : -1;
            });
            element.dataset.active = stack.panels[index];
            remove.setAttribute('aria-label', textOf(doc, 'remove', { panel: labelOf(panelOf(stack.panels[index]), doc) }));
            remove.title = remove.getAttribute('aria-label');
            // The game loads some lists on scroll, which a hidden panel never gets.
            const { body, loadsOnScroll } = panelOf(stack.panels[index]);
            if (loadsOnScroll) doc.getElementById(body)?.dispatchEvent(new Event('scroll'));
        };

        if (hiddenPanels().length) actions.append(addButton(() => stack.panels[stack.active]));
        const remove = doc.createElement('button');
        remove.type = 'button';
        remove.className = 'lssr-action';
        remove.dataset.action = 'remove';
        remove.textContent = '×';
        remove.addEventListener('click', () => {
            const id = stack.panels[stack.active];
            const next = removePanel(tree, id);
            // The focus stays in the same place: on the stack's next tab, or on the first tab of the desktop.
            const neighbour = stack.panels[stack.active + 1] ?? stack.panels[stack.active - 1] ?? panelsIn(next)[0];
            commit(next, neighbour);
        });
        actions.append(remove);

        stack.panels.forEach((id, index) => {
            const { tab, tile } = entries.get(id);
            tab.onclick = () => {
                if (suppressClick) {
                    suppressClick = false;
                    return;
                }
                select(index);
                onChange(tree);
            };
            tab.onpointerdown = event => dragTab(event, id);
            tabs.append(tab);
            element.append(tile);
        });
        tabs.addEventListener('keydown', event => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!step) return;
            const index = (stack.active + step + stack.panels.length) % stack.panels.length;
            select(index);
            entries.get(stack.panels[index]).tab.focus();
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
        const add = addButton(() => undefined);
        add.textContent = `+ ${textOf(doc, 'add')}`;
        add.removeAttribute('aria-label');
        add.removeAttribute('title');
        element.append(text, add);
        return element;
    };

    /** @type {HTMLElement | null} */
    let menu = null;
    /** @type {HTMLButtonElement | null} */
    let opener = null;
    function closeMenu(returnFocus = false) {
        if (!menu) return;
        menu.remove();
        menu = null;
        opener?.setAttribute('aria-expanded', 'false');
        if (returnFocus) opener?.focus();
        opener = null;
    }

    /**
     * Opens a menu of the removed panels. A chosen panel comes back as a tab of this button's stack.
     * @param {() => PanelId | undefined} beside
     */
    function addButton(beside) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'lssr-action';
        button.dataset.action = 'add';
        button.textContent = '+';
        button.title = textOf(doc, 'add');
        button.setAttribute('aria-label', textOf(doc, 'add'));
        button.setAttribute('aria-haspopup', 'menu');
        button.setAttribute('aria-expanded', 'false');
        button.addEventListener('click', () => {
            if (menu && opener === button) return closeMenu(true);
            closeMenu();
            opener = button;
            menu = doc.createElement('div');
            menu.id = 'lssr-add-menu';
            menu.setAttribute('role', 'menu');
            menu.setAttribute('aria-label', textOf(doc, 'add'));
            const items = hiddenPanels().map(id => {
                const item = doc.createElement('button');
                item.type = 'button';
                item.setAttribute('role', 'menuitem');
                item.tabIndex = -1;
                item.textContent = labelOf(panelOf(id), doc);
                item.addEventListener('click', () => commit(addPanel(tree, id, beside()), id));
                return item;
            });
            menu.append(...items);
            menu.addEventListener('keydown', event => {
                const position = items.indexOf(/** @type {HTMLButtonElement} */ (doc.activeElement));
                const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
                if (step) items[(position + step + items.length) % items.length].focus();
                else if (event.key === 'Escape' || event.key === 'Tab') closeMenu(true);
                else return;
                event.preventDefault();
            });
            doc.body.append(menu);
            const place = button.getBoundingClientRect();
            const width = menu.offsetWidth;
            menu.style.left = `${Math.max(4, Math.min(place.right - width, doc.documentElement.clientWidth - width - 4))}px`;
            menu.style.top = `${place.bottom + 2}px`;
            button.setAttribute('aria-expanded', 'true');
            items[0]?.focus();
        });
        return button;
    }
    const outside = event => {
        const target = event.target instanceof Element ? event.target : null;
        if (menu && !menu.contains(target) && !opener?.contains(target)) closeMenu();
    };
    doc.addEventListener('pointerdown', outside, true);

    /**
     * Drags a tab with mouse, touch or pen. Below the threshold the press stays a click. Over a stack, its tab bar and
     * centre stack the panel there; its outer quarters dock the panel on that side. Escape cancels.
     * @param {PointerEvent} event
     * @param {PanelId} id
     */
    function dragTab(event, id) {
        suppressClick = false;
        if (event.button !== 0 || busy) return;
        busy = true;
        const tab = entries.get(id).tab;
        const origin = { x: event.clientX, y: event.clientY };
        let dragging = false;
        /** @type {ReturnType<typeof dropAt>} */
        let drop = null;
        let ghost = null;
        let indicator = null;
        tab.setPointerCapture(event.pointerId);

        const move = moveEvent => {
            if (!dragging) {
                if (Math.hypot(moveEvent.clientX - origin.x, moveEvent.clientY - origin.y) < dragThreshold) return;
                dragging = true;
                closeMenu();
                doc.documentElement.dataset.lssrDragging = '';
                ghost = Object.assign(doc.createElement('div'), { id: 'lssr-ghost', textContent: tab.textContent });
                indicator = Object.assign(doc.createElement('div'), { id: 'lssr-drop', hidden: true });
                doc.body.append(ghost, indicator);
            }
            ghost.style.left = `${moveEvent.clientX + 12}px`;
            ghost.style.top = `${moveEvent.clientY + 12}px`;
            drop = dropAt(moveEvent.clientX, moveEvent.clientY);
            indicator.hidden = !drop;
            if (drop) Object.assign(indicator.style, drop.box);
        };
        const finish = commitDrop => {
            tab.removeEventListener('pointermove', move);
            tab.removeEventListener('pointerup', up);
            tab.removeEventListener('pointercancel', cancel);
            doc.removeEventListener('keydown', escape, true);
            ghost?.remove();
            indicator?.remove();
            delete doc.documentElement.dataset.lssrDragging;
            busy = false;
            // The click that follows the release is part of the drag, also a cancelled one, not a tab choice. The next
            // press clears it in case no click follows.
            if (dragging) suppressClick = true;
            const next = dragging && commitDrop && drop ? movePanel(tree, id, drop.target, drop.zone) : tree;
            if (next !== tree) {
                pending = null;
                commit(next, id);
            } else settle();
        };
        const up = () => finish(true);
        const cancel = () => finish(false);
        const escape = keyEvent => {
            if (keyEvent.key !== 'Escape') return;
            keyEvent.preventDefault();
            finish(false);
        };
        tab.addEventListener('pointermove', move);
        tab.addEventListener('pointerup', up);
        tab.addEventListener('pointercancel', cancel);
        doc.addEventListener('keydown', escape, true);
    }

    /**
     * The stack and zone under the pointer, with the area the panel would take.
     * @param {number} x
     * @param {number} y
     * @returns {{ target: PanelId, zone: import('./layout.js').Zone, box: Record<string, string> } | null}
     */
    function dropAt(x, y) {
        const stack = doc.elementFromPoint(x, y)?.closest('.lssr-stack');
        if (!(stack instanceof HTMLElement) || !root.contains(stack)) return null;
        const box = stack.getBoundingClientRect();
        /** @type {import('./layout.js').Zone} */
        let zone = 'center';
        if (!doc.elementFromPoint(x, y).closest('.lssr-bar')) {
            const distances = { left: (x - box.left) / box.width, right: (box.right - x) / box.width,
                top: (y - box.top) / box.height, bottom: (box.bottom - y) / box.height };
            const [nearest, distance] = Object.entries(distances).sort((a, b) => a[1] - b[1])[0];
            if (distance < 0.25) zone = /** @type {import('./layout.js').Zone} */ (nearest);
        }
        const half = { left: [0, 0, .5, 1], right: [.5, 0, .5, 1], top: [0, 0, 1, .5], bottom: [0, .5, 1, .5], center: [0, 0, 1, 1] }[zone];
        return {
            target: /** @type {PanelId} */ (stack.dataset.active),
            zone,
            box: { left: `${box.left + half[0] * box.width}px`, top: `${box.top + half[1] * box.height}px`,
                width: `${half[2] * box.width}px`, height: `${half[3] * box.height}px` },
        };
    }

    // The header keeps its own height; the desktop starts below it.
    const placeBelowHeader = () => {
        const bottom = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
        doc.documentElement.style.setProperty('--lssr-header', `${bottom}px`);
    };
    placeBelowHeader();
    const headerObserver = new ResizeObserver(placeBelowHeader);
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
        show,
        stop() {
            closeMenu();
            headerObserver.disconnect();
            mapObserver.disconnect();
            doc.removeEventListener('pointerdown', outside, true);
            cancelAnimationFrame(frame);
        },
    };
}

/**
 * The tile and tab of one panel. The native node moves into the tile.
 * @param {Document} doc
 * @param {PanelId} id
 */
function createEntry(doc, id) {
    const panel = panelOf(id);
    const tile = doc.createElement('div');
    tile.className = 'lssr-tile';
    tile.id = `lssr-tile-${id}`;
    tile.dataset.panel = id;
    const node = doc.getElementById(panel.node);
    // Looked up before the move: the tile is not in the document yet.
    const body = panel.body ? doc.getElementById(panel.body) : null;
    tile.append(node);
    fill(node, body);
    const tab = doc.createElement('button');
    tab.type = 'button';
    tab.className = 'lssr-tab';
    tab.id = `lssr-tab-${id}`;
    tab.dataset.panel = id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', tile.id);
    tab.textContent = labelOf(panel, doc);
    tile.setAttribute('role', 'tabpanel');
    tile.setAttribute('aria-labelledby', tab.id);
    return { tile, tab };
}

/**
 * Lets a native panel fill its tile: every element from the tile down to the scrolling body becomes a flex column, and
 * the body scrolls. Only this chain is touched, so the panel's own entries keep their native layout. A panel without
 * a scrolling body (the map) fills the tile itself.
 * @param {HTMLElement} node The native panel.
 * @param {HTMLElement | null} body
 */
function fill(node, body) {
    node.classList.add('lssr-fill');
    if (!body || !node.contains(body) || body === node) return;
    body.classList.add('lssr-scroll');
    for (let element = body.parentElement; element !== node; element = element.parentElement) element.classList.add('lssr-fill');
}

/**
 * The page's own background and text colours, so the desktop and its menu follow the game theme.
 * @param {Document} doc
 */
function pageColors(doc) {
    let background = '#fff';
    for (const element of [doc.body, doc.documentElement]) {
        const color = getComputedStyle(element).backgroundColor;
        if (color && color !== 'transparent' && !/^rgba\(.*,\s*0\)$/u.test(color)) {
            background = color;
            break;
        }
    }
    return { background, text: getComputedStyle(doc.body).color || '#333' };
}

