import { editionOf } from '../../core/storage.ts';
import { languageOf } from '../../core/words.ts';
import { readSimModel } from '../sim/model.ts';
import { simVehicleTypes } from '../sim/needs.ts';
import { chanceNames, creditFactor, loadMissionTypes, missionTypeKey, reuseMissionTypes } from '../sim/types.ts';
import { ordered, titleCase } from './editor-fields.ts';
import { sessionChoice } from './session-choice.ts';
import type { Item, Text } from './types.ts';

const opened = new WeakSet<Document>();
const translated = new Set(['fire_stations', 'police_stations', 'rescue_stations', 'water_needed', 'foam_needed',
    'average_min_fire_personnel', 'average_min_police_personnel', 'fire', 'police', 'rescue']);
const catalogPanel = '.mw-stage[data-sim-mode] .mw-live:is([data-panel=help],[data-panel=requirements])';
const comparison = '.mw-catalog-group .mw-compare';

export const catalogStyle = `
.mw-catalog { margin-block:4px; }
.mw-catalog table { width:100%; table-layout:fixed; min-width:17em; font-variant-numeric:tabular-nums; }
.mw-catalog table.mw-compare { min-width:35em; }
.mw-catalog :is(td,th) { text-align:right; padding:2px 3px; }
.mw-catalog :is(td,th):first-child { width:40%; text-align:left; }
.mw-catalog th { border-bottom:1px solid var(--lssr-line); }
${catalogPanel} { min-width:0; overflow-wrap:anywhere; }
.mw-catalog.mw-catalog-group { margin:5px 0 8px; min-width:0; font-size:12.5px; line-height:1.35; overflow-wrap:anywhere; }
.mw-catalog-group :is(table,table.mw-compare) { min-width:0; border-collapse:collapse; }
.mw-catalog-group :is(td,th) { vertical-align:top; padding:3px 2px; border-bottom:1px solid var(--lssr-line); }
.mw-catalog-group th { font-weight:600; hyphens:auto; }
.mw-catalog-group :is(td,th):first-child { width:auto; }
.mw-catalog-group th:not(:first-child) { width:22%; }
${comparison} th:not(:first-child) { font-size:11px; padding-inline:1px; }
${comparison} th:nth-child(2) { width:15%; }
${comparison} th:nth-child(3) { width:13%; }
${comparison} th:nth-child(4) { width:13%; }
${comparison} th:nth-child(5) { width:15%; }
${comparison} th:nth-child(6) { width:18%; }
.mw-panel[data-panel=help]:has(${comparison}) { container-type:inline-size; }
@container (max-width:340px) {
    ${comparison}, ${comparison} :is(thead,tbody) { display:block; }
    ${comparison} tr { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.2fr); }
    ${comparison} th:nth-child(n) { width:auto; }
    ${comparison} :is(td,th):first-child { grid-column:1 / -1; }
    ${comparison} td:first-child { border-bottom:0; padding-bottom:0; }
}
.mw-catalog-group a { color:var(--lssr-link); }
.mw-catalog-heading { display:block; font-weight:600; padding-block-end:3px; border-bottom:1px solid var(--lssr-line); }
.mw-catalog-list { list-style:none; margin:0; padding:0; }
.mw-catalog-list > li { padding:3px 0; border-bottom:1px solid var(--lssr-line); }
.mw-catalog-list.mw-catalog-quantities { display:grid; grid-template-columns:minmax(6ch,max-content) minmax(0,1fr); }
.mw-catalog-quantities > li { display:grid; grid-template-columns:subgrid; grid-column:1 / -1; column-gap:6px; }
.mw-catalog-quantities > li > :first-child { text-align:right; font-variant-numeric:tabular-nums; }
.mw-catalog-summary { display:flex; justify-content:space-between; gap:6px; }
.mw-catalog-summary > :last-child { flex:none; font-variant-numeric:tabular-nums; }
${catalogPanel} .lssr-type-details dl { grid-template-columns:fit-content(45%) minmax(0,1fr); }
`;

interface Quantity {
    name: string;
    count: string;
    chance?: number;
    coverage?: string[];
}

export function catalogGroup(doc: Document, content: (Node | string)[], grouped = true): HTMLDivElement {
    const node = Object.assign(doc.createElement('div'), { className: 'mw-catalog' });
    node.classList.toggle('mw-catalog-group', grouped);
    node.append(...content);
    return node;
}

