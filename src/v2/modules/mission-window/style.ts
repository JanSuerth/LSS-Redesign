export const missionStyle = `
#iframe-inside-container.mw-host {
    display:flex; flex-direction:column; gap:5px; background:var(--lssr-page); color:var(--lssr-text);
    box-sizing:border-box; width:100%; height:calc(100dvh - 32px); padding:4px; overflow:auto;
}
.mw-host > .mw-stage {
    display:flex; flex-direction:column; gap:5px; flex:0 0 100%; min-width:0; min-height:0;
}
#iframe-inside-container.mw-host .mw-stage > .mission_header_info {
    display:flex; align-items:center; flex-wrap:wrap; flex:none; gap:6px; margin:0;
    padding:5px 8px; background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line);
}
.mw-host .mission_header_info::before,.mw-host .mission_header_info::after { display:none; }
.mw-host #mission_general_info, .mw-host #mission_progress_info {
    flex:1 1 155px; min-width:0; width:auto; padding:0; float:none; }
.mw-host #mission_general_info { display:flex; gap:6px; align-items:center; }
.mw-host #missionH1 { font:600 16px/1.3 var(--lssr-font); margin:0; }
.mw-host #mission_progress_info { display:flex; align-items:center; gap:6px; font-variant-numeric:tabular-nums; }
.mw-host #mission_progress_info .mission_header_info_progress { flex:1; min-width:64px; }
.mw-host #mission_progress_info .progress { margin:0; background:var(--lssr-surface-3); height:12px; }
.mw-host #mission_progress_info.mw-waiting > :not(.mw-planned) { display:none; }
.mw-tools, .mw-navigation { display:flex; align-items:center; gap:4px; flex:none; }
.mw-original-nav { display:none !important; }
.mw-reply-templates { display:flex; flex-wrap:wrap; gap:4px; margin-block:4px; }
.mw-reply-templates button { white-space:normal; text-align:left; }
#mw-area .mw-selection > small { flex:1 0 100%; color:var(--lssr-muted); }
#mw-area .mw-live :is(#mission_help,#container_navbar_alarm,#mission-aao-group) .btn-default:not([style*="color"]),
#mw-area .mw-live #mission_help.btn-default {
    color:var(--lssr-text); background-color:var(--lssr-surface-2); border-color:var(--lssr-field); }
#mw-area #container_navbar_alarm .btn-success {
    color:var(--lssr-on-success); background-color:var(--lssr-success); border-color:var(--lssr-success); }
#mw-area #container_navbar_alarm .btn:disabled { opacity:.62; }
#mw-area #container_navbar_alarm .btn:focus-visible { outline:2px solid var(--lssr-primary); outline-offset:2px; }
.mw-comparison table { width:100%; table-layout:fixed; font-variant-numeric:tabular-nums; }
.mw-comparison :is(th,td) { text-align:right; padding:2px; border-bottom:1px solid var(--lssr-line); }
.mw-comparison :is(th,td):first-child { text-align:left; width:40%; }
.mw-comparison:not(:empty) ~ #missing_text { margin-top:5px; font-size:12px; }
.mw-counter { display:inline-block; padding:1px 5px; font-size:12px; font-weight:700;
    color:var(--lssr-text); background:var(--lssr-surface-3); border-radius:12px; }
.mw-counter[data-counter=requests] { outline:1px solid var(--lssr-error); }
.mw-live[data-panel=log]:is([data-view=compact],[data-view=table]) #mission_replies {
    display:flex; flex-direction:column; list-style:none; gap:4px; padding:0; margin:4px 0; }
.mw-live[data-panel=log]:is([data-view=compact],[data-view=table]) #mission_replies > li {
    padding:4px 7px; background:var(--lssr-surface-2); border-inline-start:2px solid var(--lssr-line); }
.mw-live[data-panel=log][data-view=table] #mission_replies > li {
    max-width:85%; align-self:flex-start; border-radius:10px 10px 10px 0; }
.mw-live[data-panel=log][data-view=table] #mission_replies > li:is(.own,.own_message,[data-own=true]) {
    align-self:flex-end; border-color:var(--lssr-primary); border-radius:10px 10px 0 10px; }
.mw-navigation:empty { display:none; }
.mw-tools :is(button,select) { font:14px var(--lssr-font); color:var(--lssr-text);
    background:var(--lssr-surface); border:1px solid var(--lssr-field); border-radius:var(--lssr-radius);
    height:30px; cursor:pointer; padding:2px 6px; }
.mw-tools > select { max-width:min(160px,35vw); }
.mw-tools > button { font-size:19px; min-width:30px; }
.mw-tools :is(button,select):hover { background:var(--lssr-surface-2); }
.mw-tools :is(button,select):focus-visible { outline:2px solid var(--lssr-primary); }
#mw-area { display:flex; flex-direction:column; gap:4px; flex:1 1 0; min-height:0; min-width:0; }
#mw-area > .mw-tree { flex:1 1 0; }
#mw-area > .mw-navigation { justify-content:space-between; }
#mw-area #container_navbar_alarm { position:static; inset:auto; display:flex; align-items:center;
    flex-wrap:wrap; gap:4px; margin:0; width:auto; min-height:0; padding:3px; }
#mw-area #container_navbar_alarm > * { min-width:0; max-width:100%; overflow-wrap:anywhere; }
#mw-area #container_navbar_alarm .btn { flex-shrink:0; max-width:100%; }
#mw-area .mw-live[data-panel=vehicles] .mw-filters {
    flex-wrap:nowrap; overflow-x:auto; scrollbar-width:thin; }
#mw-area .mw-live[data-panel=vehicles] .mw-filters > * { flex-shrink:0; white-space:nowrap; }
#mw-area .mw-live[data-panel=vehicles] #tabs { margin-block:0; scrollbar-width:thin; }
#mw-area #mission-form #tabs > li > a:is(:hover,:focus-visible) {
    background:var(--lssr-surface-3); color:var(--lssr-text); }
/* Both native distance groups can contain a long row of links. Keep them
   alongside the filters when they precede the list, respecting custom order. */
#mw-area .mw-live[data-panel=vehicles] > [data-field=distance] {
    display:flex; overflow-x:auto; scrollbar-width:thin; gap:8px; align-items:center; }
#mw-area [data-field=distance] :is(#group_max_distance,#group_aircraft_max_distance) {
    display:flex; flex:none; align-items:center; gap:2px; float:none; margin:0; white-space:nowrap; }
#mw-area [data-field=distance] .btn-group > .btn { float:none; }
#mw-area [data-field=distance] h4 { margin:0; font-size:13px; }
@media (max-height:850px) {
    #mw-area .mw-live[data-panel=vehicles]:has(> .mw-filters + [data-field=distance]:not(.mw-suppressed) + [data-field=list]) {
        display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); column-gap:6px; }
    #mw-area .mw-live[data-panel=vehicles] > [data-field=list] { grid-column:1 / -1; min-width:0; }
    #mw-area #mission-form h4 { margin:0; font-size:14px; }
    #mw-area #mission-form thead th { padding-block:2px; }
    #mw-area > .mw-navigation .btn, #mw-area #container_navbar_alarm .btn { margin-block:0; }

    #mw-area #container_navbar_alarm { gap:3px; }
    #mw-area #container_navbar_alarm .btn { font-size:12px; line-height:1.3; padding:4px 6px; }
    #mw-area #container_navbar_alarm [data-mw-short] { font-size:0; }
    #mw-area #mission-form thead th { font-size:12px; line-height:1.25; }
    #mw-area .mw-panel-title { padding:2px 6px; }
    #mw-area .mw-live:not([data-panel=dispatch]) { padding:3px; }
    #mw-area .mw-filters { margin-bottom:2px; }
}
#mw-area .mw-panel-body > :is(.row,.col-lg-6) { margin:0; width:auto; float:none; }
.mw-host > .row:has(#col_left:empty):has(#col_right:empty) { display:none; }
.mw-host > .row { margin-inline:0; }
.mw-host > :not(.mw-stage) { flex-shrink:0; }
`;
