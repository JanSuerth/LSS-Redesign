/** Keep only view choices for this layout and browser tab, never mission or player data. */
export function sessionChoice(doc: Document, key: string) {
    const layout = doc.querySelector<HTMLSelectElement>('#mw-layout')?.value ?? 'native';
    const name = 'lssr2.mission.' + layout + '.' + key;
    return {
        get(): string | null {
            try { return doc.defaultView?.sessionStorage.getItem(name) ?? null; }
            catch { return null; }
        },
        set(value: string) {
            try { doc.defaultView?.sessionStorage.setItem(name, value); }
            catch { /* The current control remains usable without storage. */ }
        },
    };
}
