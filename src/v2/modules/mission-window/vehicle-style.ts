const vehicles = '.mw-stage:not([data-sim-mode]) #mw-area .mw-live[data-panel=vehicles]';
const form = `${vehicles} #mission-form`;
const expanded = '.mw-stage #mw-area .mw-live[data-panel=vehicles] :is(#mission-form,[data-field=filters]) button.mw-categories[aria-expanded=true] + #tabs';
const table = `${form} table[id^=vehicle_show_table_]`;

export const vehicleStyle = `
#mw-area .mw-live[data-panel=vehicles] { padding:0; font-size:13px; }
#mw-area .mw-live[data-panel=vehicles] .mw-filters {
    padding:4px 8px; margin:0; gap:4px 8px; background:var(--lssr-surface-2); }
#mw-area .mw-live[data-panel=vehicles] .mw-filters label {
    gap:5px; font-weight:500; white-space:nowrap; }
#mw-area .mw-live[data-panel=vehicles] .mw-filters input[type=number] { flex:0 1 112px; }
#mw-area .mw-live[data-panel=vehicles] .mw-filters select { max-width:100%; }
#mw-area .mw-live[data-panel=vehicles] input[type=checkbox] { accent-color:var(--lssr-primary); cursor:pointer; }
#mw-area .mw-live[data-panel=vehicles] > details:has([data-field=distance]) {
    background:var(--lssr-surface-2); font-size:12px; }
#mw-area .mw-live[data-panel=vehicles] > details:has([data-field=distance]) summary {
    padding:7px 8px; font-weight:600; }
#mw-area .mw-live[data-panel=vehicles]:has(> .mw-filters + details:not([open]) > [data-field=distance]) {
    display:flex; flex-wrap:wrap; align-items:center; background:var(--lssr-surface-2); }
#mw-area .mw-live[data-panel=vehicles] > .mw-filters { flex:1 1 auto; }
#mw-area .mw-live[data-panel=vehicles] > :is([data-field],.mw-empty) {
    flex:1 0 100%; min-width:0; background:var(--lssr-surface); }
#mw-area [data-field=distance] { padding:4px 8px; }
#mw-area [data-field=distance] :is(#group_max_distance,#group_aircraft_max_distance) {
    float:none; margin:0; vertical-align:middle; }
#mw-area [data-field=distance] .btn-group > .btn {
    float:none; margin:2px; padding:3px 6px; font-size:12px; text-decoration:none; }
#mw-area [data-field=distance] .btn-default {
    color:var(--lssr-text); background:var(--lssr-surface); border-color:var(--lssr-field); }
#mw-area [data-field=distance] .btn-success {
    color:var(--lssr-on-success); background:var(--lssr-success); border-color:var(--lssr-success); }
#mw-area [data-field=distance] h4 { display:inline; margin:0 4px 0 0; font:600 12px var(--lssr-font); }
#mw-area #mission-form h4 { margin:0; padding:5px 8px; font:600 13px var(--lssr-font); }
#mw-area #mission-form #h2_free_vehicles:not(:has(*)) {
    position:absolute; width:1px; height:1px; padding:0; overflow:hidden; clip-path:inset(50%); }
#mw-area .mw-live[data-panel=vehicles] #tabs {
    display:flex; gap:2px; padding:0 4px; margin:0; list-style:none; overflow-x:auto; scrollbar-width:thin;
    background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line); }
#mw-area .mw-live[data-panel=vehicles] #tabs > li { flex:none; margin:0; }
#mw-area .mw-live[data-panel=vehicles] #tabs > li > a {
    display:block; white-space:nowrap; padding:5px 8px; margin:0; border:0; border-radius:0;
    border-bottom:2px solid transparent; font:500 12px/1.35 var(--lssr-font);
    text-decoration:none; color:var(--lssr-text); background:transparent; }
#mw-area .mw-live[data-panel=vehicles] #tabs > li.active > a {
    border-color:var(--lssr-primary); font-weight:700; background:var(--lssr-surface); }
#mw-area .mw-live[data-panel=vehicles] #tabs > li > a:is(:hover,:focus-visible) {
    background:var(--lssr-surface-3); color:var(--lssr-text); outline-offset:-2px; }
#mw-area .mw-categories {
    float:right; width:32px; height:32px; padding:0; border:0; border-inline-start:1px solid var(--lssr-line);
    background:var(--lssr-surface-3); color:var(--lssr-text); cursor:pointer; }
@media (max-width:1023px), (max-height:700px) {
    ${form} .mw-categories { height:28px; }
}
.mw-stage[data-sim-mode] #mw-area .mw-categories { height:27px; }
#mw-area .mw-categories::before {
    content:""; display:block; width:8px; height:8px; margin:-3px auto 0;
    border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(45deg); }
#mw-area .mw-categories[aria-expanded=true]::before { transform:rotate(225deg); margin:3px auto 0; }
#mw-area .mw-categories:is(:hover,[aria-expanded=true]) { background:var(--lssr-primary); color:var(--lssr-on-primary); }
#mw-area .mw-categories:focus-visible { outline:2px solid currentColor; outline-offset:-3px; }
${expanded} {
    flex-wrap:wrap; gap:4px; padding:5px; max-height:min(34vh,248px); overflow:auto;
    background:var(--lssr-surface-2); scroll-padding:0; }
${expanded}::before, ${expanded}::after { display:none; }
${expanded} > li { flex:1 1 auto; min-width:0; max-width:100%; }
${expanded} > li > a {
    display:flex; align-items:center; justify-content:center; text-align:center; height:100%;
    white-space:normal; overflow-wrap:anywhere; min-height:28px; padding:4px 8px; border:1px solid var(--lssr-line);
    border-radius:var(--lssr-radius); background:var(--lssr-surface); color:var(--lssr-text); }
${expanded} > li.active > a {
    background:var(--lssr-primary); color:var(--lssr-on-primary); border-color:var(--lssr-primary); font-weight:700; box-shadow:none; }
${expanded} > li > a:is(:hover,:focus-visible) {
    outline:2px solid currentColor; outline-offset:-2px; }
#mw-area #mission-form table[id^=vehicle_show_table_] { border-collapse:collapse; width:100%; margin:0; }
#mw-area #mission-form table[id^=vehicle_show_table_] :is(th,td) {
    padding:4px 6px; border:0; border-bottom:1px solid var(--lssr-line); vertical-align:middle; text-align:left; }
#mw-area #mission-form table[id^=vehicle_show_table_] th {
    font:600 12px/1.4 var(--lssr-font); background:var(--lssr-surface-2); }
#mw-area #mission-form .mission_vehicle_search_input {
    font:13px var(--lssr-font); width:100%; padding:4px 8px; border:1px solid var(--lssr-field);
    background:var(--lssr-surface); color:var(--lssr-text); border-radius:var(--lssr-radius); }
#mw-area #mission-form tr:has(.vehicle_checkbox):hover { background:var(--lssr-surface-2); }
#mw-area #mission-form tr:has(.vehicle_checkbox:checked) { background:var(--lssr-surface-3); }
#mw-area #mission-form .vehicle_checkbox { margin:0; vertical-align:middle; }
/* The game nests the station below the vehicle at the Bootstrap xs breakpoint. */
@media (max-width:767px) {
    #mw-area .mw-live[data-status=square] #mission-form tbody tr td:has(.mission_vehicle_label) { min-width:12em; }
}
#mw-area #mission-form .mission_vehicle_label { margin:0; font:600 13px/1.4 var(--lssr-font); cursor:pointer; }
#mw-area #mission-form a.mission_building_label {
    color:var(--lssr-text); font-weight:400; text-decoration:none; }
#mw-area #mission-form a.mission_building_label:is(:hover,:focus-visible) { text-decoration:underline; }
#mw-area #mission-form td[class*="alarm_distance_"] { font-variant-numeric:tabular-nums; font-weight:600; }
#mw-area .mw-live[data-panel=vehicles] #mission-form tbody tr td[data-mw-time] { font-size:0; min-width:64px; }
#mw-area .mw-live[data-panel=vehicles] #mission-form td[data-mw-time]::before {
    content:attr(data-mw-time); content:attr(data-mw-time) / ""; font:600 12px/1.4 var(--lssr-font); white-space:nowrap; }

${vehicles} .mw-filters {
    padding:5px 8px; gap:4px 8px; border-bottom:1px solid var(--lssr-line); background:var(--lssr-surface-2);
}
${vehicles} > details:has([data-field=distance]) summary { padding-inline:8px; color:var(--mw-muted); }
${vehicles} [data-field=distance] { border-bottom:1px solid var(--lssr-line); }
${vehicles} [data-field=distance] .btn { font-family:var(--mw-mono); }
${vehicles} [data-field=distance] .btn-success { color:var(--mw-share-text); }
${form} > .pull-right:has(> #dispatch_buttons) { float:none !important; text-align:end; }
${form} #dispatch_buttons:not(:empty) { display:inline-flex; gap:2px; padding:4px 8px; }
${form} #dispatch_buttons:empty { display:none; }
${form} #tabs { gap:0; padding:0; background:var(--lssr-surface-3); border:0; }
${form} #tabs > li > a {
    display:flex; align-items:center; min-height:32px; border:0; padding:4px 9px;
    color:var(--mw-muted); font-weight:500;
}
${form} #tabs > li.active > a { color:var(--lssr-text); background:var(--lssr-surface);
    box-shadow:inset 0 -3px color-mix(in srgb,var(--lssr-primary) 65%,var(--lssr-text)); }
${form} #tabs > li > a:is(:hover,:focus-visible) { color:var(--lssr-text); }
${form} .mission_vehicle_search_input { min-height:var(--mw-control); border-radius:0; font:12px var(--lssr-font); }
${table} th {
    height:32px; padding:4px 8px; color:var(--lssr-text); background:var(--lssr-surface); font-weight:600;
}
${table} tr:has(.vehicle_checkbox) { height:var(--mw-row); }
${table} tr.mw-columns:has(.vehicle_checkbox) { height:auto; min-height:var(--mw-row); align-items:stretch; }
${table} tr.mw-columns > :is(td,th) { align-content:center; }
${table} tr:has(.vehicle_checkbox) > td { padding:4px 8px; background:transparent; }
${table} tr:has(.vehicle_checkbox):hover { background:var(--mw-row-hover); }
${table} tr:has(.vehicle_checkbox:checked) {
    background:color-mix(in srgb,var(--lssr-primary) 12%,var(--lssr-surface));
    box-shadow:inset 3px 0 var(--lssr-primary);
}
${table} td:has(.vehicle_checkbox) { text-align:center; }
${table} .vehicle_checkbox { width:16px; height:16px; }
${table} .mission_vehicle_label { font-size:13px; }
${table} td[class*="alarm_distance_"], ${table} td[data-mw-time]::before { font-family:var(--mw-mono); }
${table} td[data-mw-time]::before { font-size:12px; }
@media (max-width:1023px), (max-height:700px) {
    ${vehicles} { --mw-row:34px; }
    ${vehicles}:has(> .mw-filters + details:not([open]) > [data-field=distance]) {
        align-content:start; gap:2px 6px; padding-top:2px;
    }
    ${vehicles}:has(> details:not([open]) > [data-field=distance]) > .mw-filters { display:contents; }
    ${vehicles} > .mw-filters > :first-child { margin-inline-start:5px; }
    ${vehicles} > details:has([data-field=distance]) summary { padding:4px 6px; }
    ${form} #tabs > li > a { min-height:28px; padding:3px 6px; }
    ${table} th { height:26px; padding:2px 4px; }
    ${table} tr:has(.vehicle_checkbox) > td { padding:2px 4px; line-height:1.25; }
}
`;
