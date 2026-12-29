import { secondsOf, textOf } from '../sim/model.ts';
import type { Item, Text } from './types.ts';

const live = '.mw-stage:not([data-sim-mode]) #mw-area .mw-live';
const status = `${live}[data-status=square] :is(#mission-form,.mw-unit-source) tbody td:has(.building_list_fms)`;

export const nativeCss = `
.mw-live { overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.mw-live .mw-suppressed, .mw-live [hidden] { display:none !important; }
.mw-live summary { cursor:pointer; padding:4px; min-height:24px; }
.mw-live .mw-empty { color:var(--lssr-muted); }
.mw-live #amount_of_people { float:none !important; display:flex; gap:4px 10px; flex-wrap:wrap; }
.mw-live .amount_of_people_label { font-size:12px; }
.mw-live .amount_of_people_label > .label { font-weight:700; font-size:inherit; }
.mw-live [data-field=address] { font-weight:600; }
.mw-live #patient_full_view { display:flow-root; }
.mw-live[data-view=compact] .mission_patient { float:none; width:auto; padding:3px; border-bottom:1px solid var(--lssr-line); }
.mw-live[data-view=compact] .mission_patient :is(.alert,.progress) { margin:2px 0; padding:0; }
.mw-live[data-view=compact] .mission_patient .progress { height:6px; background:var(--lssr-surface-3); }
.mw-live[data-view=compact] .mission_patient .progress-bar { height:100%; }
.mw-live .mw-selection { display:flex; gap:4px; flex-wrap:wrap; margin-top:3px; }
.mw-live .mw-selection > details { width:100%; min-width:0; }
.mw-live .mw-selection-table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:12px; }
.mw-live .mw-selection-table :is(th,td) { text-align:start; vertical-align:middle; padding:3px; border-bottom:1px solid var(--lssr-line); }
.mw-live .mw-selection-table :is(th,td):nth-last-child(-n+2) { width:21%; text-align:center; }
.mw-live .mw-selection-table small { display:block; }
.mw-live .mw-selection > span, .mw-live .mw-selection > details > span { display:flex; align-items:center; justify-content:space-between; gap:5px;
    background:var(--lssr-surface-2); padding-inline-start:5px; border-radius:var(--lssr-radius); }
.mw-live .mw-selection button { min-width:24px; min-height:24px; padding:0 6px; color:inherit; background:transparent; }
#mw-area .mw-live[data-view=compact][data-panel=selection] .mw-selection > span { width:100%; }
.mw-live[data-view=compact] #mission-aao-group .aao-tab.active { display:contents; }
.mw-live[data-view=compact] #mission_aao_no_category { margin:0; display:flex; flex-wrap:wrap; gap:4px; }
.mw-live #mission-aao-group .aao_btn { max-width:100%; white-space:normal; overflow-wrap:anywhere; }
.mw-live #mission-form :is(.mission_vehicle_label,.mission_building_label,.text-nowrap) { white-space:normal; overflow-wrap:anywhere; }
.mw-live #mission-form #tabs { display:flex; list-style:none; gap:4px; padding:0; overflow-x:auto;
    scroll-padding-inline:min(35%,120px); }
.mw-live #mission-form #tabs > li { flex:none; white-space:nowrap; }
.mw-live #mission-form #tabs a { display:inline-block; min-height:24px; padding:3px 6px; }
.mw-live #mission-form #tabs .active a { font-weight:bold; border-bottom:2px solid var(--lssr-primary); }
.mw-live #mission-form .mission_vehicle_search_input { width:100%; }
.mw-live #mission-form tr:has(.vehicle_checkbox:checked) { background:var(--lssr-surface-3); }
.mw-live[data-view=compact] #mission-form :is(td, th) { padding:2px 4px; }
/* A taller row widens its square status, which would otherwise wrap its neighbours
   even more. Keep text columns readable and let very narrow panels scroll locally. */
#mw-area .mw-live[data-status=square] #mission-form tr td:is(:has(.mission_vehicle_label),[class*="alarm_distance_"],:has(> .mission_building_label)) {
    min-width:6.5em; }
#mw-area .mw-live[data-status=square] #mission-form tr td:has(.mission_vehicle_label) { min-width:8em; }
#mw-area .mw-live[data-status=square][data-view=compact] #mission-form tbody td { font-size:12px; line-height:1.25; }
#mw-area .mw-live[data-status=square] .mw-unit-source tr > [data-mwa-column=vehicle] { min-width:8em; }
#mw-area .mw-live[data-status=square] .mw-unit-source tr > :is([data-mwa-column=station],[data-mwa-column=owner]) {
    min-width:4em; }
#mw-area .mw-live[data-status=square] .mw-unit-source tr[data-mwa-footer] .btn {
    max-width:100%; white-space:normal; overflow-wrap:anywhere; }
#mw-area .mw-live[data-status=square] .mw-unit-source tr > [data-mwa-column=eta] .btn {
    max-width:100%; white-space:normal; }
/* Bootstrap hides individual columns at this breakpoint. Size the remaining
   cells by their content so that the ETA cannot land in a collapsed track. */
@media (max-width:767px) {
    #mw-area .mw-live[data-status=square] .mw-unit-source tr[data-mwa-group] {
        grid-template-columns:none; grid-auto-flow:column; }
    #mw-area .mw-live[data-status=square] .mw-unit-source tr > :is([data-mwa-column=eta],[data-mwa-column=crew]) {
        min-width:max-content; }
}
#mw-area .mw-live[data-status=square] tr td:has(.building_list_fms) {
    position:relative; padding:0 !important; min-width:var(--mw-fms,30px); width:var(--mw-fms,30px);
    min-height:26px; align-self:stretch; vertical-align:middle; }
#mw-area .mw-live[data-status=square] tr td:has(.building_list_fms) label { margin:0; position:static; }
#mw-area .mw-live[data-status=square] tr td .building_list_fms {
    position:absolute; inset:50% auto auto 50%; transform:translate(-50%,-50%); display:grid; place-items:center;
    width:var(--mw-fms,30px); height:var(--mw-fms,30px); border-radius:0; margin:0; padding:0; font-weight:700; }
.mw-live [data-mw-arrival]::after { content:attr(data-mw-arrival); display:block; font-size:12px; font-weight:600;
    color:var(--lssr-info-text); white-space:normal; }
.mw-live [data-mw-late]::after { color:var(--lssr-error-text); }
.mw-live #container_navbar_alarm { position:static; width:100%; height:auto; min-width:0; padding:5px; }
.mw-live #container_navbar_alarm, .mw-live #container_navbar_alarm > .container-fluid {
    display:flex; align-items:center; gap:4px; flex-wrap:wrap; }
.mw-live #container_navbar_alarm .btn { flex:0 1 auto; min-height:24px; max-width:100%; white-space:normal; margin:0; }
.mw-live #container_navbar_alarm > .lssr-first-responder { margin:0; }

${live} .mw-selection > span {
    gap:2px; padding-inline-start:6px; border-radius:0; background:var(--mw-tint);
}
${live}[data-panel=selection] .mw-selection .btn { border:0; min-height:24px; padding-block:1px; }
${live} .mw-selection button:hover { background:var(--mw-tint-hover); }
${live} [data-mw-arrival]::after { font:600 11px/1.35 var(--mw-mono); }
${status} {
    position:relative; width:var(--mw-fms,36px); min-width:var(--mw-fms,36px); padding:0 !important;
}
${status} .building_list_fms {
    position:absolute; inset:0 auto 0 0; transform:none; display:grid; place-items:center;
    width:var(--mw-fms,36px); height:var(--mw-fms,36px); margin:0; padding:0; border-radius:0; font:700 19px/1 var(--mw-mono);
    box-shadow:inset 0 -1px var(--lssr-line);
}
`;

