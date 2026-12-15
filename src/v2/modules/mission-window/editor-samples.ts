import type { Item, Panel, Text, Tree } from './types.ts';

export const scenarios = ['full', 'small', 'medium', 'large', 'mass', 'alliance', 'scheduled'];
export const fields: Record<Panel, string[]> = {
    info: ['address', 'creator', 'created', 'personnel', 'credits', 'category', 'source'],
    help: ['vehicles', 'personnel', 'supplies', 'patients', 'prisoners', 'expansions', 'followups'],
    requirements: ['stations', 'expansions', 'vehicles', 'conditions'],
    missing: ['requirements', 'supplies'],
    aao: ['filters', 'list'],
    vehicles: ['distance', 'filters', 'list'],
    assigned: ['requests', 'scene', 'driving'],
    selection: ['summary', 'response', 'list'],
    patients: ['summary', 'list'],
    care: ['summary', 'list'],
    prisoners: ['summary', 'list'],
    log: ['messages', 'reply'],
    actions: ['list'],
    dispatch: ['dispatch', 'next', 'alliance', 'firstResponder', 'suggest', 'clear'],
};

const dispatchIcons: Record<string, string> = {
    suggest: '✦', clear: '⌫', dispatch: '➤', next: '→', alliance: '↗', firstResponder: '⚑',
};

export const titleCase = (key: string) => key[0].toUpperCase() + key.slice(1);
export function ordered(item: Item) {
    if (item.panel === 'assigned' && item.group) return [item.group];
    // The response choice exists only where the panel enables SimModus controls.
    const keys = item.panel === 'selection' && !item.simMode ? fields.selection.filter(key => key !== 'response') : fields[item.panel];
    return [...new Set([...(item.order ?? []).filter(key => keys.includes(key)), ...keys])];
}

const incidentCounts: Record<string, Partial<Record<Panel, number>>> = {
    full: { vehicles: 5, patients: 3, prisoners: 2, care: 4 },
    small: { vehicles: 2, patients: 0, prisoners: 0, care: 0, assigned: 0, missing: 0 },
    medium: { vehicles: 4, patients: 2, prisoners: 0, care: 0 },
    large: { vehicles: 8, patients: 6, prisoners: 2, care: 8 },
    mass: { vehicles: 12, patients: 16, prisoners: 0, care: 12 },
    alliance: { vehicles: 6, patients: 4, prisoners: 4, care: 2 },
    scheduled: { vehicles: 4, patients: 0, prisoners: 0, care: 0, assigned: 0, missing: 0 },
};

