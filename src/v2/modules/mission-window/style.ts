export const missionStyle = `
#iframe-inside-container.mw-host {
    display:flex; flex-direction:column; gap:5px; background:var(--lssr-page); color:var(--lssr-text);
    box-sizing:border-box; width:100%; height:calc(100dvh - 32px); padding:0; padding-inline:0 !important; overflow:auto;
}
.mw-host > .mw-stage {
    display:flex; flex-direction:column; gap:0; flex:0 0 100%; min-width:0; min-height:0;
}
#iframe-inside-container.mw-host .mw-stage > .mission_header_info {
    display:flex; align-items:center; flex-wrap:wrap; flex:none; gap:6px; margin:0;
    padding:5px 12px; background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line);
}
.mw-host .mission_header_info::before,.mw-host .mission_header_info::after { display:none; }
.mw-host #mission_general_info, .mw-host #mission_progress_info {
    flex:1 1 155px; min-width:0; width:auto; padding:0; float:none; }
.mw-host #mission_general_info { display:flex; gap:6px; align-items:center; }
.mw-host #missionH1 { font:700 16px/1.3 var(--lssr-font); margin:0; text-transform:none; }
.mw-host #mission_progress_info { display:flex; align-items:center; gap:6px; font-variant-numeric:tabular-nums; }
.mw-host #mission_progress_info .mission_header_info_progress { flex:1; min-width:64px; }
.mw-host #mission_progress_info .progress { margin:0; background:var(--lssr-surface-3); height:6px; }
.mw-host #mission_progress_info.mw-waiting > :not(.mw-planned) { display:none; }
.mw-tools, .mw-navigation { display:flex; align-items:center; gap:4px; flex:none; }
.mw-original-nav { display:none !important; }
.mw-reply-templates { display:flex; flex-wrap:wrap; gap:4px; margin-block:4px; }
.mw-reply-templates button { white-space:normal; text-align:left; }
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
    flex-wrap:wrap; gap:5px; margin:0; width:auto; min-height:0; padding:5px 8px; background:var(--lssr-surface-2); border:0; box-shadow:none; }
#mw-area #container_navbar_alarm > * { min-width:0; max-width:100%; overflow-wrap:anywhere; }
#mw-area #container_navbar_alarm .btn { flex-shrink:0; max-width:100%; margin:0; padding:5px 10px;
    min-height:30px; border-radius:var(--lssr-radius); font:600 13px/1.35 var(--lssr-font); text-decoration:none; }
#mw-area #container_navbar_alarm [data-mw-short] { font-size:0; }
#mw-area #container_navbar_alarm::before, #mw-area #container_navbar_alarm::after { display:none; }
#mw-area #container_navbar_alarm > :first-child:not(.btn) { margin-inline-end:auto; font-size:13px; font-weight:600; }
.mw-symbol { width:16px; height:16px; vertical-align:middle; fill:none; stroke:currentColor;
    stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; }
.mw-stage .mission_header_info :is(.mw-quick,.mw-tools) button:has(.mw-symbol) {
    display:inline-grid; place-items:center; background:transparent; border-color:transparent; padding:4px; }
.mw-stage .mission_header_info :is(.mw-quick,.mw-tools) button:has(.mw-symbol):hover { background:var(--lssr-surface-3); }
.mw-stage .mission_header_info .mw-quick { border-inline-start:1px solid var(--lssr-line); padding-inline-start:5px; gap:1px; }
#mw-area .mw-panel:is([data-panel=vehicles],[data-panel=selection]) > .mw-panel-title {
    position:absolute; width:1px; height:1px; padding:0; overflow:hidden; clip-path:inset(50%); }
#mw-area .mw-panel[data-panel=selection] .mw-live {
    display:flex; align-items:center; gap:8px; padding:5px 10px; min-height:100%; font-size:13px; }
#mw-area .mw-live[data-panel=selection] [data-field=summary] { font-weight:600; flex:none; }
#mw-area .mw-selection { margin:0; align-items:center; min-width:0; flex-wrap:wrap; }
#mw-area .mw-selection > span { max-width:100%; overflow-wrap:anywhere; flex:none; width:auto; }
#mw-area .mw-selection > small { font-size:12px; flex:1 1 100%; color:var(--lssr-muted); }
#mw-area .mw-units tbody td a:not(.btn) { color:var(--lssr-text); text-decoration:none; }
#mw-area .mw-units tbody td a:not(.btn):is(:hover,:focus-visible) { text-decoration:underline; }
#mw-area .mw-units tbody [data-mwa-column=vehicle] a { font-weight:600; }
#mw-area .mw-live[data-panel=info] > [data-field] { margin-block-end:5px; }
#mw-area .mw-live[data-panel=info] #amount_of_people { line-height:1.7; }
#mw-area .mw-live[data-panel=info] .amount_of_people_label { display:inline-flex; gap:6px; align-items:center; }
#mw-area .mw-original-notice {
    display:none; border:0; padding:3px 0; min-height:24px; font-size:12px; font-weight:600;
    background:transparent; color:var(--lssr-link); cursor:pointer; }
#mw-area .mw-original-notice::before { content:'▸ '; }
#mw-area .mw-original-notice[aria-expanded=true]::before { content:'▾ '; }
#mw-area .mw-comparison:not(:empty) + .mw-original-notice:not([hidden]) { display:block; }
#mw-area .mw-comparison:not(:empty) + .mw-original-notice:not([hidden])[aria-expanded=false] + #missing_text { display:none; }
#mw-area .mw-comparison > div { display:flex; justify-content:space-between; align-items:center;
    padding:4px 2px; gap:8px; border-bottom:1px solid var(--lssr-line); font-size:13px; }
#mw-area .mw-comparison > div > strong { color:var(--lssr-error); font-variant-numeric:tabular-nums; }
#mw-area .mw-live #missing_text { margin:0; padding:4px; background:transparent; color:var(--lssr-text); border:0; }
#mw-area .mw-panel[data-panel=missing] .mw-live { padding-block:2px; }
#mw-area .mw-live > .mw-empty { font-size:13px; }
#mw-area .mw-live:has(> .mw-empty:not([hidden])) { padding:8px 10px; }
#mw-area .mw-tabbar button:has([data-counter=requests]) .mw-icon { color:var(--lssr-error); }
#mw-area .mw-counter { border-radius:var(--lssr-radius); font-variant-numeric:tabular-nums; }
#mw-area .mw-counter[data-counter=requests] { background:var(--lssr-error); color:var(--lssr-on-error); border:1px solid transparent; }

@media (max-height:850px) {
    #mw-area > .mw-navigation .btn, #mw-area #container_navbar_alarm .btn { margin-block:0; }

    #mw-area #container_navbar_alarm { gap:3px; }
    #mw-area #container_navbar_alarm .btn { font-size:12px; line-height:1.3; padding:4px 6px; }
    #mw-area #container_navbar_alarm [data-mw-short] { font-size:0; }
    #mw-area .mw-panel-title { padding:2px 6px; }
    #mw-area .mw-live:not([data-panel=dispatch],[data-panel=aao],[data-panel=vehicles]) { padding:4px 8px; }
    #mw-area .mw-filters { margin-bottom:2px; }
}
#mw-area .mw-panel-body > :is(.row,.col-lg-6) { margin:0; width:auto; float:none; }
.mw-host > .row:has(#col_left:empty):has(#col_right:empty) { display:none; }
.mw-host > .row { margin-inline:0; }
.mw-host > :not(.mw-stage) { flex-shrink:0; }
`;
