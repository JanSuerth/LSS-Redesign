import { readSimModel, textOf } from '../sim/model.ts';
import { readCount, simVehicleTypes } from '../sim/needs.ts';
import { patients } from './people-patients.ts';
import { peopleStyle } from './people-style.ts';
import { suggestions, type Need } from './people-suggestions.ts';
import type { Item, Text } from './types.ts';

function fields(doc: Document, item: Item, t: Text, host: HTMLElement, refresh: () => void) {
    let expanded = false;
    if (item.peopleCollapsed?.length && (item.view === 'compact' || item.view === 'table')) {
        const button = Object.assign(doc.createElement('button'), { type: 'button', textContent: t('people.details') });
        button.setAttribute('aria-expanded', 'false');
        button.onclick = () => {
            expanded = !expanded;
            button.setAttribute('aria-expanded', String(expanded));
            refresh();
        };
        host.append(button);
    }
    return (keys: string[]) => [...new Set([...(item.peopleColumns ?? []), ...keys])].filter(key =>
        keys.includes(key) && !item.peopleHidden?.includes(key) && (expanded || !item.peopleCollapsed?.includes(key)));
}

export const careSummaryFields = ['affected', 'responders', 'total'];

export function careListFields(table: boolean) {
    return table ? ['need', 'required', 'scene', 'driving', 'missing'] : ['need', 'fulfilled'];
}

export function careCount(doc: Document, label: string, value: number) {
    const fact = doc.createElement('span');
    fact.append(label + ' ', Object.assign(doc.createElement('span'), { className: 'mwp-care-value', textContent: String(value) }));
    return fact;
}

export function careHeading(table: HTMLTableElement, columns: string[], t: Text) {
    const header = table.createTHead().insertRow();
    for (const column of columns) {
        const cell = table.ownerDocument.createElement('th');
        cell.scope = 'col';
        cell.dataset.careField = column;
        cell.textContent = t('people.' + column);
        header.append(cell);
    }
    return header;
}

export function careCell(row: HTMLTableRowElement, key: string, value: string | number | undefined, required: number, label: string) {
    const cell = row.insertCell();
    cell.dataset.careField = key;
    cell.textContent = String(value ?? '–');
    if (key === 'fulfilled') {
        cell.append(' / ' + required);
        if (typeof value === 'number') {
            const bar = row.ownerDocument.createElement('progress');
            bar.max = required;
            bar.value = value;
            bar.setAttribute('aria-label', label);
            cell.append(bar);
        }
    }
    return cell;
}

