import { expect, test } from '@playwright/test';
import { type PanelId, type Node, type Stack, type Split, addPanel, defaultPreset, minimumOf, movePanel, panelIds, panelsIn, prune, removePanel, sanitize }
    from '../src/v2/modules/desktop/layout.ts';

// The desktop's layout operations (#169) as pure data, without a page.
const all = new Set(panelIds);
function split(node: Node | null): Split {
    if (node?.type !== 'split') throw new Error('Expected a split layout');
    return node;
}
const stack = (panels: PanelId[], active = 0): Stack => ({ type: 'stack', panels, active });
/** The map beside the other panels as tabs: a layout the operations below start from. */
const stacked = (): Split => ({ type: 'split', direction: 'row', shares: [2, 1],
    children: [stack(['map']), stack(['missions', 'buildings', 'chat', 'radio'])] });

test('the default preset is the game\'s own arrangement', () => {
    expect(defaultPreset()).toEqual({ type: 'split', direction: 'column', shares: [1, 1], children: [
        { type: 'split', direction: 'row', shares: [2, 1], children: [stack(['map']), stack(['missions'])] },
        { type: 'split', direction: 'row', shares: [1, 1, 1], children: [stack(['buildings']), stack(['chat']), stack(['radio'])] },
    ] });
    // Without the map, the mission list takes the top row.
    expect(split(removePanel(defaultPreset(), 'map')).children[0]).toEqual(stack(['missions']));
});

test('removing panels gives their space to the neighbours and can empty the desktop', () => {
    let tree = removePanel(stacked(), 'map');
    expect(tree).toEqual(stack(['missions', 'buildings', 'chat', 'radio']));
    for (const id of ['missions', 'buildings', 'chat'] as const) tree = removePanel(tree, id);
    expect(tree).toEqual(stack(['radio']));
    expect(removePanel(tree, 'radio')).toBeNull();
});

test('an added panel becomes the visible tab beside the chosen one, or the whole desktop', () => {
    const tree = removePanel(stacked(), 'chat');
    expect(split(addPanel(tree, 'chat', 'map')).children[0]).toEqual(stack(['map', 'chat'], 1));
    expect(split(addPanel(tree, 'chat')).children[1]).toEqual(stack(['missions', 'buildings', 'radio', 'chat'], 3));
    expect(addPanel(null, 'map')).toEqual(stack(['map']));
});

test('a dragged tab stacks onto a panel or docks beside it', () => {
    const tree = stacked();
    // Centre: the radio joins the map's stack.
    expect(split(movePanel(tree, 'radio', 'map', 'center')).children[0]).toEqual(stack(['map', 'radio'], 1));
    // Bottom edge of the map: the map's tile splits into a column.
    expect(split(movePanel(tree, 'chat', 'map', 'bottom')).children[0]).toEqual({ type: 'split', direction: 'column', shares: [1, 1],
        children: [stack(['map']), stack(['chat'])] });
    // Right edge of the map in a row: a new tile between, taking a third from each neighbour. The left edge of the
    // list is the same place and gives the same layout.
    const docked = split(movePanel(tree, 'chat', 'map', 'right'));
    expect(docked.shares.map(share => Math.round(share * 1000) / 1000)).toEqual([1.333, 1, 0.667]);
    expect(movePanel(tree, 'chat', 'missions', 'left')).toEqual(docked);
    expect(docked.children.map(child => child.type === 'stack' && child.panels)).toEqual([['map'], ['chat'], ['missions', 'buildings', 'radio']]);
    // Its own stack's edge splits a stack in two; a stack's only tab on its own edge changes nothing.
    expect(split(split(movePanel(tree, 'radio', 'missions', 'bottom')).children[1]).children.map(child => child.type === 'stack' && child.panels))
        .toEqual([['missions', 'buildings', 'chat'], ['radio']]);
    expect(movePanel(tree, 'map', 'map', 'left')).toBe(tree);
    expect(movePanel(tree, 'chat', 'missions', 'center')).toBe(tree);
    // Moving the map out of its tile lets the right stack take the whole width.
    expect(movePanel(tree, 'map', 'missions', 'center')).toEqual(stack(['missions', 'buildings', 'chat', 'radio', 'map'], 4));
});

test('nested splits of one direction merge and keep their sizes', () => {
    const tree: Split = { type: 'split', direction: 'row', shares: [1, 1], children: [
        stack(['map']),
        { type: 'split', direction: 'row', shares: [1, 3], children: [stack(['chat']), stack(['radio'])] },
    ] };
    expect(prune(tree, all)).toEqual({ type: 'split', direction: 'row', shares: [1.5, 0.375, 1.125],
        children: [stack(['map']), stack(['chat']), stack(['radio'])] });
});

test('shares always add up to the number of tiles, so the tiles fill their split', () => {
    // A split that keeps only small shares after its neighbours were removed.
    const tree: Split = { type: 'split', direction: 'row', shares: [0.1, 0.2, 5], children: [stack(['map']), stack(['chat']), stack(['radio'])] };
    expect(split(removePanel(tree, 'radio')).shares.map(share => Math.round(share * 1000) / 1000)).toEqual([0.667, 1.333]);
    expect(split(sanitize(tree, all)).shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(3);
});

test('stored values are read piece by piece and never break the page', () => {
    expect(sanitize(null, all)).toBeNull();
    expect(sanitize('broken', all)).toBeNull();
    expect(sanitize({ type: 'stack', panels: ['map', 'unknown', 'map'], active: 7 }, all)).toEqual(stack(['map']));
    expect(sanitize({ type: 'split', direction: 'diagonal', children: [] }, all)).toBeNull();
    // A child without a valid share disappears; the split around the last one does too.
    expect(sanitize({ type: 'split', direction: 'row', shares: [1, -1], children: [stack(['map']), stack(['chat'])] }, all))
        .toEqual(stack(['map']));
    // Panels this page lacks are left out.
    expect(panelsIn(sanitize(defaultPreset(), new Set(['map', 'chat'])))).toEqual(['map', 'chat']);
});

test('minimum sizes add up along a split and take the largest across it', () => {
    const minimum = (id: PanelId) => id === 'map' ? { width: 300, height: 200 }
        : id === 'chat' ? { width: 100, height: 50 } : { width: 10, height: 10 };
    const tree: Split = { type: 'split', direction: 'row', shares: [1, 1], children: [stack(['map']), stack(['chat', 'radio'])] };
    expect(minimumOf(tree, 'width', minimum)).toBe(401);
    expect(minimumOf(tree, 'height', minimum)).toBe(200);
});

test('own presets keep only what this version can read', async () => {
    const { readPresets, builtInPresets } = await import('../src/v2/modules/desktop/presets.ts');
    const tree = stack(['map']);
    const read = readPresets({ version: 1, presets: [
        { id: 'own-a', name: '  Evening   shift ', tree },
        { id: 'own-a', name: 'Twice', tree },
        { id: 'bad id!', name: 'X', tree },
        { id: 'own-b', name: '', tree },
        { id: 'own-c', name: 'Broken', tree: { type: 'nonsense' } },
        { id: 'own-d', name: 'x'.repeat(60), tree },
    ] }, all);
    expect(read.map(preset => [preset.id, preset.name])).toEqual([['own-a', 'Evening shift'], ['own-d', 'x'.repeat(40)]]);
    expect(readPresets({ version: 2, presets: [] }, all)).toEqual([]);
    expect(readPresets('nonsense', all)).toEqual([]);
    // Every built-in preset holds each panel once.
    for (const preset of builtInPresets) expect(panelsIn(preset.tree()).sort()).toEqual([...panelIds].sort());
});
