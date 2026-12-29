import { lineIcon } from './icons.ts';
import type { Group, Item, Panel, Text, Tree } from './types.ts';

const css = `
.mw-tree { display:flex; flex:1 1 auto; min-width:0; min-height:0; overflow:auto;
    color:var(--lssr-text); background:var(--lssr-page); font:14px/1.4 var(--lssr-font); }
.mw-tree *, .mw-tree { box-sizing:border-box; }
.mw-tree [data-mw-path] { min-width:0; min-height:0; }
.mw-tree [data-mw-path][hidden] { display:none !important; }
.mw-tree > [data-mw-path] { flex:1 0 100%; }
.mw-split { display:grid; gap:5px; overflow:auto; }
.mw-tree,.mw-tabs { container-type:inline-size; }
.mw-panel[data-panel=dispatch] > .mw-live { flex:none; }
.mw-tree :is([role=tabpanel],.mw-panel):focus-visible { outline:2px solid var(--lssr-text); outline-offset:-2px; }
.mw-tabs { display:flex; flex-direction:column; gap:0; overflow:hidden; }
.mw-tabs > [data-mw-path] { flex:1 1 0; }
.mw-tabs[data-edge=bottom] { flex-direction:column-reverse; }
.mw-tabs[data-edge=left] { flex-direction:row; }
.mw-tabs[data-edge=right] { flex-direction:row-reverse; }
.mw-tabbar { flex:none; display:flex; gap:3px; overflow:auto; scrollbar-width:thin;
    background:var(--lssr-surface); border-bottom:1px solid var(--lssr-line); }
.mw-tabs:is([data-edge=left],[data-edge=right]) > .mw-tabbar { flex-direction:column; max-width:45%; }
.mw-tabbar > button { display:flex; align-items:center; justify-content:center; flex:1 0 auto; gap:5px;
    background:transparent; color:inherit; border:0; border-bottom:3px solid transparent;
    font:500 13px/1.4 var(--lssr-font); padding:7px 8px; min-height:32px; min-width:32px; cursor:pointer; }
.mw-tabbar > button:hover { background:var(--lssr-surface-2); }
/* Draw the selection on the pane side without moving the label or replacing the focus outline. */
.mw-tabbar { --mw-indicator:0 0 3px; }
.mw-tabs[data-edge=bottom] > .mw-tabbar { --mw-indicator:3px 0 0; }
.mw-tabs[data-edge=left] > .mw-tabbar { --mw-indicator:0 3px 0 0; }
.mw-tabs[data-edge=right] > .mw-tabbar { --mw-indicator:0 0 0 3px; }
.mw-tabbar > button[aria-selected=true] { position:relative; font-weight:bold; background:var(--lssr-surface-2); }
.mw-tabbar > button[aria-selected=true]::after, .mw-sim-rail > button[aria-expanded=true]::after {
    content:""; position:absolute; inset:0; pointer-events:none; border-style:solid;
    border-width:var(--mw-indicator,0 0 0 3px); border-color:color-mix(in srgb,var(--lssr-primary) 65%,var(--lssr-text)); }
@media (forced-colors:active) {
    .mw-tabbar > button[aria-selected=true]::after, .mw-sim-rail > button[aria-expanded=true]::after { border-color:Highlight; }
}
.mw-tabbar > button:focus-visible { outline:2px solid var(--lssr-text); outline-offset:-3px; }
.mw-tabbar [data-mode=icons] > .mw-tab-label { display:none; }
@media (max-width:1199px) { .mw-tabbar [data-mode=responsive] > .mw-icon + .mw-tab-label { display:none; } }
.mw-panel { position:relative; display:flex; flex-direction:column; overflow:auto; scrollbar-width:thin;
    border-block-end:1px solid var(--lssr-line); background:var(--lssr-surface); }
.mw-panel > .mw-panel-title { position:sticky; top:0; z-index:1; margin:0; padding:6px 10px;
    font:600 13px/1.4 var(--lssr-font); background:var(--lssr-surface-2); color:var(--lssr-text);
    border-bottom:1px solid var(--lssr-line); }
.mw-panel > .mw-panel-body { padding:7px 10px; min-width:0; }
.mw-panel[data-panel=dispatch] > .mw-panel-body { padding:0; }

.mw-stage:not([data-sim-mode]) .mw-tabs { background:var(--lssr-surface); }
.mw-stage:not([data-sim-mode]) .mw-tabbar { gap:0; background:var(--lssr-surface-3); border:0; }
.mw-stage:not([data-sim-mode]) .mw-tabbar > button {
    flex:0 0 auto; justify-content:start; gap:7px; padding:0 11px; min-height:var(--mw-heading);
    border:0; color:var(--mw-muted); font:500 13px/1.3 var(--lssr-font);
}
.mw-stage:not([data-sim-mode]) .mw-tabbar > button:hover { color:var(--lssr-text); }
.mw-stage:not([data-sim-mode]) .mw-tabbar > button[aria-selected=true] {
    color:var(--lssr-text); background:var(--lssr-surface);
}
@container (min-width:220px) {
    .mw-stage:not([data-sim-mode]) .mw-tabbar:not(:has(> button:nth-child(3))) [data-mode=responsive] > .mw-icon + .mw-tab-label {
        display:inline;
    }
}
@container (min-width:610px) {
    .mw-stage:not([data-sim-mode]) .mw-tabbar [data-mode=responsive] > .mw-icon + .mw-tab-label { display:inline; }
}
/* Reserve the sticky heading when tabbing back to an earlier control in a scrolled panel. */
.mw-stage:not([data-sim-mode]) #mw-area .mw-panel:not([role=tabpanel],[data-panel=vehicles],[data-panel=selection],[data-panel=dispatch]) {
    scroll-padding-top:var(--mw-heading); }
/* Leave room either side of a focused owner link in horizontally scrolling tables. */
.mw-stage #mw-area .mw-panel[data-panel=assigned] { scroll-padding-inline:min(30%,80px); }
.mw-stage:not([data-sim-mode]) :is(#mw-area,[data-mwe-node=mw-area]) .mw-panel > .mw-panel-title {
    display:flex; align-items:center; flex:none; min-height:var(--mw-heading); padding:4px 10px;
    background:var(--lssr-surface); font:700 13px/1.3 var(--lssr-font);
}
.mw-stage:not([data-sim-mode]) :is(#mw-area,[data-mwe-node=mw-area]) .mw-panel[role=tabpanel]:not([data-panel=aao]) > .mw-panel-title,
.mw-stage:not([data-sim-mode]) :is(#mw-area,[data-mwe-node=mw-area]) .mw-panel:is([data-panel=vehicles],[data-panel=selection]) > .mw-panel-title {
    position:absolute; width:1px; height:1px; min-height:0; padding:0; overflow:hidden; clip-path:inset(50%);
}
`;