/** A read-only illustration. In particular there are no native IDs, inputs or dispatch handlers here. */
export function sample(doc: Document, item: Item, scenario: string, t: Text): HTMLElement {
    const { panel } = item;
    const count = incidentCounts[scenario][panel] ?? 1;
    const node = doc.createElement('div');
    node.className = 'mwe-data';
    node.dataset.view = item.view ?? (panel === 'help' || panel === 'requirements' ? 'compact' : 'native');
    node.dataset.panel = panel;
    if (!count) {
        node.textContent = t('panel.' + panel) + ' ' + t('editor.na');
        return node;
    }
    const more = doc.createElement('details');
    more.append(Object.assign(doc.createElement('summary'), { textContent: t('editor.details') }));
    const text = (field: string, n: number) => {
        if (panel === 'dispatch') {
            const style = item.buttonStyle === 'mixed' ? item.styles?.[field] ?? 'both' : item.buttonStyle;
            const caption = t('editor.label' + titleCase(field));
            if (style === 'icons') return dispatchIcons[field];
            return style === 'both' ? dispatchIcons[field] + ' ' + caption : caption;
        }
        if (panel === 'help' && (field === 'patients' || field === 'prisoners')) return t('editor.sampleHelp' + titleCase(field));
        if (field === 'distance') return '1.2 km';
        if (field === 'created') return '13:54';
        if (field === 'creator' && scenario === 'alliance') return t('editor.alliance');
        if (field === 'summary') return panel === 'selection' ? t('editor.sampleChosen') : t('editor.sampleCount', { n: count });
        if (field === 'list') {
            if (panel === 'aao') return t('editor.sampleAAO');
            if (panel === 'selection' || panel === 'vehicles') return t('editor.sampleVehicle', { n }) + ' · 0' + (n % 7 + 1) + ':20';
            return t('editor.sample' + titleCase(panel), { n });
        }
        return t('editor.sample' + titleCase(field), { n: 6 * (incidentCounts[scenario].vehicles ?? 1) });
    };
    const keys = ordered(item);
    if (item.panel === 'log' && item.replyAbove) keys.reverse();
    for (const field of keys) {
        if (item.hidden?.includes(field)) continue;
        const parent = item.collapsed?.includes(field) ? more : node;
        const rows = field === 'list' ? panel === 'selection' ? 2 : count : 1;
        for (let i = 1; i <= rows; i++) {
            const row = doc.createElement('div');
            row.dataset.sampleField = field;
            if (panel === 'dispatch') row.title = t('editor.label' + titleCase(field));
            if (panel === 'vehicles' && field === 'list' && !item.hiddenColumns?.includes('status')
                || panel === 'assigned' && !item.assignedHidden?.includes('status')) {
                const state = field === 'requests' ? '5' : field === 'scene' ? '4' : field === 'driving' ? '3' : '2';
                const icon = Object.assign(doc.createElement('span'), { className: 'mwe-state', textContent: state });
                icon.dataset.style = item.status ?? (item.view === 'compact' ? 'square' : 'native');
                row.append(icon);
            }
            if ((item.view === 'table' || item.view === 'compare') && panel !== 'dispatch') {
                row.append(Object.assign(doc.createElement('b'), { textContent: t('editor.label' + titleCase(field)) }));
            }
            row.append(text(field, i));
            if (panel === 'patients' && field === 'list' && !item.peopleHidden?.includes('progress')) {
                const progress = 20 + i * 7 % 80;
                if (item.patientProgress !== 'percent') {
                    const bar = Object.assign(doc.createElement('progress'), { max: 100, value: progress });
                    bar.setAttribute('aria-label', t('editor.patientProgress'));
                    row.append(bar);
                }
                if (item.patientProgress !== 'bar') row.append(' ' + progress + '%');
            }
            if (item.view === 'compare' && panel === 'help' && ['vehicles', 'personnel', 'supplies'].includes(field)) {
                row.append(Object.assign(doc.createElement('span'), { className: 'mwe-compare', textContent: '2 / 3' }));
            }
            parent.append(row);
        }
    }
    if (more.children.length > 1) node.append(more);
    return node;
}

/** Measure automatic tracks in one offscreen batch using the full synthetic scenario.
 * Hidden tabs and a change of scenario must never cause zero-size live panels. */
export function measureAutomatic(canvas: HTMLElement, root: Tree, t: Text) {
    const doc = canvas.ownerDocument;
    const shelf = doc.createElement('div');
    shelf.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;inset:0 auto auto 0;height:0;overflow:hidden';
    const jobs: (() => void)[] = [];
    function measure(node: Tree, horizontal: boolean, width: number): () => number {
        if (node.kind !== 'panel') {
            const children = node.children.map(child => measure(child, horizontal, width));
            const sum = horizontal ? node.kind === 'row' : node.kind === 'column';
            const bar = node.kind === 'tabs' ? 36 : 0;
            return () => sum
                ? children.reduce((total, child) => total + child() + 5, -5)
                : Math.max(0, ...children.map(child => child())) + bar;
        }
        const probe = sample(doc, node, 'full', t);
        probe.style.width = horizontal ? 'max-content' : width + 'px';
        shelf.append(probe);
        return () => horizontal ? probe.offsetWidth + 18 : probe.offsetHeight + 36;
    }
    function visit(node: Tree, path: string) {
        if (node.kind === 'panel') return;
        node.children.forEach((child, i) => {
            const key = path ? path + '.' + i : String(i);
            if (node.kind !== 'tabs' && node.sizes?.[i] === 'auto' && !node.measured?.[i]) {
                const width = canvas.querySelector<HTMLElement>('[data-mw-path="' + key + '"]')?.clientWidth || 320;
                const read = measure(child, node.kind === 'row', width);
                jobs.push(() => {
                    node.measured ??= [];
                    while (node.measured.length <= i) node.measured.push(0);
                    node.measured[i] = Math.min(99999, Math.max(0, read()));
                });
            }
            visit(child, key);
        });
    }
    visit(root, '');
    if (jobs.length) {
        canvas.append(shelf);
        for (const job of jobs) job();
        shelf.remove();
    }
    return jobs.length > 0;
}
