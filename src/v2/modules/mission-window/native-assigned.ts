import { crewMax } from '../sim/needs.ts';
import { assignedGrid, decorateCrew, unitHeading, unitSummary, unitWarning } from './assigned-grid.ts';
import { textOf } from '../sim/model.ts';
import { titleCase } from './editor-fields.ts';
import { forecast } from './native-view.ts';
import type { Item, Text } from './types.ts';

type Group = NonNullable<Item['group']>;
type Move = (node: HTMLElement, host: HTMLElement) => void;

const groups: Group[] = ['requests', 'scene', 'driving'];
const columns = ['status', 'vehicle', 'station', 'eta', 'crew', 'owner', 'actions'];
const widths: Record<string, string> = {
    status: 'var(--mw-fms,32px)', vehicle: '2fr', station: '1.4fr', eta: 'minmax(66px,1fr)', crew: '32px', owner: '1fr', actions: 'minmax(26px,auto)',
};
const units = '.mw-stage:not([data-sim-mode]) #mw-area .mw-units';
const row = `${units} .mw-unit-source tr[data-mwa-group]`;

export const assignedCss = `
.mw-units { display:flex; flex-direction:column; gap:3px; }
.mw-units .mw-unit-summary, .mw-units .mw-unit-warning {
    order:-3; box-sizing:border-box; padding:6px 10px; font:600 12px/1.35 var(--lssr-font);
    font-variant-numeric:tabular-nums; background:var(--lssr-surface-2); color:var(--lssr-text); }
.mw-units .mw-unit-warning { order:-2; border-inline-start:3px solid var(--lssr-warning);
    background:color-mix(in srgb,var(--lssr-warning) 10%,var(--lssr-surface)); }
.mw-stage:not([data-tone=b]) .mw-units:not(.mwe-data) > .mw-unit-warning { display:none; }
.mw-units .mw-unit-source tr[data-mwa-footer] { display:block; order:var(--mwa-order); flex:none; }
.mw-units .mw-unit-source tr[data-mwa-footer] > td { display:block; }
.mw-units td[data-mwa-max] { white-space:nowrap; padding-inline:2px !important; }
.mw-units td[data-mwa-max]::after { content:'/' attr(data-mwa-max); font-weight:400; }
#mw-area .mw-units tr[data-mwa-group] > td[data-mwa-low] { color:var(--lssr-warning-text); }
.mw-units .mw-unit-filter { order:-1; width:100%; min-width:0; border:1px solid var(--lssr-field);
    background:var(--lssr-surface); color:inherit; font:inherit; min-height:28px; padding:2px 6px; }
.mw-units .mw-unit-heading { text-align:start; min-height:28px; border:0; padding:4px;
    background:var(--lssr-surface-2); color:inherit; cursor:pointer; font:inherit; font-weight:600; }
.mw-units .mw-unit-heading { display:flex; align-items:center; gap:7px; }
.mw-units .mw-unit-heading > span { min-width:0; overflow-wrap:anywhere; }
.mw-units .mw-unit-heading > b {
    padding:1px 6px; min-width:20px; border-radius:var(--lssr-radius); background:var(--lssr-surface-3);
    color:var(--lssr-text); font:700 12px/16px var(--lssr-font); font-variant-numeric:tabular-nums;
    text-align:center; text-transform:none; letter-spacing:normal; }
.mw-units .mw-unit-heading > b:empty { display:none; }
.mw-units .mw-unit-heading[data-field=requests] > b { background:var(--lssr-error); color:var(--lssr-on-error); }
.mw-units .mw-unit-heading::after {
    content:""; flex:none; margin:-3px 4px 0 auto; width:7px; height:7px; border:solid currentColor;
    border-width:0 2px 2px 0; transform:rotate(45deg); }
.mw-units .mw-unit-heading[aria-expanded=false]::after { transform:rotate(-45deg); margin-top:0; }
.mw-units .mw-unit-heading[data-field=requests][data-active] { border-inline-start:4px solid var(--lssr-error); }
.mw-units .mw-unit-source, .mw-units .mw-unit-source > table,
.mw-units .mw-unit-source > table > :is(thead,tbody) { display:contents; }
.mw-units .mw-unit-source > :is(h3,h4,h5), .mw-units [data-mwa-hidden] { display:none !important; }
.mw-units .mw-unit-source tr[data-mwa-group] { display:grid; order:var(--mwa-order); grid-template-columns:var(--mwa-track);
    align-items:center; min-width:0; }
.mw-units .mw-unit-source tr[data-mwa-group] > * { order:var(--mwa-col); min-width:0; overflow-wrap:anywhere; }
.mw-units[data-view=compact] .mw-unit-source tr[data-mwa-group] > * { padding-block:2px; font-size:12px; }
#mw-area .mw-units tbody > tr[data-mwa-group] { background-color:var(--lssr-surface); }
#mw-area .mw-units tbody > tr:is(:nth-child(even),[data-mwa-group=requests]) { background-color:var(--lssr-surface-2); }
body[data-lssr-skin=game] #mw-area .mw-units td a:not(.btn) {
    color:color-mix(in srgb,var(--lssr-link) 65%,var(--lssr-text)); text-decoration:underline; }
.mw-units .mw-transfer:has(> tbody:empty) { display:none; }
.mw-units[data-status=square] .mw-transfer .building_list_fms {
    display:inline-grid; place-items:center; width:var(--lssr-size-control); height:var(--lssr-size-control);
    border-radius:0; margin:0; padding:0; font-weight:700; }
.mw-units .building_list_fms_5 { outline:2px solid var(--lssr-text); outline-offset:-2px; font-weight:700; }
.mw-units :focus-visible { outline:2px solid var(--lssr-text); outline-offset:-2px; }

/* Let the panel hold the controls in place while wider vehicle rows scroll beneath them. */
.mw-stage:not([data-sim-mode]) #mw-area .mw-panel:has(> .mw-units) > .mw-panel-title {
    order:-2; inset-inline-start:0;
}
${units}.mw-panel-body { display:contents; }
${units} .mw-unit-filter, ${units} .mw-unit-heading { position:sticky; inset-inline-start:0; flex:none; }
${units} .mw-unit-filter { inset-inline-start:8px; width:auto; margin:6px 8px; padding-inline:8px; font-size:12px; }
${units} .mw-unit-heading {
    min-height:30px; padding:4px 8px; border-bottom:1px solid var(--lssr-line); background:var(--lssr-surface-2);
    color:var(--mw-muted); font:600 11.5px/1.3 var(--lssr-font); letter-spacing:.04em; text-transform:uppercase;
}
${units} .mw-unit-heading:hover { color:var(--lssr-text); }
${units} .mw-unit-heading[data-field=requests][data-active] { color:var(--lssr-text); border-inline-start-width:3px; }
${row} { min-width:min-content; flex:none; min-height:var(--mw-row); background:var(--lssr-surface); border:0; box-shadow:inset 0 -1px var(--lssr-line); }
${row}:has(> th) { min-height:30px; }
${row}:has(> td):hover { background:var(--mw-row-hover); }
${row}[data-mwa-group=requests]:has(> td) {
    background:color-mix(in srgb,var(--lssr-error) 12%,var(--lssr-surface));
}
${row} > :is(td,th) {
    padding:4px 6px; border:0; background:transparent; color:var(--lssr-text); font-size:12px;
}
${row} > [data-mwa-column=status] { align-self:stretch; align-content:center; }
${row} > :is([data-mwa-column=station],[data-mwa-column=owner]) > a {
    display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
${units}[data-status=square] .mw-unit-source tr[data-mwa-group] > :is([data-mwa-column=station],[data-mwa-column=owner]) > a {
    white-space:normal; overflow:visible; text-overflow:clip;
}
/* The game's minimum width for shortened names can otherwise cover the crew count. */
${row} > [data-mwa-column=station] .short-name { min-width:0; }
${units}[data-status=square] .mw-unit-source tr[data-mwa-group] > [data-mwa-column=station] .short-name {
    white-space:normal; text-wrap:balance;
}
/* A long owner name can enlarge the square FMS 5 badge until it squeezes the name even further. */
${units}[data-view=compact][data-status=square] .mw-unit-source tr[data-mwa-group=requests] > [data-mwa-column=owner] {
    min-width:6em;
}
/* Allow the same room for short column headings as for the values below. */
${units}[data-view=compact][data-status=square] .mw-unit-source tr[data-mwa-group] > th { padding-inline:2px; }
${units}[data-view=compact][data-status=square] .mw-unit-source tr[data-mwa-group] > td:not([data-mwa-column=status]) {
    padding-inline:2px; line-height:1.25;
}
${row} > :is([data-mwa-column=eta],[data-mwa-column=crew]) { font-family:var(--mw-mono); }
${row} > [data-mwa-column=vehicle] small { color:var(--mw-muted); }
`;

