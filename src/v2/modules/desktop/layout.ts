// The desktop's layout tree (#167). Pure data, so presets can be saved, exported and checked without the page.

/** A native overview panel of the game. */
export type PanelId = 'map' | 'missions' | 'buildings' | 'chat' | 'radio';

/** Panels shown as tabs in one tile. `active` is the index of the visible panel. */
export interface Stack {
    type: 'stack';
    panels: PanelId[];
    active: number;
    /** Marks a drop preview. Never stored. */
    gap?: boolean;
}

/** Tiles side by side or above each other. Each child has its share of the space. */
export interface Split {
    type: 'split';
    direction: 'row' | 'column';
    shares: number[];
    children: Node[];
}

export type Node = Stack | Split;

/** Where a dragged tab lands, in the stack or docked on one side. */
export type Zone = 'center' | 'left' | 'right' | 'top' | 'bottom';

export const panelIds: readonly PanelId[] = ['map', 'missions', 'buildings', 'chat', 'radio'];

/**
 * The layout a player starts with and returns to from the LSSR window.
 */
export function defaultPreset(): Node {
    // The game's own arrangement without any script: the map (col-sm-8) beside the mission list (col-sm-4), and
    // below them buildings, chat and radio in three equal columns (col-sm-4 each).
    return {
        type: 'split',
        direction: 'column',
        shares: [1, 1],
        children: [
            { type: 'split', direction: 'row', shares: [2, 1], children: [
                { type: 'stack', panels: ['map'], active: 0 },
                { type: 'stack', panels: ['missions'], active: 0 },
            ] },
            { type: 'split', direction: 'row', shares: [1, 1, 1], children: [
                { type: 'stack', panels: ['buildings'], active: 0 },
                { type: 'stack', panels: ['chat'], active: 0 },
                { type: 'stack', panels: ['radio'], active: 0 },
            ] },
        ],
    };
}

/**
 * Keeps only the panels this page has, each once. Empty stacks and splits disappear, a split with one child is
 * replaced by it and a split inside a split of the same direction is merged into it, so the remaining tiles take the
 * space without gaps. A split's shares are scaled to add up to its number of tiles.
 */
export function prune(node: Node, available: ReadonlySet<PanelId>, seen = new Set<PanelId>()): Node | null {
    if (node.type === 'stack') {
        const active = node.panels[node.active];
        const panels = node.panels.filter(id => available.has(id) && !seen.has(id) && seen.add(id));
        if (!panels.length) return null;
        return { type: 'stack', panels, active: Math.max(0, panels.indexOf(active)) };
    }
    const children: Node[] = [];
    const shares: number[] = [];
    node.children.forEach((child, index) => {
        const share = node.shares[index];
        const kept = share > 0 ? prune(child, available, seen) : null;
        if (!kept) return;
        if (kept.type === 'split' && kept.direction === node.direction) {
            // Shares are relative: the nested split's shares divide the space it had.
            const total = kept.shares.reduce((sum, value) => sum + value, 0);
            kept.children.forEach((grandchild, position) => {
                children.push(grandchild);
                shares.push(share * kept.shares[position] / total);
            });
            return;
        }
        children.push(kept);
        shares.push(share);
    });
    if (!children.length) return null;
    if (children.length === 1) return children[0];
    // Shares add up to the number of tiles. Flex leaves space empty when the grow factors add up to less than one,
    // which removed and merged tiles would otherwise reach.
    const total = shares.reduce((sum, value) => sum + value, 0);
    return { type: 'split', direction: node.direction, shares: shares.map(share => share * children.length / total), children };
}

/**
 * Reads a stored tree. Anything that is not a valid tree is dropped piece by piece, so a damaged or older value never
 * breaks the page; `null` is a valid layout in which every panel was removed.
 */
export function sanitize(value: unknown, available: ReadonlySet<PanelId>): Node | null {
    const read = (value: unknown): Node | null => {
        if (!value || typeof value !== 'object') return null;
        const node = value as Record<string, unknown>;
        if (node.type === 'stack' && Array.isArray(node.panels)) {
            const panels = node.panels.filter((id: unknown): id is PanelId => panelIds.includes(id as PanelId));
            const active = typeof node.active === 'number' && Number.isInteger(node.active) ? node.active : 0;
            return panels.length ? { type: 'stack', panels, active: Math.min(Math.max(active, 0), panels.length - 1) } : null;
        }
        if (node.type !== 'split' || (node.direction !== 'row' && node.direction !== 'column') || !Array.isArray(node.children)) return null;
        const direction = node.direction;
        const shares = Array.isArray(node.shares) ? node.shares : [];
        const children: Node[] = [];
        const kept: number[] = [];
        node.children.forEach((child, index) => {
            const share = Number(shares[index]);
            const tree = read(child);
            if (!tree || !Number.isFinite(share) || share <= 0) return;
            children.push(tree);
            kept.push(share);
        });
        return children.length ? { type: 'split', direction, shares: kept, children } : null;
    };
    const tree = read(value);
    return tree ? prune(tree, available) : null;
}

/**
 * The panels in a tree, in order.
 */
export function panelsIn(node: Node | null): PanelId[] {
    if (!node) return [];
    return node.type === 'stack' ? [...node.panels] : node.children.flatMap(panelsIn);
}

/**
 * Removes a panel. Its space goes to its neighbours.
 */
export function removePanel(tree: Node | null, id: PanelId): Node | null {
    if (!tree) return null;
    return prune(tree, new Set(panelsIn(tree).filter(panel => panel !== id)));
}

