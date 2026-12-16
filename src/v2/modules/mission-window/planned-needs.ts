import { editionOf } from '../../core/storage.ts';
import { secondsOf, textLines, textOf } from '../sim/model.ts';
import { readCount, simVehicleTypes } from '../sim/needs.ts';
import { duration } from './native-view.ts';
import type { Text } from './types.ts';

interface Requirement { label: string; total: number }
interface Coverage extends Requirement { scene?: number; timely?: number; late?: number }
type Types = ReturnType<typeof simVehicleTypes>;

export const plannedStyle = `
.mw-planned-needs { padding-block:5px; font-size:12px; }
.mw-planned-needs table { width:100%; table-layout:auto; border-collapse:collapse; font-variant-numeric:tabular-nums; }
.mw-planned-needs caption { text-align:start; color:var(--lssr-text); font-weight:600; padding:3px 0 6px; }
.mw-planned-needs :is(td,th) { text-align:end; padding:5px 2px; vertical-align:baseline; border-bottom:1px solid var(--lssr-line); }
.mw-planned-needs tr > :first-child { width:100%; text-align:start; overflow-wrap:anywhere; }
.mw-planned-needs thead th { color:var(--lssr-muted); font:600 11px/1.3 var(--lssr-font); vertical-align:bottom; }
.mw-planned-needs :is(td, th:not(:first-child)) { white-space:nowrap; padding-inline-start:6px; }
.mw-planned-needs tbody th { font-weight:500; }
.mw-planned-needs td:last-child { font-weight:700; }
.mw-planned-needs [data-coverage=open] td:last-child { color:var(--lssr-error); }
.mw-planned-needs [data-coverage=pending] td:last-child, .mw-planned-needs small { color:var(--lssr-warning-text); }
.mw-planned-needs small { display:block; font-size:11px; }
.mw-planned-needs [data-coverage=met] td:last-child, .mw-needs-met { color:var(--lssr-success); }
.mw-needs-met { padding-block:6px; font-weight:600; }
.mw-planned-needs p { color:var(--lssr-muted); font-size:11px; margin:5px 0 0; }
`;

function requirements(lines: ChildNode[], types: Types) {
    const result: Requirement[] = [];
    // Read before the help panel moves the original text and line breaks.
    for (const fact of textLines(lines)) {
        const label = fact.label.replace(/^(?:benötigt(?:e[rsnm]?)?|benodigde?|required|vereiste?)\s+/iu, '');
        if (!label || /^(?:personal|personeel|personnel|staff|wasser|water|schaummittel|foam|schuim)$/iu.test(label)) continue;
        if (label === fact.label && !types.typesByLabel.has(types.normalize(label))) continue;
        const total = readCount(fact.value.split(/\s/u)[0]);
        if (Number.isSafeInteger(total) && total > 0) result.push({ label, total });
    }
    return result;
}

function coverage(needs: Requirement[], tables: Element[], types: Types, start: number): Coverage[] {
    // Alliance tables can end with a single spanning link, without a vehicle or status.
    const vehicleRow = (row: HTMLTableRowElement) => row.cells.length !== 1 || row.cells[0].colSpan === 1
        || !!row.querySelector('[vehicle_type_id],.building_list_fms,a[href^="/vehicles/"]');
    const units = tables.flatMap(table => [...table.querySelectorAll<HTMLTableRowElement>('tbody > tr')].filter(vehicleRow).map(row => {
        const id = row.querySelector('[vehicle_type_id]')?.getAttribute('vehicle_type_id') ?? '';
        const type = textOf(row.querySelector('small:not(.visible-xs)')).replace(/^\((.*)\)$/u, '$1');
        const status = row.querySelector('.building_list_fms');
        const driving = status?.classList.contains('building_list_fms_3') ||
            (table.id === 'mission_vehicle_driving' && !status?.classList.contains('building_list_fms_4'));
        const time = textOf(row.querySelector('td[id^=vehicle_drive_],td[data-mwa-column=eta]'));
        const eta = driving ? duration(time) : undefined;
        return { id: /^\d+$/u.test(id) ? Number(id) : undefined, type: types.normalize(type), driving, eta };
    }));
    return needs.map(need => {
        const label = types.normalize(need.label);
        const ids = types.typesByLabel.get(label);
        const matches = units.filter(unit => ids && unit.id !== undefined ? ids.includes(unit.id) : unit.type === label);
        if (!tables.some(table => table.id) || (!ids && !matches.length)) return need;
        const unknown = (driving: boolean) => units.some(unit => unit.driving === driving && unit.id === undefined && unit.type !== label);
        const scene = !tables.some(table => table.id === 'mission_vehicle_at_mission') || unknown(false) ? undefined : matches.filter(unit => !unit.driving).length;
        const route = matches.filter(unit => unit.driving);
        // The game omits the entire driving table when nobody is en route.
        const timely = unknown(true) || route.some(unit => unit.eta === undefined)
            ? undefined : route.filter(unit => unit.eta! <= start).length;
        const late = route.filter(unit => unit.eta !== undefined && unit.eta > start).length;
        return { ...need, scene, timely, late };
    });
}