interface Placement {
    item: Item;
    host: HTMLElement;
    target?: HTMLTableSectionElement;
    button: HTMLButtonElement;
    filter: HTMLInputElement;
    rank: number;
    open: boolean;
    label: string;
    count: number;
    shown: number;
    query: string;
}

// Keep DOM order for the game's sortable headers, delegated actions and live arrivals.
// A combined panel places rows visually using CSS. In separate panels, a row that
// changes group must move temporarily, with an anchor for returning it on resolution.
export function assignedPanels(doc: Document, t: Text, move: Move) {
    const sim = !!doc.getElementById('mw-area')?.closest('.mw-stage[data-sim-mode]');
    let summary: HTMLElement | undefined;
    const source = {
        scene: doc.querySelector<HTMLTableElement>('#mission_vehicle_at_mission'),
        driving: doc.querySelector<HTMLTableElement>('#mission_vehicle_driving'),
    };
    const shortcuts = [...doc.querySelectorAll<HTMLAnchorElement>('a[href*="backalarm"]')]
        .filter(link => !link.closest('tr, #container_navbar_alarm, #mission-form') && !link.matches('[href^="/vehicles/"]'));
    const placements = new Map<Group, Placement>();
    const originals = new Map<HTMLTableRowElement, { anchor: Comment; group: Group }>();
    const decorated = new Set<HTMLTableRowElement>();
    const cleanups: (() => void)[] = [];
    let prior: Set<string | HTMLTableRowElement> | undefined;
    let shared: Item;
    let frame = 0;

    function schedule() {
        if (!frame) frame = requestAnimationFrame(refresh);
    }
    const observer = new MutationObserver(records => {
        for (const change of records) {
            // Ignore the game's per-second arrival text changes.
            const element = change.target instanceof Element ? change.target : change.target.parentElement;
            if (element?.closest('td[id^="vehicle_drive_"]')) continue;
            if (change.attributeName === 'class' && !element?.matches('.building_list_fms')) continue;
            schedule();
            break;
        }
    });
    let stopForecast: (() => void) | undefined;
    function bind(key: 'driving' | 'scene', table: HTMLTableElement | null) {
        const place = placements.get(key);
        if (!place) return;
        source[key] = table;
        if (key === 'driving') stopForecast?.();
        if (!table) return;
        if (table.parentElement !== place.host) {
            const label = table.previousElementSibling;
            if (label instanceof HTMLElement && label.matches('h3,h4,h5')) move(label, place.host);
            move(table, place.host);
        }
        if (key === 'driving') stopForecast = forecast(doc, table, t, place.item);
    }
    const replacements = new MutationObserver(() => {
        for (const key of ['scene', 'driving'] as const) {
            const id = key === 'scene' ? 'mission_vehicle_at_mission' : 'mission_vehicle_driving';
            const table = doc.querySelector<HTMLTableElement>('#' + id);
            if (source[key] !== table) {
                bind(key, table);
                schedule();
            }
        }
    });
    function listen() {
        for (const node of [source.scene, source.driving, ...[...placements.values()].map(group => group.target)]) {
            if (node) observer.observe(node, { childList: true, subtree: true, characterData: sim,
                attributeFilter: sim ? ['class', 'vehicle_type_id'] : ['class'] });
        }
    }
    const transferred = (row: HTMLTableRowElement) =>
        [...placements.values()].some(place => place.target && row.parentElement === place.target);
    function restoreRow(row: HTMLTableRowElement) {
        const original = originals.get(row);
        if (!original) return;
        if (transferred(row)) original.anchor.replaceWith(row);
        else original.anchor.remove();
        originals.delete(row);
    }
    function columnsFor(row: HTMLTableRowElement, group: Group) {
        const keys = group === 'driving' ? columns : columns.filter(key => key !== 'eta');
        if (row.cells.length !== keys.length || [...row.cells].some(cell => cell.colSpan !== 1)) return;
        if ([...row.cells].every((cell, index) => cell.dataset.mwaColumn === keys[index])) return;
        const order = [...new Set([...(shared.assignedColumns ?? []), ...keys])].filter(key => keys.includes(key));
        const visible = order.filter(key => !shared.assignedHidden?.includes(key));
        if (!visible.length) visible.push('vehicle');
        row.style.setProperty('--mwa-track', visible.map(key => widths[key]).join(' '));
        for (const [i, cell] of [...row.cells].entries()) {
            cell.dataset.mwaColumn = keys[i];
            cell.style.setProperty('--mwa-col', String(visible.indexOf(keys[i])));
            cell.toggleAttribute('data-mwa-hidden', !visible.includes(keys[i]));
            if (cell.matches('th') && !textOf(cell) && !cell.querySelector('img,svg,button,a')) {
                const caption = cell.getAttribute('aria-label') || t('editor.label' + titleCase(keys[i]));
                cell.append(Object.assign(doc.createElement('span'), { className: 'mw-header-text', textContent: caption }));
            }
        }
    }
    function collapse(group: Placement) {
        group.open = !group.open;
        refresh();
    }
    function refresh() {
        cancelAnimationFrame(frame);
        frame = 0;
        observer.disconnect();
        const active = new Set<string | HTMLTableRowElement>();
        const rows: { row: HTMLTableRowElement; origin: Group; destination: Group; head: boolean; filtered?: boolean }[] = [];
        for (const group of ['driving', 'scene'] as const) {
            const table = source[group];
            if (!table) continue;
            for (const row of table.rows) {
                // The game appends a spanning link to long alliance tables. Preserve it as a footer.
                if (row.cells.length === 1 && row.cells[0].colSpan > 1
                    && !row.querySelector('[vehicle_type_id],.building_list_fms,a[href^="/vehicles/"]')) {
                    const place = placements.get(group);
                    if (place) {
                        delete row.dataset.mwaGroup;
                        row.dataset.mwaFooter = '';
                        row.style.setProperty('--mwa-order', String(place.rank + 3));
                        row.toggleAttribute('data-mwa-hidden', !place.open || !!place.button.hidden);
                        decorated.add(row);
                    }
                    continue;
                }
                delete row.dataset.mwaFooter;
                rows.push({ row, origin: group, destination: group, head: row.parentElement === table.tHead });
            }
        }
        for (const [row, original] of originals) {
            if (!transferred(row)) restoreRow(row);
            else if (!original.anchor.isConnected) {
                // A native tbody refresh has discarded the row's old position.
                row.remove();
                originals.delete(row);
            } else rows.push({ row, origin: original.group, destination: original.group, head: false });
        }
        for (const row of decorated) if (!row.isConnected) decorated.delete(row);
        for (const place of placements.values()) {
            place.count = place.shown = 0;
            place.query = place.filter.value.trim().toLowerCase();
        }
        const requests = placements.get('requests');
        for (const entry of rows) {
            if (entry.head) continue;
            const { row, origin } = entry;
            const status = row.querySelector('.building_list_fms');
            if (status?.classList.contains('building_list_fms_5') && requests) {
                entry.destination = 'requests';
                active.add(row.id || row.querySelector('a[href^="/vehicles/"]')?.getAttribute('href') || row);
            } else if (status?.classList.contains('building_list_fms_3') && placements.has('driving')) {
                entry.destination = 'driving';
            } else if (status?.classList.contains('building_list_fms_4') && placements.has('scene')) {
                entry.destination = 'scene';
            }
            const group = placements.get(entry.destination);
            if (group) {
                group.count++;
                entry.filtered = !!group.query && !textOf(row).toLowerCase().includes(group.query);
                if (!entry.filtered) group.shown++;
            }
            if (group?.target && origin !== entry.destination) {
                if (!originals.has(row)) {
                    const anchor = doc.createComment('assigned vehicle');
                    row.before(anchor);
                    originals.set(row, { anchor, group: origin });
                }
                if (row.parentElement !== group.target) group.target.append(row);
            } else restoreRow(row);
        }
        const previous = prior;
        if (requests && previous && requests.item.requestAutoOpen !== false && [...active].some(key => !previous.has(key))) requests.open = true;
        prior = active;
        for (const group of placements.values()) {
            group.filter.hidden = !source.scene && !source.driving;
            group.button.setAttribute('aria-expanded', String(group.open));
            group.button.toggleAttribute('data-active', !!group.count);
            const count = group.query ? t('native.unitMatches', { shown: group.shown, total: group.count }) : String(group.count);
            unitHeading(group.button, group.count ? group.label : t('empty', { name: group.label }), group.count ? count : '');
        }
        let crew: number | undefined = 0;
        for (const { row, origin, destination, head, filtered } of rows) {
            const place = placements.get(destination);
            if (!place) continue;
            row.dataset.mwaGroup = destination;
            row.style.setProperty('--mwa-order', String(place.rank + (head ? 1 : 2)));
            row.toggleAttribute('data-mwa-hidden', !place.open || !!place.button.hidden || filtered || (head && !place.shown));
            columnsFor(row, origin);
            decorated.add(row);
            if (!sim || head) continue;
            const cell = row.querySelector<HTMLTableCellElement>('td[data-mwa-column=crew]');
            const raw = textOf(cell);
            const count = /^\d+$/u.test(raw) ? Number(raw) : NaN;
            if (!Number.isFinite(count)) crew = undefined;
            else if (crew !== undefined) crew += count;
            if (cell) {
                const type = row.querySelector('[vehicle_type_id]')?.getAttribute('vehicle_type_id') ?? '';
                decorateCrew(cell, t, count, /^\d+$/u.test(type) ? crewMax(doc.location.hostname, type) : undefined);
            }
        }
        if (summary) {
            const driving = placements.get('driving')?.count ?? 0;
            const scene = (placements.get('scene')?.count ?? 0) + (placements.get('requests')?.count ?? 0);
            const next = unitSummary(doc, t, driving, scene, shared.assignedHidden?.includes('crew') ? undefined : crew);
            summary.hidden = !driving && !scene;
            if (summary.textContent !== next.textContent) summary.textContent = next.textContent;
        }
        listen();
    }

    function mount(item: Item, root: HTMLElement) {
        if (!placements.size) {
            shared = item;
            const style = Object.assign(doc.createElement('style'), { textContent: assignedCss });
            doc.head.append(style);
            cleanups.push(() => style.remove());
            const left = doc.getElementById('col_left');
            if (left) replacements.observe(left, { childList: true });
        }
        root.classList.add('mw-units');
        if (sim && !item.group) {
            summary = unitSummary(doc, t, 0, 0);
            summary.hidden = true;
            root.append(summary, unitWarning(doc, t));
        }
        assignedGrid(root, shared);
        cleanups.push(() => root.style.removeProperty('--mwa-sim-track'));
        const filter = Object.assign(doc.createElement('input'), { type: 'search', className: 'mw-unit-filter', placeholder: t('native.unitSearch') });
        filter.setAttribute('aria-label', filter.placeholder);
        filter.addEventListener('input', schedule);
        root.append(filter);
        const order = item.group ? [item.group] : [...new Set([...(item.order ?? []), ...groups])]
            .filter((key): key is Group => groups.includes(key as Group));
        order.forEach((key, index) => {
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = 'mw-unit-heading';
            button.dataset.field = key;
            button.hidden = !!item.hidden?.includes(key);
            const host = Object.assign(doc.createElement('div'), { className: 'mw-unit-source' });
            const group: Placement = { button, host, filter, item, rank: index * 4, open: !item.collapsed?.includes(key),
                label: t('editor.label' + titleCase(key)), count: 0, shown: 0, query: '' };
            button.style.order = String(group.rank);
            button.addEventListener('click', () => collapse(group));
            placements.set(key, group);
            root.append(button, host);
            if (item.group) {
                const table = doc.createElement('table');
                table.setAttribute('aria-label', group.label);
                table.className = 'mw-transfer';
                group.target = table.createTBody();
                host.append(table);
            }
            if (key === 'requests') return;
            bind(key, source[key]);
            replacements.observe(host, { childList: true });
        });
        for (const link of shortcuts) {
            const href = link.getAttribute('href') ?? '';
            const key = /driving|en_route/u.test(href) ? 'driving' : /at_mission|on_scene/u.test(href) ? 'scene' : 'all';
            if (item.group && item.group !== (key === 'all' ? 'scene' : key)) continue;
            move(link, root);
            if (item.confirmRecall === false) continue;
            const confirm = (event: MouseEvent) => {
                if (event.defaultPrevented || link.matches('[data-confirm],[data-turbo-confirm],[onclick]')) return;
                const name = key === 'all' ? t('panel.assigned') : t('editor.label' + titleCase(key));
                if (!window.confirm(t('native.recall', { name }))) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }
            };
            link.addEventListener('click', confirm, true);
            cleanups.push(() => link.removeEventListener('click', confirm, true));
        }
        schedule();
    }

    function restore() {
        replacements.disconnect();
        stopForecast?.();
        observer.disconnect();
        cancelAnimationFrame(frame);
        for (const row of originals.keys()) restoreRow(row);
        for (const row of decorated) {
            delete row.dataset.mwaGroup;
            delete row.dataset.mwaFooter;
            row.style.removeProperty('--mwa-order');
            row.style.removeProperty('--mwa-track');
            row.removeAttribute('data-mwa-hidden');
            for (const cell of row.cells) {
                if (cell.tagName === 'TH') cell.querySelector(':scope > .mw-header-text')?.remove();
                if (cell.dataset.mwaMax) decorateCrew(cell, t, 0);
                delete cell.dataset.mwaColumn;
                cell.style.removeProperty('--mwa-col');
                cell.removeAttribute('data-mwa-hidden');
            }
        }
        for (const undo of cleanups) undo();
    }
    return { mount, restore };
}
