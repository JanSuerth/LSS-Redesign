import { orderedKeys } from './options.ts';
import type { Item, Text } from './types.ts';

const tracks: Record<string, string> = {
    status: '42px', vehicle: 'minmax(0,2fr)', station: 'var(--mwa-station,minmax(0,1.4fr))', eta: '92px',
    crew: '44px', owner: 'var(--mwa-owner,minmax(0,1fr))', actions: 'minmax(44px,auto)',
};

// Even the groups without an ETA cell reserve that column, so the following cells align.
export function assignedGrid(root: HTMLElement, item: Item) {
    const visible = orderedKeys(Object.keys(tracks), item.assignedColumns).filter(key => !item.assignedHidden?.includes(key));
    if (!visible.length) visible.push('vehicle');
    root.style.setProperty('--mwa-sim-track', visible.map(key => '[' + key + '] ' + tracks[key]).join(' '));
}

export function unitHeading(button: HTMLElement, label: string, count: string) {
    if (!button.firstChild) button.append(button.ownerDocument.createElement('span'), button.ownerDocument.createElement('b'));
    const [name, badge] = button.children;
    if (name.textContent !== label) name.textContent = label;
    if (badge.textContent !== count) badge.textContent = count;
}

export function unitSummary(doc: Document, t: Text, driving: number, scene: number, crew?: number) {
    const line = doc.createElement('div');
    line.className = 'mw-unit-summary';
    line.textContent = t('native.unitTotals', { driving, scene });
    if (crew !== undefined) line.append(' · ', t('native.crewTotal', { count: crew }));
    return line;
}

export function unitWarning(doc: Document, t: Text) {
    return Object.assign(doc.createElement('div'), { className: 'mw-unit-warning', textContent: t('native.plannedWarning') });
}

// Keep textContent numeric for native sorting and for other readers of the same table.
export function decorateCrew(cell: HTMLTableCellElement, t: Text, count: number, max?: number) {
    const known = max !== undefined && max > 0 && count <= max;
    const hint = known ? t('native.crewOf', { count, max }) : undefined;
    const previous = cell.dataset.mwaCrewHint;
    if (previous === hint) return;
    for (const attr of ['title', 'aria-label']) {
        if (cell.hasAttribute(attr) && cell.getAttribute(attr) !== previous) continue;
        if (hint) cell.setAttribute(attr, hint);
        else cell.removeAttribute(attr);
    }
    if (known) {
        cell.dataset.mwaMax = String(max);
        cell.dataset.mwaCrewHint = hint;
    } else {
        delete cell.dataset.mwaMax;
        delete cell.dataset.mwaCrewHint;
    }
    cell.toggleAttribute('data-mwa-low', known && count < max);
}