function care(doc: Document, body: HTMLElement, alert: HTMLElement, item: Item, t: Text) {
    const labels = (key: string) => t('people.' + key);
    const counts = doc.createElement('div');
    counts.className = 'mwp-counts';
    const rows = doc.createElement('table');
    rows.className = 'mwp-care';
    rows.setAttribute('aria-label', t('panel.care'));
    const controls = doc.createElement('div');
    controls.className = 'mwp-line';
    const result = doc.createElement('span');
    result.setAttribute('aria-live', 'polite');
    const suggest = suggestions(doc, item, t, result);
    const table = item.view === 'table';
    const custom = item.view === 'compact' || table;
    const { typesByLabel, normalize } = simVehicleTypes(doc.location.hostname);
    const extra = doc.createElement('div');
    const summary = alert.closest<HTMLElement>('[data-field=summary]')!;
    const container = item.collapsed?.includes('list') ? doc.createElement('details') : doc.createElement('div');
    if (container instanceof HTMLDetailsElement) {
        container.append(Object.assign(doc.createElement('summary'), { textContent: t('editor.labelList') }));
    }
    extra.dataset.field = 'list';
    container.append(extra);
    if (item.hidden?.includes('list')) container.classList.add('mw-suppressed');
    const summaryRoot = summary.closest('details') ?? summary;
    if (item.order?.[0] === 'list') summaryRoot.before(container);
    else summaryRoot.after(container);
    summary.prepend(counts);
    // Let players inspect the original wording, including any edition-specific information.
    const original = doc.createElement('details');
    original.className = 'mwp-care-original';
    original.append(Object.assign(doc.createElement('summary'), { textContent: labels('details') }));
    const visible = fields(doc, item, t, controls, refresh);
    const pending: Need[] = [];
    const all = suggest('all', () => pending);
    if (all) controls.append(all);
    controls.append(result);
    extra.append(rows, controls);
    const listener = new MutationObserver(changes => {
        if (changes.every(change => change.target instanceof Element && (change.target.closest('td[id^=vehicle_drive_]') ||
            (change.attributeName === 'class' && change.target.closest('table') && !change.target.matches('.building_list_fms'))))) return;
        if (!frame) frame = requestAnimationFrame(refresh);
    });
    function refresh() {
        cancelAnimationFrame(frame);
        frame = 0;
        listener.disconnect();
        const missing = doc.getElementById('missing_text');
        const sceneTable = doc.getElementById('mission_vehicle_at_mission');
        const drivingTable = doc.getElementById('mission_vehicle_driving');
        const transfers = [...doc.querySelectorAll<HTMLTableElement>('.mw-unit-source .mw-transfer')];
        for (const host of doc.querySelectorAll('.mw-unit-source')) listener.observe(host, { childList: true });
        for (const source of [alert, missing, sceneTable, drivingTable, ...transfers]) {
            if (!source) continue;
            const notice = source === alert || source === missing;
            listener.observe(source, { childList: true, subtree: true, characterData: notice,
                attributes: true, attributeFilter: notice ? ['hidden', 'style', 'class'] : ['vehicle_type_id', 'class'] });
        }
        const nativeContent = alert.querySelector('button, a, input, select, textarea, progress, .progress, [role=button], [tabindex], summary');
        const shown = alert.isConnected && !alert.hidden && alert.style.display !== 'none' && !!(textOf(alert) || nativeContent);
        container.hidden = !shown;
        counts.hidden = !shown;
        const empty = body.querySelector<HTMLElement>('.mw-empty');
        if (empty) empty.hidden = shown && !item.hidden?.includes('summary');
        if (!shown) {
            delete rows.dataset.mwOpen;
            return;
        }
        // The following lines contain staffing requirements, not people counts.
        const first = textOf(alert.querySelector('.col-md-11 > div') ?? alert).split(/\.(?!\d)|[:：]/u)[0];
        const numbers = [...first.matchAll(/\d+(?:[.,]\d{3})*/gu)].map(match => readCount(match[0]));
        counts.replaceChildren();
        if (custom && numbers.length) {
            for (const key of visible(careSummaryFields)) {
                if (key === 'affected') counts.append(careCount(doc, labels(key), numbers[0]));
                else if (numbers.length === 2) counts.append(careCount(doc, labels(key), key === 'total' ? numbers[0] + numbers[1] : numbers[1]));
            }
        }
        // Only explicit vehicle types or matching captions count, never an unknown type coerced to zero.
        const model = readSimModel(doc);
        rows.replaceChildren();
        pending.length = 0;
        const columns = visible(careListFields(table));
        const header = careHeading(rows, columns, t);
        const sim = !!body.closest('.mw-stage[data-sim-mode]');
        const hasTypeId = (unit: typeof model.assigned[number]) => /^\d+$/u.test(unit.typeId);
        // A catalog match is only countable when the corresponding native table exposes its vehicle types.
        const sceneKnown = !!sceneTable && model.assigned.every(unit => unit.driving || hasTypeId(unit));
        const drivingKnown = !!drivingTable && model.assigned.every(unit => !unit.driving || hasTypeId(unit));
        const list = rows.createTBody();
        let showActions = false;
        for (const { label, amount } of model.care.needs) {
            if (!label || !Number.isSafeInteger(amount) || amount <= 0) continue;
            const key = normalize(label);
            const types = typesByLabel.get(key);
            const matches = model.assigned.filter(unit => types
                ? hasTypeId(unit) && types.includes(Number(unit.typeId))
                : !!unit.type && normalize(unit.type) === key);
            const present = matches.filter(unit => !unit.driving).length;
            const driving = matches.length - present;
            const needed = missing && !missing.hidden && model.missingShown
                ? model.needs.find(need => normalize(need.label) === key)?.amount : undefined;
            const known = types || matches.length > 0;
            const scene = (sim ? (types ? sceneKnown : present > 0) : known) ? present : undefined;
            const enRoute = (sim ? (types ? drivingKnown : driving > 0) : known) ? driving : undefined;
            const have = scene ?? (!sim && needed != null ? Math.max(0, amount - needed) : undefined);
            const left = needed ?? (scene != null && enRoute != null ? Math.max(0, amount - scene - enRoute) : undefined);
            const request = left ? { label, amount: left } : null;
            if (request) pending.push(request);
            const action = request && suggest('single', () => [request]);
            if ((!custom && !action) || !columns.length) continue;
            const row = list.insertRow();
            const values: Record<string, string | number | undefined> = {
                need: label, required: amount, scene, driving: enRoute,
                missing: left, fulfilled: have,
            };
            for (const key of columns) careCell(row, key, values[key], amount, label);
            const actions = row.insertCell();
            actions.dataset.careField = 'suggest';
            if (action) {
                action.setAttribute('aria-label', labels('suggest') + ' · ' + label);
                actions.append(action);
                showActions = true;
            }
        }
        const open = String(pending.length);
        if (rows.dataset.mwOpen !== open) rows.dataset.mwOpen = open;
        if (showActions) {
            const cell = Object.assign(doc.createElement('th'), { scope: 'col', textContent: labels('suggest') });
            cell.dataset.careField = 'suggest';
            header.append(cell);
        }
        else for (const row of list.rows) row.deleteCell(-1);
        rows.hidden = !list.rows.length;
        const fold = custom && numbers.length && model.care.needs.length && !nativeContent;
        if (fold && alert.parentElement !== original) {
            alert.before(original);
            original.append(alert);
        } else if (!fold && alert.parentElement === original) original.replaceWith(alert);
        if (all) all.hidden = !pending.length;
        container.hidden = rows.hidden && !controls.querySelector('button:not([hidden])');
        if (empty && !container.hidden && !item.hidden?.includes('list')) empty.hidden = true;
    }
    // The panel is built off-document, before the other tables and the missing notice are mounted.
    let frame = requestAnimationFrame(refresh);
    return () => {
        listener.disconnect();
        cancelAnimationFrame(frame);
        if (original.parentNode) original.replaceWith(...original.querySelectorAll(':scope > .alert'));
        container.remove();
        counts.remove();
    };
}

