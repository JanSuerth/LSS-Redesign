// The desktop's layout tree (#167). Pure data, so presets can be saved, exported and checked without the page.

/**
 * A panel of the desktop. Each one is a native overview panel of the game.
 * @typedef {'map' | 'missions' | 'buildings' | 'chat' | 'radio'} PanelId
 */

/**
 * Panels shown as tabs in one tile. `active` is the index of the visible panel.
 * @typedef {object} Stack
 * @property {'stack'} type
 * @property {PanelId[]} panels
 * @property {number} active
 * @property {boolean} [gap] Only in a drop preview: the place a dragged panel would take. Never stored.
 */

/**
 * Tiles side by side (`row`) or above each other (`column`). Each child gets its share of the space.
 * @typedef {object} Split
 * @property {'split'} type
 * @property {'row' | 'column'} direction
 * @property {number[]} shares
 * @property {Node[]} children
 */

/** @typedef {Stack | Split} Node */

/**
 * Where a dragged tab lands on a stack: in its tab bar or centre (`center`), or docked beside, above or below it.
 * @typedef {'center' | 'left' | 'right' | 'top' | 'bottom'} Zone
 */

/** @type {ReadonlyArray<PanelId>} */
export const panelIds = ['map', 'missions', 'buildings', 'chat', 'radio'];

/**
 * The layout a player starts with and returns to from the LSSR window.
 * @returns {Node}
 */
