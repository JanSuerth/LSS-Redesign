// The SimModus mission list (#146, ported from v1 for #157): one row per mission, grouped by state, with the
// SimDispatcher look. It arranges the game's own nodes with CSS, so the game's counters, filters, sorting and links
// keep working; mount.js adds the group headings, the tools row and the footer. Colours come only from skin tokens.

/** The game's mission states, in the order of the groups. */
export const listStates = /** @type {const} */ (['unattended', 'attended', 'finishing']);

const list = 'body[data-lssr-skin="sim"] #missions_outer';
const body = `${list} #missions-panel-body`;
// Two ids, so these rules outrank the game's own and its dark theme rules for the same elements.
const row = `${body} .missionSideBarEntry > .panel`;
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
    border-radius: 4px;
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
${list} :is(#search_input_field_missions, #missions-sortable-select) {
    border: 1px solid var(--lssr-field);
    border-radius: 0;
    background: var(--lssr-surface);
    box-shadow: none;
    color: var(--lssr-text);
    font-family: var(--lssr-font);
    min-height: 28px;
}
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
${head} > #missions-panel-main {
    container: lssr-list-tabs / inline-size;
    height: 39px;
    box-sizing: border-box;
    display: flex;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 0;
    margin: 0;
    padding: 4px 6px 0;
    border-block-end: 1px solid var(--lssr-line);
    line-height: 1.2;
}
/* The filters stay open: their row replaces the game's switch that folds them away. */
${head} .filters-display-control { display: none; }
${types} {
    display: inline-flex;
    flex: 0 1 auto;
    align-items: center;
    gap: 5px;
    min-width: 24px;
    min-height: 30px;
    margin: 0 0 -1px;
    padding: 4px 9px;
    border: 0;
    border-block-end: 2px solid transparent;
    border-radius: 0;
    background: transparent;
    background-image: none;
    box-shadow: none;
    color: var(--lssr-list-mut);
    font: 400 12.5px/1.2 var(--lssr-font);
    text-decoration: none;
    text-shadow: none;
    white-space: nowrap;
}
/* A shown type is the selected tab; several can be selected, as the game's filters allow. */
${types}.btn-success:not(.btn-danger) {
    border-block-end-color: var(--lssr-primary);
    background: var(--lssr-surface);
    color: var(--lssr-text);
    font-weight: 600;
}
${types}:is(:hover, :focus-visible) { background: color-mix(in oklab, var(--lssr-text) 8%, var(--lssr-surface-2)); color: var(--lssr-text); }
/* The game's type icons are white for its coloured buttons; the difference blend shows them dark on a
   light tab and light on a dark one. */
${types} > img { order: 0; flex: none; mix-blend-mode: difference; }
${types}.btn-danger:not(.btn-success) > img { opacity: 0.6; }
/* The game's own name of the type (its accessible name) is the tab's visible label. */
/* Long names shorten, so the tabs stay on one line. */
${types}::before {
    content: attr(aria-label);
    order: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
}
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
/* Below 600px the tabs show only their icon and count; the name stays the accessible name and the tooltip. */
@container lssr-list-tabs (max-width: 600px) {
    ${types}::before { display: none; }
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
    min-height: 28px;
    margin: 0;
}
${head} > .lssr-list-tools > :is(.mission-sorting, .dropdown) { flex: none; float: none; margin: 0; }
${head} > .lssr-list-tools #missions-sortable-select { width: auto; min-height: 28px; margin: 0; }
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
/* One column of rows: the game's lists only group the nodes, so their missions join one flex column and
   can be ordered by state while each state keeps the game's own sorting. */
${body} {
    display: flex;
    flex-direction: column;
    padding: 0;
    background: var(--lssr-surface);
}
${body} > :is(#mission_list, [id^="mission_list_"]) { display: contents; }
/* The payout and event notes stay on top; the game's other parts, such as the alliance buttons, at the end. */
${body} > :not(:is(#mission_list, [id^="mission_list_"], .lssr-list-group)) { order: 9; }
${body} > :is(#payoutInfo, #eventInfo) { order: -1; }
${listStates.map((state, index) => `
    ${list} #missions-panel-body .lssr-list-group[data-state="${state}"] { order: ${index * 2}; }
    ${list} #missions-panel-body .missionSideBarEntry[data-mission-state-filter="${state}"] { order: ${index * 2 + 1}; }
`).join('')}
${body} .missionSideBarEntry { order: 1; }
${body} .lssr-list-group[data-count="0"] { display: none; }
${body} .lssr-list-group {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 24px;
    margin: 0;
    padding: 0 10px;
    border-block-end: 1px solid var(--lssr-line);
    background: var(--lssr-surface-2);
    color: var(--lssr-list-mut);
    font: 600 12px/1.2 var(--lssr-font);
}
${list} #missions-panel-body .lssr-list-group {
    font-weight: 400;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}
${body} .lssr-list-group > b { color: var(--lssr-text); font-variant-numeric: tabular-nums; }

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
    padding: 5px 10px 11px 12px;
    border: 0;
    border-block-end: 1px solid var(--lssr-line);
    border-radius: 0;
    background: var(--lssr-surface);
    background-image: none;
    box-shadow: inset 4px 0 var(--lssr-row-state);
    color: var(--lssr-text);
}
${row}.mission_panel_red { --lssr-row-state: var(--lssr-error); }
${row}.mission_panel_yellow { --lssr-row-state: var(--lssr-warning); }
${row}.mission_panel_green { --lssr-row-state: var(--lssr-success); }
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
    border-radius: 4px;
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
${row} .mission-alarm-button:is(:hover, :focus-visible)::before { background: var(--lssr-on-primary); }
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
