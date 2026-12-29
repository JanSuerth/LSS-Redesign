import { availableColumns, orderedKeys } from './options.ts';
import { languageOf } from '../../core/words.ts';
import { stationCaption } from './sim-fleet.ts';
import { decorateCrew, unitHeading } from './assigned-grid.ts';
import { featureOn } from '../../core/modules.ts';
import { storeFor } from '../../core/storage.ts';
import { markSuggestion, selectionTable, suggestionGap } from './suggestion-view.ts';
import { previewElements, previewNode } from './editor-dom.ts';
import { ordered, titleCase } from './editor-fields.ts';
import type { Item, Text } from './types.ts';

let responderDescription = 0;

export function sampleDispatch(doc: Document, item: Item, t: Text, selected: boolean, direct: boolean) {
    const { element, button } = previewElements(doc);
    const bar = previewNode(element('div'), 'container_navbar_alarm');
    bar.inert = true;
    bar.toggleAttribute('data-mw-ready', selected && !direct);
    if (item.simMode) bar.append(element('span', '', t('panel.selection') + ' 2'));
    const shareLink = previewNode(element('a', '', t('editor.labelAlliance')), 'mission_alliance_share_btn');
    if (!direct) bar.append(shareLink);
    const store = storeFor(doc.location.hostname);
    for (const key of ordered(item)) {
        if (item.hidden?.includes(key)) continue;
        if (direct && key === 'firstResponder' && !featureOn(store, 'firstResponder')) continue;
        if (direct && key === 'suggest' && !featureOn(store, 'vehicleSuggestion')) continue;
        const caption = t('editor.label' + titleCase(key));
        const control = button(caption);
        control.dataset.field = key;
        if (key === 'next' && !item.buttonStyle) control.textContent = '→';
        const style = item.buttonStyle === 'mixed' ? item.styles?.[key] ?? 'both' : item.buttonStyle;
        if (style && style !== 'text') control.dataset.mwIcon = key;
        if (style === 'icons') control.dataset.mwShort = '';
        if (key === 'suggest' || key === 'clear') control.dataset.mwAction = key;
        if (key === 'dispatch') previewNode(control, 'alert_btn');
        if (key === 'next' || key === 'alliance') control.classList.add(key === 'next' ? 'alert_next' : 'alert_next_alliance');
        if (key !== 'firstResponder') {
            bar.append(control);
            continue;
        }
        const responder = element('span', 'lssr-first-responder');
        const share = control.cloneNode(true) as HTMLButtonElement;
        share.dataset.mwIcon = 'firstResponder';
        share.dataset.mwShort = '↗FR';
        // This synthetic label has a unique ID and only describes the preview control.
        const description = element('span', '', t('option.share'));
        description.hidden = true;
        description.id = 'mwe-fr-share-' + ++responderDescription;
        share.setAttribute('aria-describedby', description.id);
        if (style !== 'icons') control.dataset.mwShort = 'FR';
        if (item.frMode !== 'share') responder.append(control);
        if (item.frMode === 'split') responder.append(button('▾', 'btn btn-default btn-sm mw-fr-toggle'));
        if (!item.frMode || item.frMode === 'separate' || item.frMode === 'share') responder.append(share, description);
        bar.append(responder);
    }
    if (item.simMode) bar.append(previewNode(button(t('settings.close')), 'lightbox_close_inside'));
    return bar;
}

export function sampleRules(doc: Document, key: string, item: Item, t: Text, direct: boolean) {
    const { element, button, search } = previewElements(doc);
    const enabled = (name: string) => !item.disabledOptions?.includes(name);
    if (key === 'tools') {
        const filters = element('div', 'mw-filters');
        filters.inert = true;
        if (item.simMode && enabled('match')) {
            for (const [mode, count] of [['match', '3'], ['all', '6']]) {
                const label = element('label');
                const radio = Object.assign(element('input'), { type: 'radio', checked: mode === 'match' });
                radio.dataset.filter = mode;
                label.append(radio, t('option.' + mode), element('small', '', count));
                filters.append(label);
            }
        }
        if (!item.simMode && enabled('match')) filters.append(sampleCheckbox(doc, t, 'match'));
        if (enabled('search')) filters.append(search(t(item.simMode ? 'option.filterRules' : 'option.search')));
        if (!item.simMode && item.view === 'compact') filters.append(button(t(item.aaoExpanded ? 'option.less' : 'option.expand')));
        if (enabled('collapse')) {
            const fold = button(item.simMode ? '⌃' : '−');
            fold.setAttribute('aria-label', t('option.collapse'));
            fold.setAttribute('aria-expanded', 'true');
            filters.append(fold);
        }
        return filters;
    }
    const group = previewNode(element('div'), 'mission-aao-group');
    const strip = previewNode(element('div'), 'mission_aao_no_category');
    strip.inert = true;
    const names = t(direct ? 'editor.sampleUnits' : 'editor.sampleAAO').split(' · ');
    for (const name of names) {
        const rule = button(name, 'aao_btn btn btn-default btn-sm');
        if (enabled('indicators')) {
            const available = element('span', 'label label-success');
            available.append(element('span', 'glyphicon', '✓'));
            rule.prepend(available, ' ');
        }
        if (direct && (!item.view || item.view === 'native')) {
            if (strip.childElementCount === 0 || strip.lastElementChild!.childElementCount === 2) {
                strip.append(element('div', 'aao-tab active'));
            }
            strip.lastElementChild!.append(rule, ' ');
        } else strip.append(rule);
    }
    group.append(strip);
    return group;
}