/** 4:30 or 1:04:12, as the compact list shows a travel time. */
export function clockOf(travel: number) {
    const minutes = Math.floor(travel / 60);
    const prefix = minutes >= 60 ? Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0') : minutes;
    return prefix + ':' + String(travel % 60).padStart(2, '0');
}

// Available rows use localized durations. Only recognize an explicit travel time, never a distance.
export function duration(value: string) {
    if (/^\d{1,3}:[0-5]\d(?::[0-5]\d)?$/u.test(value)) return secondsOf(value);
    const match = /^(?:(\d+)\s*(?:h|hours?|std\.?|stunden?|uur)\s+)?(?:(\d+)\s*(?:min\.?|minutes?|minuten?)\s+)?(\d+)\s*(?:s|sec\.?|seconds?|sek\.?|sekunden?|seconden?)$/iu.exec(value);
    return match && Number(match[3]) < 60 ? Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3]) : undefined;
}

// An old clock can remain in the DOM after the game has hidden it.
export function timerSeconds(timer: HTMLElement | null) {
    if (!timer?.isConnected || timer.hidden || timer.style.display === 'none' || timer.classList.contains('hidden')) return;
    return secondsOf(textOf(timer));
}

/** Forecast labels stay outside the cell's text, which the game reads and replaces every second. */
export function forecast(doc: Document, host: HTMLElement, t: Text, item: Item) {
    const small = item.panel === 'vehicles' && (!item.view || item.view === 'native')
        ? doc.defaultView?.matchMedia('(max-width: 1023px), (max-height: 700px)') : undefined;
    const start = () => doc.querySelector<HTMLElement>('[id^="mission_countdown_start_in"]');
    const end = () => doc.querySelector<HTMLElement>('[id^="mission_countdown_"]:not([id*="start"])');
    const cells = () => host.querySelectorAll<HTMLElement>('td[id^="vehicle_drive_"], td[class*="alarm_distance_"]');
    let frame = 0;
    const update = () => {
        frame = 0;
        const before = timerSeconds(start());
        const planned = before !== undefined && before > 0;
        const remaining = planned ? before : timerSeconds(end());
        for (const cell of cells()) {
            const travel = duration(textOf(cell));
            // Keep the native text available to the game and assistive technology.
            // Only abbreviate plain text cells, never controls or mixed content.
            if ((item.view === 'compact' || small?.matches) && travel !== undefined && !cell.childElementCount) {
                const clock = clockOf(travel);
                if (cell.dataset.mwTime !== clock) cell.dataset.mwTime = clock;
            } else if (cell.hasAttribute('data-mw-time')) delete cell.dataset.mwTime;
            if (travel === undefined || !remaining || (planned ? item.scheduledForecast : item.forecast) === false) {
                delete cell.dataset.mwArrival;
                delete cell.dataset.mwLate;
                continue;
            }
            const delta = remaining - travel;
            const key = planned ? delta < 0 ? 'afterStart' : 'byStart' : delta < 0 ? 'late' : delta <= 30 ? 'close' : 'beforeEnd';
            const label = t('native.' + key);
            if (cell.dataset.mwArrival !== label) cell.dataset.mwArrival = label;
            cell.toggleAttribute('data-mw-late', delta < 0);
        }
    };
    const observer = new MutationObserver(records => {
        if (!frame && records.some(record => !record.attributeName ||
            (record.target instanceof HTMLElement && record.target.id.startsWith('mission_countdown_')))) {
            frame = requestAnimationFrame(update);
        }
    });
    const progress = doc.getElementById('mission_progress_info');
    for (const source of [progress, start(), end()]) {
        if (!source || progress !== source && progress?.contains(source)) continue;
        observer.observe(source, { childList: true, characterData: true, subtree: true,
            attributeFilter: ['hidden', 'style', 'class'] });
    }
    observer.observe(host, { childList: true, characterData: true, subtree: true });
    small?.addEventListener('change', update);
    frame = requestAnimationFrame(update);
    return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        small?.removeEventListener('change', update);
        for (const cell of cells()) {
            delete cell.dataset.mwArrival;
            delete cell.dataset.mwTime;
            delete cell.dataset.mwLate;
        }
    };
}

