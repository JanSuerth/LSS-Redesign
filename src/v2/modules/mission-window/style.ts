const stage = '.mw-stage:not([data-sim-mode])';
const area = `${stage} #mw-area`;
const dispatch = `${area} #container_navbar_alarm`;

export const missionStyle = `
#iframe-inside-container.mw-host {
    display:flex; flex-direction:column; gap:0; background:var(--lssr-page); color:var(--lssr-text);
    box-sizing:border-box; width:100%; padding:0; padding-inline:0 !important; overflow:auto;
}
/* Standalone missions receive an inline height:auto from the game. Keep a definite
   height for the percentage-sized stage. Framed missions reserve their own title bar. */
body:not(:has(> .lssr-frame-bar)) #iframe-inside-container.mw-host {
    height:calc(100dvh - 32px) !important;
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
.mw-navigation > [data-mw-nav][hidden], .mw-original-nav { display:none !important; }
/* Keep the native chat checkbox clear of the reply field directly below it. */
body[data-lssr-skin=game] ${area} #new_mission_reply .mission_reply_alliance_chat label {
    min-height:26px; padding-bottom:5px; }
.mw-reply-templates { display:flex; flex-wrap:wrap; gap:4px; margin-block:4px; }
.mw-reply-templates button { white-space:normal; text-align:left; }
#mw-area .mw-live :is(#mission_help,#container_navbar_alarm,#mission-aao-group) .btn-default:not([style*="color"]),
#mw-area .mw-live #mission_help.btn-default {
    color:var(--lssr-text); background-color:var(--lssr-surface-2); border-color:var(--lssr-field); }
#mw-area #container_navbar_alarm .btn-success {
    color:var(--lssr-on-success); background-color:var(--lssr-success); border-color:var(--lssr-success); }
#mw-area #container_navbar_alarm .badge.vehicle_amount_selected {
    background-color:var(--lssr-surface); color:var(--lssr-text); font-variant-numeric:tabular-nums; }
#mw-area #container_navbar_alarm .btn:disabled { opacity:.62; }
#mw-area #container_navbar_alarm .btn:focus-visible { outline:2px solid var(--lssr-text); outline-offset:2px; }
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
.mw-live[data-panel=log][data-view=table] #mission_replies > li:is(.own,.own_message,[data-own=true],[data-mw-own]) {
    align-self:flex-end; border-color:var(--lssr-primary); border-radius:10px 10px 0 10px; }
.mw-navigation:empty { display:none; }
.mw-tools :is(button,select) { font:14px var(--lssr-font); color:var(--lssr-text);
    background:var(--lssr-surface); border:1px solid var(--lssr-field); border-radius:var(--lssr-radius);
    height:30px; cursor:pointer; padding:2px 6px; }
.mw-tools > select { max-width:min(160px,35vw); }
.mw-tools > button { font-size:19px; min-width:30px; grid-auto-flow:column; }
.mw-tools > button > span { margin-inline-start:4px; font-size:13px; white-space:nowrap; }
@media (max-width:1023px) { .mw-stage[data-sim-mode] .mw-tools > button > span { display:none; } }
@media (max-width:719px) { .mw-tools > button > span { display:none; } }
.mw-tools :is(button,select):hover { background:var(--lssr-surface-2); }
.mw-tools :is(button,select):focus-visible { outline:2px solid var(--lssr-text); }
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
#mw-area .mw-patient-link:not([hidden]) {
    display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; text-align:start; width:100%;
    border:0; border-top:1px solid var(--lssr-line); margin-top:6px; padding:6px 0 2px;
    background:transparent; color:var(--lssr-text); font:12px/1.4 var(--lssr-font); }
#mw-area .mw-patient-link span { white-space:nowrap; }
#mw-area .mw-patient-link::after { content:'→'; content:'→' / ''; margin-inline-start:auto; }
#mw-area .mw-patient-link:hover { background:var(--mw-tint); }
#mw-area .mw-patient-link[data-open-needs] span:last-child b { background:var(--lssr-error); color:var(--lssr-on-error); padding:1px 5px; }
#mw-area .mw-selection { margin:0; align-items:center; min-width:0; flex-wrap:wrap; }
#mw-area .mw-selection > span { max-width:100%; overflow-wrap:anywhere; flex:none; width:auto; }
#mw-area .mw-selection > small { font-size:12px; flex:1 1 100%; color:var(--lssr-muted); }
#mw-area .mw-units tbody td a:not(.btn) { color:var(--lssr-text); text-decoration:none; }
#mw-area .mw-units tbody td a:not(.btn):is(:hover,:focus-visible) { text-decoration:underline; }
#mw-area .mw-units tbody [data-mwa-column=vehicle] a { font-weight:600; }
#mw-area .mw-live[data-panel=info] > [data-field] { margin-block-end:5px; }
${area} .mw-live[data-panel=info] > :is([data-field=origin],[data-field=overlay],[data-field=sharing])::before {
    content:attr(data-mw-label) ' · '; color:var(--lssr-muted); }
#mw-area .mw-live[data-panel=info] [data-field=sharing] > .alert-info {
    display:inline; margin:0; padding:0; border:0; background:none; color:inherit; overflow-wrap:anywhere; }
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
#mw-area .mw-comparison > div > strong { color:var(--lssr-error-text); font-variant-numeric:tabular-nums; }
#mw-area .mw-live #missing_text { margin:0; padding:4px; background:transparent; color:var(--lssr-text); border:0; }
#mw-area .mw-panel[data-panel=missing] .mw-live { padding-block:2px; }
#mw-area .mw-live > .mw-empty { font-size:13px; }
#mw-area .mw-log-empty { margin:0; padding:8px 10px; color:var(--mw-muted,var(--lssr-muted)); font-size:13px; font-style:italic; }
#mw-area [data-field=messages]:has(#mission_replies > li) > .mw-log-empty { display:none; }
#mw-area .mw-live:has(> .mw-empty:not([hidden])) { padding:8px 10px; }
#mw-area .mw-tabbar button:has([data-counter=requests]) .mw-icon { color:var(--lssr-error-text); }
#mw-area :is(.mw-filters input, .mw-unit-filter, .mission_vehicle_search_input)::placeholder {
    color:var(--lssr-muted); opacity:1;
}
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
/* The original columns retain whitespace, anchors and line breaks after their panels move.
   Remove the spacers while keeping unmapped content in the scrollable host. */
.mw-host > .row { margin:0; }
.mw-host > .row > :is(#col_left,#col_right) { padding-block:0; min-height:0; }
.mw-host > .row > :is(#col_left,#col_right) > br { display:none; }
.mw-host > :not(.mw-stage) { flex-shrink:0; }

/* The other mission layouts use the same surfaces, typography and controls as SimModus. */
${stage} {
    --mw-mono:ui-monospace,Menlo,Consolas,monospace;
    --mw-tint:color-mix(in srgb,var(--lssr-text) 10%,transparent);
    --mw-tint-hover:color-mix(in srgb,var(--lssr-text) 16%,transparent);
    --mw-row-hover:color-mix(in srgb,var(--lssr-text) 4%,var(--lssr-surface));
    --mw-muted:color-mix(in srgb,var(--lssr-text) 26%,var(--lssr-muted));
    --mw-control:28px; --mw-heading:36px; --mw-row:42px;
}
${stage} > .mission_header_info { min-height:44px; }
${stage} :is(.mw-tools,.mw-navigation) :is(.btn,button,select),
${area} :is(.btn,button,select,input:not([type=checkbox],[type=radio]),textarea,.label,.badge) {
    border-radius:0;
}
${stage} :is(.mw-tools,.mw-navigation) :is(button,select,.btn),
${area} :is(.mw-filters > button,.mw-live .btn-default:not([style*="color"])),
${area} :is(#mission_help.btn-default,#mission-aao-group .aao_btn.btn-default:not([style*="color"])) {
    min-height:var(--mw-control); padding:4px 8px; border:0; box-shadow:none;
    color:var(--lssr-text); background:var(--mw-tint); font:600 12px/1.3 var(--lssr-font);
}
${stage} :is(.mw-tools,.mw-navigation) :is(button,select,.btn):hover,
${area} :is(.mw-filters > button,.mw-live .btn-default:not([style*="color"])):not(:disabled,.disabled):hover,
${area} #mission-aao-group .aao_btn.btn-default:not([style*="color"],.disabled):hover {
    background:var(--mw-tint-hover);
}
${stage} .mission_header_info .mw-tools button:has(.mw-symbol) { min-width:var(--mw-control); height:var(--mw-control); }
${area} :is(.mw-filters > input,.mw-filters > select,.mw-live .form-control,.mw-reply-templates select) {
    min-height:var(--mw-control); color:var(--lssr-text); background:var(--lssr-surface);
    border:1px solid var(--lssr-field); font:12px/1.3 var(--lssr-font);
}
${stage} :is(.mw-tools,.mw-navigation,.mw-live) :is(button,.btn,input,select,textarea):focus-visible {
    outline:2px solid var(--lssr-text); outline-offset:-2px;
}
/* The inset ring sits on the button fill, including the red response and amber dispatch states. */
${stage} :is(.mw-response > button,#alert_btn,#mission_alarm_btn):focus-visible {
    outline-color:currentColor;
}
${area} .mw-counter {
    padding:0 5px; background:var(--lssr-surface-2); font:700 11px/16px var(--mw-mono);
}
${area} .mw-counter[data-counter=requests] {
    background:var(--lssr-error); color:var(--lssr-on-error);
}
${area} .mw-tabbar button[aria-selected=true] .mw-counter:not([data-counter=requests]) {
    background:var(--mw-alarm); color:var(--mw-alarm-text);
}
${area} .mw-live[data-panel=selection] [data-field=summary] b,
${area} .mw-comparison strong,
${area} #amount_of_people .label { font-family:var(--mw-mono); }
${area} .mw-panel[data-panel=selection] .mw-live {
    align-items:start; padding-block:2px; background:var(--lssr-surface-2);
}
${area} .mw-live[data-panel=selection] [data-field=summary] {
    min-height:var(--mw-control); align-content:center; white-space:nowrap;
}
${area} .mw-selection { row-gap:1px; }
${area} .mw-selection > small { color:var(--mw-muted); line-height:1.2; }
${area} .mw-live[data-panel=info] .amount_of_people_label {
    gap:4px; padding:1px 4px; border:1px solid var(--lssr-line); background:var(--lssr-surface); font-size:11.5px;
}
${area} .mw-live[data-panel=info] #amount_of_people { gap:4px; line-height:1.45; }
${area} #amount_of_people .label { font-size:11px; padding:1px 4px; line-height:1; }
${area} #amount_of_people .label-danger { background-color:var(--lssr-error); color:var(--lssr-on-error); }
${area} #amount_of_people .label-warning { background-color:var(--lssr-warning); color:var(--lssr-on-warning); }
${area} #amount_of_people .label-success { background-color:var(--lssr-success); color:var(--lssr-on-success); }
${area} .mw-comparison > div { padding:5px 0; }
${area} :is(.mw-original-notice,.mw-live .mw-empty) { color:var(--mw-muted); }
${area} #mission_replies li { border-radius:0; }
${area} #mission_replies a { color:color-mix(in srgb,var(--lssr-text) 26%,var(--lssr-link)); }

/* Keep native Bootstrap wrappers in the DOM while the buttons wrap as one bar. */
${dispatch} {
    column-gap:5px; row-gap:6px; min-height:44px; padding:6px 8px;
    background:var(--lssr-surface-2);
}
${dispatch} :is(.container-fluid,.navbar-header,.navbar-header > .flex-row,.navbar-header > .btn-group) { display:contents; }
${dispatch} #navbar-alarm-spacer { display:none; }
${dispatch} .btn, ${dispatch} #mission_alliance_share_btn:not(.btn),
${area} #mission-form #dispatch_buttons > .btn {
    min-height:var(--mw-control); margin:0; padding:4px 8px; border:0; border-radius:0;
    font:600 12px/1.3 var(--lssr-font); white-space:nowrap;
}
${dispatch} #mission_alliance_share_btn:not([hidden]) { display:inline-block; text-decoration:none; }
${dispatch} .btn-default:not([style*="color"]) { color:var(--lssr-text); background:var(--mw-tint); }
${dispatch} .btn-default:not([style*="color"],:disabled,.disabled):hover { background:var(--mw-tint-hover); }
${dispatch} .lssr-first-responder { display:inline-flex; gap:2px; margin:0; }
${dispatch} .lssr-first-responder > button.btn.btn-default {
    color:var(--mw-fr-text); background:var(--mw-fr);
}
${dispatch} .lssr-first-responder > button.btn.btn-default:not(:disabled):hover { background:var(--mw-fr); }
${dispatch} .lssr-first-responder > button[aria-describedby] { box-shadow:inset 0 -3px var(--mw-share); }
${dispatch} :is(.btn,[data-mw-short]):focus-visible { outline-color:currentColor; outline-offset:-2px; }
${dispatch} .btn[data-mw-short] { font-size:0; }
${dispatch} [data-mw-icon][data-mw-short] { min-width:var(--mw-control); min-height:var(--mw-control); }
${dispatch} [data-mw-short=""] { width:var(--mw-control); padding-inline:0; }
${dispatch} [data-mw-short=""]::before { margin:0; }
${dispatch} [data-mw-short]::after, ${dispatch} .badge { font:700 11px/16px var(--mw-mono); }
${dispatch}[data-mw-ready] :is(#alert_btn,#mission_alarm_btn)::after { border-radius:0; }
${dispatch} :is(.btn,.lssr-first-responder) { flex:none; }
${dispatch} :is(.btn,#mission_alliance_share_btn) { max-width:100%; }
${dispatch} :is(.btn,#mission_alliance_share_btn):is(:disabled,.disabled,[aria-disabled=true]) {
    opacity:.62; filter:saturate(.5);
}
${dispatch} > :first-child:not(.btn) { margin-inline-end:0; }
${stage} :is(#container_navbar_alarm,#dispatch_buttons) .btn:not([data-mw-icon]) .glyphicon-arrow-right::before {
    content:"→"; content:"→" / ""; font:600 14px/1 var(--lssr-font);
}
${area} #mission-form #dispatch_buttons > #alert_btn {
    background:var(--mw-alarm); color:var(--mw-alarm-text);
}
${area} #mission-form #dispatch_buttons > .alert_next {
    background:color-mix(in srgb,var(--mw-alarm) 20%,var(--lssr-surface)); color:var(--lssr-text);
    min-width:var(--mw-control);
}
`;