function sampleCheckbox(doc: Document, t: Text, key: string) {
    const label = doc.createElement('label');
    label.append(Object.assign(doc.createElement('input'), { type: 'checkbox' }), ' ' + t('option.' + key));
    return label;
}

export function sampleVehicles(doc: Document, key: string, item: Item, count: number, t: Text) {
    const { element, button, search } = previewElements(doc);
    const enabled = (name: string) => !item.disabledOptions?.includes(name);
    if (key === 'tools') {
        const filters = element('div', item.simMode ? 'mw-free' : 'mw-filters');
        filters.inert = true;
        if (item.simMode) {
            const all = button(t('option.all'), '');
            all.setAttribute('aria-pressed', 'true');
            filters.append(t('option.available'), all);
            if (enabled('matching')) filters.append(button(t('option.vehicleMatch'), ''));
            if (enabled('search')) filters.append(search(t('option.findUnit')));
            if (['matching', 'selected', 'available', 'travel', 'organisation'].some(enabled) || item.collapsed?.includes('distance')) {
                filters.append(button(t('option.moreFilters'), ''));
            }
        } else {
            if (enabled('search')) filters.append(search(t('option.search')));
            for (const option of ['available', 'selected', 'matching']) {
                if (enabled(option)) filters.append(sampleCheckbox(doc, t, option));
            }
            if (enabled('travel')) {
                for (const option of ['travel', 'distance']) {
                    filters.append(Object.assign(element('input'), { type: 'number', placeholder: t('option.' + option) }));
                }
            }
            if (enabled('organisation')) {
                const service = element('select');
                service.append(element('option', '', t('option.organisation')));
                filters.append(service);
            }
        }
        return filters;
    }
    if (key === 'filters') {
        const categories = previewNode(element('ul'), 'tabs');
        categories.inert = true;
        for (const name of [t('option.all'), t('option.organisation'), t('option.station')]) {
            const tab = element('li', categories.children.length ? '' : 'active');
            tab.append(element('a', '', name));
            categories.append(tab);
        }
        return categories;
    }
    const form = previewNode(element('div'), 'mission-form');
    const table = previewNode(element('table'), 'vehicle_show_table_preview');
    const columns = orderedKeys(availableColumns, item.columns)
        .filter(col => col === 'check' || !item.hiddenColumns?.includes(col));
    const head = table.createTHead().insertRow();
    head.className = 'mw-columns';
    for (const col of columns) {
        const cell = element('th');
        cell.append(element('span', ['status', 'check'].includes(col) ? 'mw-header-text' : '', t('option.' + col)));
        cell.scope = 'col';
        cell.dataset.mwColumn = col;
        head.append(cell);
    }
    const body = table.createTBody();
    for (let i = 1; i <= count; i++) {
        const row = body.insertRow();
        row.className = 'mw-columns';
        row.style.setProperty('--mw-fms', '42px');
        const station = t('editor.sampleSource');
        if (item.simMode && i === 1) {
            row.dataset.mwStation = stationCaption(station, 1.2, new Intl.NumberFormat(languageOf(doc) || 'en').format);
            row.dataset.mwFit = '';
        }
        for (const col of columns) {
            const cell = row.insertCell();
            cell.dataset.mwColumn = col;
            switch (col) {
                case 'status': cell.append(element('span', 'building_list_fms building_list_fms_2', '2')); break;
                case 'vehicle': cell.append(element('span', 'mission_vehicle_label', t('editor.sampleVehicle', { n: i }))); break;
                case 'station': cell.append(element('span', 'mission_building_label', station)); break;
                case 'time':
                    cell.textContent = i + ':20';
                    cell.dataset.mwTime = cell.textContent;
                    break;
                case 'check': cell.append(Object.assign(element('input', 'vehicle_checkbox'), { type: 'checkbox', inert: true })); break;
            }
        }
    }
    form.append(table);
    return form;
}

