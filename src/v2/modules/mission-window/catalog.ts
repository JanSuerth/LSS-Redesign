import { editionOf } from '../../core/storage.ts';
import { readSimModel } from '../sim/model.ts';
import { simVehicleTypes } from '../sim/needs.ts';
import { chanceNames, creditFactor, loadMissionTypes, missionTypeKey } from '../sim/types.ts';
import { ordered, titleCase } from './editor-samples.ts';
import type { Item, Text } from './types.ts';

const opened = new WeakSet<Document>();
const translated = new Set(['fire_stations', 'police_stations', 'rescue_stations', 'water_needed', 'foam_needed',
    'average_min_fire_personnel', 'average_min_police_personnel', 'fire', 'police', 'rescue']);

export const catalogStyle = `
.mw-catalog { margin-block:4px; }
.mw-catalog table { width:100%; table-layout:fixed; min-width:17em; font-variant-numeric:tabular-nums; }
.mw-catalog table.mw-compare { min-width:35em; }
.mw-catalog :is(td,th) { text-align:right; padding:2px 3px; }
.mw-catalog :is(td,th):first-child { width:40%; text-align:left; }
.mw-catalog th { border-bottom:1px solid var(--lssr-line); }
`;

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
            if (empty) empty.hidden = !!body.querySelector('[data-field]:not(.mw-suppressed)');
        }
    }
    async function draw() {
        const requested = key();
        reset();
        for (const button of buttons) button.hidden = !requested || opened.has(doc);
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
            function add(field: string, ...content: (Node | string)[]) {
                if (!content.length || item.hidden?.includes(field)) return;
                const current = body.querySelector<HTMLElement>('[data-field="' + field + '"]');
                const node = Object.assign(doc.createElement('div'), { className: 'mw-catalog' });
                node.append(...content);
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
            function quantities(field: string, values: [string, number][]) {
                if (!values.length) return;
                const response = item.panel === 'help' && field !== 'supplies';
                const table = doc.createElement('table');
                const columns = [heading(field)];
                for (const col of ['needed', ...(response ? ['chance'] : []), ...(compare && response ? ['scene', 'driving', 'pending'] : [])]) {
                    columns.push(t('option.' + col));
                }
                const header = table.createTHead().insertRow();
                for (const name of columns) header.append(Object.assign(doc.createElement('th'), { scope: 'col', textContent: name }));
                const rows = table.createTBody();
                const text: string[] = [];
                for (const [id, count] of values) {
                    const name = label(id);
                    const chance = response ? type?.chances?.[id] : undefined;
                    text.push(count + ' × ' + name + (chance ? ' (' + chance + ' %)' : ''));
                    if (compact) continue;
                    const cells = [name, String(count)];
                    if (response) cells.push(chance ? chance + ' %' : '–');
                    if (compare && response) {
                        table.className = 'mw-compare';
                        const alias = Object.hasOwn(aliases, id) ? aliases[id] : name;
                        const ids = field === 'vehicles' ? typesByLabel.get(normalize(alias)) ?? typesByLabel.get(normalize(name)) : undefined;
                        const coverage = (driving: boolean) => {
                            const units = model.assigned.filter(unit => unit.driving === driving);
                            const source = doc.getElementById(driving ? 'mission_vehicle_driving' : 'mission_vehicle_at_mission');
                            if (!ids || !source || units.some(unit => !/^\d+$/u.test(unit.typeId))
                                || source.querySelectorAll('tbody tr').length !== units.length) return null;
                            return units.filter(unit => ids.includes(Number(unit.typeId))).length;
                        };
                        const scene = coverage(false);
                        const driving = coverage(true);
                        const confirmed = field === 'vehicles' && !doc.querySelector('#missing_text:is([hidden],.hidden)')
                            ? model.needs.find(need => need.kind === 'vehicles'
                                && [normalize(name), normalize(alias)].includes(normalize(need.label))) : undefined;
                        const pending = confirmed?.amount ?? (chance || scene === null || driving === null ? '?' : Math.max(0, count - scene - driving));
                        cells.push(String(scene ?? '?'), String(driving ?? '?'), String(pending));
                    }
                    const row = rows.insertRow();
                    for (const value of cells) row.insertCell().textContent = value;
                }
                add(field, compact ? heading(field) + ' · ' + text.join(' · ') : table);
            }
            if (item.panel === 'info') {
                if (typeof type.credits === 'number') add('credits', heading('credits') + ' · ' + type.credits.toLocaleString(doc.documentElement.lang || 'en') + ' ' + creditFactor(doc));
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
                if (type.patients) add('patients', heading('patients') + ' · ' + type.patientsMin + '–' + type.patients);
                if (type.prisoners) add('prisoners', heading('prisoners') + ' · ' + type.prisoners.join('–'));
                for (const field of ['expansions', 'followups'] as const) {
                    const links: Node[] = [];
                    for (const id of type[field] ?? []) {
                        const name = types?.[id]?.name;
                        if (!name || !Number.isSafeInteger(id)) continue;
                        const link = Object.assign(doc.createElement('a'), { href: '/einsaetze/' + id, textContent: name });
                        links.push(compact ? doc.createTextNode(' · ') : doc.createElement('br'), link);
                    }
                    if (links.length) add(field, heading(field), ...links);
                }
            }
        }
    }
    const load = () => { opened.add(doc); void draw(); };
    const disclosure = doc.querySelector<HTMLDetailsElement>('.lssr-type-details');
    const toggle = () => { if (disclosure?.open) load(); };
    disclosure?.addEventListener('toggle', toggle);
    for (const { body, item } of entries) {
        if (item.panel === 'info' || (item.panel === 'help' && disclosure && body.contains(disclosure) && !item.hidden?.includes('vehicles'))) continue;
        const button = Object.assign(doc.createElement('button'), { type: 'button', className: 'btn btn-default btn-xs', textContent: t('option.catalog') });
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
        observer.disconnect();
    };
}
