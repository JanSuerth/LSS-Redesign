// Renders the layout tree below the game's header. The native panels move into the tiles; nothing is copied.
import { panelsIn } from './layout.js';
import { labelOf, panels } from './panels.js';

const css = `
html[data-lssr-desktop="tiled"], html[data-lssr-desktop="tiled"] body { overflow: hidden; }
/* Opaque: the rest of the page (the site footer with its links) stays in the flow behind the desktop. */
#lssr-desktop { position: fixed; inset: var(--lssr-header, 50px) 0 0 0; z-index: 2; display: flex; background: var(--lssr-page, #fff); }
#lssr-desktop .lssr-split { display: flex; flex: 1 1 0; min-width: 0; min-height: 0; }
#lssr-desktop .lssr-split[data-direction="column"] { flex-direction: column; }
#lssr-desktop .lssr-split > * + * { border-left: 1px solid rgba(127, 127, 127, .35); }
#lssr-desktop .lssr-split[data-direction="column"] > * + * { border-left: 0; border-top: 1px solid rgba(127, 127, 127, .35); }
#lssr-desktop .lssr-stack { display: flex; flex-direction: column; min-width: 0; min-height: 0; container-type: size; }
#lssr-desktop .lssr-tabs { display: flex; flex: 0 0 auto; gap: 2px; padding: 2px 4px 0; border-bottom: 1px solid rgba(127, 127, 127, .35); }
#lssr-desktop .lssr-tab { padding: 3px 10px; border: 0; border-bottom: 2px solid transparent; background: none; color: inherit;
    font: inherit; opacity: .7; cursor: pointer; }
#lssr-desktop .lssr-tab[aria-selected="true"] { border-bottom-color: currentColor; opacity: 1; }
#lssr-desktop .lssr-tile { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
#lssr-desktop .lssr-tile[hidden] { display: none; }
#lssr-desktop .lssr-tile > * { width: auto !important; margin: 0 !important; float: none !important;
    position: relative !important; inset: auto !important; padding: 0 !important; }
#lssr-desktop .lssr-fill { display: flex !important; flex: 1 1 auto; flex-direction: column; min-height: 0;
    height: auto !important; max-height: none !important; margin-bottom: 0 !important; }
#lssr-desktop .lssr-scroll { flex: 1 1 auto; min-height: 0; height: auto !important; max-height: none !important; overflow: auto !important; }
#lssr-desktop .lssr-tile #map { width: 100% !important; height: 100% !important; }
`;

/**
 * @typedef {object} Desktop
 * @property {HTMLElement} root
 * @property {() => void} stop Disconnects the observers.
 */

/**
 * Builds the desktop for a pruned layout tree and places the native panels in it.
 * @param {Document} doc
 * @param {import('./layout.js').Node} tree
 * @param {{ redrawMap: () => void, header: Element | null }} hooks
 * @returns {Desktop}
 */
export function renderDesktop(doc, tree, { redrawMap, header }) {
    const style = doc.createElement('style');
    style.id = 'lssr-desktop-style';
    style.textContent = css;
    doc.head.append(style);

    // The desktop goes into the panels' common parent, as the panels sat there before: the game's delegated handlers
    // on that parent keep working. Found before the panels move.
    const nodes = panelsIn(tree).map(id => doc.getElementById(panels.find(panel => panel.id === id).node));
    let parent = nodes[0].parentElement;
    while (!nodes.every(node => parent.contains(node))) parent = parent.parentElement;
    let anchor = nodes[0];
    while (anchor.parentElement !== parent) anchor = anchor.parentElement;

    const root = doc.createElement('div');
    root.id = 'lssr-desktop';
    root.style.setProperty('--lssr-page', pageBackground(doc));
    parent.insertBefore(root, anchor);
    root.append(renderNode(doc, tree));
    doc.documentElement.dataset.lssrDesktop = 'tiled';

    // The header keeps its own height; the desktop starts below it.
    const placeBelowHeader = () => {
        const bottom = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
        doc.documentElement.style.setProperty('--lssr-header', `${bottom}px`);
    };
    placeBelowHeader();
    const headerObserver = new ResizeObserver(placeBelowHeader);
    if (header) headerObserver.observe(header);

    // The map redraws once per frame after its tile changes size, so its tiles and click positions stay right.
    let frame = 0;
    const mapObserver = new ResizeObserver(() => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            redrawMap();
        });
    });
    const map = doc.getElementById('map');
    if (map) mapObserver.observe(map);

    return {
        root,
        stop() {
            headerObserver.disconnect();
            mapObserver.disconnect();
            cancelAnimationFrame(frame);
        },
    };
}

/**
 * @param {Document} doc
 * @param {import('./layout.js').Node} node
 * @returns {HTMLElement}
 */
function renderNode(doc, node) {
    if (node.type === 'split') {
        const split = doc.createElement('div');
        split.className = 'lssr-split';
        split.dataset.direction = node.direction;
        node.children.forEach((child, index) => {
            const element = renderNode(doc, child);
            element.style.flex = `${node.shares[index]} 1 0`;
            split.append(element);
        });
        return split;
    }
    return renderStack(doc, node);
}

/**
 * A stack shows its panels as tabs. With one panel it shows no tab bar.
 * @param {Document} doc
 * @param {import('./layout.js').Stack} stack
 */
function renderStack(doc, stack) {
    const element = doc.createElement('div');
    element.className = 'lssr-stack';
    const tabs = doc.createElement('div');
    tabs.className = 'lssr-tabs';
    tabs.setAttribute('role', 'tablist');
    const entries = stack.panels.map(id => {
        const panel = panels.find(entry => entry.id === id);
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
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', tile.id);
        tab.textContent = labelOf(panel, doc);
        tile.setAttribute('role', 'tabpanel');
        tile.setAttribute('aria-labelledby', tab.id);
        return { panel, tile, tab };
    });

    const show = index => {
        stack.active = index;
        entries.forEach(({ tile, tab }, position) => {
            const selected = position === index;
            tile.hidden = !selected;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });
        // The game loads some lists on scroll, which a hidden panel never gets.
        const { body, loadsOnScroll } = entries[index].panel;
        if (loadsOnScroll) doc.getElementById(body)?.dispatchEvent(new Event('scroll'));
    };
    entries.forEach(({ tab }, index) => tab.addEventListener('click', () => show(index)));
    tabs.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        const index = (stack.active + step + entries.length) % entries.length;
        show(index);
        entries[index].tab.focus();
    });

    if (entries.length > 1) {
        tabs.append(...entries.map(entry => entry.tab));
        element.append(tabs);
    }
    element.append(...entries.map(entry => entry.tile));
    show(stack.active);
    return element;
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
 * The page's own background colour, so the desktop follows the game theme.
 * @param {Document} doc
 */
function pageBackground(doc) {
    for (const element of [doc.body, doc.documentElement]) {
        const color = getComputedStyle(element).backgroundColor;
        if (color && color !== 'transparent' && !/^rgba\(.*,\s*0\)$/u.test(color)) return color;
    }
    return '#fff';
}
