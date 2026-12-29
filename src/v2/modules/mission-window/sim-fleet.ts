import { languageOf } from '../../core/words.ts';
import { enabled } from './actions-native.ts';
import { textOf } from '../sim/model.ts';
import { sessionChoice } from './session-choice.ts';
import type { Text } from './types.ts';

// In the shipped layout the summary belongs next to the alarm controls, while
// picked rows share the vehicle scroller. Custom layouts keep their own placement.
export function dockPicked(tree: HTMLElement) {
    const list = tree.querySelector<HTMLElement>('.mw-live[data-panel=selection] .mw-selection');
    const fleet = tree.querySelector<HTMLElement>('.mw-live[data-panel=vehicles]');
    if (!list || !fleet) return;
    const estimate = list.querySelector(':scope > small');
    if (estimate) list.before(estimate);
    list.classList.add('mw-picked');
    fleet.prepend(list);
}

export function stationCaption(station: string, km: number, format: (value: number) => string) {
    return Number.isFinite(km) && km >= 0 ? station + ' · ' + format(km) + ' km' : station;
}

// Keep the original checkbox, labels, form association and game handlers.
export function simFleet(body: HTMLElement, tools: HTMLElement, search: HTMLInputElement,
    matching: HTMLInputElement, selected: HTMLInputElement, t: Text) {
    const doc = body.ownerDocument;
    const format = new Intl.NumberFormat(languageOf(doc) || 'en', { maximumFractionDigits: 2 }).format;
    const limit = Object.assign(doc.createElement('span'), { className: 'mw-loaded', hidden: true });
    limit.setAttribute('role', 'status');
    const toolbar = Object.assign(doc.createElement('div'), { className: 'mw-free' });
    const button = (key: string) => Object.assign(doc.createElement('button'), {
        type: 'button', textContent: t('option.' + key),
    });
    const all = button('all');
    const fits = button('vehicleMatch');
    const more = button('moreFilters');
    const none = Object.assign(doc.createElement('p'), { className: 'mw-empty', textContent: t('option.noUnits'), hidden: true });
    none.setAttribute('role', 'status');
    toolbar.append(t('option.available'), all);
    if (tools.contains(matching)) toolbar.append(fits);
    if (tools.contains(search)) {
        search.placeholder = t('option.findUnit');
        search.setAttribute('aria-label', search.placeholder);
        toolbar.append(search);
    }
    toolbar.append(more, limit);
    body.prepend(toolbar);
    body.append(none);
    const expanded = (open: boolean) => {
        more.setAttribute('aria-expanded', String(open));
        body.toggleAttribute('data-extra-filters', open);
        tools.hidden = !open;
    };
    expanded(false);
    more.onclick = () => expanded(!!tools.hidden);
    const changed = () => tools.dispatchEvent(new Event('input'));
    const filter = sessionChoice(doc, 'vehicle-filter');
    let preference = filter.get();
    const remember = () => {
        preference = matching.checked ? 'fits' : 'all';
        filter.set(preference);
    };
    matching.addEventListener('change', remember);
    const choose = (fit: boolean) => {
        matching.checked = fit;
        selected.checked = false;
        if (!fits.hidden) remember();
        changed();
    };
    all.onclick = () => choose(false);
    fits.onclick = () => choose(true);
    search.addEventListener('input', changed);
    const loadState = new MutationObserver(changed);
    const labels = new WeakMap<HTMLInputElement, string | null>();
    let previous: string | undefined;
    let previousLink: string | null = null;
    let group: Element | null;
    let count = 0;
    let loaded = 0;
    let previousMatch: boolean | undefined;
    function begin(canMatch: boolean) {
        fits.hidden = !canMatch;
        const label = matching.parentElement;
        if (label) label.hidden = !canMatch;
        // A mission with no known requirements falls back to All without changing the saved filter.
        if (previousMatch !== canMatch) {
            matching.checked = canMatch && tools.contains(matching) && preference !== 'all';
            previousMatch = canMatch;
        }
        previous = undefined;
        group = null;
        count = loaded = 0;
        all.setAttribute('aria-pressed', String(!matching.checked && !selected.checked));
        fits.setAttribute('aria-pressed', String(matching.checked));
    }
    function sync(row: HTMLTableRowElement, box: HTMLInputElement, filtered: boolean, match: boolean, km: number) {
        loaded++;
        const isMatch = match && !box.disabled && !box.checked;
        row.toggleAttribute('data-mw-fit', isMatch);
        const name = textOf(row.querySelector('.mission_vehicle_label')) || row.getAttribute('vehicle_caption');
        if (name) {
            if (!labels.has(box)) labels.set(box, box.getAttribute('aria-label'));
            const label = t(box.checked ? 'native.remove' : 'option.pickUnit', { name })
                + (isMatch ? ' · ' + t('option.vehicleMatch') : '');
            if (box.getAttribute('aria-label') !== label) box.setAttribute('aria-label', label);
        }
        // Group consecutive rows only. Never sort or reparent a game row.
        if (filtered || row.hidden || row.style.display === 'none' || row.classList.contains('hidden')) {
            delete row.dataset.mwStation;
            return;
        }
        count++;
        // The last cell also carries native notes, e.g. a staging area. Keep its link interactive.
        const cell = row.cells.length === 5 ? row.cells[4] : undefined;
        const link = cell?.querySelector('.mission_building_label') ?? row.querySelector('.mission_building_label');
        const cellText = textOf(cell);
        const station = cellText || textOf(link) || row.getAttribute('building') || '';
        const href = link?.getAttribute('href') ?? null;
        const caption = stationCaption(station, km, format);
        // A vehicle on the road has its own origin even when the adjacent row shares its home station.
        const mobile = textOf(row.querySelector('.building_list_fms')) === '1';
        if (station && (mobile || group !== row.parentElement || previous !== caption || previousLink !== href)) {
            if (row.dataset.mwStation !== caption) row.dataset.mwStation = caption;
            if (cell && cellText) {
                const suffix = caption.slice(station.length);
                if (cell.dataset.mwDistance !== suffix) cell.dataset.mwDistance = suffix;
            } else cell?.removeAttribute('data-mw-distance');
        } else delete row.dataset.mwStation;
        group = row.parentElement;
        previous = mobile ? undefined : caption;
        previousLink = href;
    }
    return {
        begin, sync,
        originalLabel(box: HTMLInputElement) { return labels.has(box) ? labels.get(box) : box.getAttribute('aria-label'); },
        finish() {
            none.hidden = count > 0;
            more.hidden = !tools.querySelector(':scope > :not([hidden])') && !body.querySelector('details [data-field=distance]');
            loadState.disconnect();
            const links = [...body.querySelectorAll<HTMLElement>('.missing_vehicles_load')];
            for (const link of links) loadState.observe(link, { attributeFilter: ['class', 'hidden', 'aria-disabled', 'style'] });
            const canLoad = links.some(enabled);
            limit.hidden = !canLoad;
            const label = canLoad ? t('native.loadedLimit', { count: loaded }) : '';
            if (limit.textContent !== label) limit.textContent = label;
        },
        dispose() {
            loadState.disconnect();
            matching.removeEventListener('change', remember);
            search.removeEventListener('input', changed);
            for (const row of body.querySelectorAll('[data-mw-fit]')) row.removeAttribute('data-mw-fit');
            for (const row of body.querySelectorAll('[data-mw-station]')) row.removeAttribute('data-mw-station');
            for (const cell of body.querySelectorAll('[data-mw-distance]')) cell.removeAttribute('data-mw-distance');
            for (const box of body.querySelectorAll<HTMLInputElement>('input[type=checkbox]')) {
                const label = labels.get(box);
                if (label === null) box.removeAttribute('aria-label');
                else if (label !== undefined) box.setAttribute('aria-label', label);
            }
        },
    };
}