export function arrangePrisoners(item: Item) {
    return item.view === 'table' || (item.view === 'compact' &&
        !!(item.peopleColumns?.length || item.peopleHidden?.length || item.peopleCollapsed?.length));
}

function prisoners(doc: Document, body: HTMLElement, list: HTMLElement, item: Item, t: Text) {
    const tools = doc.createElement('div');
    tools.className = 'mwp-line';
    const count = doc.createElement('strong');
    const empty = body.querySelector<HTMLElement>('.mw-empty');
    const heading = doc.createElement('div');
    heading.className = 'mwp-heading';
    tools.append(count);
    list.before(tools, heading);
    const visible = fields(doc, item, t, tools, refresh);
    const observer = new MutationObserver(refresh);
    function refresh() {
        observer.disconnect();
        const cases = list.querySelectorAll<HTMLElement>('.mission_prisoner');
        count.hidden = !cases.length || !!body.querySelector('#prisoner_button_form') || item.view !== 'compact';
        count.textContent = t('panel.prisoners') + ' · ' + cases.length;
        tools.hidden = count.hidden && !tools.querySelector('button');
        if (empty && !item.hidden?.includes('list')) {
            empty.hidden = !!(cases.length || textOf(list) || body.querySelector('#prisoner_button_form') || list.querySelector('button, input, a'));
        }
        // Keep unknown markup intact. Only label fields the native prisoner card actually exposes.
        const cells = new Map<HTMLElement, string>();
        if (arrangePrisoners(item)) for (const card of cases) {
            for (const node of [...card.childNodes]) {
                if (node.nodeType === Node.TEXT_NODE && textOf(node)) {
                    const wrapper = doc.createElement('span');
                    wrapper.dataset.mwpWrap = '';
                    node.before(wrapper);
                    wrapper.append(node);
                    cells.set(wrapper, 'name');
                } else if (node instanceof HTMLElement) {
                    if (node.matches('[data-mwp-wrap],.prisoner_name')) cells.set(node, 'name');
                    else if (node.matches('button,a,input,.prisoner_transport')) cells.set(node, 'transport');
                    else if (node.matches('small,.prisoner_detail')) cells.set(node, 'details');
                }
            }
        }
        const keys = visible(['name', 'details', 'transport'].filter(key => [...cells.values()].includes(key)));
        heading.hidden = item.view !== 'table' || !keys.length;
        heading.replaceChildren(...keys.map(key => Object.assign(doc.createElement('span'), { textContent: t('people.' + key) })));
        body.style.setProperty('--mwp-tracks', 'repeat(' + Math.max(1, keys.length) + ', minmax(74px, 1fr))');
        for (const [node, key] of cells) {
            node.dataset.mwpField = key;
            node.toggleAttribute('data-mwp-concealed', !keys.includes(key));
            node.style.setProperty('--mwp-index', String(keys.indexOf(key) + 1));
        }
        observer.observe(list, { childList: true, subtree: true, characterData: true });
    }
    refresh();
    return () => {
        observer.disconnect();
        tools.remove();
        heading.remove();
        for (const node of list.querySelectorAll<HTMLElement>('[data-mwp-field]')) {
            node.removeAttribute('data-mwp-field');
            node.removeAttribute('data-mwp-concealed');
            node.style.removeProperty('--mwp-index');
            if (node.hasAttribute('data-mwp-wrap')) node.replaceWith(...node.childNodes);
        }
    };
}

export function mountPeople(doc: Document, body: HTMLElement, item: Item, t: Text): () => void {
    if (!doc.getElementById('mw-people-style')) {
        doc.head.append(Object.assign(doc.createElement('style'), { id: 'mw-people-style', textContent: peopleStyle }));
    }
    if (item.panel === 'patients') {
        const list = body.querySelector<HTMLElement>('#patient_full_view');
        if (list) return patients(doc, body, list, item, t);
    } else if (item.panel === 'care') {
        const notice = body.querySelector<HTMLElement>('#tooltip-affected_people')?.closest<HTMLElement>('.alert');
        if (notice) return care(doc, body, notice, item, t);
    } else if (item.panel === 'prisoners') {
        const list = body.querySelector<HTMLElement>('#prisoner_full_view, #mission_prisoners');
        if (list) return prisoners(doc, body, list, item, t);
    }
    return () => {};
}
