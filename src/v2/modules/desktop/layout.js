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

/** @type {ReadonlyArray<PanelId>} */
export const panelIds = ['map', 'missions', 'buildings', 'chat', 'radio'];

/**
 * Today's layout: the map takes two thirds on the left, the other panels are tabs on the right.
 * @returns {Node}
 */
export function defaultPreset() {
    return {
        type: 'split',
        direction: 'row',
        shares: [2, 1],
        children: [
            { type: 'stack', panels: ['map'], active: 0 },
            { type: 'stack', panels: ['missions', 'buildings', 'chat', 'radio'], active: 0 },
        ],
    };
}

/**
 * Keeps only the panels this page has, each once. Empty stacks and splits disappear and a split with one child is
 * replaced by it, so the remaining tiles take the space without gaps.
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
    const kept = node.children
        .map((child, index) => ({ child: prune(child, available, seen), share: node.shares[index] }))
        .filter(entry => entry.child && entry.share > 0);
    if (!kept.length) return null;
    if (kept.length === 1) return kept[0].child;
    return { type: 'split', direction: node.direction, shares: kept.map(entry => entry.share), children: kept.map(entry => entry.child) };
}

/**
 * The panels in a tree, in order.
 * @param {Node} node
 * @returns {PanelId[]}
 */
export function panelsIn(node) {
    return node.type === 'stack' ? [...node.panels] : node.children.flatMap(panelsIn);
}