const fleet = '#mw-area .mw-live[data-panel=vehicles][data-sim-mode]';
export const simFleetStyle = `
${fleet} .mw-free {
    display:flex; align-items:center; gap:6px; flex:1 0 100%; padding:5px 10px;
    background:var(--lssr-surface-2); font:500 13px/1.4 var(--lssr-font); flex-wrap:wrap; }
${fleet} .mw-free :is(button,input) { color:var(--lssr-text); font:inherit; border:1px solid var(--lssr-field);
    background:var(--lssr-surface); min-height:27px; padding:3px 8px; border-radius:var(--lssr-radius); }
${fleet} .mw-free input { flex:1 1 140px; min-width:90px; }
${fleet} .mw-free button { cursor:pointer; font-weight:600; }
${fleet} .mw-free button:is([aria-pressed=true],[aria-expanded=true]) {
    background:var(--lssr-primary); color:var(--lssr-on-primary); border-color:var(--lssr-primary); }
${fleet} :is(.mw-free button,.mw-free input,.vehicle_checkbox):focus-visible {
    outline:2px solid var(--lssr-text); outline-offset:1px; }
${fleet}:not([data-extra-filters]) > details:has([data-field=distance]),
${fleet}:not([data-extra-filters]) #mission-form thead tr:has(> th:only-child > .mission_vehicle_search_input:only-child) { display:none; }
${fleet} #mission-form tr.mw-columns { position:relative; align-items:stretch; }
${fleet} #mission-form tr.mw-columns > :is(td,th) { display:flex; align-items:center; padding:6px 8px; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=vehicle] { flex:1.15 1 0; min-width:0; flex-direction:column; align-items:stretch; justify-content:center; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=station] { flex:1 1 0; min-width:0; }
/* The game adds notes such as "(Am Bereitstellungsraum)" as bare text after the station link; the cell reads as one
   line that ends in an ellipsis instead of splitting into flex pieces. */
${fleet} #mission-form tr.mw-columns > td[data-mw-column=station] { display:block; align-self:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
${fleet} #mission-form tr.mw-columns > td[data-mw-column=station] > a { display:inline; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=time] { flex:0 1 18%; min-width:70px; flex-direction:column; align-items:start; justify-content:center; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=check] { flex:0 0 44px; padding:3px; justify-content:center; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=status] { flex:0 0 var(--mw-fms,36px); min-width:0; padding:0; justify-content:center; }
${fleet} #mission-form .mw-columns .mission_vehicle_label,
${fleet} #mission-form .mw-columns .mission_building_label { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
${fleet} #mission-form tr.mw-columns .mission_vehicle_label { font-size:14px; }
${fleet} #mission-form tr.mw-columns > td { min-height:37px; font-size:13px; }
${fleet} #mission-form tr.mw-columns > td[data-mw-time] { font-size:0; }
${fleet} #mission-form tr.mw-columns[data-mw-station] { margin-top:26px; }
${fleet} #mission-form tr.mw-columns[data-mw-station]::before { content:attr(data-mw-station); position:absolute;
    inset:-26px 0 auto; height:26px; padding:4px 10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    color:var(--lssr-muted); background:var(--lssr-surface-2); font:600 12px/18px var(--lssr-font);
    letter-spacing:.045em; text-transform:uppercase; }
${fleet} #mission-form input.vehicle_checkbox {
    appearance:none; cursor:pointer; width:26px; height:26px; display:grid; place-items:center;
    border:none; background:transparent; color:var(--lssr-success-text); }
${fleet} #mission-form input.vehicle_checkbox::before { content:'+'; display:grid; place-items:center;
    font:600 15px/1 var(--lssr-font); border:2px solid currentColor; width:18px; height:18px; border-radius:50%; }
${fleet} #mission-form input.vehicle_checkbox:checked { color:var(--lssr-error-text); }
${fleet} #mission-form input.vehicle_checkbox:checked::before { content:'−'; }
${fleet} #mission-form input.vehicle_checkbox:disabled { cursor:not-allowed; color:var(--lssr-muted); opacity:.65; }
${fleet} #mission-form input.vehicle_checkbox:enabled:hover { background:var(--lssr-surface-3); border-radius:50%; }
${fleet} #mission-form table[id^=vehicle_show_table_] { table-layout:fixed; }
@media (max-width:767px) {
    ${fleet} #mission-form tr.mw-columns > .hidden-xs { display:none; }
}
#mw-area .mw-live[data-sim-mode] #container_navbar_alarm { justify-content:flex-end; background:var(--lssr-surface); }
#mw-area .mw-live[data-sim-mode][data-panel=selection] [data-field=summary] b {
    padding:1px 5px; background:var(--lssr-surface-3); margin-inline-start:5px; }
#mw-area .mw-live[data-sim-mode] .mw-selection { flex-wrap:nowrap; overflow:auto; scrollbar-width:thin; }
#mw-area .mw-live[data-sim-mode] .mw-selection > span { white-space:nowrap; max-width:none; }
#mw-area .mw-live[data-sim-mode][data-panel=selection] .mw-selection { flex-wrap:wrap; }
#mw-area .mw-live[data-sim-mode][data-panel=selection] .mw-selection > span { white-space:normal; max-width:100%; }
#mw-area .mw-live[data-sim-mode] .mw-selection > small {
    flex:1 1 auto; min-width:100px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#mw-area .mw-live[data-sim-mode][data-panel=selection] > small {
    flex:1; min-width:0; color:var(--lssr-muted); font:12px/1.35 var(--lssr-font); max-height:34px; overflow:auto; }
#mw-area .mw-live[data-sim-mode] .mw-picked {
    display:flex; flex:1 0 100%; gap:0; flex-direction:column; align-items:stretch; max-height:140px;
    background:var(--lssr-surface); }
#mw-area .mw-live[data-sim-mode] .mw-picked > span {
    display:grid; grid-template-columns: minmax(0,1.15fr) minmax(0,1fr) 18% 44px;
    padding:3px 0 3px 10px; border-inline-start:4px solid var(--lssr-primary);
    background:var(--lssr-surface); gap:8px; border-bottom:1px solid var(--lssr-line); }
#mw-area .mw-live[data-sim-mode] .mw-picked > span[data-suggested] { border-inline-start-color:var(--lssr-warning); }
#mw-area .mw-picked :is(b,span,small) { overflow:hidden; text-overflow:ellipsis; }
#mw-area .mw-picked > span > button { justify-self:center; font-weight:700; }
#mw-area .mw-live[data-sim-mode] .mw-selection button { color:var(--lssr-error-text); font-size:18px; }
`;
