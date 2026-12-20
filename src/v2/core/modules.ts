import type { Page } from './page.ts';
import { provide } from './services.ts';
import { storeFor, type StorageValue, type Store } from './storage.ts';

/** An option whose manifest supplies the LSSR settings view and the export. */
interface ModuleOption {
    /** Storage key, unique across modules. */
    key: string;
    type: 'boolean';
    /** Value while the player has not chosen one. */
    fallback: boolean;
}

export interface ModuleContext {
    page: Page;
    document: Document;
}

/** The name and purpose shown beside a feature's switch in the Features tab (#160). */
interface FeatureEntry {
    name: string;
    about: string;
    /** Built the first time the feature is on while the tab is open. */
    settings?: () => HTMLElement;
    /** Settings with live drafts reconcile external changes without rebuilding their inputs. */
    watchesSettings?: boolean;
}

export interface FeatureContext {
    /** The overview, where the LSSR window is. */
    document: Document;
    /** The store of this game edition. */
    store: Store;
}

/** A v2 module in src/v2/modules/, listed once in src/v2/modules/index.ts. */
export interface Module {
    id: string;
    pages: readonly Page[];
    options?: readonly ModuleOption[];
    /** An opt-in module that runs only when its feature is enabled. */
    feature?: (context: FeatureContext) => FeatureEntry;
    /** Storage keys and the functions that normalize their values on backup and restore. */
    backup?: Readonly<Record<string, (value: unknown) => StorageValue>>;
    start: (context: ModuleContext) => void;
}

/** Storage key of a feature's switch, per edition. */
export const featureKey = (id: string) => `feature.${id}`;

/**
 * Whether the player turned a feature on in this edition. Features are off by default.
 */
export const featureOn = (store: Store, id: string) => store.get(featureKey(id)) === true;

/**
 * Checks the module list once, so a duplicate id or option key fails the build's tests instead of a player's game.
 */
export function checkModules(modules: readonly Module[]) {
    const ids = new Set<string>();
    const keys = new Set<string>();
    for (const module of modules) {
        if (ids.has(module.id)) throw new Error(`Duplicate module id: ${module.id}`);
        ids.add(module.id);
        const own = (module.options ?? []).map(option => option.key);
        if (module.feature) own.push(featureKey(module.id));
        for (const key of own) {
            if (keys.has(key)) throw new Error(`Duplicate option key: ${key}`);
            keys.add(key);
        }
    }
    return modules;
}

/**
 * Starts every module for this page. One failing module does not stop the others. A feature that is off does not
 * start; switching it on applies to pages opened afterwards, such as the next mission window. The features are offered
 * to the LSSR window as the service `features`.
 */
export function startModules(modules: readonly Module[], context: ModuleContext) {
    const features = modules.filter(module => module.feature);
    provide('features', features);
    const store = features.length ? storeFor(context.document.location?.hostname ?? location.hostname) : null;
    for (const module of modules) {
        if (!module.pages.includes(context.page)) continue;
        if (store && module.feature && !featureOn(store, module.id)) continue;
        try {
            module.start(context);
        } catch (error) {
            console.error(`LSS-Redesign v2: module ${module.id} failed`, error);
        }
    }
}
