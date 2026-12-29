import { indicators } from './indicators.ts';
// Layout editing (#242) lives in a modal preview. The actual mission stays mounted and inert.
import { addPanelSettings } from './options.ts';
import { sampleShortcuts } from './editor-activity.ts';
import { acceptsTabs, dock, itemOf, syncShortcuts, panelCounts, positions, prepareTabs, removeNode, reorder, repeatable, type Position, type Zone } from './editor-model.ts';
import { previewNode } from './editor-dom.ts';
import { previewSimLayout, sampleHeader } from './editor-preview.ts';
import { previewCss } from './editor-preview-style.ts';
import { ordered, titleCase } from './editor-fields.ts';
import { measureAutomatic, sample, scenarios } from './editor-samples.ts';
import { editorCss } from './editor-style.ts';
import { floatTool } from './editor-tool.ts';
import { renderTree, sizeTracks, trackLimit, trackMinimum } from './tree.ts';
import type { Group, Item, Layout, Panel, TabMode, Text, Tree } from './types.ts';

const categories: Record<string, Panel[]> = {
    mission: ['info', 'help', 'requirements', 'missing', 'situation'],
    responders: ['aao', 'vehicles', 'selection', 'dispatch'],
    units: ['assigned'],
    people: ['patients', 'care', 'prisoners'],
    communication: ['log'],
    actions: ['actions', 'shortcuts'],
};
const directions = ['left', 'top', 'bottom', 'right'] as const;
const pages = ['segments', 'properties', 'layout'] as const;
type Page = typeof pages[number];

