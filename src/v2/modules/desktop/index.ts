// The panel desktop (#167): the overview's native panels tile the area below the game's header. The player resizes,
// stacks, docks and removes them (#169); the layout is stored per edition and applies live in every open game tab.
import type { Module } from '../../core/modules.ts';
import { provide } from '../../core/services.ts';
import { storeFor } from '../../core/storage.ts';
import { addPanel, defaultPreset, panelIds, panelsIn, prune, removePanel, sanitize, type Node, type PanelId } from './layout.ts';
import { labelOf, panelOf, panels } from './panels.ts';
import { footerCss, moveFooterLinks } from './footer.ts';
import { watchHints } from './hints.ts';
import { builtInPresets, cleanName, newId, readPresets, type OwnPreset } from './presets.ts';
import { renderDesktop } from './render.ts';

/** Storage key of the layout. The value is `{ version: 1, tree }`; a `null` tree means every panel was removed. */
const layoutKey = 'desktop.layout';
/** Storage key of the player's own presets: `{ version: 1, presets: [{ id, name, tree }] }` (#172). */
const presetsKey = 'desktop.presets';
const allPanels = new Set(panelIds);

interface DesktopData {
    layout: unknown;
    presets: unknown;
}

/** What the desktop offers other modules (core/services.ts). */
export interface DesktopService {
    panels(): Array<{ id: PanelId; label: string; shown: boolean }>;
    show(id: PanelId, visible: boolean): void;
    presets(): { builtIn: string[]; own: Array<{ id: string; name: string }> };
    applyPreset(id: string): void;
    /** Saves the layout shown now as an own preset and returns its id. */
    saveCurrent(name: string): string;
    /** Replaces an own preset's layout with the one shown now. */
    overwrite(id: string): void;
    rename(id: string, name: string): void;
    remove(id: string): void;
    exportData(): DesktopData;
    importData(data: DesktopData): void;
    subscribe(listener: () => void): () => void;
}

type StoredPreset = Omit<OwnPreset, 'tree'> & { tree: Node | null };

export const desktop: Module = {
    id: 'desktop',
    pages: ['overview'],
    start({ document }) {
        const available = panels.filter(panel => document.getElementById(panel.node)).map(panel => panel.id);
        if (!available.length) return;
        const availableSet = new Set(available);
        const store = storeFor(location.hostname);
        // Without a stored layout, or with one this version cannot read, the default preset applies. Only a stored
        // `null` tree is the empty desktop.
        const read = (value: unknown): Node | null => {
            if (value && typeof value === 'object' && 'version' in value && value.version === 1 && 'tree' in value) {
                if (value.tree === null) return null;
                const tree = sanitize(value.tree, availableSet);
                if (tree) return tree;
            }
            return prune(defaultPreset(), availableSet);
        };
        const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
        /** The layout shown now, and who wants to know when it changes (the LSSR window). */
        let current = read(store.get(layoutKey));
        const listeners = new Set<() => void>();
        const changed = (tree: Node | null) => {
            current = tree;
            for (const listener of listeners) listener();
        };
        const view = renderDesktop(document, {
            available,
            header: document.querySelector('.navbar-fixed-top') ?? document.getElementById('col_navbar_holder'),
            redrawMap: () => page.map?.invalidateSize?.({ debounceMoveend: true }),
            onChange: tree => {
                store.set(layoutKey, { version: 1, tree });
                changed(tree);
            },
        });
        view.show(current);
        watchHints(document, store);
        // The desktop covers the site footer: its links move into the header's help menu (#159).
        if (moveFooterLinks(document)) {
            const style = Object.assign(document.createElement('style'), { id: 'lssr-footer-style', textContent: footerCss });
            document.head.append(style);
        }
        store.watch(layoutKey, value => {
            const tree = read(value);
            view.show(tree, { keepActive: true });
            changed(tree);
        });
        /** Applies a layout from outside the desktop, as a player's own change. */
        const apply = (tree: Node | null) => {
            view.show(tree, { keepActive: true });
            store.set(layoutKey, { version: 1, tree });
            changed(tree);
        };
        const ownPresets = () => readPresets(store.get(presetsKey), allPanels);
        const saveOwn = (list: readonly StoredPreset[]) => {
            store.set(presetsKey, { version: 1, presets: list });
            for (const listener of listeners) listener();
        };
        store.watch(presetsKey, () => {
            for (const listener of listeners) listener();
        });
        const editOwn = (id: string, change: Partial<Pick<StoredPreset, 'name' | 'tree'>>) => saveOwn(ownPresets().map(preset => (preset.id === id ? { ...preset, ...change } : preset)));
        provide('desktop', {
            panels: () => {
                const shown = current ? panelsIn(current) : [];
                return available.map(id => ({ id, label: labelOf(panelOf(id), document), shown: shown.includes(id) }));
            },
            show(id, visible) {
                const shown = current ? panelsIn(current).includes(id) : false;
                if (visible === shown) return;
                apply(visible ? addPanel(current, id) : removePanel(current, id));
            },
            presets: () => ({ builtIn: builtInPresets.map(({ id }) => id),
                own: ownPresets().map(({ id, name }) => ({ id, name })) }),
            applyPreset(id) {
                const preset = builtInPresets.find(entry => entry.id === id);
                const tree = preset ? preset.tree() : ownPresets().find(entry => entry.id === id)?.tree;
                if (tree) apply(sanitize(tree, availableSet));
            },
            saveCurrent(name) {
                const list = ownPresets();
                const id = newId(list);
                saveOwn([...list, { id, name: cleanName(name), tree: current }].filter(preset => preset.tree));
                return id;
            },
            overwrite: id => editOwn(id, { tree: current }),
            rename: (id, name) => editOwn(id, { name: cleanName(name) }),
            remove: id => saveOwn(ownPresets().filter(preset => preset.id !== id)),
            exportData: () => ({ layout: { version: 1, tree: current }, presets: { version: 1, presets: ownPresets() } }),
            importData({ layout, presets }) {
                saveOwn(readPresets(presets, allPanels));
                apply(read(layout));
            },
            subscribe(listener) {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
        });
    },
};
