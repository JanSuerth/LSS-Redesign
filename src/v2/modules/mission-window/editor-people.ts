import { arrangePrisoners } from './people.ts';
import { suggestionScopes } from './people-suggestions.ts';
import { previewElements, previewNode } from './editor-dom.ts';
import type { Item, Text } from './types.ts';

const treatments = ['needs', 'stopped', 'running'] as const;
const patientFields = ['name', 'status', 'progress', 'needs', 'details', 'transport'];
const prisonerFields = ['name', 'details', 'transport'];

export function samplePeople(doc: Document, panel: string, key: string, item: Item, t: Text, count: number): HTMLElement[] | undefined {
    if (panel !== 'patients' && panel !== 'prisoners') return;
    const patients = panel === 'patients';
    const { element, button, search } = previewElements(doc);
    const label = (field: string) => t('people.' + field);
    if (key === 'summary') {
        const form = previewNode(element('div'), patients ? 'patient_button_form' : 'prisoner_button_form');
        form.append(element('strong', '', t('editor.sampleCount', { n: count })));
        const toggle = button(t('editor.labelList'));
        form.append(patients ? previewNode(toggle, 'toggle_button') : toggle);
        return [form];
    }
    if (key !== 'list') return;

    const table = item.view === 'table';
    const custom = table || item.view === 'compact';
    const keys = patients ? patientFields : prisonerFields;
    const columns = [...new Set([...(item.peopleColumns ?? []), ...keys])].filter(field =>
        keys.includes(field) && !item.peopleHidden?.includes(field) && !item.peopleCollapsed?.includes(field));
    const list = previewNode(element('div'), patients ? 'patient_full_view' : 'prisoner_full_view');
    const groups = patients && (item.patientGroup === 'group' ||
        (item.patientGroup !== 'single' && count >= (item.groupThreshold ?? 31)));
    list.toggleAttribute('data-mwp-grouped', groups);
    const heading = element('div', 'mwp-heading');
    const tracks = 'repeat(' + Math.max(1, columns.length) + ', minmax(' + (patients ? 84 : 74) + 'px, 1fr))';
    list.style.setProperty('--mwp-count', String(Math.max(1, columns.length)));
    if (table) {
        list.style.setProperty('--mwp-tracks', tracks);
        heading.style.setProperty('--mwp-tracks', tracks);
        heading.append(...columns.map(field => element('span', '', label(field))));
    }
    const allowed = suggestionScopes(doc, item);
    function suggestion(scope: 'all' | 'group' | 'single') {
        const control = button(label(scope === 'all' ? 'suggestAll' : 'suggest'), 'btn btn-xs btn-default mwp-suggest');
        control.dataset.scope = scope;
        return control;
    }
    const numbers = [0, 0, 0];
    const sampleNeed = t('editor.sampleVehicles').split(' · ')[0];
    for (let i = 1; i <= count; i++) {
        const row = element('div', patients ? 'mission_patient' : 'mission_prisoner');
        const index = (i - 1) % treatments.length;
        const state = treatments[index];
        numbers[index]++;
        if (patients) {
            row.dataset.mwpRow = '';
            row.dataset.mwpState = state;
            row.toggleAttribute('data-mwp-out', groups);
        }
        const name = t(patients ? 'editor.samplePatients' : 'editor.samplePrisoners', { n: i }).split(' · ')[0];
        const fields: Record<string, HTMLElement> = {
            name: element('span', patients ? '' : 'prisoner_name', name),
            details: element('small', patients ? 'patient_detail' : 'prisoner_detail', t('editor.sampleVehicle', { n: i })),
            transport: patients ? element('small', '', label('transport')) : button(label('transport')),
        };
        if (patients) {
            const progress = 20 + i * 7 % 80;
            const wrapper = element('span');
            wrapper.dataset.mwpCompletion = '';
            wrapper.toggleAttribute('data-mwp-percent', item.patientProgress === 'percent');
            const bar = element('span', 'patient_progress progress');
            const fill = element('span', 'progress-bar');
            fill.style.width = (100 - progress) + '%';
            bar.append(fill);
            wrapper.append(bar);
            if (item.patientProgress !== 'bar') wrapper.append(element('span', 'mwp-percent', progress + '%'));
            fields.progress = wrapper;
            fields.status = element('span', 'label', label(state));
            if (state === 'needs') fields.needs = element('div', 'alert alert-danger', sampleNeed);
        }
        const arrange = patients ? custom : arrangePrisoners(item);
        for (const [position, field] of (arrange ? columns : keys).entries()) {
            const value = fields[field];
            if (!value) continue;
            if (arrange) {
                value.dataset.mwpField = field;
                value.style.setProperty('--mwp-index', String(position + 1));
            }
            row.append(value);
        }
        if (patients && state === 'needs' && allowed('single')) {
            const commands = element('div', 'mwp-commands label');
            commands.append(suggestion('single'));
            row.append(commands);
        }
        list.append(row);
    }

    const folded = custom && item.peopleCollapsed?.some(field => keys.includes(field) && !item.peopleHidden?.includes(field));
    if (!patients) {
        const elements = table && columns.length ? [heading, list] : [list];
        if (folded) {
            const tools = element('div', 'mwp-line');
            const details = button(label('details'));
            details.setAttribute('aria-expanded', 'false');
            tools.append(details);
            elements.unshift(tools);
        }
        return elements;
    }
    const controls = element('div', 'mwp-controls');
    const toolbar = element('div', 'mwp-line');
    if (item.patientSearch === 'toggle') {
        const toggle = button('⌕');
        toggle.setAttribute('aria-label', label('search'));
        toggle.setAttribute('aria-expanded', 'false');
        toolbar.append(toggle);
    } else if (item.patientSearch !== 'hidden') toolbar.append(search(label('search'), 'form-control input-sm'));
    for (const mode of ['single', 'group']) {
        const choice = button(label(mode));
        choice.setAttribute('aria-pressed', String(mode === (groups ? 'group' : 'single')));
        toolbar.append(choice);
    }
    if (numbers[0] && allowed('all')) toolbar.append(suggestion('all'));
    if (folded) {
        const details = button(label('details'));
        details.setAttribute('aria-expanded', 'false');
        toolbar.append(details);
    }
    controls.append(toolbar);
    if (item.patientSummary === 'always' ||
        (item.patientSummary !== 'never' && count >= (item.summaryThreshold ?? 31))) {
        const counts = element('div', 'mwp-line');
        const distribution = element('div', 'mwp-distribution');
        treatments.forEach((state, index) => {
            counts.append(button(label(state) + ' ' + numbers[index]));
            const bar = element('i');
            bar.dataset.mwpState = state;
            bar.style.width = (numbers[index] * 100 / count) + '%';
            distribution.append(bar);
        });
        counts.append(button(label('total') + ' ' + count), distribution);
        controls.append(counts);
    }
    if (table && !groups && columns.length) controls.append(heading);
    if (groups) treatments.forEach((state, index) => {
        if (!numbers[index]) return;
        const group = element('div', 'mwp-group mwp-line');
        group.dataset.mwpState = state;
        const toggle = button('▸ ' + numbers[index] + ' × ' + label(state) + (state === 'needs' ? ' · ' + sampleNeed : ''));
        toggle.setAttribute('aria-expanded', 'false');
        group.append(toggle);
        if (state === 'needs' && allowed('group')) group.append(suggestion('group'));
        list.append(group);
    });
    return [controls, list];
}
