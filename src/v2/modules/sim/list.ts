import { restyledBody } from '../skins/tokens.ts';
// SimModus styles the game's rows in place. The game controls sorting and filtering, including across lists.
// mount.js adds the tools row and totals. Colours come from skin tokens.

export const compactKey = 'sim.compactMissions';

export const missionStatusKey = 'sim.missionStatus';

export function missionStatusOf(value: unknown) {
    return value === 'shape' || value === 'both' ? value : 'stripe';
}

export function applyMissionStatus(doc: Document, value: unknown) {
    doc.getElementById('missions_outer')?.setAttribute('data-lssr-status', missionStatusOf(value));
}

export function applyCompact(doc: Document, value: unknown) {
    doc.getElementById('missions_outer')?.toggleAttribute('data-lssr-compact', value === true);
}

const list = `${restyledBody} #missions_outer`;
const body = `${list} #missions-panel-body`;
// Two ids, so these rules outrank the game's own and its dark theme rules for the same elements.
const row = `${body} .missionSideBarEntry > .panel`;
const compactRow = `${list}[data-lssr-compact] #missions-panel-body .missionSideBarEntry > .panel`;
const head = `${list} #missions-panel-head`;
// Three ids, so the tabs outrank the game's own rules for its type filters.
const types = `${head} #missions-panel-main > .mission_selection`;

