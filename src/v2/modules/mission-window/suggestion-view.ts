import type { Text } from './types.ts';

export function markSuggestion(row: HTMLElement, label: string, t: Text) {
    const reason = t('native.forNeed', { label });
    row.dataset.suggested = '';
    row.title = reason;
    const name = row.querySelector('b') ?? row;
    name.append(Object.assign(row.ownerDocument.createElement('small'), {
        className: 'mw-pick-reason', textContent: reason, title: reason,
    }));
}

export function suggestionGap(doc: Document, t: Text, label: string, count: number, ready: number, load: boolean) {
    const row = doc.createElement('div');
    row.className = 'mw-gap';
    const title = count + ' × ' + label;
    const text = doc.createElement('div');
    text.append(Object.assign(doc.createElement('b'), { textContent: title }),
        Object.assign(doc.createElement('small'), { textContent: ready ? t('native.pickReady', { count: ready }) : t('native.noMatch') }));
    row.append(text);
    if (load && ready < count) {
        const button = Object.assign(doc.createElement('button'), {
            type: 'button', className: 'btn btn-default btn-sm', textContent: t('option.load'),
        });
        button.setAttribute('aria-label', button.textContent + ' · ' + title);
        row.append(button);
    }
    return row;
}

/** One shared table per selection or type group. The removal button belongs to the caller. */
export function selectionTable(doc: Document, t: Text) {
    const table = doc.createElement('table');
    table.className = 'mw-selection-table';
    table.setAttribute('aria-label', t('panel.selection'));
    const head = table.createTHead().insertRow();
    for (const key of ['option.vehicle', 'option.station', 'option.time', 'editor.remove']) {
        head.append(Object.assign(doc.createElement('th'), { scope: 'col', textContent: t(key) }));
    }
    const body = table.createTBody();
    function add(name: string, station: string, time: string, remove: HTMLButtonElement) {
        const row = body.insertRow();
        row.insertCell().append(Object.assign(doc.createElement('b'), { textContent: name }));
        row.insertCell().textContent = station || '–';
        row.insertCell().textContent = time || '–';
        row.insertCell().append(remove);
        return row;
    }
    return { table, add };
}