export function openEditor(doc: Document, layout: Layout, t: Text, save: (draft: Layout, quick: boolean) => boolean, cancel: () => void, direct = false): void {
    if (doc.querySelector('dialog.lssr-mw-editor')) return;
    const label = (key: string, values?: Record<string, string | number>) => t('editor.' + key, values);
    const name = (id: Panel) => t('panel.' + id);
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', textContent = '') =>
        Object.assign(doc.createElement(tag), { className, textContent });
    function button(title: string, action: () => void, text = title, css = '') {
        const node = Object.assign(el('button', css, text), { type: 'button', title });
        node.setAttribute('aria-label', title);
        node.onclick = action;
        return node;
    }
    function select(key: string, choices: readonly string[], value: string, change: (value: string) => void) {
        const node = el('select');
        node.setAttribute('aria-label', key);
        for (const id of choices) {
            const option = el('option', '', label(id));
            option.value = id;
            node.append(option);
        }
        node.value = value;
        node.onchange = () => change(node.value);
        return node;
    }
    function field(title: string, control: HTMLElement) {
        const line = el('label', 'mwe-line', title);
        line.append(control);
        return line;
    }
    function check(title: string, checked: boolean, change: (checked: boolean) => void) {
        const control = Object.assign(el('input'), { type: 'checkbox', checked });
        control.onchange = () => change(control.checked);
        return field(title, control);
    }
    const modal = el('dialog', 'lssr-mw-editor');
    modal.setAttribute('aria-label', t('edit'));
    modal.oncancel = event => event.preventDefault();
    // Do not bubble editor shortcuts to document-level gameplay handlers.
    for (const event of ['click', 'keydown', 'keypress', 'keyup', 'submit']) {
        modal.addEventListener(event, e => e.stopPropagation());
    }
    const tool = el('section', 'mwe-tool');
    const handle = button(label('safePreview') + ' · ' + label('toolMove'), () => {}, '⠿  ' + label('safePreview'), 'mwe-handle');
    const corner = button(label('toolResize'), () => {}, '◢', 'mwe-corner');
    const canvas = previewNode(el('div', 'mwe-canvas mw-host'), 'iframe-inside-container');
    canvas.style.setProperty('height', '100%', 'important');
    const stage = el('div', 'mw-stage');
    const data = previewNode(el('div', 'mwe-preview'), 'mw-area');
    const header = el('div', 'mwe-preview-head mission_header_info');
    const footer = el('div', 'mw-navigation');
    const tabs = el('div', 'mwe-pages');
    const section = el('div', 'mwe-section');
    const controls = el('div', 'mwe-controls');
    const notice = el('div', 'mwe-notice');
    notice.setAttribute('role', 'status');
    const original = structuredClone(layout);
    prepareTabs(original.root, true);
    let draft = structuredClone(original);
    let tree: ReturnType<typeof renderTree> | undefined;
    let stopRail: (() => void) | undefined;
    let selected: Item | undefined;
    let pending: Item | undefined;
    let placementOrigin: HTMLElement | null = null;
    let page: Page = 'segments';
    const history: Layout[] = [];
    const future: Layout[] = [];
    const activeTabs = new Map<Group, Tree>();
    const scenario = select(label('scenario'), scenarios, 'full', () => drawCanvas());
    scenario.className = 'mwe-scenario';
    let dragTab: { group: Group; index: number } | undefined;
    let dragOver: HTMLElement | undefined;

    let quick = direct;
    let stopWatching: (() => void) | undefined;
    function finish(apply: boolean) {
        // Merely looking around the preview must not create another personal layout.
        if (apply && (!quick || history.length) && !save(draft, quick)) return;
        stopWatching?.();
        stopRail?.();
        tree?.dispose();
        modal.close();
        modal.remove();
        if (!apply) cancel();
    }
    const undo = button(label('undo') + ' (Ctrl+Z)', () => step(history, future), '↶');
    const redo = button(label('redo') + ' (Ctrl+Y)', () => step(future, history), '↷');
    const submit = button(t('save'), () => finish(true), t('save'), 'mwe-save');
    controls.append(undo, redo, button(t('cancel'), () => finish(false), t('cancel'), 'mwe-cancel'), submit, corner);
    for (const id of pages) tabs.append(button(label(id), () => show(id)));
    const mode = button(label('advanced'), () => {
        quick = !quick;
        configureTool();
        refresh();
        if (!quick) stopWatching = floatTool(modal, tool, handle, corner, !!draft.simMode);
        mode.focus();
    }, label('advanced'), 'mwe-advanced');
    function configureTool() {
        modal.classList.toggle('mwe-direct', quick);
        const title = direct ? label('done') : t('save');
        submit.textContent = submit.title = title;
        submit.setAttribute('aria-label', title);
        const switchLabel = label(quick ? 'advanced' : 'direct');
        mode.title = switchLabel;
        mode.textContent = quick ? switchLabel : '← ' + switchLabel;
        mode.setAttribute('aria-label', switchLabel);
        if (quick) {
            stopWatching?.();
            stopWatching = undefined;
            tool.removeAttribute('style');
            corner.remove();
            controls.insertBefore(mode, controls.querySelector('.mwe-cancel'));
            tool.replaceChildren(notice, section, controls);
            page = 'properties';
        } else {
            controls.append(corner);
            tool.replaceChildren(handle, field(label('scenario'), scenario), tabs, notice, section, controls);
            if (direct) handle.after(mode);
            page = selected ? 'properties' : 'segments';
        }
    }
    configureTool();
    stage.append(header, data);
    canvas.append(stage);
    modal.append(el('style', '', previewCss() + editorCss), canvas, tool);
    doc.body.append(modal);
    modal.showModal();
    modal.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            if (pending) choose();
            else if (quick && selected) { selected = undefined; refresh(); }
            else if (quick && !history.length) finish(false);
            return;
        }
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
        if ((event.target as Element).closest('input, textarea, [contenteditable]')) return;
        const key = event.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        event.preventDefault();
        if (key === 'y' || event.shiftKey) step(future, history);
        else step(history, future);
    });

    function step(from: Layout[], to: Layout[]) {
        const next = from.pop();
        if (!next) return;
        to.push(draft);
        draft = next;
        activeTabs.clear();
        selected = undefined;
        refresh();
    }
    function mutate(action: () => void, keepInputs = false) {
        const before = structuredClone(draft);
        // Bind automatic measurements to the measured subtree and its axis. A simple
        // reorder preserves them, but splitting, merging or rotating a pane must not.
        const measured = new Map<Tree, string>();
        for (const { parent, node, index } of positions(draft.root)) {
            if (parent?.measured?.[index]) measured.set(node, parent.kind + JSON.stringify(node));
        }
        action();
        syncShortcuts(draft, before);
        const actions = itemOf(draft, 'actions');
        if (actions && actions.quickPosition !== itemOf(before, 'actions')?.quickPosition) reveal(actions);
        prepareTabs(draft.root);
        const all = positions(draft.root);
        for (const { parent, node, index } of all) {
            if (parent?.measured?.[index] && measured.get(node) !== parent.kind + JSON.stringify(node)) {
                parent.measured[index] = 0;
            }
        }
        const invalid = all.length > 96 || all.some(pos => pos.tabs > 2 || pos.path.split('.').length > 16);
        if (invalid) {
            draft = before;
            activeTabs.clear();
            selected = undefined;
            refresh();
            notice.textContent = label('tooDeep');
            return;
        }
        history.push(before);
        if (history.length > 60) history.shift();
        future.length = 0;
        for (const group of activeTabs.keys()) {
            if (!all.some(p => p.node === group)) activeTabs.delete(group);
        }
        refresh(keepInputs);
    }
    function refresh(keepInputs = false) {
        const oldScroll = section.scrollTop;
        const focusSelector = 'input, button, select, summary';
        const index = [...section.querySelectorAll(focusSelector)].indexOf(doc.activeElement as Element);
        choose();
        undo.disabled = !history.length;
        redo.disabled = !future.length;
        submit.disabled = !panelCounts(draft.root).size;
        if (selected && !positions(draft.root).some(p => p.node === selected)) selected = undefined;
        drawCanvas();
        // Widths are now known, including for groups just moved to a different column.
        const measured = !quick && (!draft.simMode || history.length) && measureAutomatic(canvas, draft.root, t);
        if (measured && history.length) {
            for (const { node, path } of positions(draft.root)) {
                if (node.kind === 'panel' || node.kind === 'tabs' || !node.measured?.length) continue;
                const host = data.querySelector<HTMLElement>('[data-mw-path="' + path + '"]');
                if (!host) continue;
                const row = node.kind === 'row';
                sizeTracks(host, node, true, node.limits?.length ? (row ? host.clientWidth : host.clientHeight) || undefined : undefined);
            }
        }
        if (!keepInputs) {
            show(page);
            section.scrollTop = oldScroll;
            if (index >= 0) section.querySelectorAll<HTMLElement>(focusSelector)[index]?.focus({ preventScroll: true });
        }
        retainFocus();
    }
    // A removed or disabled control can leave focus on the game document even with showModal().
    function retainFocus(preferred?: HTMLElement | null) {
        if (!modal.open || modal.contains(doc.activeElement)) return;
        if (preferred && modal.contains(preferred)) preferred.focus({ preventScroll: true });
        if (!modal.contains(doc.activeElement)) (quick ? mode : handle).focus({ preventScroll: true });
    }
    function show(next: Page) {
        page = next;
        [...tabs.children].forEach((tab, i) => tab.setAttribute('aria-pressed', String(pages[i] === next)));
        section.replaceChildren();
        if (quick && !selected) section.append(el('span', 'mwe-guide', label('guide')));
        else if (quick && selected) quickSettings(selected);
        else if (page === 'segments') library();
        else if (page === 'layout') layoutSettings();
        else if (selected) properties(selected);
        else section.append(el('p', '', label('choose')));
        retainFocus();
    }
    function inspect(item: Item) {
        selected = item;
        show('properties');
        for (const card of data.querySelectorAll<HTMLElement>('.mwe-card')) {
            card.classList.toggle('mwe-current', card === cards.get(item));
        }
    }

    // Use the same drop destinations for mouse dragging, keyboard controls and two-tap placement.
    function choose(item?: Item) {
        if (item && item !== pending) placementOrigin = modal.querySelector<HTMLElement>(':focus');
        pending = item;
        dragOver = undefined;
        notice.replaceChildren();
        for (const target of canvas.querySelectorAll('.mwe-targets')) target.remove();
        retainFocus(placementOrigin);
        if (!item) {
            placementOrigin = null;
            return;
        }
        if (!panelCounts(draft.root).size) {
            mutate(() => { draft.root = item; selected = item; });
            return;
        }
        notice.append(label('chooseTarget', { name: name(item.panel) }), button(t('cancel'), () => choose(), '×'));
        function destinations(target: Position, host: HTMLElement, outer: boolean) {
            if (target.node === item) return;
            const layer = el('div', 'mwe-targets' + (outer ? ' mwe-edges' : ''));
            const zones: Zone[] = [...directions];
            if (!outer && acceptsTabs(target)) zones.push('tabs');
            for (const zone of zones) {
                const place = () => {
                    if (!pending) return;
                    const entry = pending;
                    mutate(() => {
                        dock(draft, entry, target.node, zone);
                        selected = entry;
                        reveal(entry);
                    });
                };
                const title = outer ? label('window') : target.node.kind === 'panel' ? name(target.node.panel) : '';
                const node = button(title + ' · ' + label(zone), place,
                    { left: '←', top: '↑', bottom: '↓', right: '→', tabs: '⊞' }[zone]);
                node.dataset.zone = zone;
                node.ondragover = event => {
                    if (!pending) return;
                    event.preventDefault();
                    if (dragOver !== node) {
                        dragOver?.classList.remove('mwe-over');
                        dragOver = node;
                        node.classList.add('mwe-over');
                    }
                };
                node.ondragleave = () => node.classList.remove('mwe-over');
                node.ondrop = event => { event.preventDefault(); place(); };
                layer.append(node);
            }
            if (target.node.kind === 'panel') layer.dataset.target = name(target.node.panel);
            host.append(layer);
        }
        const all = positions(draft.root);
        for (const pos of all) {
            if (pos.node.kind !== 'panel') continue;
            const card = cards.get(pos.node);
            if (card) destinations(pos, card, false);
        }
        if (draft.root.kind !== 'panel') destinations(all[0], canvas, true);
    }
    function drag(node: HTMLElement, item: Item) {
        node.draggable = true;
        node.ondragstart = event => {
            event.dataTransfer?.setData('text/plain', name(item.panel));
            choose(item);
        };
        node.ondragend = () => { if (pending) choose(); };
    }
    function reveal(item: Item) {
        let tree: Tree = item;
        const all = positions(draft.root);
        for (const pos of all.reverse()) {
            if (pos.node !== tree || !pos.parent) continue;
            if (pos.parent.kind === 'tabs') activeTabs.set(pos.parent, tree);
            tree = pos.parent;
        }
    }

    const cards = new Map<Item, HTMLElement>();
    function editPanel(item: Item, wrapper: HTMLElement) {
        cards.set(item, wrapper);
        wrapper.classList.add('mwe-card');
        wrapper.classList.toggle('mwe-current', item === selected);
        const bar = el('div', 'mwe-bar');
        const title = item.group ? label('label' + titleCase(item.group)) : name(item.panel);
        const move = button(label('move') + ' · ' + title, () => choose(item), '⠿');
        if (item === draft.root) move.disabled = true;
        else drag(move, item);
        const settings = button(label('properties') + ' · ' + title, () => {
            inspect(item);
            if (quick) section.querySelector<HTMLElement>('select, input, button')?.focus();
        }, '⚙');
        bar.append(move, settings);
        if (!quick && repeatable.has(item.panel)) {
            bar.append(button(label('duplicate') + ' · ' + title, () => choose(structuredClone(item)), '⧉'));
        }
        if (!quick) bar.append(button(label('remove') + ' · ' + title, () => mutate(() => removeNode(draft, item)), '×'));
        wrapper.append(bar);
        wrapper.onclick = event => {
            if (pending || (event.target as Element).closest('button, summary, .mwe-targets')) return;
            inspect(item);
        };
    }

    function drawCanvas() {
        stopRail?.();
        tree?.dispose();
        cards.clear();
        const sim = !!draft.simMode;
        stage.toggleAttribute('data-sim-mode', sim);
        const general = sampleHeader(header, footer, draft, scenario.value, t);
        if (quick) {
            const tag = el('strong', 'mwe-preview-tag', label('safePreview'));
            if (history.length && !draft.id.startsWith('own-')) tag.append(' · ', label('saveCopy'));
            header.querySelector('.mw-tools')?.replaceChildren(tag);
        }
        if (!panelCounts(draft.root).size) {
            data.replaceChildren(button(label('empty'), () => show('segments'), label('empty'), 'mwe-empty'));
            return;
        }
        // Before the first edit, use the preset's shipped tracks. Measurements
        // made for a saved draft must not resize an untouched preview.
        const root = history.length ? draft.root : original.root;
        const actions = itemOf(draft, 'actions');
        tree = renderTree(doc, root, t, item => {
            const body = sample(doc, item, scenario.value, t, sim, quick);
            if (item.panel === 'shortcuts' && actions) body.replaceChildren(sampleShortcuts(doc, actions, t));
            return body;
        }, true);
        data.replaceChildren(tree, footer);
        for (const { node, path } of positions(draft.root)) {
            const group = data.querySelector<HTMLElement>('[data-mw-path="' + path + '"]');
            if (!group) continue;
            if (node.kind === 'panel') {
                editPanel(node, group);
                continue;
            }
            if (node.kind !== 'tabs') {
                splitHandles(node, group);
                continue;
            }
            const active = activeTabs.get(node);
            for (const tab of group.querySelectorAll<HTMLElement>('[data-mw-tab]')) {
                if (tab.closest('[data-mw-path]') !== group) continue;
                const index = Number(tab.dataset.mwTab);
                for (const event of ['click', 'focus']) tab.addEventListener(event, () => activeTabs.set(node, node.children[index]));
                if (active && active === node.children[index]) tab.click();
                tabDrag(tab, node, index);
            }
        }
        stopRail = sim ? previewSimLayout(tree, general, draft, t) : undefined;
        indicators(doc, tree, t, true);
        if (pending) choose(pending);
        retainFocus();
    }

    function tabDrag(tab: HTMLElement, group: Group, index: number) {
        tab.draggable = true;
        tab.ondragstart = event => {
            dragTab = { group, index };
            event.dataTransfer?.setData('text/plain', tab.textContent ?? '');
        };
        tab.ondragend = () => { dragTab = undefined; };
        tab.ondragover = event => {
            if (pending || dragTab?.group === group) event.preventDefault();
        };
        tab.ondrop = event => {
            event.preventDefault();
            const source = dragTab;
            dragTab = undefined;
            if (pending) {
                const item = pending;
                if (positions(group.children[index]).some(p => p.node === item)) return;
                mutate(() => { dock(draft, item, group.children[index], 'bottom'); reveal(item); selected = item; });
            } else if (source?.group === group && source.index !== index) {
                mutate(() => reorder(group, source.index, index));
            }
        };
    }

    function splitHandles(group: Group, host: HTMLElement) {
        const row = group.kind === 'row';
        const axis = row ? 'gridTemplateColumns' : 'gridTemplateRows';
        const panes = [...host.children] as HTMLElement[];
        for (let i = 0; i + 1 < panes.length; i++) {
            const grip = button(label('resizeTip'), () => {}, '', 'mwe-divider');
            grip.style[row ? 'gridColumn' : 'gridRow'] = (i + 1) + ' / ' + (i + 2);
            const measure = () => panes.map(p => row ? p.offsetWidth : p.offsetHeight);
            function sizes(tracks: number[], delta: number) {
                const child = group.children[i];
                // Let the remaining flexible rows reflow or scroll even if the next row is at its minimum.
                if (!row && child.kind === 'panel' && child.panel === 'aao'
                    && (group.sizes?.[i + 1] === 'auto' || group.sizes?.[i + 1]?.endsWith('fr'))
                    && (group.sizes[i] === 'auto' || group.sizes[i]?.endsWith('px'))) {
                    const height = Math.max(trackMinimum(group, i), Math.min(trackLimit(group, i), tracks[i] + delta));
                    if (Math.abs(height - tracks[i]) < 1) return null;
                    const values = group.sizes.slice();
                    values[i] = Math.round(height) + 'px';
                    return values;
                }
                const total = tracks[i] + tracks[i + 1];
                const lower = Math.max(trackMinimum(group, i), total - trackLimit(group, i + 1));
                const upper = Math.min(trackLimit(group, i), total - trackMinimum(group, i + 1));
                const first = Math.max(lower, Math.min(upper, tracks[i] + delta));
                // A clamped move must keep the original units and the redo stack.
                if (lower > upper || Math.abs(first - tracks[i]) < 1) return null;
                const values = panes.map((_, n) => group.sizes?.[n] ?? '1fr');
                const original = values.slice(i, i + 2);
                const unit = ['fr', '%'].find(suffix => original.every(v => v.endsWith(suffix)));
                if (unit) {
                    const share = original.reduce((sum, v) => sum + parseFloat(v), 0);
                    const part = (v: number) => Math.max(0.01, Math.min(99999, share * v / total)).toFixed(3) + unit;
                    values.splice(i, 2, part(first), part(total - first));
                } else {
                    values.splice(i, 2, Math.round(first) + 'px', Math.round(total - first) + 'px');
                }
                return values;
            }
            function commitSize(tracks: number[], delta: number) {
                const next = sizes(tracks, delta);
                if (next) mutate(() => { group.sizes = next; });
            }
            grip.ondblclick = () => {
                const tracks = measure();
                commitSize(tracks, (tracks[i + 1] - tracks[i]) / 2);
            };
            grip.onkeydown = event => {
                const delta = Number(event.key === (row ? 'ArrowRight' : 'ArrowDown'))
                    - Number(event.key === (row ? 'ArrowLeft' : 'ArrowUp'));
                if (!delta) return;
                event.preventDefault();
                commitSize(measure(), delta * 10);
                data.querySelectorAll<HTMLElement>('[data-mw-path="' + host.dataset.mwPath + '"] > .mwe-divider')[i]?.focus();
            };
            grip.onpointerdown = down => {
                if (down.button || !down.isPrimary) return;
                const origin = host.style[axis];
                const explicit = host.hasAttribute('data-mwe-track-override');
                const tracks = measure();
                const restore = () => {
                    host.style[axis] = origin;
                    host.style.setProperty('--mwe-tracks', origin);
                    host.toggleAttribute('data-mwe-track-override', explicit);
                };
                const coord = row ? 'clientX' : 'clientY';
                grip.setPointerCapture(down.pointerId);
                grip.onpointermove = move => {
                    const delta = move[coord] - down[coord];
                    const next = sizes(tracks, delta);
                    if (!next) return restore();
                    host.setAttribute('data-mwe-track-override', '');
                    sizeTracks(host, { ...group, sizes: next }, true, row ? host.clientWidth : host.clientHeight);
                };
                grip.onpointerup = up => {
                    const delta = up[coord] - down[coord];
                    restore();
                    if (Math.abs(delta) >= 2) commitSize(tracks, delta);
                };
                grip.onlostpointercapture = () => {
                    restore();
                    grip.onpointermove = null;
                    grip.onpointerup = null;
                };
            };
            host.append(grip);
        }
    }

    let filter = '';
    let available = false;
    const folded = new Set<string>();
    function library() {
        const counts = panelCounts(draft.root);
        const search = Object.assign(el('input'), { type: 'search', placeholder: label('search'), value: filter });
        search.setAttribute('aria-label', label('search'));
        const list = el('div', 'mwe-library');
        function fill() {
            list.replaceChildren();
            for (const [category, ids] of Object.entries(categories)) {
                const group = el('details');
                group.open = !!filter || !folded.has(category);
                group.ontoggle = () => {
                    if (group.isConnected && !filter) {
                        if (group.open) folded.delete(category);
                        else folded.add(category);
                    }
                };
                group.append(el('summary', '', label(category)));
                for (const id of ids) {
                    if (id === 'shortcuts' && !counts.has('actions')) continue;
                    const count = counts.get(id) ?? 0;
                    const used = count && !repeatable.has(id);
                    if (available && used) continue;
                    const help = label('help' + titleCase(id));
                    if (!(name(id) + ' ' + help).toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase())) continue;
                    const item: Item = { kind: 'panel', panel: id };
                    const entry = el('div', 'mwe-entry');
                    const add = button(label('add') + ' · ' + name(id), () => choose(item), '');
                    add.dataset.panel = id;
                    add.removeAttribute('aria-label');
                    add.append(el('strong', '', name(id)), el('small', '', help));
                    if (count) add.append(el('span', '', used ? label('placed') : label('count', { n: count })));
                    if (used) add.disabled = true;
                    else drag(add, item);
                    const illustration = sample(doc, item, 'full', t);
                    illustration.setAttribute('aria-hidden', 'true');
                    entry.append(add, illustration);
                    group.append(entry);
                }
                if (group.children.length > 1) list.append(group);
            }
            retainFocus();
        }
        search.oninput = () => { filter = search.value; fill(); };
        section.append(search, check(label('available'), available, value => { available = value; fill(); }), list);
        fill();
    }

    function arrows(index: number, length: number, move: (to: number) => void) {
        const up = button(label('up'), () => move(index - 1), '↑');
        const down = button(label('down'), () => move(index + 1), '↓');
        up.disabled = index === 0;
        down.disabled = index + 1 === length;
        return [up, down];
    }
    function assignedGroups(): Item[] {
        return positions(draft.root).map(p => p.node).filter((node): node is Item =>
            node.kind === 'panel' && node.panel === 'assigned');
    }
    function splitAssigned(item: Item) {
        const pos = positions(draft.root).find(p => p.node === item);
        if (!pos) return;
        const split: Group = { kind: 'column', children: ordered(item).map(key => ({
            ...structuredClone(item), group: key as Item['group'], hidden: [], collapsed: [],
        })) };
        if (pos.parent) pos.parent.children[pos.index] = split;
        else draft.root = split;
        selected = split.children[0] as Item;
    }
    function mergeAssigned(item: Item) {
        for (const panel of assignedGroups()) {
            if (panel !== item) removeNode(draft, panel);
        }
        delete item.group;
    }
    function columnControls(item: Item, assigned: boolean) {
        const columns = assigned ? ['status', 'vehicle', 'station', 'eta', 'crew', 'owner', 'actions']
            : item.panel === 'care' ? ['affected', 'responders', 'total', 'need', 'required', 'scene', 'driving', 'missing', 'fulfilled']
            : item.panel === 'prisoners' ? ['name', 'details', 'transport']
            : ['name', 'status', 'progress', 'needs', 'details', 'transport'];
        const orderKey = assigned ? 'assignedColumns' : 'peopleColumns';
        const hiddenKey = assigned ? 'assignedHidden' : 'peopleHidden';
        const current = item[orderKey] ?? [];
        const keys = [...new Set([...current.filter(key => columns.includes(key)), ...columns])];
        const shown = keys.filter(k => !item[hiddenKey]?.includes(k));
        const values = assigned ? assignedGroups() : [item];
        section.append(el('strong', '', item.panel === 'care' || item.panel === 'prisoners' ? name(item.panel) : label(orderKey)));
        keys.forEach((key, index) => {
            const title = item.panel === 'care' ? t('people.' + key) : label('label' + titleCase(key));
            const line = el('div', 'mwe-line');
            line.append(el('span', '', title));
            const state = !shown.includes(key) ? 'hidden' : !assigned && item.peopleCollapsed?.includes(key) ? 'collapsed' : 'visible';
            const options = assigned ? ['visible'] : ['visible', 'collapsed'];
            if (shown.length > 1 || state === 'hidden') options.push('hidden');
            line.append(select(title, options, state, next => mutate(() => {
                for (const panel of values) {
                    panel[hiddenKey] = (panel[hiddenKey] ?? []).filter(k => k !== key);
                    if (next === 'hidden') panel[hiddenKey].push(key);
                    if (!assigned) {
                        panel.peopleCollapsed = (panel.peopleCollapsed ?? []).filter(k => k !== key);
                        if (next === 'collapsed') panel.peopleCollapsed.push(key);
                    }
                }
            })));
            line.append(...arrows(index, keys.length, to => mutate(() => {
                keys.splice(index, 1);
                keys.splice(to, 0, key);
                for (const panel of values) panel[orderKey] = [...keys];
            })));
            section.append(line);
        });
    }
    function quickSettings(item: Item) {
        section.append(button(label('back'), () => {
            selected = undefined;
            refresh();
            mode.focus({ preventScroll: true });
        }, '← ' + label('back')), el('strong', '', name(item.panel)));
        const choice = (title: string, values: string[], current: string, update: (value: string) => void) => {
            section.append(field(label(title), select(label(title), values, current, value => mutate(() => update(value)))));
        };
        function option(title: string, values: string[], current: string, update: (value: string) => void) {
            const control = el('select');
            for (const value of values) control.append(new Option(t('option.' + value), value));
            control.value = current;
            control.onchange = () => mutate(() => update(control.value));
            section.append(field(t('option.' + title), control));
        }
        if (item.panel === 'aao') {
            const view = item.view === 'compact' ? item.aaoExpanded ? 'wrapped' : 'strip'
                : item.view === 'table' ? 'table' : 'gameColumns';
            choice('view', ['gameColumns', 'wrapped', 'strip', 'table'], view, value => {
                item.view = value === 'gameColumns' ? 'native' : value === 'table' ? 'table' : 'compact';
                item.aaoExpanded = value === 'wrapped';
            });
        } else if (item.panel === 'dispatch') {
            option('buttons', ['labels', 'icons', 'mixed'], item.buttonStyle ?? 'labels',
                value => { item.buttonStyle = value as Item['buttonStyle']; });
        } else if (item.panel === 'log') {
            section.append(check(label('replyAbove'), !!item.replyAbove, v => mutate(() => { item.replyAbove = v; })));
        } else if (item.panel === 'actions' || item.panel === 'shortcuts') {
            const actions = itemOf(draft, 'actions');
            if (actions) {
                option('position', ['off', 'header', 'footer', 'panel'], actions.quickPosition ?? 'off',
                    value => { actions.quickPosition = value as Item['quickPosition']; });
            }
        } else if (item.panel !== 'situation') {
            const views = item.panel === 'help' ? ['compact', 'table', 'compare']
                : item.panel === 'requirements' ? ['compact', 'table'] : ['native', 'compact', 'table'];
            choice('view', views, item.view ?? views[0], value => { item.view = value; });
        }
        if (item.panel === 'vehicles' || item.panel === 'aao') {
            for (const key of ['search', item.panel === 'aao' ? 'indicators' : 'available']) {
                section.append(check(t('option.' + key), !item.disabledOptions?.includes(key), on => mutate(() => {
                    const disabled = new Set(item.disabledOptions);
                    if (on) disabled.delete(key);
                    else disabled.add(key);
                    item.disabledOptions = [...disabled];
                })));
            }
        } else if (item.panel === 'info' || item.panel === 'situation') {
            for (const key of item.panel === 'info' ? ['address', 'personnel'] : ['water', 'foam']) {
                section.append(check(label('label' + titleCase(key)), !item.hidden?.includes(key), on => mutate(() => {
                    const hidden = new Set(item.hidden);
                    if (on) hidden.delete(key);
                    else hidden.add(key);
                    item.hidden = [...hidden];
                })));
            }
        }
    }

    function properties(item: Item) {
        section.append(el('strong', '', name(item.panel)));
        const setting = (key: string, choices: string[], value: string, action: (v: string) => void) => {
            section.append(field(label(key), select(label(key), choices, value, v => mutate(() => action(v)))));
        };
        const views = item.panel === 'help' ? ['compact', 'table', 'compare']
            : item.panel === 'requirements' ? ['compact', 'table'] : ['native', 'compact', 'table'];
        if (item.panel !== 'situation' && item.panel !== 'shortcuts') setting('view', views, views.includes(item.view ?? '') ? item.view! : views[0], v => { item.view = v; });
        if (item.panel === 'dispatch') {
            setting('clearMode', ['now', 'confirm', 'undo'], item.clearMode ?? 'undo',
                v => { item.clearMode = v as Item['clearMode']; });
            setting('suggestMode', ['addVehicles', 'previewVehicles'], item.suggestMode === 'preview' ? 'previewVehicles' : 'addVehicles',
                v => { item.suggestMode = v === 'addVehicles' ? 'add' : 'preview'; });
        }
        if (item.panel === 'assigned' || item.panel === 'vehicles') {
            setting('status', ['native', 'square'], item.status ?? (item.view === 'compact' ? 'square' : 'native'),
                v => { item.status = v as Item['status']; });
            section.append(check(label('forecast'), item.forecast !== false, v => mutate(() => { item.forecast = v; })));
        }
        if (item.panel === 'assigned') {
            section.append(item.group ? button(label('mergeAssigned'), () => mutate(() => mergeAssigned(item)))
                : button(label('splitAssigned'), () => mutate(() => splitAssigned(item))));
            for (const key of ['requestAutoOpen', 'confirmRecall'] as const) {
                section.append(check(label(key), item[key] !== false, value => mutate(() => {
                    for (const panel of assignedGroups()) panel[key] = value;
                })));
            }
        }
        if (item.panel === 'patients') {
            function threshold(key: 'groupThreshold' | 'summaryThreshold') {
                const input = Object.assign(el('input'), { type: 'number', min: '1', max: '9999', value: String(item[key] ?? 31) });
                input.onchange = () => {
                    if (input.value && input.reportValidity()) mutate(() => { item[key] = input.valueAsNumber; }, true);
                };
                section.append(field(label(key), input));
            }
            setting('patientGroup', ['single', 'group', 'auto'], item.patientGroup ?? 'auto',
                v => { item.patientGroup = v as Item['patientGroup']; });
            if (!item.patientGroup || item.patientGroup === 'auto') threshold('groupThreshold');
            setting('patientSummary', ['always', 'auto', 'never'], item.patientSummary ?? 'auto',
                v => { item.patientSummary = v as Item['patientSummary']; });
            if (!item.patientSummary || item.patientSummary === 'auto') threshold('summaryThreshold');
            setting('patientSearch', ['visible', 'toggle', 'hidden'], item.patientSearch ?? 'visible',
                v => { item.patientSearch = v as Item['patientSearch']; });
            setting('patientProgress', ['bar', 'both', 'percent'], item.patientProgress ?? 'both',
                v => { item.patientProgress = v as Item['patientProgress']; });
            setting('patientTransport', ['status', 'locate', 'open'], item.patientTransport ?? 'open',
                v => { item.patientTransport = v as Item['patientTransport']; });
        }
        if (item.panel === 'patients' || item.panel === 'care') {
            section.append(el('strong', '', label('peopleSuggestions')));
            const choices = item.panel === 'patients' ? ['single', 'group', 'all'] : ['single', 'all'];
            const values = item.peopleSuggestions ?? choices;
            for (const key of choices) {
                section.append(check(label('suggest' + titleCase(key)), values.includes(key), on => mutate(() => {
                    item.peopleSuggestions = on ? [...values, key] : values.filter(v => v !== key);
                })));
            }
        }
        if (item.panel === 'log') {
            setting('templateMode', ['select', 'menu', 'shortcuts'], item.templateMode ?? (item.view === 'compact' ? 'menu' : 'select'),
                v => { item.templateMode = v as Item['templateMode']; });
            for (const key of ['replyAbove', 'templatesBelow', 'hideTemplates'] as const) {
                section.append(check(label(key), !!item[key], value => mutate(() => { item[key] = value; })));
            }
        }
        if (item.panel === 'selection') {
            section.append(check(label('estimate'), item.estimate !== false, v => mutate(() => { item.estimate = v; })));
        }
        const settings = item.panel === 'shortcuts' ? itemOf(draft, 'actions') : item;
        if (settings) addPanelSettings(doc, section, settings, t, action => mutate(action));
        // Each split controls one dimension. Walk outward to find the nearest divider for each axis.
        let child: Tree = item;
        const seen = new Set<string>();
        for (const { node, parent, index } of positions(draft.root).reverse()) {
            if (node !== child || !parent) continue;
            child = parent;
            if (parent.kind === 'tabs' || seen.has(parent.kind)) continue;
            seen.add(parent.kind);
            const dimension = label(parent.kind === 'row' ? 'width' : 'height');
            const line = el('div', 'mwe-line', dimension);
            const value = parent.sizes?.[index] ?? '1fr';
            const unit = el('select');
            unit.setAttribute('aria-label', dimension);
            for (const suffix of ['auto', 'fr', '%', 'px']) {
                const option = el('option', '', suffix === 'auto' ? label('automatic') : suffix === 'fr' ? label('share') : suffix);
                option.value = suffix;
                option.selected = value.endsWith(suffix);
                unit.append(option);
            }
            const min = trackMinimum(parent, index);
            const amount = Object.assign(el('input'), { type: 'number', min: unit.value === 'px' ? String(min) : '0.01',
                step: 'any', max: unit.value === '%' ? '100' : '99999', disabled: unit.value === 'auto',
                value: value === 'auto' ? String(parent.measured?.[index] ?? '') : String(parseFloat(value)) });
            amount.setAttribute('aria-label', dimension);
            const set = (size: string, keep = false) => mutate(() => {
                parent.sizes = parent.children.map((_, i) => i === index ? size : parent.sizes?.[i] ?? '1fr');
                if (parent.measured?.[index]) parent.measured[index] = 0;
            }, keep);
            unit.onchange = () => set(unit.value === 'auto' ? 'auto' : unit.value === 'fr' ? '1fr' : unit.value === '%' ? '50%' : '240px');
            amount.onchange = () => {
                if (!amount.value || !amount.reportValidity()) return;
                set(Number(amount.valueAsNumber.toFixed(2)) + unit.value, true);
            };
            const limit = parent.limits?.[index];
            const maximum = Object.assign(el('input'), {
                type: 'number', min: String(min), max: '99999', placeholder: label('noLimit'),
                value: limit?.endsWith('px') ? String(parseInt(limit, 10)) : '',
            });
            maximum.onchange = () => {
                if (!maximum.reportValidity()) return;
                const px = maximum.value ? maximum.valueAsNumber + 'px' : 'auto';
                mutate(() => {
                    parent.limits = parent.children.map((_, i) => i === index ? px : parent.limits?.[i] ?? 'auto');
                }, true);
            };
            line.append(amount, unit);
            section.append(line, field(label(parent.kind === 'row' ? 'maxWidth' : 'maxHeight'), maximum));
        }
        if (['assigned', 'patients', 'care', 'prisoners'].includes(item.panel)) columnControls(item, item.panel === 'assigned');
        if (item.group || item.panel === 'shortcuts') return;
        section.append(el('strong', '', label('fields')));
        const keys = ordered(item);
        keys.forEach((key, index) => {
            const title = label('label' + titleCase(key));
            const line = el('div', 'mwe-line');
            line.append(el('span', '', title));
            if (item.panel !== 'dispatch') {
                const state = item.hidden?.includes(key) ? 'hidden' : item.collapsed?.includes(key) ? 'collapsed' : 'visible';
                line.append(select(title, ['visible', 'collapsed', 'hidden'], state, next => mutate(() => {
                    item.hidden = (item.hidden ?? []).filter(k => k !== key);
                    item.collapsed = (item.collapsed ?? []).filter(k => k !== key);
                    if (next === 'hidden') item.hidden.push(key);
                    if (next === 'collapsed') item.collapsed.push(key);
                })));
            }
            line.append(...arrows(index, keys.length, to => mutate(() => {
                keys.splice(index, 1);
                keys.splice(to, 0, key);
                item.order = keys;
            })));
            section.append(line);
        });
    }

    const opened = new WeakMap<Group, boolean>();
    function layoutSettings() {
        section.append(field(label('navigation'), select(label('navigation'), ['header', 'footer'], draft.navigation,
            v => mutate(() => { draft.navigation = v as Layout['navigation']; }))));
        section.append(button(label('reset'), () => mutate(() => {
            draft = structuredClone(original);
            activeTabs.clear();
        })), el('strong', '', label('groups')));
        for (const { node, path, tabs: depth } of positions(draft.root)) {
            if (node.kind === 'panel' || !node.children.length) continue;
            const group = el('details');
            const title = node.children.map((child, i) => {
                const raw = node.names?.[i];
                return raw?.startsWith('@') ? t(raw.slice(1)) : raw || (child.kind === 'panel' ? name(child.panel)
                    : node.kind === 'tabs' ? t('tab.number', { number: i + 1 }) : label(child.kind));
            });
            group.open = opened.get(node) ?? node.kind === 'tabs';
            group.ontoggle = () => { if (group.isConnected) opened.set(node, group.open); };
            group.append(el('summary', '', label(node.kind) + ' · ' + title.join(' / ')));
            const choices = ['row', 'column'];
            if (node.kind === 'tabs' || depth + Math.max(...positions(node).map(p => p.tabs)) < 2) choices.push('tabs');
            group.append(field(label('layout'), select(label('layout'), choices, node.kind,
                v => mutate(() => { node.kind = v as Group['kind']; }))));
            const mode = node.tabMode ?? 'individual';
            const styles = ['icons', 'labels', 'iconLabel'];
            if (node.kind === 'tabs') {
                const initial = el('select');
                title.forEach((value, i) => {
                    initial.append(Object.assign(el('option', '', value), { value: String(i), selected: i === (node.initial ?? 0) }));
                });
                initial.onchange = () => mutate(() => {
                    node.initial = initial.selectedIndex;
                    activeTabs.set(node, node.children[initial.selectedIndex]);
                });
                group.append(field(label('edge'), select(label('edge'), directions, node.edge ?? 'top',
                    v => mutate(() => { node.edge = v as Group['edge']; }))),
                    field(label('initial'), initial),
                    field(label('tabMode'), select(label('tabMode'), [...styles, 'individual'], mode === 'both' ? 'iconLabel' : mode,
                        v => mutate(() => { node.tabMode = v === 'iconLabel' ? 'both' : v as Group['tabMode']; }))));
            }
            node.children.forEach((child, i) => {
                const row = el('div', 'mwe-line');
                if (node.kind === 'tabs') {
                    for (const key of ['icons', 'names'] as const) {
                        const icon = key === 'icons';
                        const input = Object.assign(el('input'), {
                            type: 'text', value: icon ? node.icons?.[i] ?? '' : title[i],
                            placeholder: label(icon ? 'icon' : 'tabName'), maxLength: icon ? 8 : 80,
                        });
                        input.setAttribute('aria-label', input.placeholder + ' ' + (i + 1));
                        input.onchange = () => mutate(() => {
                            node[key] = node.children.map((_, n) => n === i ? input.value.trim() : node[key]?.[n] ?? '');
                        }, true);
                        row.append(input);
                    }
                    row.append(button(label('remove') + ' · ' + title[i],
                        () => mutate(() => removeNode(draft, child)), '×'));
                    tabDrag(row, node, i);
                } else row.append(el('span', '', title[i]));
                row.append(...arrows(i, node.children.length, to => mutate(() => reorder(node, i, to))));
                group.append(row);
                if (node.kind === 'tabs' && mode === 'individual') {
                    const value = node.modes?.[i] ?? 'responsive';
                    const entry = label('tabMode') + ' ' + (i + 1);
                    group.append(field(entry, select(entry, [...styles, 'responsive'], value === 'both' ? 'iconLabel' : value,
                        v => mutate(() => {
                            const choice = v === 'iconLabel' ? 'both' : v as TabMode;
                            node.modes = node.children.map((_, n) => n === i ? choice : node.modes?.[n] ?? 'responsive');
                        }))));
                }
            });
            group.dataset.group = path;
            section.append(group);
        }
    }

    refresh();
    if (!quick) stopWatching = floatTool(modal, tool, handle, corner, !!draft.simMode);
    else mode.focus();
}
