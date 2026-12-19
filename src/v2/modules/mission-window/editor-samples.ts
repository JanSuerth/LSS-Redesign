import { plannedTable } from './planned-needs.ts';
import { sampleSituation } from './situation.ts';
import { catalogGroup } from './catalog.ts';
import { sampleCatalog } from './editor-catalog.ts';
import { missingRow } from './missing-row.ts';
import { sampleCare } from './editor-care.ts';
import { assignedGrid, unitSummary, unitWarning } from './assigned-grid.ts';
import { samplePeople } from './editor-people.ts';
import { sampleActions, sampleLog, sampleShortcuts } from './editor-activity.ts';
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
    scheduled: { vehicles: 4, patients: 0, prisoners: 0, care: 0, assigned: 2 },
};

/** A read-only illustration. The sample controls have no native IDs or gameplay handlers. */
export function sample(doc: Document, item: Item, scenario: string, t: Text, sim = false, direct = false): HTMLElement {
    const { panel } = item;
    const count = incidentCounts[scenario][panel] ?? 1;
    const node = doc.createElement('div');
    node.className = 'mwe-data mw-live';
    node.toggleAttribute('data-sim-mode', Boolean(item.simMode));
    node.dataset.status = item.status ?? (item.view === 'compact' ? 'square' : 'native');
    const { element, button, search } = previewElements(doc);
    node.dataset.view = item.view ?? (panel === 'help' || panel === 'requirements' ? 'compact' : 'native');
    node.dataset.panel = panel;
    if (panel === 'aao' && item.view === 'compact' && item.aaoExpanded) node.setAttribute('data-mw-expanded', '');
    if (!count) {
        node.append(element('div', 'mw-empty', t('empty', { name: t('panel.' + panel) })));
        return node;
    }
    const more = doc.createElement('details');
    more.append(Object.assign(doc.createElement('summary'), { textContent: t('editor.details') }));
    const text = (field: string, n: number) => {
        if (field === 'overlay') return t('editor.overlayActive');
        if (field === 'sharing') return t(scenario === 'alliance' ? 'simState.shared' : 'simState.private');
        if (field === 'origin') return t('editor.sampleSource');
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
    if (panel === 'shortcuts') {
        node.append(sampleShortcuts(doc, { ...item, quick: item.quick ?? ['reload', 'help', 'share', 'recall'] }, t));
        return node;
    }
    if (panel === 'dispatch') {
        node.append(sampleDispatch(doc, item, t, scenario !== 'scheduled', direct));
        return node;
    }
    const keys = ordered(item);
    if (panel === 'log' && item.replyAbove) keys.reverse();
    if (panel === 'assigned') {
        node.classList.add('mw-units');
        assignedGrid(node, item);
        if (sim && !item.group) {
            node.append(unitSummary(doc, t, 1, 2, item.assignedHidden?.includes('crew') ? undefined : 6));
            if (scenario === 'scheduled') node.append(unitWarning(doc, t));
        }
        node.append(search(t('native.unitSearch'), 'mw-unit-filter'));
    }

    function field(key: string): HTMLElement[] {
        if (panel === 'info' && key === 'patients') return [];
        if (panel === 'situation') return sampleSituation(doc, key, t);
        if (panel === 'help' || panel === 'requirements') return sampleCatalog(doc, item, key, t);
        if (panel === 'aao') return [sampleRules(doc, key, item, t, direct)];
        if (panel === 'vehicles' && key !== 'distance') return [sampleVehicles(doc, key, item, count, t)];
        if (panel === 'assigned') return sampleAssigned(doc, key, item, t, sim);
        if (panel === 'selection') return [sampleSelection(doc, key, item, t)];
        if (panel === 'missing' && key === 'requirements') {
            if (scenario === 'scheduled' && (item.view === 'compact' || item.view === 'table')) {
                const names = text(key, 1).split(' · ').map(need => need.split(' × ')[1] ?? need);
                return [plannedTable(doc, t, names.map((label, index) => index
                    ? { label, total: 3, scene: 0, timely: 1, late: 1 }
                    : { label, total: 1, scene: 1, timely: 0 }))];
            }
            if (direct && !sim && !item.view) return [element('div', 'mwe-sample-line', text(key, 1))];
            const comparison = element('div', 'mw-comparison');
            for (const need of text(key, 1).split(' · ')) {
                const [amount, name] = need.split(' × ');
                comparison.append(missingRow(doc, t, {
                    label: name ?? need, countText: amount, amount: Number(amount), pending: sim && Number(amount) > 1 ? 1 : 0,
                }));
            }
            if (!sim || item.view !== 'compact') return [comparison];
            const details = button(t('people.details'), 'mw-original-notice');
            details.setAttribute('aria-expanded', 'false');
            return [comparison, details];
        }
        if (sim && panel === 'info' && ['credits', 'category', 'source'].includes(key)) {
            return [catalogGroup(doc, [t('editor.label' + titleCase(key)) + ' · ' + text(key, 1)], false)];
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
        if (panel === 'care') return sampleCare(doc, item, key, t, count);
        const people = samplePeople(doc, panel, key, item, t, count);
        if (people) return people;
        if (panel === 'actions') return [sampleActions(doc, item, t, scenario, sim)];
        if (panel === 'log') return [sampleLog(doc, key, t, sim && !item.hidden?.includes('reply'))];
        const rows = key === 'list' ? count : 1;
        return Array.from({ length: rows }, (_, i) => {
            const line = element('div', 'mwe-sample-line');
            if (item.view === 'table' || item.view === 'compare') line.append(element('b', '', t('editor.label' + titleCase(key))));
            line.append(text(key, i + 1));
            return line;
        });
    }

    // The filter toolbar is independent of the game's category tabs.
    if (panel === 'vehicles' || panel === 'aao') {
        const tools = field('tools')[0];
        if (tools.childElementCount) node.append(tools);
        if (panel === 'aao') node.style.setProperty('--mw-columns', String(item.aaoColumns ?? 4));
    }
    for (const key of keys) {
        if (panel === 'aao' && key === 'filters') continue;
        if (item.hidden?.includes(key)) continue;
        if (panel === 'info' && key === 'overlay' && scenario !== 'alliance') continue;
        if (panel === 'info' && key === 'patients' && !incidentCounts[scenario].patients) continue;
        const folded = item.collapsed?.includes(key);
        const individual = folded && ['info', 'situation', 'missing', 'help', 'requirements', 'care'].includes(panel);
        const parent = individual ? doc.createElement('details') : folded ? more : node;
        if (individual) {
            parent.append(element('summary', '', t('editor.label' + titleCase(key))));
            node.append(parent);
        }
        const content = field(key);
        if (panel === 'assigned') {
            parent.append(...content);
            continue;
        }
        const direct = (panel === 'aao' || panel === 'vehicles') && key === 'filters' || panel === 'selection';
        const part = direct ? content[0] : element('div');
        part.dataset.field = key;
        if (panel === 'info' && ['address', 'creator', 'created', 'origin', 'sharing', 'overlay'].includes(key)) {
            part.dataset.mwLabel = t('editor.label' + titleCase(key));
        }
        if (key === 'sharing' && scenario === 'alliance') part.setAttribute('data-shared', '');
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
