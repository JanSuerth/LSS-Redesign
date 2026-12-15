export const missionStyle = `
#iframe-inside-container.mw-host {
    display:flex; flex-direction:column; gap:5px; background:var(--lssr-page); color:var(--lssr-text);
    box-sizing:border-box; width:100%; height:calc(100dvh - 32px); padding:4px; overflow:auto;
}
#iframe-inside-container.mw-host > .mission_header_info {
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
#mw-area { display:flex; flex-direction:column; gap:4px; flex:1 0 320px; min-height:0; min-width:0; }
#mw-area > .mw-tree { flex:1 1 0; }
#mw-area > .mw-navigation { justify-content:space-between; }
#mw-area #container_navbar_alarm { position:static; inset:auto; display:flex; align-items:center;
    flex-wrap:wrap; gap:4px; margin:0; width:auto; min-height:0; padding:5px; }
#mw-area .mw-panel-body > :is(.row,.col-lg-6) { margin:0; width:auto; float:none; }
.mw-host > .row:has(#col_left:empty):has(#col_right:empty) { display:none; }
.mw-host > .row { margin-inline:0; }
.mw-host > :not(#mw-area) { flex-shrink:0; }
`;
