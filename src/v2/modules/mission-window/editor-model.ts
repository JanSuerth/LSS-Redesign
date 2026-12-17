// The editor owns a private draft. Keep references while moving nodes so a panel can be
// moved beside a sibling even when removing it would collapse their common parent.
import type { Group, Item, Layout, Panel, Tree } from './types.ts';

export const repeatable = new Set<Panel>(['info', 'help', 'missing']);
export type Zone = 'left' | 'right' | 'top' | 'bottom' | 'tabs';

export interface Position {
    node: Tree;
    path: string;
    parent?: Group;
    index: number;
    tabs: number;
}

export function positions(root: Tree): Position[] {
    const result: Position[] = [];
    function visit(node: Tree, path: string, tabs: number, parent?: Group, index = 0) {
        result.push({ node, path, parent, index, tabs });
        if (node.kind === 'panel') return;
        node.children.forEach((child, i) => visit(child, path ? path + '.' + i : String(i),
            tabs + Number(node.kind === 'tabs'), node, i));
    }
    visit(root, '', 0);
    return result;
}

export function panelCounts(root: Tree) {
    const counts = new Map<Panel, number>();
    for (const { node } of positions(root)) {
        if (node.kind === 'panel') counts.set(node.panel, (counts.get(node.panel) ?? 0) + 1);
    }
    return counts;
}

/** Older presets and shipped layouts use path/index identities. Materialize these before
 * moving anything, then assign fresh identities to groups created during an edit. */
export function prepareTabs(root: Tree, initial = false) {
    for (const { node, path } of positions(root)) {
        if (node.kind !== 'tabs') continue;
        node.tabGroupId ??= initial ? (path || 'root') : crypto.randomUUID();
        node.tabIds ??= node.children.map((_, i) => String(i));
    }
}

// Child metadata is indexed in parallel with the slots it belongs to. Optional arrays
// can be shorter than the child list when reading older layouts.
function slots(group: Group) {
    const n = group.children.length;
    const complete = <T>(list: T[] | undefined, fallback: T) => {
        if (list) while (list.length < n) list.push(fallback);
    };
    complete(group.sizes, '1fr');
    complete(group.limits, 'auto');
    complete(group.measured, 0);
    complete(group.names, '');
    complete(group.icons, '');
    complete(group.modes, 'responsive');
    return [group.children, group.names, group.icons, group.sizes, group.limits,
        group.measured, group.modes, group.tabIds];
}

export function reorder(parent: Group, from: number, to: number) {
    const start = parent.initial !== undefined && parent.children[parent.initial];
    function move<T>(items: T[] | undefined) {
        if (items) items.splice(to, 0, ...items.splice(from, 1));
    }
    for (const list of slots(parent)) move<string | number | Tree>(list);
    if (start) parent.initial = parent.children.indexOf(start);
}

function removeChild(parent: Group, index: number) {
    const start = parent.initial !== undefined && parent.children[parent.initial];
    for (const list of slots(parent)) list?.splice(index, 1);
    if (start) parent.initial = Math.max(0, parent.children.indexOf(start));
}

function insertChild(parent: Group, at: number, item: Item) {
    slots(parent);
    if (parent.initial !== undefined && parent.initial >= at) parent.initial++;
    parent.children.splice(at, 0, item);
    parent.names?.splice(at, 0, '');
    parent.icons?.splice(at, 0, '');
    parent.sizes?.splice(at, 0, '1fr');
    parent.limits?.splice(at, 0, 'auto');
    parent.measured?.splice(at, 0, 0);
    parent.modes?.splice(at, 0, 'responsive');
    parent.tabIds?.splice(at, 0, crypto.randomUUID());
}

function compact(node: Tree): Tree {
    if (node.kind === 'panel') return node;
    for (let i = node.children.length - 1; i >= 0; i--) {
        const child = compact(node.children[i]);
        if (child.kind !== 'panel' && !child.children.length) removeChild(node, i);
        else node.children[i] = child;
    }
    if (node.children.length === 1) return node.children[0];
    return node.children.length ? node : { kind: 'column', children: [] };
}

