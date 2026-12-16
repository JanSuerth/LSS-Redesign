import { expect, test } from '@playwright/test';
import type { Store } from '../src/v2/core/storage.ts';
import { builtins } from '../src/v2/modules/mission-window/builtins.ts';
import { activate, activeLayout, layouts, normalizePresets, parseLayout, presets, presetsKey, saveDraft, serializeLayout } from '../src/v2/modules/mission-window/presets.ts';
import type { Layout, Text, Tree } from '../src/v2/modules/mission-window/types.ts';

const t: Text = key => key;
const storeForTest = (): Store => {
    const data = new Map<string, unknown>();
    return { get: key => data.get(key), set: (key, value) => data.set(key, value), watch() {} };
};

test('mission layouts default to Native and preserve custom ordering independently of the active choice', () => {
    const store = storeForTest();
    expect(activeLayout(store, t).id).toBe('native');
    const order = ['sim', 'overview', 'compact', 'native'];
    store.set(presetsKey, { version: 1, order });
    activate(store, 'compact');
    activate(store, 'invalid');
    expect(activeLayout(store, t).id).toBe('compact');
    expect(layouts(store, t).map(layout => layout.id)).toEqual(order);
    expect(normalizePresets({ version: 1, order: ['sim', 'sim', 'unknown'], active: 'bogus' }))
        .toMatchObject({ order: ['sim', 'native', 'compact', 'overview'], active: 'native' });
});

test('editing a bundled layout saves a separate copy only after naming it, then edits it in place', () => {
    const store = storeForTest();
    const draft = builtins(t)[1];
    const cancel = { defaultView: { prompt: () => null } } as unknown as Document;
    let answer = 'Übung';
    const doc = { defaultView: { prompt: () => answer } } as unknown as Document;
    expect(saveDraft(cancel, store, t, draft)).toBe(false);
    expect(store.get(presetsKey)).toBeUndefined();
    expect(saveDraft(doc, store, t, draft)).toBe(true);
    const copy = activeLayout(store, t);
    expect(copy.id).not.toBe(draft.id);
    expect(copy.name).toBe(answer);
    copy.navigation = 'header';
    expect(saveDraft(cancel, store, t, copy)).toBe(true);
    expect(presets(store).personal).toEqual([copy]);
    expect(layouts(store, t)[1]).toEqual(draft);
    answer = 'Übung 2';
    expect(saveDraft(doc, store, t, copy, true)).toBe(true);
    expect(activeLayout(store, t).name).toBe(answer);
    expect(presets(store).personal).toHaveLength(2);
});

test('older SimModus copies regain their presentation without relying on a translated name', () => {
    const { simMode, ...legacy } = builtins(t)[1];
    expect(simMode).toBe(true);
    const copy = { ...legacy, id: 'own-legacy', name: 'Training' };
    const state = normalizePresets({ version: 1, personal: [copy], active: copy.id });
    expect(state.personal[0]).toEqual({ ...copy, simMode: true });
    const file = serializeLayout(state.personal[0], 'source.test')!;
    expect(parseLayout(file.code)?.layout.simMode).toBe(true);
    expect(parseLayout(file.json)?.layout.simMode).toBe(true);
    const custom = { ...copy, root: { ...copy.root, kind: 'column' } };
    expect(normalizePresets({ version: 1, personal: [custom] }).personal[0].simMode).toBeUndefined();
    const native = { ...builtins(t)[0], id: 'own-native', name: 'SimModus' };
    expect(normalizePresets({ version: 1, personal: [native] }).personal[0].simMode).toBeUndefined();
});

test('both sharing formats include layout data only and survive cross-edition round trips', () => {
    const personal: Layout = {
        id: 'own-private', name: 'Übersicht 🚒', navigation: 'header',
        root: { kind: 'tabs', edge: 'left', names: ['@tab.people', 'Meldung'], icons: ['✉', '⚑'], children: [
            { kind: 'row', sizes: ['33.3%', '120px'], children: [
                { kind: 'panel', panel: 'info', order: ['credits', 'address'], hidden: ['address'], collapsed: ['credits'] },
                { kind: 'panel', panel: 'info', view: 'compact' },
            ] },
            { kind: 'column', sizes: ['auto', '1fr', '1fr'], children: [
                { kind: 'panel', panel: 'dispatch', clearMode: 'undo', suggestMode: 'preview' },
                { kind: 'panel', panel: 'vehicles', status: 'square', forecast: false },
                { kind: 'panel', panel: 'log', templateMode: 'menu', hideTemplates: false, templatesBelow: true, replyAbove: true },
            ] },
        ] },
    };
    for (const layout of [...builtins(t), personal]) {
        const input = { ...layout, skin: 'drk', features: { firstResponder: true }, account: 'private', root: { ...layout.root, selection: 'private' } };
        const file = serializeLayout(input, 'source.test')!;
        expect(file.json).not.toMatch(/private|skin|"firstResponder"\s*:\s*true|features/u);
        for (const value of [file.json, file.code]) {
            const imported = parseLayout(value)!;
            expect(imported).toEqual({ layout: { ...layout, id: '' }, edition: 'source.test' });
            const roundTrip = serializeLayout(imported.layout, 'target.test')!;
            expect(parseLayout(roundTrip.code)?.layout).toEqual(imported.layout);
        }
    }
});

test('rejects broken imports and repeated interactive panels without discarding other personal layouts', () => {
    const source = builtins(t)[0];
    const file = JSON.parse(serializeLayout(source, 'game.test')!.json);
    const action = { kind: 'panel', panel: 'dispatch' };
    const nest = (child: Tree): Tree => ({ kind: 'tabs', children: [child] });
    for (const root of [
        { kind: 'row', children: [action, action] },
        { kind: 'column', children: [] },
        { kind: 'row', children: [action], sizes: ['0px'] },
        { kind: 'row', children: [action], sizes: ['url(invalid)'] },
        { kind: 'panel', panel: 'unknown' },
        { kind: 'panel', panel: 'info', hidden: ['a', null] },
        { kind: 'column', children: Array.from({ length: 100 }, () => ({ kind: 'panel', panel: 'help' })) },
        nest(nest(nest(source.root))),
    ]) expect(parseLayout(JSON.stringify({ ...file, root }))).toBeNull();
    for (const value of ['', '{}', 'LSSR-M1-broken', 'x'.repeat(600000)]) expect(parseLayout(value)).toBeNull();
    const good = { ...source, id: 'own-valid', name: 'Night' };
    expect(normalizePresets({ version: 1, personal: [source, { ...good, root: null }, good, good] }).personal).toEqual([good]);
});
