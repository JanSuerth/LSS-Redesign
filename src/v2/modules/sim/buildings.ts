// SimModus buildings (#158): every station is one row with its vehicles' status digits; a toggle opens its vehicle
// list. The open stations are remembered per edition. The game still builds and loads every list itself (it loads
// vehicle lists on scroll); only a toggle button and an attribute are added to its rows.

import type { Store } from '../../core/storage.ts';

/** Storage key of the open stations: `{ version: 1, ids: number[] }`. */
export const openStationsKey = 'buildings.open';
const maxRemembered = 500;

function readOpen(value: unknown): Set<number> {
    const stored = value && typeof value === 'object' ? value as { version?: unknown; ids?: unknown } : null;
    const ids = stored?.version === 1 ? stored.ids : null;
    return new Set(Array.isArray(ids) ? ids.filter(
        (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0).slice(-maxRemembered) : []);
}

const idOf = (row: Element) => Number(row.id.match(/^building_list_(\d+)$/u)?.[1] ?? 0);

export function mountBuildings(doc: Document, store: Store, words: { vehicles: string }): () => void {
    const list = doc.getElementById('building_list');
    if (!list) return () => {};
    let open = readOpen(store.get(openStationsKey));

    const prepare = (row: Element) => {
        if (!row.matches('.building_list_li')) return;
        let toggle = row.querySelector<HTMLButtonElement>(':scope > .lssr-station-toggle');
        if (!toggle) {
            toggle = doc.createElement('button');
            toggle.type = 'button';
            toggle.className = 'lssr-station-toggle';
            toggle.setAttribute('aria-label', words.vehicles);
            const vehicles = row.querySelector(':scope > .building_list_vehicles');
            if (vehicles?.id) toggle.setAttribute('aria-controls', vehicles.id);
            row.prepend(toggle);
        }
        const shown = open.has(idOf(row));
        row.toggleAttribute('data-lssr-open', shown);
        toggle.setAttribute('aria-expanded', String(shown));
    };
    const prepareAll = () => {
        for (const row of list.children) prepare(row);
    };
    prepareAll();

    const onClick = (event: MouseEvent) => {
        const toggle = event.target instanceof Element ? event.target.closest('.lssr-station-toggle') : null;
        const row = toggle?.parentElement;
        if (!row || !list.contains(row)) return;
        const id = idOf(row);
        if (!id) return;
        open = readOpen(store.get(openStationsKey));
        if (open.has(id)) open.delete(id);
        else open.add(id);
        store.set(openStationsKey, { version: 1, ids: [...open].slice(-maxRemembered) });
        prepare(row);
    };
    list.addEventListener('click', onClick);
    // The game adds stations as the list loads and rebuilds it when it reloads.
    const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) prepare(node);
    });
    observer.observe(list, { childList: true });
    store.watch(openStationsKey, value => {
        open = readOpen(value);
        prepareAll();
    });
    return () => {
        observer.disconnect();
        list.removeEventListener('click', onClick);
        for (const toggle of list.querySelectorAll(':scope > li > .lssr-station-toggle')) toggle.remove();
        for (const row of list.querySelectorAll(':scope > [data-lssr-open]')) row.removeAttribute('data-lssr-open');
    };
}
