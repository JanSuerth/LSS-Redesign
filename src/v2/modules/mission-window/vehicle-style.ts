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
#mw-area .mw-live[data-view=compact] #mission-form tbody tr td[data-mw-time] { font-size:0; min-width:64px; }
#mw-area .mw-live[data-view=compact] #mission-form td[data-mw-time]::before {
    content:attr(data-mw-time); content:attr(data-mw-time) / ""; font:600 12px/1.4 var(--lssr-font); white-space:nowrap; }
`;
