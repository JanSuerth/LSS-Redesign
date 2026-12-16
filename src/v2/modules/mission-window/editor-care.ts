import { featureOn } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { previewElements } from './editor-dom.ts';
import { careCell, careCount, careHeading, careListFields, careSummaryFields } from './people.ts';
import type { Item, Text } from './types.ts';

export function sampleCare(doc: Document, item: Item, key: string, t: Text, count: number): HTMLElement[] {
    const table = item.view === 'table';
    const custom = table || item.view === 'compact';
    const { element, button } = previewElements(doc);
    const label = (field: string) => t('people.' + field);
    const visible = (fields: string[]) => [...new Set([...(item.peopleColumns ?? []), ...fields])].filter(field =>
        fields.includes(field) && !item.peopleHidden?.includes(field) && !item.peopleCollapsed?.includes(field));
    const [care] = t('editor.sampleCare', { n: count }).split(' · ');
    const vehicles = t('editor.sampleVehicles').split(' · ');
    const needs = [
        { name: care, required: count, scene: undefined, driving: undefined, missing: undefined },
        ...vehicles.map((text, index) => {
            const [required, name] = text.split(' × ');
            return { name: name ?? text, required: Number(required) || 1, scene: index === 0 ? 1 : 0, driving: 0, missing: 1 };
        }),
    ];
    if (key === 'summary') {
        const values: Record<string, number> = { affected: count, responders: 2, total: count + 2 };
        const original = element('div', 'alert alert-danger');
        original.append(element('div', '', label('affected') + ' ' + count + ' · ' + label('responders') + ' ' + values.responders));
        for (const need of needs) original.append(element('div', '', need.name + ': ' + need.required));
        if (!custom) return [original];
        const counts = element('div', 'mwp-counts');
        for (const field of visible(careSummaryFields)) counts.append(careCount(doc, label(field), values[field]));
        const details = element('details', 'mwp-care-original');
        details.append(element('summary', '', label('details')), original);
        return [counts, details];
    }
    if (key !== 'list') return [];
    const controls = element('div', 'mwp-line');
    const listFields = careListFields(table);
    if (custom && item.peopleCollapsed?.some(field =>
        [...careSummaryFields, ...listFields].includes(field) && !item.peopleHidden?.includes(field))) {
        const details = button(label('details'));
        details.setAttribute('aria-expanded', 'false');
        controls.append(details);
    }
    const enabled = featureOn(storeFor(doc.location.hostname), 'vehicleSuggestion');
    const suggestions = (scope: 'all' | 'single') => enabled && (!item.peopleSuggestions || item.peopleSuggestions.includes(scope));
    if (suggestions('all')) controls.append(button(label('suggestAll'), 'btn btn-xs btn-default mwp-suggest'));
    const columns = visible(listFields);
    if (!columns.length || (!custom && !suggestions('single'))) return [controls];
    const rows = element('table', 'mwp-care');
    rows.dataset.mwOpen = String(needs.filter(need => need.missing).length);
    rows.setAttribute('aria-label', t('panel.care'));
    careHeading(rows, suggestions('single') ? [...columns, 'suggest'] : columns, t);
    const body = rows.createTBody();
    for (const { name, required, scene, driving, missing } of needs) {
        if (!custom && !missing) continue;
        const row = body.insertRow();
        const values: Record<string, string | number | undefined> = { need: name, required, scene, driving, missing, fulfilled: scene };
        for (const field of columns) careCell(row, field, values[field], required, name);
        if (suggestions('single')) {
            const action = row.insertCell();
            action.dataset.careField = 'suggest';
            if (missing) {
                const control = button(label('suggest'), 'btn btn-xs btn-default mwp-suggest');
                control.setAttribute('aria-label', label('suggest') + ' · ' + name);
                action.append(control);
            }
        }
    }
    return [rows, controls];
}