// Shipped layouts need a stable initial footprint before the editor first measures them.
// Neither automatic nor fixed tracks in the game depend on the current mission's DOM.
const initialHeight: Partial<Record<Panel, number>> = {
    dispatch: 64, info: 148, aao: 170, selection: 90, missing: 84,
};
export function trackMinimum(node: Group, index: number) {
    const child = node.children[index];
    if (node.kind === 'row') return 154;
    return child.kind === 'panel' && child.panel === 'dispatch' ? 52 : 84;
}
export function trackLimit(node: Group, index: number) {
    const value = node.limits?.[index];
    return value?.endsWith('px') ? Math.max(trackMinimum(node, index), parseFloat(value)) : Infinity;
}
function initialSize(child: Tree, row: boolean) {
    if (row) return 300;
    return child.kind === 'panel' ? initialHeight[child.panel] ?? 160 : 200;
}

/**
 * Grid fractions handle most splits natively. Percentage tracks share the available
 * space after fixed tracks and gutters. Only explicit ceilings on flexible tracks
 * need a second pass, since CSS min() cannot constrain an fr unit.
 */
export function trackTemplate(node: Group, available?: number): string {
    const sizes = node.children.map((_, i) => node.sizes?.[i] ?? '1fr');
    const sum = (suffix: string) => sizes.reduce((n, size) => n + (size.endsWith(suffix) ? parseFloat(size) : 0), 0);
    const percentages = sum('%');
    const shares = sum('fr');
    const fraction = Math.max(0, 100 - percentages) / (shares || 1);
    const tracks = node.children.map((child, i) => {
        const size = sizes[i];
        const min = trackMinimum(node, i);
        const max = trackLimit(node, i);
        const fixed = size === 'auto' ? node.measured?.[i] || initialSize(child, node.kind === 'row')
            : size.endsWith('px') ? parseFloat(size) : 0;
        const weight = size.endsWith('%') ? parseFloat(size) : fraction * parseFloat(size);
        return { min, max, weight, pixels: fixed ? Math.max(min, Math.min(max, fixed)) : 0 };
    });
    if (available !== undefined) {
        let remaining = available - 5 * (tracks.length - 1);
        for (const track of tracks) remaining -= track.pixels;
        // Pin constrained tracks, then let CSS distribute the rest. When both ends
        // bind, only lock the side that prevents the current total from fitting.
        let free = tracks.filter(track => !track.pixels);
        while (free.length) {
            const total = free.reduce((n, track) => n + track.weight, 0);
            const unit = remaining / (total || 1);
            const low = free.filter(track => unit * track.weight <= track.min);
            const high = free.filter(track => unit * track.weight >= track.max);
            const projected = free.reduce((n, track) =>
                n + Math.max(track.min, Math.min(track.max, unit * track.weight)), 0);
            const freezeLow = !high.length || projected > remaining;
            const capped = freezeLow ? low : high;
            if (!capped.length) break;
            for (const track of capped) {
                track.pixels = freezeLow ? track.min : track.max;
                remaining -= track.pixels;
            }
            free = free.filter(track => !track.pixels);
        }
    }
    const total = tracks.reduce((n, track) => n + (track.pixels ? 0 : track.weight), 0);
    // Browsers leave unallocated space when all fr values sum to less than one.
    return tracks.map(({ min, max, pixels, weight }, index) => {
        const child = node.children[index];
        // Before a draft has measurements, leave room for the first vehicle row.
        // Wrap the combined bar as one unit, using the width of its actual column.
        if (node.kind === 'column' && child.kind === 'row' && sizes[index] === 'auto'
            && !node.measured?.[index] && max === Infinity
            && child.children.some(c => c.kind === 'panel' && c.panel === 'dispatch' && c.simMode)) {
            return 'minmax(48px,max-content)';
        }
        if (node.kind === 'column' && child.kind === 'panel' && sizes[index] === 'auto'
            && !node.measured?.[index] && max === Infinity) {
            if (child.panel === 'dispatch') return 'minmax(44px,max-content)';
            if (child.panel === 'aao') return child.simMode ? 'var(--mw-aao-height,80px)' : 'var(--mw-aao-height,94px)';
            if (child.panel === 'selection') return '44px';
            if (child.panel === 'info') return 'clamp(84px,16%,122px)';
            if (child.panel === 'missing') return child.view === 'compact' ? 'clamp(128px,30%,204px)' : '84px';
        }
        return pixels ? pixels + 'px'
            : `minmax(${min}px,${weight / (total || 1) * 100}fr)`;
    }).join(' ');
}