export function removeNode(layout: Layout, node: Tree) {
    const pos = positions(layout.root).find(p => p.node === node);
    if (!pos) return;
    if (pos.parent) removeChild(pos.parent, pos.index);
    else layout.root = { kind: 'column', children: [] };
    layout.root = compact(layout.root);
}

export function itemOf(layout: Layout, panel: Panel): Item | undefined {
    function find(node: Tree): Item | undefined {
        if (node.kind === 'panel') return node.panel === panel ? node : undefined;
        for (const child of node.children) {
            const item = find(child);
            if (item) return item;
        }
    }
    return find(layout.root);
}

// The shortcut panel owns its position. The Actions panel remains the only
// owner of the shortcut selection and of all native action handlers.
export function syncShortcuts(layout: Layout, before: Layout) {
    const actions = itemOf(layout, 'actions');
    const bar = itemOf(layout, 'shortcuts');
    if (!actions) {
        if (bar) removeNode(layout, bar);
        return;
    }
    const previous = itemOf(before, 'shortcuts');
    if (bar && !previous) actions.quickPosition = 'panel';
    else if (!bar && previous && actions.quickPosition === 'panel') actions.quickPosition = 'off';
    else if (bar && actions.quickPosition !== 'panel') removeNode(layout, bar);
    else if (!bar && actions.quickPosition === 'panel' && itemOf(before, 'actions')?.quickPosition !== 'panel') {
        const pos = positions(layout.root).find(entry => entry.node === actions)!;
        const split: Group = { kind: 'column', sizes: ['auto', '1fr'], children: [{ kind: 'panel', panel: 'shortcuts' }, actions] };
        if (pos.parent) pos.parent.children[pos.index] = split;
        else layout.root = split;
    }
}

export function acceptsTabs(pos: Position) {
    return pos.parent?.kind === 'tabs' || pos.tabs < 2;
}

/** Window edges always split across the complete root. An existing tab bar accepts new tabs
 * alongside the target. Splits can be placed inside any tab, including at the depth limit. */
export function dock(layout: Layout, item: Item, target: Tree, zone: Zone) {
    const all = positions(layout.root);
    const pos = all.find(p => p.node === target);
    if (!pos || item === target || (zone === 'tabs' && !acceptsTabs(pos))) return;
    const source = all.find(p => p.node === item);
    if (target.kind !== 'panel' && !target.children.length) {
        layout.root = item;
        return;
    }
    const kind = zone === 'tabs' ? 'tabs' : zone === 'left' || zone === 'right' ? 'row' : 'column';
    const before = zone === 'left' || zone === 'top';
    // Detach after inserting, accounting for an insertion before the original index.
    const oldIndex = source?.index ?? 0;
    if (pos.parent && kind === 'tabs' && pos.parent.kind === 'tabs') {
        const at = pos.index + 1;
        const group = pos.parent;
        if (source?.parent === group) {
            reorder(group, oldIndex, pos.index);
            return;
        }
        insertChild(group, at, item);
    } else if (pos.parent?.kind === kind && (pos.parent.sizes?.[pos.index]?.endsWith('px')
        || pos.parent.limits?.[pos.index]?.endsWith('px'))) {
        // A new split inside a fixed track would squeeze both panels into the old limit.
        const at = pos.index + (before ? 0 : 1);
        if (source?.parent === pos.parent) {
            reorder(pos.parent, oldIndex, at > oldIndex ? at - 1 : at);
            return;
        }
        insertChild(pos.parent, at, item);
    } else {
        const split: Group = { kind, children: before ? [item, target] : [target, item] };
        if (pos.parent) pos.parent.children[pos.index] = split;
        else layout.root = split;
    }
    if (source?.parent) removeChild(source.parent, oldIndex);
    layout.root = compact(layout.root);
}

export function simFrame(root: Tree) {
    return positions(root).find(({ node }) => node.kind === 'row' && node.children.length === 2
        && node.children[0].kind === 'column' && node.children[1].kind === 'tabs'
        && positions(node.children[0]).some(({ node: child }) => child.kind === 'panel' && child.panel === 'info'));
}
