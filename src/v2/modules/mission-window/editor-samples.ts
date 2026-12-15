import { previewElements, previewNode } from './editor-dom.ts';
import { ordered, titleCase } from './editor-fields.ts';
import { sampleAssigned, sampleDispatch, sampleRules, sampleSelection, sampleVehicles } from './editor-fleet.ts';
import type { Item, Panel, Text, Tree } from './types.ts';

export const scenarios = ['full', 'small', 'medium', 'large', 'mass', 'alliance', 'scheduled'];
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
export function sample(doc: Document, item: Item, scenario: string, t: Text, sim = false): HTMLElement {
    const { panel } = item;
    const count = incidentCounts[scenario][panel] ?? 1;
    const node = doc.createElement('div');
    node.className = 'mwe-data mw-live';
    node.toggleAttribute('data-sim-mode', Boolean(item.simMode));
    node.dataset.status = item.status ?? (item.view === 'compact' ? 'square' : 'native');
    const { element, button, search } = previewElements(doc);
    node.dataset.view = item.view ?? (panel === 'help' || panel === 'requirements' ? 'compact' : 'native');
    node.dataset.panel = panel;
    if (!count) {
        node.append(element('div', 'mw-empty', t('empty', { name: t('panel.' + panel) })));
        return node;
    }
    const more = doc.createElement('details');
    more.append(Object.assign(doc.createElement('summary'), { textContent: t('editor.details') }));
    const text = (field: string, n: number) => {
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
    if (panel === 'dispatch') {
        node.append(sampleDispatch(doc, item, t, scenario !== 'scheduled'));
        return node;
    }
    const keys = ordered(item);
    if (panel === 'log' && item.replyAbove) keys.reverse();
    if (panel === 'assigned') node.classList.add('mw-units');

    function field(key: string): HTMLElement[] {
        if (panel === 'aao') return [sampleRules(doc, key, item, t)];
        if (panel === 'vehicles' && key !== 'distance') return [sampleVehicles(doc, key, item, count, t)];
        if (panel === 'assigned') return sampleAssigned(doc, key, item, t);
        if (panel === 'selection') return [sampleSelection(doc, key, item, t)];
        if (panel === 'missing' && key === 'requirements') {
            const comparison = element('div', 'mw-comparison');
            for (const need of text(key, 1).split(' · ')) {
                const [amount, name] = need.split(' × ');
                const row = element('div', '', name ?? need);
                const missing = element('strong', '', amount);
                missing.dataset.label = t('people.missing');
                row.append(missing);
                comparison.append(row);
            }
            return [comparison];
        }
        if (panel === 'info' && key === 'personnel') {
            const crew = previewNode(element('div'), 'amount_of_people');
            for (const metric of text(key, 1).split(' · ')) {
                const label = element('span', 'amount_of_people_label');
                label.append(element('span', 'label', metric));
                crew.append(label);
            }
            return [crew];
        }
        if (panel === 'care' && key === 'list') {
            const table = element('table', 'mwp-care');
            const body = table.createTBody();
            for (let i = 1; i <= count; i++) {
                const row = body.insertRow();
                const [text, need] = t('editor.sampleCare', { n: i }).split(' · ');
                row.insertCell().textContent = text;
                row.insertCell().textContent = '– / ' + need;
            }
            return [table];
        }
        if (panel === 'patients' && key === 'list') {
            const list = previewNode(element('div'), 'patient_full_view');
            for (let i = 1; i <= count; i++) {
                const row = element('div', 'mission_patient');
                row.dataset.mwpRow = '';
                const [name, status] = text(key, i).split(' · ');
                const fields = [...new Set([...(item.peopleColumns ?? []), 'name', 'status', 'progress'])]
                    .filter(field => !item.peopleHidden?.includes(field));
                for (const field of fields) {
                    const value = element('span');
                    value.dataset.mwpField = field;
                    if (field === 'name') value.textContent = name;
                    else if (field === 'status') value.textContent = status ?? '';
                    else if (field === 'progress') {
                        const progress = 20 + i * 7 % 80;
                        if (item.patientProgress !== 'percent') {
                            const bar = element('span', 'patient_progress progress');
                            const fill = element('span', 'progress-bar');
                            fill.style.width = progress + '%';
                            bar.append(fill);
                            value.append(bar);
                        }
                        if (item.patientProgress !== 'bar') value.append(progress + '%');
                    } else continue;
                    row.append(value);
                }
                list.append(row);
            }
            return [list];
        }
        if (panel === 'actions') {
            const list = element('div', 'mw-action-list');
            list.dataset.style = item.view ?? 'native';
            const tools = element('div', 'mw-action-filters');
            tools.append(search(t('option.search')));
            const group = Object.assign(element('details'), { open: true });
            group.append(element('summary', '', t('panel.actions')));
            for (const action of text(key, 1).split(' · ')) {
                const row = element('div', 'mw-action-row');
                const meta = element('div', 'mw-action-meta');
                meta.append(element('strong', '', action));
                row.append(button('☆', ''), meta, button(action, ''));
                group.append(row);
            }
            list.append(tools, group);
            return [list];
        }
        if (panel === 'log' && key === 'messages') {
            const list = previewNode(element('ul'), 'mission_replies');
            const [time, message] = text(key, 1).split(' · ');
            const entry = element('li');
            entry.append(element('time', '', time), message ?? '');
            list.append(entry);
            return [list];
        }
        if (panel === 'log' && key === 'reply') {
            const reply = previewNode(element('div'), 'new_mission_reply');
            reply.append(search(text(key, 1)), button(t('save')));
            return [reply];
        }
        const rows = key === 'list' ? count : 1;
        return Array.from({ length: rows }, (_, i) => {
            const line = element('div', 'mwe-sample-line');
            if (item.view === 'table' || item.view === 'compare') line.append(element('b', '', t('editor.label' + titleCase(key))));
            line.append(text(key, i + 1));
            if (item.view === 'compare' && panel === 'help' && ['vehicles', 'personnel', 'supplies'].includes(key)) {
                line.append(element('span', 'mwe-compare', '2 / 3'));
            }
            return line;
        });
    }

    for (const key of keys) {
        if (item.hidden?.includes(key)) continue;
        const catalog = sim && panel === 'info' && ['credits', 'category', 'source'].includes(key);
        const parent = catalog || item.collapsed?.includes(key) ? more : node;
        const content = field(key);
        if (panel === 'assigned') {
            parent.append(...content);
            continue;
        }
        const direct = (panel === 'aao' || panel === 'vehicles') && key === 'filters' || panel === 'selection';
        const part = direct ? content[0] : element('div');
        part.dataset.field = key;
        if (!direct) part.append(...content);
        parent.append(part);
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