export function catalogList(doc: Document, heading: string, values: (Node | string)[]): HTMLElement[] {
    const title = Object.assign(doc.createElement('strong'), { className: 'mw-catalog-heading', textContent: heading });
    const list = Object.assign(doc.createElement('ul'), { className: 'mw-catalog-list' });
    list.setAttribute('role', 'list');
    list.setAttribute('aria-label', heading);
    for (const value of values) {
        const row = doc.createElement('li');
        row.append(value);
        list.append(row);
    }
    return [title, list];
}

export function catalogSummary(doc: Document, heading: string, value: string): HTMLElement {
    const row = Object.assign(doc.createElement('div'), { className: 'mw-catalog-summary' });
    row.append(Object.assign(doc.createElement('strong'), { textContent: heading }),
        Object.assign(doc.createElement('span'), { textContent: value }));
    return row;
}

export function catalogQuantities(doc: Document, item: Item, field: string, t: Text, values: Quantity[], grouped = true): (HTMLElement | string)[] {
    const heading = t('editor.label' + titleCase(field));
    const response = item.panel === 'help' && field !== 'supplies';
    if (item.view !== 'table' && item.view !== 'compare') {
        const description = ({ name, chance }: Quantity) => name + (chance ? ' (' + chance + ' %)' : '');
        if (!grouped) return [heading + ' · ' + values.map(value => value.count + ' × ' + description(value)).join(' · ')];
        const [title, list] = catalogList(doc, heading, values.map(value => {
            const row = doc.createDocumentFragment();
            row.append(Object.assign(doc.createElement('span'), { textContent: value.count + ' × ' }),
                Object.assign(doc.createElement('span'), { textContent: description(value) }));
            return row;
        }));
        list.classList.add('mw-catalog-quantities');
        return [title, list];
    }
    const compare = item.view === 'compare' && response;
    const table = doc.createElement('table');
    if (compare) table.className = 'mw-compare';
    const columns = ['needed', ...(response ? ['chance'] : []), ...(compare ? ['scene', 'driving', 'pending'] : [])];
    const header = table.createTHead().insertRow();
    for (const name of [heading, ...columns.map(col => t('option.' + col))]) {
        header.append(Object.assign(doc.createElement('th'), { scope: 'col', textContent: name }));
    }
    const rows = table.createTBody();
    for (const { name, count, chance, coverage } of values) {
        const cells = [name, count];
        if (response) cells.push(chance ? chance + ' %' : '–');
        if (compare) cells.push(...(coverage ?? ['?', '?', '?']));
        const row = rows.insertRow();
        for (const value of cells) row.insertCell().textContent = value;
    }
    return [table];
}