export function plannedTable(doc: Document, t: Text, rows: Coverage[]) {
    const block = doc.createElement('div');
    block.className = 'mw-planned-needs';
    const table = doc.createElement('table');
    table.createCaption().textContent = t('native.plannedNeeds');
    const header = table.createTHead().insertRow();
    for (const key of ['option.requirements', 'option.needed', 'option.scene', 'native.timely', 'option.pending']) {
        header.append(Object.assign(doc.createElement('th'), { scope: 'col', textContent: t(key) }));
    }
    const body = table.createTBody();
    const delays: string[] = [];
    for (const { label, total, scene, timely, late } of rows) {
        const met = scene !== undefined && scene >= total;
        const left = met ? 0 : scene === undefined || timely === undefined ? undefined : Math.max(0, total - scene - timely);
        const row = body.insertRow();
        row.dataset.coverage = met ? 'met' : left === undefined ? 'unknown' : left ? 'open' : 'pending';
        const name = Object.assign(doc.createElement('th'), { scope: 'row', textContent: label });
        if (late) delays.push(late + ' × ' + label);
        row.append(name);
        for (const value of [total, scene, timely, left]) row.insertCell().textContent = String(value ?? '?');
    }
    block.append(table);
    if (delays.length) block.append(Object.assign(doc.createElement('small'), {
        textContent: t('native.afterStart') + ' · ' + delays.join(' · '),
    }));
    block.append(Object.assign(doc.createElement('p'), { textContent: t('native.plannedHint') }));
    if (rows.every(row => row.scene !== undefined && row.scene >= row.total)) block.append(metMessage(doc, t));
    return block;
}

export function metMessage(doc: Document, t: Text) {
    return Object.assign(doc.createElement('div'), { className: 'mw-needs-met', textContent: '✓ ' + t('native.allMet') });
}

/** Watch the native clocks. Only replace the display when a deadline or count actually changes. */
export function plannedNeeds(doc: Document, start: HTMLElement, lines: ChildNode[], update: (rows: Coverage[]) => void) {
    const types = simVehicleTypes(doc.location.hostname);
    // These labels describe planned coverage only. Keep the selection planner unchanged.
    if (editionOf(doc.location.hostname) === 'www.leitstellenspiel.de') {
        types.typesByLabel.set(types.normalize('Polizeimotorräder'), [95]);
        types.typesByLabel.set(types.normalize('MEK-Fahrzeuge'), [81, 82]);
    }
    const needs = requirements(lines, types);
    if (!needs.length) return () => {};
    let last = '';
    let frame = 0;
    const tables: Element[] = [];
    const schedule = () => {
        if (!frame) frame = requestAnimationFrame(() => {
            frame = 0;
            const seconds = secondsOf(textOf(start));
            const rows = start.isConnected && !start.hidden && start.style.display !== 'none' && seconds && seconds > 0
                ? coverage(needs, tables, types, seconds) : [];
            const key = JSON.stringify(rows);
            if (last !== key) {
                last = key;
                update(rows);
            }
        });
    };
    const observer = new MutationObserver(schedule);
    const slots = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
            node.nodeType === 1 && (node as Element).matches('#mission_vehicle_at_mission,#mission_vehicle_driving,[id^=mission_countdown_start_in]')))) bind();
    });
    function bind() {
        observer.disconnect();
        slots.disconnect();
        start = doc.getElementById(start.id) ?? start;
        if (start.parentElement) slots.observe(start.parentElement, { childList: true });
        observer.observe(start, { childList: true, characterData: true, subtree: true, attributeFilter: ['hidden', 'style'] });
        tables.splice(0, tables.length, ...doc.querySelectorAll('#mission_vehicle_at_mission,#mission_vehicle_driving,.mw-unit-source .mw-transfer'));
        for (const table of tables) {
            observer.observe(table, { childList: true, characterData: true, subtree: true, attributeFilter: ['vehicle_type_id', 'class'] });
            if (table.parentElement) slots.observe(table.parentElement, { childList: true });
        }
        // An initially empty group may gain its first table after the layout has mounted.
        for (const host of doc.querySelectorAll('#col_left,.mw-unit-source')) slots.observe(host, { childList: true });
        schedule();
    }
    // The layout moves the game's tables into their panels during this render.
    let active = true;
    queueMicrotask(() => { if (active) bind(); });
    return () => {
        active = false;
        observer.disconnect();
        slots.disconnect();
        cancelAnimationFrame(frame);
    };
}