/**
 * Adds a panel as the visible tab of the stack that holds `beside`, or of the last stack. Without a tree it becomes
 * the whole desktop.
 */
export function addPanel(tree: Node | null, id: PanelId, beside?: PanelId): Node {
    const base = removePanel(tree, id);
    if (!base) return { type: 'stack', panels: [id], active: 0 };
    const copy = clone(base);
    const stack = findStack(copy, beside) ?? lastStack(copy);
    stack.panels.push(id);
    stack.active = stack.panels.length - 1;
    return copy;
}

/**
 * Moves a panel onto the stack that holds `target`: as a tab (`center`) or docked beside, above or below that stack.
 * Dropping a tab on its own stack's centre, or a stack's only tab on its own edge, changes nothing.
 */
export function movePanel(tree: Node, id: PanelId, target: PanelId, zone: Zone): Node {
    const source = findStack(tree, id);
    const destination = findStack(tree, target);
    if (!source || !destination) return tree;
    if (source === destination && (zone === 'center' || source.panels.length === 1)) return tree;
    // The target stack is found again after the panel leaves its own stack. When both are the same stack, any other
    // panel of it marks the place.
    const anchor = destination.panels.find(panel => panel !== id);
    const remaining = removePanel(tree, id);
    if (!remaining) return tree;
    const copy = clone(remaining);
    const stack = findStack(copy, anchor);
    if (!stack) return tree;
    if (zone === 'center') {
        stack.panels.push(id);
        stack.active = stack.panels.length - 1;
        return copy;
    }
    return dock(copy, stack, { type: 'stack', panels: [id], active: 0 }, zone);
}

/**
 * The layout while a tab is dragged to a panel's edge: the panel stays where it is, and a gap of the size it would get
 * opens at the drop place. `null` when the drop would stack the panel or change nothing.
 */
export function gapPreview(tree: Node, id: PanelId, target: PanelId, zone: Zone): Node | null {
    if (zone === 'center' || movePanel(tree, id, target, zone) === tree) return null;
    const copy = clone(tree);
    const stack = findStack(copy, target);
    return stack ? dock(copy, stack, { type: 'stack', panels: [id], active: 0, gap: true }, zone) : null;
}

/**
 * Docks a new stack beside a stack of the tree, which it changes in place. In a split of the same direction it takes
 * space from the tiles on both sides; otherwise the stack and the new one share a new split.
 */
function dock(tree: Node, stack: Stack, docked: Stack, zone: Exclude<Zone, 'center'>): Node {
    const direction = zone === 'left' || zone === 'right' ? 'row' : 'column';
    const before = zone === 'left' || zone === 'top';
    const place = locate(tree, stack);
    if (!place) return tree;
    if (place.parent?.direction === direction) {
        const { parent } = place;
        const index = before ? place.index : place.index + 1;
        parent.children.splice(index, 0, docked);
        parent.shares = insertShare(parent.shares, index);
        return tree;
    }
    const split: Split = { type: 'split', direction, shares: [1, 1], children: before ? [docked, stack] : [stack, docked] };
    if (!place.parent) return split;
    place.parent.children[place.index] = split;
    return tree;
}

/**
 * The shares of a split after a tile is inserted at `index`. Between two tiles, each gives a third of its share, so the
 * right edge of one and the left edge of the next give the same result. At the outer edge, the one neighbour gives half.
 */
export function insertShare(shares: readonly number[], index: number): number[] {
    const next = [...shares];
    const neighbours = [index - 1, index].filter(position => position >= 0 && position < next.length);
    const part = neighbours.length === 2 ? 1 / 3 : 1 / 2;
    let share = 0;
    for (const position of neighbours) {
        share += next[position] * part;
        next[position] *= 1 - part;
    }
    next.splice(index, 0, share);
    // Like prune: the shares add up to the number of tiles.
    const total = next.reduce((sum, value) => sum + value, 0);
    return next.map(value => value * next.length / total);
}

/**
 * The smallest size a node can show without cutting its panels, from each panel's minimum. Splits add up along their
 * direction. Used on display only; never stored.
 */
export function minimumOf(node: Node, axis: 'width' | 'height', minimum: (id: PanelId) => { width: number; height: number }): number {
    if (node.type === 'stack') return Math.max(...node.panels.map(id => minimum(id)[axis]));
    const sizes = node.children.map(child => minimumOf(child, axis, minimum));
    const along = (node.direction === 'row') === (axis === 'width');
    // Along the split, its 1 px splitters take space too.
    return along ? sizes.reduce((sum, size) => sum + size, 0) + sizes.length - 1 : Math.max(...sizes);
}

/**
 * The stack that holds a panel.
 */
export function findStack(node: Node | null, id: PanelId | undefined): Stack | null {
    if (!node || !id) return null;
    if (node.type === 'stack') return node.panels.includes(id) ? node : null;
    for (const child of node.children) {
        const found = findStack(child, id);
        if (found) return found;
    }
    return null;
}

function lastStack(node: Node): Stack {
    // The tree is pruned first, so each split has children.
    return node.type === 'stack' ? node : lastStack(node.children.at(-1)!);
}

function locate(node: Node, wanted: Stack, parent: Split | null = null, index = 0): { parent: Split | null; index: number } | null {
    if (node === wanted) return { parent, index };
    if (node.type === 'stack') return null;
    for (const [position, child] of node.children.entries()) {
        const found = locate(child, wanted, node, position);
        if (found) return found;
    }
    return null;
}

function clone<T extends Node>(node: T): T {
    return structuredClone(node);
}