export function defaultPreset() {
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
 * @param {Node} node
 * @param {ReadonlySet<PanelId>} available
 * @param {Set<PanelId>} [seen]
 * @returns {Node | null}
 */
export function prune(node, available, seen = new Set()) {
    if (node.type === 'stack') {
        const active = node.panels[node.active];
        const panels = node.panels.filter(id => available.has(id) && !seen.has(id) && seen.add(id));
        if (!panels.length) return null;
        return { type: 'stack', panels, active: Math.max(0, panels.indexOf(active)) };
    }
    const children = [];
    const shares = [];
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
 * @param {unknown} value
 * @param {ReadonlySet<PanelId>} available
 * @returns {Node | null}
 */
export function sanitize(value, available) {
    /** @param {any} node @returns {Node | null} */
    const read = node => {
        if (!node || typeof node !== 'object') return null;
        if (node.type === 'stack' && Array.isArray(node.panels)) {
            const panels = node.panels.filter(id => panelIds.includes(id));
            const active = Number.isInteger(node.active) ? node.active : 0;
            return panels.length ? { type: 'stack', panels, active: Math.min(Math.max(active, 0), panels.length - 1) } : null;
        }
        if (node.type !== 'split' || !['row', 'column'].includes(node.direction) || !Array.isArray(node.children)) return null;
        const shares = Array.isArray(node.shares) ? node.shares : [];
        const children = [];
        const kept = [];
        node.children.forEach((child, index) => {
            const share = Number(shares[index]);
            const tree = read(child);
            if (!tree || !Number.isFinite(share) || share <= 0) return;
            children.push(tree);
            kept.push(share);
        });
        return children.length ? { type: 'split', direction: node.direction, shares: kept, children } : null;
    };
    const tree = read(value);
    return tree ? prune(tree, available) : null;
}

/**
 * The panels in a tree, in order.
 * @param {Node | null} node
 * @returns {PanelId[]}
 */
export function panelsIn(node) {
    if (!node) return [];
    return node.type === 'stack' ? [...node.panels] : node.children.flatMap(panelsIn);
}

/**
 * Removes a panel. Its space goes to its neighbours.
 * @param {Node | null} tree
 * @param {PanelId} id
 * @returns {Node | null}
 */
export function removePanel(tree, id) {
    if (!tree) return null;
    return prune(tree, new Set(panelsIn(tree).filter(panel => panel !== id)));
}

/**
 * Adds a panel as the visible tab of the stack that holds `beside`, or of the last stack. Without a tree it becomes
 * the whole desktop.
 * @param {Node | null} tree
 * @param {PanelId} id
 * @param {PanelId} [beside]
 * @returns {Node}
 */
export function addPanel(tree, id, beside) {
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
 * @param {Node} tree
 * @param {PanelId} id
 * @param {PanelId} target
 * @param {Zone} zone
 * @returns {Node}
 */
export function movePanel(tree, id, target, zone) {
    const source = findStack(tree, id);
    const destination = findStack(tree, target);
    if (!source || !destination) return tree;
    if (source === destination && (zone === 'center' || source.panels.length === 1)) return tree;
    // The target stack is found again after the panel leaves its own stack. When both are the same stack, any other
    // panel of it marks the place.
    const anchor = destination.panels.find(panel => panel !== id);
    const copy = clone(removePanel(tree, id));
    const stack = findStack(copy, anchor);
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
 * @param {Node} tree
 * @param {PanelId} id
 * @param {PanelId} target
 * @param {Zone} zone
 * @returns {Node | null}
 */
export function gapPreview(tree, id, target, zone) {
    if (zone === 'center' || movePanel(tree, id, target, zone) === tree) return null;
    const copy = clone(tree);
    return dock(copy, findStack(copy, target), { type: 'stack', panels: [id], active: 0, gap: true }, zone);
}

/**
 * Docks a new stack beside a stack of the tree, which it changes in place. In a split of the same direction it takes
 * space from the tiles on both sides; otherwise the stack and the new one share a new split.
 * @param {Node} tree
 * @param {Stack} stack
 * @param {Stack} docked
 * @param {Exclude<Zone, 'center'>} zone
 * @returns {Node} The new root.
 */
function dock(tree, stack, docked, zone) {
    const direction = zone === 'left' || zone === 'right' ? 'row' : 'column';
    const before = zone === 'left' || zone === 'top';
    const place = locate(tree, stack);
    if (place.parent?.direction === direction) {
        const { parent } = place;
        const index = before ? place.index : place.index + 1;
        parent.children.splice(index, 0, docked);
        parent.shares = insertShare(parent.shares, index);
        return tree;
    }
    /** @type {Split} */
    const split = { type: 'split', direction, shares: [1, 1], children: before ? [docked, stack] : [stack, docked] };
    if (!place.parent) return split;
    place.parent.children[place.index] = split;
    return tree;
}

/**
 * The shares of a split after a tile is inserted at `index`. Between two tiles, each gives a third of its share, so the
 * right edge of one and the left edge of the next give the same result. At the outer edge, the one neighbour gives half.
 * @param {ReadonlyArray<number>} shares
 * @param {number} index
 * @returns {number[]}
 */
export function insertShare(shares, index) {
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
 * @param {Node} node
 * @param {'width' | 'height'} axis
 * @param {(id: PanelId) => { width: number, height: number }} minimum
 * @returns {number}
 */
export function minimumOf(node, axis, minimum) {
    if (node.type === 'stack') return Math.max(...node.panels.map(id => minimum(id)[axis]));
    const sizes = node.children.map(child => minimumOf(child, axis, minimum));
    const along = (node.direction === 'row') === (axis === 'width');
    // Along the split, its 1 px splitters take space too.
    return along ? sizes.reduce((sum, size) => sum + size, 0) + sizes.length - 1 : Math.max(...sizes);
}

/**
 * The stack that holds a panel.
 * @param {Node | null} node
 * @param {PanelId | undefined} id
 * @returns {Stack | null}
 */
export function findStack(node, id) {
    if (!node || !id) return null;
    if (node.type === 'stack') return node.panels.includes(id) ? node : null;
    for (const child of node.children) {
        const found = findStack(child, id);
        if (found) return found;
    }
    return null;
}

/** @param {Node} node @returns {Stack} */
function lastStack(node) {
    return node.type === 'stack' ? node : lastStack(node.children.at(-1));
}

/**
 * @param {Node} node
 * @param {Node} wanted
 * @param {Split | null} [parent]
 * @param {number} [index]
 * @returns {{ parent: Split | null, index: number } | null}
 */
function locate(node, wanted, parent = null, index = 0) {
    if (node === wanted) return { parent, index };
    if (node.type === 'stack') return null;
    for (const [position, child] of node.children.entries()) {
        const found = locate(child, wanted, node, position);
        if (found) return found;
    }
    return null;
}

/**
 * @template {Node} T
 * @param {T} node
 * @returns {T}
 */
function clone(node) {
    return structuredClone(node);
}