export function sizeTracks(host: HTMLElement, node: Group, editing: boolean, available?: number) {
    const template = trackTemplate(node, available);
    host.style[node.kind === 'row' ? 'gridTemplateColumns' : 'gridTemplateRows'] = template;
    if (editing) host.style.setProperty('--mwe-tracks', template);
}

let serial = 0;
export function renderTree(doc: Document, root: Tree, t: Text, content: (item: Item) => HTMLElement,
    editing = false, layoutId = '') {
    if (!doc.getElementById('mw-tree-css')) {
        doc.head.append(Object.assign(doc.createElement('style'), { id: 'mw-tree-css', textContent: css }));
    }
    const make = (className: string) => Object.assign(doc.createElement('div'), { className });
    const limited = new Map<Element, Group>();
    let observer: ResizeObserver | undefined;
    function observe(entries: ResizeObserverEntry[]) {
        for (const { target, contentRect } of entries) {
            const node = limited.get(target);
            if (!node || !contentRect.width || !contentRect.height) continue;
            const row = node.kind === 'row';
            sizeTracks(target as HTMLElement, node, editing, row ? contentRect.width : contentRect.height);
        }
    }
    const mount = (node: Tree, path: string): HTMLElement => {
        if (node.kind === 'panel') {
            const panel = make('mw-panel');
            panel.dataset.mwPath = path;
            panel.dataset.panel = node.panel;
            if (node.panel !== 'dispatch') {
                panel.append(Object.assign(doc.createElement('h2'), { className: 'mw-panel-title', textContent: t('panel.' + node.panel) }));
            }
            const body = content(node);
            body.classList.add('mw-panel-body');
            panel.append(body);
            return panel;
        }
        const group = make(node.kind === 'tabs' ? 'mw-tabs' : 'mw-split');
        group.dataset.mwPath = path;
        group.dataset.kind = node.kind;
        const children = node.children.map((child, i) => mount(child, path ? path + '.' + i : String(i)));
        if (node.kind === 'column') {
            node.children.forEach((child, i) => {
                if (child.kind === 'panel' && child.panel === 'aao' && node.sizes?.[i] === 'auto'
                    && !node.measured?.[i] && trackLimit(node, i) === Infinity) {
                    children[i].setAttribute('data-mw-auto-aao', '');
                }
            });
        }
        group.append(...children);
        if (node.kind === 'tabs' && children.length) {
            tabs(group, node, children, path);
        } else {
            sizeTracks(group, node, editing);
            if (node.limits?.some(size => size !== 'auto')) {
                limited.set(group, node);
                observer ??= new ResizeObserver(observe);
                observer.observe(group);
            }
        }
        return group;
    };
    function tabs(group: HTMLElement, node: Group, children: HTMLElement[], path: string) {
        const bar = make('mw-tabbar');
        group.prepend(bar);
        group.dataset.edge = node.edge ?? 'top';
        const vertical = node.edge === 'left' || node.edge === 'right';
        bar.setAttribute('role', 'tablist');
        bar.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');
        const key = 'lssr2:mission.tab:' + layoutId + ':' + (node.tabGroupId ?? (path || 'root'));
        const identity = (index: number) => node.tabIds?.[index] ?? String(index);
        const buttons = children.map((child, index) => {
            const entry = node.children[index];
            const raw = node.names?.[index];
            const name = raw?.startsWith('@') ? t(raw.slice(1)) : raw || (entry.kind === 'panel'
                ? t('panel.' + entry.panel) : t('tab.number', { number: index + 1 }));
            const button = doc.createElement('button');
            button.type = 'button';
            button.dataset.mwTab = String(index);
            button.id = 'mw-tab-' + ++serial;
            button.title = name;
            button.setAttribute('aria-label', name);
            button.setAttribute('role', 'tab');
            const mode = !node.tabMode || node.tabMode === 'individual' ? node.modes?.[index] ?? 'responsive' : node.tabMode;
            button.dataset.mode = mode;
            const icon = node.icons?.[index] || (mode === 'icons' || mode === 'both' ? String(index + 1) : '');
            if (icon && mode !== 'labels') {
                const span = Object.assign(doc.createElement('span'), { className: 'mw-icon', textContent: icon });
                span.setAttribute('aria-hidden', 'true');
                if (raw?.startsWith('@tab.')) lineIcon(span);
                button.append(span);
            }
            button.append(Object.assign(doc.createElement('span'), { className: 'mw-tab-label', textContent: name }));
            child.id = button.id + '-view';
            child.setAttribute('role', 'tabpanel');
            if (!editing) child.tabIndex = 0;
            child.setAttribute('aria-labelledby', button.id);
            button.setAttribute('aria-controls', child.id);
            button.addEventListener('click', () => select(index, true));
            button.addEventListener('keydown', event => {
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? children.length - 1
                    : event.key === (vertical ? 'ArrowUp' : 'ArrowLeft') ? index - 1
                        : event.key === (vertical ? 'ArrowDown' : 'ArrowRight') ? index + 1 : null;
                if (next === null) return;
                event.preventDefault();
                const target = (next + children.length) % children.length;
                select(target, true);
                buttons[target].focus();
            });
            bar.append(button);
            return button;
        });
        function select(index: number, remember: boolean) {
            buttons.forEach((button, i) => {
                button.setAttribute('aria-selected', String(i === index));
                button.tabIndex = i === index ? 0 : -1;
                children[i].hidden = i !== index;
            });
            if (!editing && remember) {
                try { doc.defaultView?.sessionStorage.setItem(key, identity(index)); } catch { /* Storage disabled. */ }
            }
        }
        let index = node.initial ?? 0;
        if (!editing) {
            try {
                const previous = doc.defaultView?.sessionStorage.getItem(key);
                if (previous != null) index = children.findIndex((_, i) => identity(i) === previous);
            } catch { /* Use the preset's initial tab. */ }
        }
        select(buttons[index] ? index : 0, false);
    }
    const tree = make('mw-tree');
    tree.append(mount(root, ''));
    return Object.assign(tree, { dispose() { observer?.disconnect(); limited.clear(); } });
}