export function squareStatuses(body: HTMLElement) {
    const rows = new Set<HTMLTableRowElement>();
    const narrow = body.closest('.mw-stage[data-sim-mode]') ? undefined : matchMedia('(max-width:767px)');
    // Assigned rows share the panel's scroll area through a display:contents wrapper.
    const viewport = body.classList.contains('mw-units') ? body.parentElement! : body;
    let panelWidth: number | undefined;
    const pending = new Map<HTMLTableRowElement, string>();
    let paint = 0;
    // A wider badge can wrap a neighbouring cell and change its own row height.
    // Apply the batch outside ResizeObserver delivery so the next measurement is not dropped.
    function applyWidths() {
        paint = 0;
        for (const [row, dimension] of pending) row.style.setProperty('--mw-fms', dimension);
        pending.clear();
    }
    let frame = 0;
    // Narrow layouts can settle with taller rows and wider statuses. Start from
    // the CSS fallback widths and request fresh measurements after a resize.
    function resetWidths() {
        pending.clear();
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            for (const row of rows) {
                row.style.removeProperty('--mw-fms');
                observer.unobserve(row);
                observer.observe(row, { box: 'border-box' });
            }
        });
    }
    const observer = new ResizeObserver(entries => {
        for (const entry of entries) {
            if (entry.target === viewport) {
                const width = entry.contentRect.width;
                if (panelWidth !== undefined && panelWidth !== width) resetWidths();
                panelWidth = width;
                continue;
            }
            const row = entry.target as HTMLTableRowElement;
            const size = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
            if (!size) continue;
            const dimension = size + 'px';
            if (frame || row.style.getPropertyValue('--mw-fms') === dimension) continue;
            pending.set(row, dimension);
            if (!paint) paint = requestAnimationFrame(applyWidths);
        }
    });
    if (narrow) {
        observer.observe(viewport);
        narrow.addEventListener('change', resetWidths);
    }
    function sync() {
        for (const row of rows) {
            if (body.contains(row)) continue;
            observer.unobserve(row);
            row.style.removeProperty('--mw-fms');
            pending.delete(row);
            rows.delete(row);
        }
        for (const badge of body.querySelectorAll('.building_list_fms')) {
            const row = badge.closest('tr');
            if (!row || rows.has(row)) continue;
            rows.add(row);
            observer.observe(row, { box: 'border-box' });
        }
    }
    const changes = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element
            && (node.matches('tr,.building_list_fms') || node.querySelector('.building_list_fms'))))) sync();
    });
    changes.observe(body, { childList: true, subtree: true });
    sync();
    return () => {
        observer.disconnect();
        changes.disconnect();
        narrow?.removeEventListener('change', resetWidths);
        cancelAnimationFrame(frame);
        cancelAnimationFrame(paint);
        for (const row of rows) row.style.removeProperty('--mw-fms');
    };
}