export function sampleAssigned(doc: Document, key: string, item: Item, t: Text, sim: boolean) {
    const { element } = previewElements(doc);
    const heading = element('div', 'mw-unit-heading');
    unitHeading(heading, t('editor.label' + titleCase(key)), '1');
    heading.dataset.field = key;
    heading.toggleAttribute('data-active', key === 'requests');
    const source = element('div', 'mw-unit-source');
    const table = element('table');
    const row = table.createTBody().insertRow();
    row.dataset.mwaGroup = key;
    row.style.setProperty('--mw-fms', '42px');
    const status = key === 'requests' ? '5' : key === 'scene' ? '4' : '3';
    const values: Record<string, string> = {
        status, vehicle: t('editor.sampleVehicle', { n: status }), station: t('editor.sampleSource'),
        eta: key === 'driving' ? '3:21' : '', crew: '2', owner: t('editor.sampleCreator'), actions: '',
    };
    const widths: Record<string, string> = { status: '42px', vehicle: '2fr', station: '1.4fr', eta: '66px', crew: '32px', owner: '1fr', actions: 'auto' };
    const columns = [...new Set([...(item.assignedColumns ?? []), ...Object.keys(values)])]
        .filter(col => col in values && !item.assignedHidden?.includes(col));
    if (!columns.length) columns.push('vehicle');
    row.style.setProperty('--mwa-track', columns.map(col => widths[col]).join(' '));
    if (key !== 'requests') {
        const headers = row.cloneNode() as HTMLTableRowElement;
        headers.className = 'tablesorter-headerRow';
        table.createTHead().append(headers);
        for (const col of columns) {
            const label = t('editor.label' + titleCase(col));
            const cell = element('th', '', col === 'crew' ? '●' : label);
            if (['status', 'actions'].includes(col) || (col === 'eta' && key === 'scene')) cell.textContent = '';
            cell.setAttribute('aria-label', label);
            cell.scope = 'col';
            cell.dataset.mwaColumn = col;
            headers.append(cell);
        }
    }
    for (const col of columns) {
        const cell = row.insertCell();
        cell.dataset.mwaColumn = col;
        if (col === 'status') cell.append(element('span', 'building_list_fms building_list_fms_' + status, status));
        else cell.textContent = values[col];
        if (sim && col === 'crew') decorateCrew(cell, t, 2, 3);
        if (col === 'eta' && values.eta) cell.dataset.mwTime = values.eta;
    }
    source.append(table);
    return [heading, source];
}

export function sampleSelection(doc: Document, key: string, item: Item, t: Text) {
    const { element, button } = previewElements(doc);
    if (key === 'summary') {
        if (!item.simMode) return element('span', '', t('native.selected', { count: 2 }));
        const summary = element('span', '', t('option.reserved') + ' ');
        summary.append(element('b', '', '2'));
        return summary;
    }
    if (key === 'response') {
        const response = element('span', 'mw-response');
        const toggle = button(t('response.toggle'), '');
        toggle.setAttribute('aria-pressed', 'true');
        response.append(toggle);
        return response;
    }
    const list = element('div', 'mw-selection');
    const suggest = item.simMode && featureOn(storeFor(doc.location.hostname), 'vehicleSuggestion');
    const [ladder, engine] = t('editor.sampleRequirements').split(' · ').map(need => need.split(' × ')[1] ?? need);
    if (item.estimate !== false) list.append(element('small', '',
        t('native.after', { needs: t('editor.sampleRequirements') })));
    const parent = item.groupByType ? element('details') : list;
    if (parent instanceof HTMLDetailsElement) {
        parent.open = true;
        parent.append(element('summary', '', engine + ' (2)'));
        list.append(parent);
    }
    const table = item.view === 'table' ? selectionTable(doc, t) : undefined;
    if (table) parent.append(table.table);
    for (let i = 1; i <= 2; i++) {
        const name = t('editor.sampleVehicle', { n: i });
        const remove = button(item.simMode ? '⊖' : '×');
        remove.setAttribute('aria-label', t('native.remove', { name }));
        if (table) {
            const row = table.add(name, t('editor.sampleSource'), i + ':20', remove);
            if (suggest && i === 2) markSuggestion(row, engine, t);
            continue;
        }
        const row = element('span');
        row.append(element('b', '', name));
        if (item.simMode) row.append(element('span', '', t('editor.sampleSource')), element('small', '', i + ':20'));
        if (suggest && i === 2) markSuggestion(row, engine, t);
        row.append(remove);
        parent.append(row);
    }
    if (suggest) {
        const gap = suggestionGap(doc, t, ladder, 1, 0, true);
        gap.inert = true;
        list.append(gap);
    }
    return list;
}