export const listCss = `
${list} {
    --lssr-list-bar: 6px;
    /* The siren of the window button, a mask in the text colour. */
    --lssr-siren: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 18v-6a6 6 0 0 1 12 0v6'/%3E%3Cpath d='M4 18h16v3H4z'/%3E%3Cpath d='M12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4'/%3E%3C/svg%3E");
    color: var(--lssr-text);
    font-family: var(--lssr-font);
}
${list} :is(.panel, #missions-panel-head, #missions-panel-body) {
    background: var(--lssr-surface);
    background-image: none;
    border-color: var(--lssr-line);
    box-shadow: none;
}
${list} #missions-panel-head {
    padding: 8px;
    border-block-end: 3px solid var(--lssr-surface-3);
    border-radius: 0;
    background: var(--lssr-surface-2);
}

/* Mission types and filters: an active one is filled, a deselected one is transparent with muted text,
   as in SimDispatcher. The game's own state stays in its classes and in aria-pressed. */
${list} #missions-panel-head :is(.mission_selection, .label-speedbutton) {
    border: 0;
    border-radius: var(--lssr-radius);
    background-image: none;
    box-shadow: none;
    font-family: var(--lssr-font);
    font-weight: 600;
    text-decoration: none;
    text-shadow: none;
}
/* The game's head controls reach the 24 px target size here (WCAG 2.5.8). */
${list} #missions-panel-head :is(.mission_selection, .label-speedbutton, .filters-display-control) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-width: 24px;
    min-height: 24px;
}
${list} #missions-panel-head .mission_selection.btn-success {
    background: color-mix(in oklab, var(--lssr-text) 12%, transparent);
    color: var(--lssr-text);
}
${list} #missions-panel-main > .mission_selection.btn-success {
    background: var(--lssr-primary);
    color: var(--lssr-on-primary);
}
${list} #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
    background: transparent;
    color: var(--lssr-muted);
    font-weight: 400;
    text-decoration: none;
}
${list} #missions-panel-head .mission_selection:is(:hover, :focus-visible) {
    box-shadow: inset 0 0 0 1px currentColor;
}
${list} #missions-panel-head .label-speedbutton.label-warning { background: var(--lssr-warning); color: var(--lssr-on-warning); }
${list} #missions-panel-head .label-speedbutton.label-success { background: var(--lssr-success); color: var(--lssr-on-success); }
${list} #missions-panel-head .label-speedbutton.label-danger { background: var(--lssr-error); color: var(--lssr-on-error); }
/* Search and sorting are the shared fields (skins/blocks.ts): their height, radius and padding. Without the game's
   magnifier image, the search needs no room for it. */
${list} :is(#search_input_field_missions, #missions-sortable-select) {
    height: var(--lssr-size-field);
    border: 1px solid var(--lssr-field);
    border-radius: var(--lssr-radius);
    background: var(--lssr-surface);
    box-shadow: none;
    color: var(--lssr-text);
    font-family: var(--lssr-font);
}
${list} #search_input_field_missions { padding-left: 9px; }
${list} #search_input_field_missions::placeholder { color: var(--lssr-muted); }
${list} :focus-visible { outline: 2px solid var(--lssr-primary); outline-offset: 1px; }

${list} {
    /* The game's muted grey is too light for small text on its own panel colours. */
    --lssr-list-mut: color-mix(in oklab, var(--lssr-muted) 60%, var(--lssr-text));
    color: var(--lssr-text);
    font-family: var(--lssr-font);
}
/* The head in three rows, as in SimDispatcher: the mission types as tabs, then search, sorting and speed,
   then the state and participation filters. They stay the game's own controls (mountSimMissionList). */
/* The tabs are the head's 39px first line, where the desktop's grip sits; the rows below set their own line height. */
${head} {
    flex-shrink: 0;
    line-height: 39px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-block-end: 1px solid var(--lssr-line);
    border-radius: 0;
    background: var(--lssr-surface-2);
    color: var(--lssr-text);
}
${head} > :not(#missions-panel-main) { line-height: 1.43; }
/* The type tabs' row is the shared tab row (skins/blocks.ts); here it is a container for the narrow forms below. */
${head} > #missions-panel-main { container: lssr-list-tabs / inline-size; }
/* The filters stay open: their row replaces the game's switch that folds them away. */
${head} .filters-display-control { display: none; }
/* The tabs' shape, states and icons are the shared mission type tabs (skins/blocks.ts). */
/* As in the game, a tab shows its type's icon and count; the type's name stays its accessible name and tooltip. */
${types} > .lssr-count-unattended { display: none; }
${types} > .lssr-count-total {
    order: 2;
    flex: none;
    min-width: 18px;
    padding: 1px 5px;
    border-radius: 9px;
    background: color-mix(in oklab, var(--lssr-text) 14%, transparent);
    font: 600 11px/1.3 var(--lssr-font);
    font-variant-numeric: tabular-nums;
    text-align: center;
}
@container lssr-list-tabs (max-width: 340px) {
    ${types} { padding-inline: 5px; }
}
${head} > .lssr-list-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 6px 6px 0;
}
${head} > .lssr-list-tools > #search_input_field_missions {
    flex: 1 1 140px;
    float: none;
    width: auto;
    min-width: 0;
    margin: 0;
}
${head} > .lssr-list-tools > :is(.mission-sorting, .dropdown) { flex: none; float: none; margin: 0; }
${head} > .lssr-list-tools #missions-sortable-select { width: auto; margin: 0; }
${head} > #mission-filters-block { margin: 0; padding: 6px; }
${head} > #mission-filters-block :is(.mission-filters-top, .mission-filters-row, .mission-state-filters, .mission-participation-filters) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin: 0;
    padding: 0;
}
${head} > #mission-filters-block .mission-filters {
    display: flex !important;
    margin: 0;
    padding: 0;
}
${head} > #mission-filters-block .mission-participation-filters {
    padding-inline-start: 6px;
    border-inline-start: 1px solid var(--lssr-line);
}
${head} > #mission-filters-block .mission_selection {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 24px;
    min-height: 24px;
    margin: 0;
    padding: 0 7px;
    font-variant-numeric: tabular-nums;
}
${head} > #mission-filters-block .mission_selection .icon { display: inline-flex; width: 12px; height: 12px; }
${head} > #mission-filters-block .mission_selection svg { width: 12px; height: 12px; fill: currentColor; }
/* Every other control in the head stays at least 24px for the pointer (WCAG 2.5.8), in every design. */
${head} .label-speedbutton { min-width: 24px; min-height: 24px; }
${list} .lssr-list-foot {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    gap: 4px 14px;
    padding: 5px 10px;
    border-block-start: 1px solid var(--lssr-line);
    background: var(--lssr-surface-2);
    color: var(--lssr-list-mut);
    font: 12px/1.4 var(--lssr-font);
}
${list} .lssr-list-foot b { color: var(--lssr-text); font-variant-numeric: tabular-nums; }
${list} .lssr-list-foot { align-items: center; container: radar / inline-size; }
${list} .lssr-list-foot button {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    min-height: 28px; min-width: 28px; padding: 2px 6px;
    border: 1px solid var(--lssr-line); border-radius: var(--lssr-radius);
    background: var(--lssr-surface); color: var(--lssr-text); font: 600 12px/1.3 var(--lssr-font);
}
${list} .lssr-list-foot button[aria-disabled=true] { color: var(--lssr-muted); cursor: default; }
${list} .lssr-list-foot button:not([aria-disabled=true]):hover { border-color: var(--lssr-primary); }
${list} .lssr-list-foot :is(button[aria-expanded=true], button[aria-pressed=true]) {
    background: var(--lssr-primary); color: var(--lssr-on-primary); border-color: currentColor;
}
${list} .lssr-radar-toggle { margin-inline-start: auto; }
${list} .lssr-list-foot svg { width: 15px; height: 15px; fill: currentColor; }
${list} .lssr-radar-toggle[aria-expanded=true] svg { transform: rotate(180deg); }
${list} .lssr-radar:not([hidden]) {
    flex: 1 0 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px;
    font-variant-numeric: tabular-nums;
}
${list} .lssr-radar > button { flex-wrap: wrap; overflow-wrap: anywhere; }
${list} .lssr-radar > button span {
    min-width: 20px; padding: 1px 4px; background: color-mix(in oklab, currentColor 12%, transparent);
    border-radius: 10px;
}
${list} .lssr-radar > div { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 4px; }
${list} .lssr-radar > div button[hidden] { display: none; }
${list} .lssr-radar > div span { text-align: center; overflow-wrap: anywhere; }
${list} .lssr-radar > div button { min-width: 38px; }
@container radar (max-width: 406px) {
    ${list} .lssr-radar > button { flex-direction: column-reverse; gap: 2px; padding: 4px 1px; }
}
${row}[data-lssr-target] {
    background: color-mix(in oklab, var(--lssr-primary) 12%, var(--lssr-surface));
    outline: 2px solid var(--lssr-primary); outline-offset: -2px; animation: none;
}
${body} { padding: 0; }

/* Forced colours suppress inset shadows, so always keep the shape there (#19). */
@media (forced-colors: none) {
    ${list}[data-lssr-status="stripe"] {
        --lssr-shape-content: none;
        --lssr-row-indent: 10px;
    }
}
${list}[data-lssr-status="shape"] {
    --lssr-row-shadow: none;
    --lssr-shape-left: 4px;
    --lssr-row-indent: 18px;
}

/* A mission row, as in the approved mockup: the window button, markers, name and address, the vehicle state,
   patients and time on one line; the missing vehicles below in a red-tinted box; a 6px bar along the bottom. */
${row} {
    --lssr-row-state: var(--lssr-muted);
    position: relative;
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto auto auto;
    grid-template-areas: "open flag name state patients time" "need need need need need need";
    align-items: center;
    column-gap: 8px;
    min-height: 46px;
    margin: 0;
    padding: 5px 10px 11px var(--lssr-row-indent, 22px);
    border: 0;
    border-block-end: 1px solid var(--lssr-line);
    border-radius: 0;
    background: var(--lssr-surface);
    background-image: none;
    /* Keep a native state border from showing beside the inset stripe. */
    border-left: 0 !important;
    box-shadow: var(--lssr-row-shadow, inset 4px 0 var(--lssr-row-state));
    color: var(--lssr-text);
}
${row}.mission_panel_red { --lssr-row-state: var(--lssr-error); }
${row}.mission_panel_yellow { --lssr-row-state: var(--lssr-warning); }
${row}.mission_panel_green { --lssr-row-state: var(--lssr-success); }
/* Pair the stripe with a shape in the text colour. Borders stay visible in forced colours (#19). */
${row}:is(.mission_panel_red, .mission_panel_yellow, .mission_panel_green)::before {
    content: var(--lssr-shape-content, "");
    position: absolute;
    top: 14px;
    left: var(--lssr-shape-left, 8px);
    border: 5px solid currentColor;
    pointer-events: none;
}
${row}.mission_panel_red::before { clip-path: polygon(50% 0, 100% 100%, 0 100%); }
${row}.mission_panel_green::before { border-radius: 50%; }
${row} > :is(.panel-heading, .panel-body), ${row} > .panel-body > .row, ${row} > .panel-body > .row > [class*="col-"] {
    display: contents;
}
/* The game's "Alarm" link opens the mission window; it shows a siren, and its text stays its accessible name. */
${row} .mission-alarm-button {
    grid-area: open;
    position: relative;
    width: 30px;
    min-width: 24px;
    height: 28px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--lssr-field);
    border-radius: var(--lssr-radius);
    background: transparent;
    background-image: none;
    box-shadow: none;
    color: transparent;
    text-shadow: none;
}
${row} .mission-alarm-button::before {
    content: "";
    position: absolute;
    inset: 0;
    margin: auto;
    width: 16px;
    height: 16px;
    background: var(--lssr-text);
    -webkit-mask: var(--lssr-siren) center / contain no-repeat;
    mask: var(--lssr-siren) center / contain no-repeat;
}
${row} .mission-alarm-button:is(:hover, :focus-visible) { border-color: var(--lssr-primary); background: var(--lssr-primary); }
${row} .mission-alarm-button:where(:hover, :focus-visible)::before { background: var(--lssr-on-primary); }
@media (forced-colors: active) {
    /* The system otherwise paints the transparent label through the siren. */
    ${row} .mission-alarm-button { font-size: 0; }
    ${row} .mission-alarm-button::before { forced-color-adjust: none; background: ButtonText; }
}
${row} > .panel-heading > .glyphicon { grid-area: flag; color: var(--lssr-success); font-size: 11px; }
${row} > .panel-heading > .glyphicon.hidden { display: none; }
${row} .map_position_mover {
    grid-area: name;
    min-width: 0;
    overflow: hidden;
    color: var(--lssr-text);
    font-weight: 600;
    line-height: 1.3;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
}
${row} .map_position_mover:is(:hover, :focus-visible) { text-decoration: underline; }
${row} .map_position_mover small {
    display: block;
    overflow: hidden;
    color: var(--lssr-list-mut);
    font-size: 12px;
    font-weight: 400;
    text-overflow: ellipsis;
}
/* Compact rows keep the native address in the link's accessible name (#156). */
${compactRow} {
    min-height: 36px;
    padding-block: 1px 10px;
}
${compactRow}::before { top: 8px; }
${compactRow} .mission-alarm-button { height: 24px; }
${compactRow} .map_position_mover small {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
}
/* The game's vehicle state icon (none, en route, on scene). */
${row} .mission_vehicle_state { grid-area: state; width: 20px; max-width: none; height: 20px; object-fit: contain; }
${row}[data-lssr-patients]::after {
    content: "${'\\1F9D1'}\\FE0E  " attr(data-lssr-patients);
    grid-area: patients;
    color: var(--lssr-list-mut);
    font: 12px ui-monospace, Menlo, monospace;
    white-space: nowrap;
}
${row} .mission_overview_countdown {
    grid-area: time;
    min-width: 0;
    color: var(--lssr-text);
    font: 600 13px ui-monospace, Menlo, monospace;
    text-align: end;
    white-space: nowrap;
}
${row} .mission_overview_countdown:empty { display: none; }
/* Progress: a 6px bar along the bottom of the row. */
${row} .mission_progress {
    position: absolute;
    inset: auto 10px 3px 12px;
    height: var(--lssr-list-bar);
    margin: 0;
    border-radius: 0;
    background: var(--lssr-surface-3);
    box-shadow: none;
}
${row} .mission_progress .progress-bar { background-image: none; box-shadow: none; }
${row} .mission_progress .progress-striped-inner { display: none; }
${row} .progress-bar-danger { background-color: var(--lssr-error); }
${row} .progress-bar-warning { background-color: var(--lssr-warning); }
${row} .progress-bar-success { background-color: var(--lssr-success); }
/* Missing vehicles and personnel: a red-tinted box below the name. Pumping, patients and prisoners stay in the
   markup for assistive technology and the mission window. */
${row} :is([id^="mission_missing_short_"], [id^="mission_pump_progress_"], [id^="mission_patients_"], [id^="mission_prisoners_"]) {
    display: none;
}
${row} [id^="mission_missing_"]:not([id^="mission_missing_short_"]) {
    grid-area: need;
    margin: 4px 0 0;
    padding: 2px 8px;
    border: 0;
    border-inline-start: 2px solid var(--lssr-error);
    border-radius: 0;
    background: color-mix(in oklab, var(--lssr-error) 14%, var(--lssr-surface));
    background-image: none;
    box-shadow: none;
    color: var(--lssr-text);
    font-size: 12px;
}
${row} [id^="mission_missing_"]:not([id^="mission_missing_short_"]):is(:empty, [style*="display: none"]) { display: none; }
${row} [id^="mission_missing_"] :is(b, strong) { color: inherit; }

@media (prefers-reduced-motion: no-preference) {
    ${row}.lssr-list-new { animation: lssr-list-flash 1.2s ease-out 3; }
}
@keyframes lssr-list-flash { from { background-color: color-mix(in oklab, var(--lssr-success) 35%, var(--lssr-surface)); } }`;
