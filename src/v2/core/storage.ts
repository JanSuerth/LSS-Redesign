// Settings storage for v2 modules. Values are stored per edition: a police host and its main edition are one game and
// share them (#162). v1 and v2 development builds share one GM storage, so every v2 key starts with its own prefix.

/** The edition a host belongs to. Police hosts map to their main host. */
export function editionOf(hostname: string) {
    return hostname.replace(/^(?:polizei|police|policie|politi|politie|politiet|poliisi|polizia|policja|policia|polis)\./u, 'www.');
}

export type StorageValue = object | string | number | boolean | undefined | null;

export interface Store {
    get(key: string): unknown;
    set(key: string, value: StorageValue): void;
    /** Calls the listener when another game tab changes the value. */
    watch(key: string, listener: (value: unknown) => void): void;
}

/**
 * The store for the edition of a game host. Tampermonkey's storage when it is there; the page's local storage in the
 * fixture tests, which have no userscript manager.
 */
export function storeFor(hostname: string): Store {
    const prefix = `lssr2:${editionOf(hostname)}:`;
    if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function') {
        return {
            get: key => GM_getValue(prefix + key),
            set: (key, value) => GM_setValue(prefix + key, value),
            watch(key, listener) {
                if (typeof GM_addValueChangeListener !== 'function') return;
                GM_addValueChangeListener(prefix + key, (name, before, value, remote) => {
                    if (remote) listener(value);
                });
            },
        };
    }
    const parse = (text: string | null): unknown => {
        try {
            return text == null ? undefined : JSON.parse(text);
        } catch {
            return undefined;
        }
    };
    return {
        get: key => parse(localStorage.getItem(prefix + key)),
        set(key, value) {
            try {
                localStorage.setItem(prefix + key, JSON.stringify(value));
            } catch {
                // Blocked or full storage: the layout still applies until the page reloads.
            }
        },
        watch(key, listener) {
            addEventListener('storage', event => {
                if (event.key === prefix + key) listener(parse(event.newValue));
            });
        },
    };
}