// One explicit request per document, shared with the existing skin disclosure.
export function mountCatalog(doc: Document, entries: { body: HTMLElement; item: Item }[], t: Text) {
    const info = doc.getElementById('mission_general_info');
    if (!info || !entries.length) return () => {};
    const key = () => missionTypeKey({ typeId: info.dataset.missionType ?? '', overlays: info.dataset.additiveOverlays ?? '',
        overlayIndex: info.dataset.overlayIndex ?? '' });
    const hostname = doc.location.hostname;
    const names = chanceNames(hostname);
    // Short labels in the game's catalog can differ from its live requirement text.
    const responseLabels: Record<string, Record<string, string>> = {
        'www.leitstellenspiel.de': { firetrucks: 'Löschfahrzeuge', police_cars: 'Funkstreifenwagen' },
        'www.meldkamerspel.com': { firetrucks: 'Tankautospuiten' },
        'www.missionchief.com': { firetrucks: 'Firetrucks' },
        'www.missionchief.co.uk': { firetrucks: 'Fire engines' },
    };
    const aliases = responseLabels[editionOf(hostname)] ?? {};
    const label = (id: string) => translated.has(id) ? t('option.' + id)
        : Object.hasOwn(names, id) ? names[id] : id.replaceAll('_', ' ');
    const heading = (field: string) => t('editor.label' + titleCase(field));
    let active = true;
    const buttons: HTMLButtonElement[] = [];
    const elements: HTMLElement[] = [];
    function reset() {
        for (const element of elements.splice(0)) element.remove();
        for (const { body } of entries) {
            const empty = body.querySelector<HTMLElement>('.mw-empty');
            if (empty) empty.hidden = !!body.querySelector('[data-field]:not(.mw-suppressed)')
                || body.matches(catalogPanel) && !!body.querySelector('.mw-catalog-load:not([hidden])');
        }
    }
    async function draw() {
        const requested = key();
        for (const button of buttons) button.hidden = !requested || opened.has(doc);
        reset();
        if (!requested || !opened.has(doc)) return;
        const types = await loadMissionTypes({ hostname });
        if (!active || requested !== key()) return;
        const type = types?.[requested];
        if (!type) return;
        reset();
        const model = readSimModel(doc);
        const { normalize, typesByLabel } = simVehicleTypes(hostname);
        for (const { item, body } of entries) {
            const order = ordered(item);
            const compact = item.view !== 'table' && item.view !== 'compare';
            const compare = item.panel === 'help' && item.view === 'compare';
            const grouped = item.panel !== 'info' && body.matches(catalogPanel);
            function add(field: string, ...content: (Node | string)[]) {
                if (!content.length || item.hidden?.includes(field)) return;
                const current = body.querySelector<HTMLElement>('[data-field="' + field + '"]');
                const node = catalogGroup(doc, content, grouped);
                if (current) {
                    if (item.panel === 'requirements') return;
                    current.append(node);
                    elements.push(node);
                    return;
                }
                node.dataset.field = field;
                let wrapper: HTMLElement = node;
                if (item.collapsed?.includes(field)) {
                    wrapper = doc.createElement('details');
                    wrapper.append(Object.assign(doc.createElement('summary'), { textContent: heading(field) }), node);
                    if (body === help && wrapper instanceof HTMLDetailsElement) rememberField(wrapper, field);
                }
                const next = [...body.children].find(el => {
                    const id = el.matches('[data-field]') ? el : el.querySelector('[data-field]');
                    return order.indexOf(id?.getAttribute('data-field') ?? '') > order.indexOf(field);
                });
                body.insertBefore(wrapper, next ?? body.querySelector('.mw-empty'));
                elements.push(wrapper);
                const empty = body.querySelector<HTMLElement>('.mw-empty');
                if (empty) empty.hidden = true;
            }
            const quantities = (field: string, values: [string, number][]) => {
                if (!values.length || item.hidden?.includes(field)) return;
                const rows = values.map(([id, count]): Quantity => {
                    const name = label(id);
                    const chance = item.panel === 'help' && field !== 'supplies' ? type.chances?.[id] : undefined;
                    const row = { name, count: String(count), chance };
                    if (!compare || field !== 'vehicles') return row;
                    const alias = Object.hasOwn(aliases, id) ? aliases[id] : name;
                    const ids = typesByLabel.get(normalize(alias)) ?? typesByLabel.get(normalize(name));
                    const coverage = (driving: boolean) => {
                        const units = model.assigned.filter(unit => unit.driving === driving);
                        const source = doc.getElementById(driving ? 'mission_vehicle_driving' : 'mission_vehicle_at_mission');
                        if (!ids || !source || units.some(unit => !/^\d+$/u.test(unit.typeId))
                            || source.querySelectorAll('tbody tr').length !== units.length) return null;
                        return units.filter(unit => ids.includes(Number(unit.typeId))).length;
                    };
                    const scene = coverage(false);
                    const driving = coverage(true);
                    const confirmed = !doc.querySelector('#missing_text:is([hidden],.hidden)')
                        ? model.needs.find(need => need.kind === 'vehicles'
                            && [normalize(name), normalize(alias)].includes(normalize(need.label))) : undefined;
                    const pending = confirmed?.amount ?? (chance || scene === null || driving === null ? '?' : Math.max(0, count - scene - driving));
                    return { ...row, coverage: [String(scene ?? '?'), String(driving ?? '?'), String(pending)] };
                });
                add(field, ...catalogQuantities(doc, item, field, t, rows, grouped));
            };
            function summary(field: string, value: string) {
                add(field, grouped ? catalogSummary(doc, heading(field), value) : heading(field) + ' · ' + value);
            }
            if (item.panel === 'info') {
                if (typeof type.credits === 'number') add('credits', heading('credits') + ' · ' + type.credits.toLocaleString(languageOf(doc) || 'en') + ' ' + creditFactor(doc));
                if (type.categories?.length) add('category', heading('category') + ' · ' + type.categories.map(label).join(', '));
                if (type.source) add('source', heading('source') + ' · ' + type.source);
            } else if (item.panel === 'requirements') {
                const conditions = Object.entries(type.conditions ?? {});
                quantities('stations', conditions.filter(([id]) => /_stations$/u.test(id)));
                quantities('vehicles', conditions.filter(([id]) => /_vehicles$/u.test(id)));
                quantities('expansions', conditions.filter(([id]) => /_(expansions|extensions)$/u.test(id)));
                // Some editions provide flat, untyped capabilities. Do not invent a
                // station, extension or vehicle classification from the name.
                const unclassified = conditions.filter(([id]) => !/_(stations|vehicles|expansions|extensions)$/u.test(id));
                if (unclassified.length) quantities('conditions', unclassified);
            } else {
                const needs = Object.entries(type.response ?? {});
                const supplies = new Set(['water_needed', 'foam_needed']);
                quantities('vehicles', needs.filter(([id]) => !supplies.has(id)));
                quantities('personnel', Object.entries(type.personnel ?? {}));
                quantities('supplies', needs.filter(([id]) => supplies.has(id)));
                if (type.patients) summary('patients', type.patientsMin + '–' + type.patients);
                if (type.prisoners) summary('prisoners', type.prisoners.join('–'));
                for (const field of ['expansions', 'followups'] as const) {
                    const links: Node[] = [];
                    for (const id of type[field] ?? []) {
                        const name = types?.[id]?.name;
                        if (!name || !Number.isSafeInteger(id)) continue;
                        const link = Object.assign(doc.createElement('a'), { href: '/einsaetze/' + id, textContent: name });
                        links.push(link);
                    }
                    if (!links.length) continue;
                    if (grouped) add(field, ...catalogList(doc, heading(field), links));
                    else add(field, heading(field), ...links.flatMap(link => [compact ? ' · ' : doc.createElement('br'), link]));
                }
            }
        }
    }
    const load = () => { opened.add(doc); void draw(); };
    const help = entries.find(({ item, body }) => item.panel === 'help' && body.matches(catalogPanel))?.body;
    function rememberField(section: HTMLDetailsElement, field: string) {
        const choice = sessionChoice(doc, 'help-' + field);
        section.open = choice.get() === 'open';
        section.ontoggle = () => choice.set(section.open ? 'open' : 'closed');
    }
    for (const section of help?.querySelectorAll<HTMLDetailsElement>(':scope > details') ?? []) {
        const field = section.querySelector<HTMLElement>(':scope > [data-field]')?.dataset.field;
        if (field) rememberField(section, field);
    }
    const disclosure = doc.querySelector<HTMLDetailsElement>('.lssr-type-details');
    const preference = disclosure && help?.contains(disclosure) && !disclosure.closest('.mw-suppressed')
        ? sessionChoice(doc, 'type-details') : null;
    const before = disclosure?.open;
    if (disclosure && preference) {
        const saved = preference.get();
        if (saved === 'open' && reuseMissionTypes(hostname)) disclosure.open = true;
        if (saved === 'closed') disclosure.open = false;
    }
    const toggle = () => {
        if (disclosure?.isConnected) preference?.set(disclosure.open ? 'open' : 'closed');
        if (disclosure?.open) load();
    };
    disclosure?.addEventListener('toggle', toggle);
    for (const { body, item } of entries) {
        if (item.panel === 'info' || (item.panel === 'help' && disclosure && body.contains(disclosure) && !item.hidden?.includes('vehicles'))) continue;
        const button = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-xs mw-catalog-load', textContent: t('option.catalog') });
        button.addEventListener('click', load);
        body.append(button);
        buttons.push(button);
    }
    const observer = new MutationObserver(records => {
        if (records.every(record => record.target instanceof Element && record.target.closest('td[id^=vehicle_drive_]'))) return;
        void draw();
    });
    observer.observe(info, { attributes: true, attributeFilter: ['data-mission-type', 'data-additive-overlays', 'data-overlay-index'] });
    for (const id of ['mission_vehicle_driving', 'mission_vehicle_at_mission', 'missing_text']) {
        const source = doc.getElementById(id);
        if (source) observer.observe(source, { childList: true, subtree: true, attributes: true,
            attributeFilter: id === 'missing_text' ? ['hidden', 'style', 'class'] : ['vehicle_type_id'] });
    }
    void draw();
    return () => {
        active = false;
        disclosure?.removeEventListener('toggle', toggle);
        if (disclosure && preference && before !== undefined) disclosure.open = before;
        observer.disconnect();
    };
}
