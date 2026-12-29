// The SimModus look of v1 (src/layout/21-sim-styles.js) over the v2 panels: square
// SimDispatcher shapes, 28px buttons without borders, tabs on a darker strip, monospace
// numbers and full-height status tiles. Loaded last; it only styles the shipped
// SimModus layout and never hides a native counter.
const s = '.mw-stage[data-sim-mode]';
const a = `${s} #mw-area`;
const fleet = `${a} .mw-live[data-panel=vehicles][data-sim-mode]`;
const aaoStrip = `${a} .mw-live[data-sim-mode][data-panel=aao]:not([data-view=table])`;
const bar = `${a} .mw-live[data-sim-mode] #container_navbar_alarm`;
const mono = 'ui-monospace, Menlo, Consolas, monospace';
export const simStyle = `
/* The window frame keeps 32px free for the game's fixed alarm bar (windows/frame.ts). The mission window docks
   that bar in a panel, so it fills the frame below the title bar. */
body:has(> .lssr-frame-bar) #iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) { height:calc(100vh - var(--lssr-size-head,39px)) !important; }
body:has(> .lssr-frame-bar):has(.breadcrumb) #iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) {
    height:calc(100vh - var(--lssr-size-head,39px) - 10px) !important; }
/* SimModus fits the stage to the window: no gap above it, and game rows left below it that hold only headings and
   notices (no controls) stay out of view, so the window shows no second scrollbar. */
#iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) { gap:0; }
#iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) > :is(.row, .clearfix, div:empty) { margin-block:0 !important; }
#iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) > .row > * { padding-block:0; min-height:0; }
#iframe-inside-container.mw-host:has(> .mw-stage[data-sim-mode]) > .row > [id^=col_] > :is(.vehicles-at-mission-heading:not(:has(a, button, input, select, form)), .alert-info:not(:is(a, button, [role=button], [tabindex])):not(:has(a, button, input, select, textarea, form, .btn, [tabindex], [role=button])), br) { display:none; }
${s} { --mw-mono:${mono}; --mw-tint:color-mix(in srgb,var(--lssr-text) 10%,transparent);
    --mw-tint-2:color-mix(in srgb,var(--lssr-text) 16%,transparent); }
${s} :is(button,input,select,.btn,.label,.badge) { border-radius:0; }

/* Header: navigation sits at the far left like v1's "Nächster". */
${s} > .mission_header_info > .mw-navigation { order:-2; align-self:stretch; gap:0; border-inline-end:1px solid var(--lssr-line); }
${s} > .mission_header_info > .mw-navigation :is(.btn,button,a) {
    display:inline-flex; align-items:center; gap:4px; height:100%; min-height:37px; margin:0; padding:0 10px; border:0; background:transparent; color:var(--lssr-text);
    font:500 12px var(--lssr-font); font-variant-numeric:tabular-nums; box-shadow:none; }
${s} > .mission_header_info > .mw-navigation :is(.btn,button,a):hover { background:var(--mw-tint); }
${s} > .mission_header_info > .mw-quick { border-inline-end:1px solid var(--lssr-line); }

@media (prefers-reduced-motion:no-preference) {
    ${s} > .mission_header_info :is(button,a), ${a} .mw-sim-frame .mw-tabbar button,
    ${fleet} .mw-free button, ${bar} .btn { transition:background-color .12s,color .12s,filter .12s; }
}
/* Main tabs: a darker strip, left aligned, the open tab joins its pane. */
${a} .mw-sim-frame > .mw-tabs > .mw-tabbar { gap:0; background:var(--lssr-surface-3); border:0; }
${a} .mw-sim-frame > .mw-tabs > .mw-tabbar > button {
    flex:0 0 auto; gap:8px; padding:0 14px; min-height:36px; border:0; color:var(--lssr-muted); font:400 14px var(--lssr-font); }
${a} .mw-sim-frame > .mw-tabs > .mw-tabbar > button:hover { background:transparent; color:var(--lssr-text); }
${a} .mw-sim-frame > .mw-tabs > .mw-tabbar > button[aria-selected=true] {
    background:var(--lssr-surface); color:var(--lssr-text); font-weight:400; }
${a} .mw-sim-frame .mw-counter {
    padding:0 5px; border-radius:0; background:var(--lssr-surface-2); color:var(--lssr-text); font:700 11px/16px var(--lssr-font); }
${a} .mw-sim-frame .mw-tabbar > button[aria-selected=true] .mw-counter:not([data-counter=requests],[data-open-needs]) {
    background:var(--mw-alarm); color:var(--mw-alarm-text); }
${a} .mw-sim-frame .mw-counter:is([data-counter=requests],[data-open-needs]) { background:var(--lssr-error); color:var(--lssr-on-error); font-size:12px; }

/* Left column: sections stack at their own height and the column scrolls, as in v1. */
/* A flex column, so each section keeps its full content height and long lists push the next section down. */
${a} .mw-sim-left:not([data-mwe-track-override]) { flex-direction:column; overflow:auto; scrollbar-width:thin; }
@container (min-width:1000px) { ${a} .mw-sim-left:not([data-mwe-track-override]) { display:flex; } }
${a} .mw-sim-left:not([data-mwe-track-override])[data-open] { display:flex; }
${a} .mw-sim-left:not([data-mwe-track-override]) > * { flex:none; overflow:visible; min-height:0; }
${a} .mw-sim-left:not([data-mwe-track-override]) > * > .mw-live { flex:none; }
${a} .mw-sim-left .mw-panel { border-bottom:1px solid var(--lssr-line); }
${a} .mw-sim-left .mw-panel > .mw-panel-title, ${a} .mw-sim-left .mw-tabbar {
    position:static; min-height:36px; display:flex; align-items:center; padding:6px 10px;
    background:transparent; border-bottom:1px solid var(--lssr-line); font:700 13px var(--lssr-font); }
${a} .mw-sim-left .mw-panel > .mw-panel-body { padding:8px 10px 10px; }
${a} .mw-sim-left .mw-tabbar { padding:0; gap:0; }
${a} .mw-sim-left .mw-tabbar > button { flex:0 0 auto; min-height:35px; padding:0 10px; border-bottom:2px solid transparent;
    color:var(--lssr-muted); font:600 13px var(--lssr-font); background:transparent; }
${a} .mw-sim-left .mw-tabbar > button[aria-selected=true] { color:var(--lssr-text); background:transparent; }
${a} .mw-sim-left .mw-tabbar:not(:has(> button:nth-child(3))) [data-mode=responsive] > .mw-icon + .mw-tab-label { display:inline; }
${a} .mw-sim-left .mw-tabs > .mw-panel > .mw-panel-title { display:none; }
${a} .mw-sim-left:not([data-mwe-track-override]) .mw-tabs > [data-mw-path] { flex:none; }
${a} .mw-sim-left .mw-live > .mw-empty { color:var(--lssr-muted); font-size:12.5px; }
${a} .mw-sim-left .mw-live:has(> .mw-empty:not([hidden])) { padding:8px 10px; }
/* The localized empty line already includes the panel title. Keep its slot in the saved order. */
${a} .mw-sim-left > .mw-panel:has(> .mw-live > .mw-empty:not([hidden])) > .mw-panel-title {
    position:absolute; width:1px; height:1px; min-height:0; overflow:hidden; clip-path:inset(50%); }
/* Keep the player's field order. Only short facts share a line. */
${a} .mw-sim-left .mw-live[data-panel=info] {
    display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; padding:7px 10px 10px; }
${a} .mw-sim-left .mw-live[data-panel=info] > * { grid-column:1/-1; min-width:0; margin:0; }
${a} .mw-sim-left .mw-live[data-panel=info] > :is([data-field=creator],[data-field=created],[data-field=category],
    [data-field=credits],[data-field=sharing],[data-field=source],[data-field=origin]) { grid-column:auto; }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label]:not(:empty) {
    display:flex; flex-wrap:wrap; align-items:baseline; gap:1px 6px; min-height:27px;
    padding:4px 7px; background:var(--lssr-surface); border:1px solid var(--lssr-line);
    font:600 13px/1.35 var(--lssr-font); overflow-wrap:anywhere; }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label]::before {
    content:attr(data-mw-label); color:var(--lssr-muted); font:500 12px/1.35 var(--lssr-font); }
${a} .mw-sim-left .mw-live[data-panel=info] > [data-field=sharing]:has(> .alert-info) { grid-column:1/-1; }
${a} .mw-sim-left .mw-live[data-panel=info] [data-shared]::after {
    content:"✓" / ""; margin-inline-start:auto; color:var(--lssr-text); }
${a} .mw-sim-left .mw-live[data-panel=info] [data-field=overlay]:not(:empty) {
    border-inline-start:3px solid var(--lssr-warning); }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label] a {
    min-width:0; color:var(--lssr-text); text-decoration:underline; text-underline-offset:2px; }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label] a:hover { color:var(--lssr-primary); }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label] .mwe-sample-line { padding:0; border:0; font:inherit; }
${a} .mw-sim-left .mw-live[data-panel=info] [data-mw-label] .mwe-sample-line b { display:none; }

/* Mission title and the personnel on scene as small monospace chips. */
${a} .mw-sim-left .mw-panel[data-panel=info] .mw-panel-body { padding-top:0; }
/* In a window the title bar carries the mission name, so the game's own address line beside the icon becomes the
   heading, and the panel's copy of the address steps aside. */
${a} .mw-sim-left #mission_general_info:has(> #missionH1.lssr-bar-source) > small {
    color:var(--lssr-text); font:600 14px/1.3 var(--lssr-font); }
${a} .mw-sim-left .mw-panel[data-panel=info]:has(#mission_general_info > #missionH1.lssr-bar-source + small:not(:empty)) .mw-live > [data-field=address] { display:none; }
${a} .mw-sim-left #amount_of_people { margin-top:6px; display:flex; flex-wrap:wrap; gap:4px; float:none; line-height:1.4; }
${a} .mw-sim-left #amount_of_people .amount_of_people_label {
    display:inline-flex; gap:5px; padding:1px 6px; border:1px solid var(--lssr-line); background:var(--lssr-surface);
    font:600 11px var(--mw-mono); }
${a} .mw-sim-left #amount_of_people .label { padding:0; background:none; color:inherit; font:inherit; }
${a} .mw-sim-left #amount_of_people .amount_of_people_label:has(.label-danger) {
    color:var(--lssr-error-text); border-color:color-mix(in srgb,var(--lssr-error) 50%,transparent); }

/* Let long names wrap independently of the count. In the narrow column put the ETA below the name. */
${a} .mw-sim-left .mw-comparison > div {
    display:grid; grid-template-columns:16px minmax(0,1fr) auto auto; gap:2px 6px; align-items:baseline;
    padding:5px 0; font-size:13px; overflow-wrap:anywhere; }
${a} .mw-sim-left .mw-comparison > div::before { content:"⊗"; color:var(--lssr-error-text); }
${a} .mw-sim-left .mw-comparison > div > strong { grid-area:1/4; font:600 13px var(--mw-mono); }
${a} .mw-sim-left .mw-comparison > div > strong[data-label]::after { content:" " attr(data-label); text-transform:lowercase; }
${a} .mw-sim-left .mw-comparison > div > .mw-pending {
    grid-area:1/3; color:var(--lssr-warning-text); font:600 12px var(--mw-mono); }
${a} .mw-sim-left .mw-live[data-panel=missing] { container:requests / inline-size; }
@container requests (max-width:350px) {
    ${a} .mw-sim-left .mw-comparison > div > .mw-pending { grid-area:2/2/auto/5; }
}
${a} .mw-sim-left .mw-comparison > div[data-pending=all]::before { content:"◷"; color:var(--lssr-warning-text); }
${a} .mw-sim-left .mw-comparison > div[data-pending=all] > strong { color:var(--lssr-warning-text); }
${a} .mw-sim-left .mw-original-notice { color:var(--lssr-muted); font-weight:500; }

/* Selection and alarm controls share one 44px strip. */
${a} .mw-split:has(> .mw-panel[data-panel=selection]):has(> .mw-panel[data-panel=dispatch]) {
    display:flex !important; align-items:stretch; gap:0; background:var(--lssr-surface); border-bottom:1px solid var(--lssr-line); }
${a} .mw-split > .mw-panel[data-panel=selection]:has(> .mw-live[data-sim-mode]) { flex:1 1 0; min-width:250px; border:0; overflow:hidden; }
${a} .mw-split > .mw-panel[data-panel=dispatch]:has(> .mw-live[data-sim-mode]) { flex:0 1 auto; min-width:0; border:0; overflow:visible; }
/* The count sits above the estimate of what is still missing, so the estimate gets the whole width. */
${a} .mw-live[data-sim-mode][data-panel=selection] {
    flex-direction:column; align-items:stretch; justify-content:center; gap:2px; padding:4px 10px; min-height:44px; flex-wrap:nowrap; }
${a} .mw-live[data-sim-mode][data-panel=selection] [data-field=summary] { font:700 14px var(--lssr-font); white-space:nowrap; }
/* The count and the response choice share the first line; the estimate of what is still missing gets the second. */
${a} .mw-live[data-sim-mode][data-panel=selection]:has(> [data-field=response]) {
    display:grid; grid-template-columns:auto minmax(0,1fr); align-content:center; column-gap:12px; }
${a} .mw-live[data-sim-mode][data-panel=selection] > :not([data-field=summary],[data-field=response]) { grid-column:1 / -1; }
${a} .mw-live[data-sim-mode][data-panel=selection] > [data-field=response] { justify-self:start; align-self:center; }
/* The response control follows the selection panel in every layout. */
.mw-stage .mw-response { display:inline-flex; }
.mw-stage .mw-response > button {
    display:inline-flex; align-items:center; gap:5px; min-height:24px; padding:0 7px; border:1px solid var(--lssr-line); border-radius:0;
    background:var(--lssr-surface); color:var(--lssr-text); font:600 11.5px var(--lssr-font); box-shadow:none; white-space:nowrap; }
/* The foreground follows the skin, including light red fills in dark mode. */
.mw-stage .mw-response > button[aria-pressed=true] {
    background:var(--lssr-error); border-color:transparent; color:var(--lssr-on-error); }
/* Off reads as the project's diagonal stroke, as on the mission filters. */
.mw-stage .mw-response > button[aria-pressed=false] {
    background-image:linear-gradient(to top right, transparent calc(50% - .75px), currentColor calc(50% - .75px),
        currentColor calc(50% + .75px), transparent calc(50% + .75px)); }
.mw-stage .mw-response > button:focus-visible { outline:2px solid var(--lssr-text); outline-offset:1px; }
${a} .mw-live[data-sim-mode][data-panel=selection] [data-field=summary] b {
    padding:0 5px; margin-inline-start:6px; background:var(--lssr-surface-3); font:700 11px/16px var(--lssr-font); }
${a} .mw-live[data-sim-mode][data-panel=selection] > small {
    max-height:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--lssr-error-text); font:600 11px/14px var(--lssr-font); }
${bar} { flex-wrap:wrap; justify-content:flex-end; gap:6px; padding:6px 10px; min-height:44px; height:100%; box-sizing:border-box; background:transparent; }
/* The game wraps its own controls in Bootstrap navbar boxes; they join the strip as they are. */
${bar} :is(.container-fluid,.navbar-header,.navbar-header > .flex-row,.navbar-header > .btn-group) { display:contents; }
${bar} #navbar-alarm-spacer, ${bar} :is(#mission_previous_mission_btn,#mission_next_mission_btn) { display:none; }
${bar}:has(#alert_btn:not([hidden],.hidden,:disabled)) #mission_alarm_btn { display:none; }
/* The form repeats alarm and alarm-and-next at the top of the list. The strip holds the bar's own, so the form's
   copy steps aside only while the bar offers both and the window is wide enough for the bar's desktop controls. */
@media (min-width:768px) {
${s}:has(#container_navbar_alarm :is(#alert_btn,#mission_alarm_btn):not([hidden],.hidden)):has(#container_navbar_alarm .alert_next:not(.alert_next_alliance,.visible-xs,[hidden],.hidden)) #mission-form > .pull-right:has(> #dispatch_buttons) { display:none; }
}
${bar} > :not(.btn,button,a,.lssr-first-responder,.container-fluid) {
    flex:0 1 auto; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:12px; }
${bar} :is(.btn,.lssr-first-responder) { flex:none; white-space:nowrap; max-width:none; }
${bar} .lssr-first-responder:has(> .lssr-fr-warning:not(:empty)) { max-width:100%; white-space:normal; }
${bar} .btn { min-height:28px; height:28px; padding:0 12px; border:0; border-radius:0; box-shadow:none;
    display:inline-flex; align-items:center; gap:6px; font:600 12px/1 var(--lssr-font); }
${bar} .btn-default { background:var(--mw-tint); color:var(--lssr-text); }
${bar} .btn-default:not(:disabled):hover { background:var(--mw-tint-2); }
${bar} .lssr-first-responder > button.btn.btn-default { background:var(--mw-fr); color:var(--mw-fr-text); }
${bar} .lssr-first-responder > button.btn.btn-default:not(:disabled):hover { filter:brightness(1.08); }
${bar} .lssr-first-responder > button[aria-describedby] { box-shadow:inset 0 -3px var(--mw-share); }
${bar} :is(#alert_btn,#mission_alarm_btn,.alert_next,#alert_next_btn,.alert_next_alliance):not(:disabled):hover { filter:brightness(1.08); }
${bar} [data-mw-action=suggest] { order:1; box-shadow:inset 0 0 0 1px var(--lssr-primary); background:transparent; }
${bar} [data-mw-action=clear] { order:2; width:28px; padding:0; justify-content:center; }
${bar} :is(#alert_btn,#mission_alarm_btn) { order:3; margin-inline-start:4px; }
${bar} :is(.alert_next,#alert_next_btn):not(.alert_next_alliance) { order:4; margin-inline-start:-4px;
    background:var(--mw-alarm); color:var(--mw-alarm-text); box-shadow:inset 1px 0 color-mix(in srgb,var(--mw-alarm-text) 35%,transparent); }
${bar} :is(.alert_next,#alert_next_btn,.alert_next_alliance) > img { display:none; }
${bar} .alert_next_alliance { order:5; }
${bar} .lssr-first-responder { order:6; display:inline-flex; gap:1px; margin-inline-start:4px; padding-inline-start:8px;
    border-inline-start:1px solid var(--lssr-line); }
${bar} #lightbox_close_inside { order:7; background:transparent; color:var(--lssr-muted); }
${bar} [data-mw-short] { font-size:0; gap:0; }
${bar} [data-mw-short=""] { width:28px; min-width:28px; padding:0; justify-content:center; }
${bar} [data-mw-short]:not([data-mw-short=""]) { padding:0 8px; }
${bar} [data-mw-short=""]::before { margin:0; }
${bar} [data-mw-short]::after { font:700 12px/1 var(--lssr-font); }
${bar} [data-mw-short] .badge { font-size:11px; }
${bar} .btn:is(:disabled,.disabled) { opacity:1; filter:saturate(.3); color:color-mix(in srgb,currentColor 55%,transparent); }

/* When Bootstrap switches to the form's own alarm controls, give the group
   its own line so the category tabs never run underneath it. */
@media (max-width:767px) {
    ${fleet} #mission-form > .pull-right:has(> #dispatch_buttons) { float:none !important; display:flex; justify-content:flex-end; padding:3px 8px; }
    ${fleet} #dispatch_buttons { display:inline-flex; gap:1px; }
    ${fleet} #dispatch_buttons > :is(#alert_btn,#alert_next_btn) {
        display:inline-flex; align-items:center; justify-content:center; padding:0 10px; min-height:28px; margin:0;
        border:0; border-radius:0; background:var(--mw-alarm); color:var(--mw-alarm-text); font:600 12px var(--lssr-font); }
    ${fleet} #alert_next_btn .glyphicon-arrow-right::before { content:'→' / ''; }
}
${a} .mw-split:has(> .mw-panel[data-panel=aao] > .mw-live[data-sim-mode]:not([data-view=table],[data-mw-expanded])) { --mw-aao-height:74px; }
@container (max-width:1199px) {
    ${bar} { gap:4px; padding:4px 6px; }
    ${bar} .btn:not([data-mw-short]) { padding-inline:8px; }
}
/* Free vehicles: v1's filter strip, chips and the list grid. */
${fleet} .mw-free { min-height:38px; padding:4px 10px; gap:6px; border-top:4px solid var(--lssr-surface-3);
    border-bottom:1px solid var(--lssr-line); background:var(--lssr-surface-2); font-size:12px; }
${fleet} .mw-free :is(button,input) { min-height:28px; border-radius:0; font-size:12px; }
${fleet} .mw-free button { border:0; background:transparent; color:var(--lssr-muted); }
${fleet} .mw-free button:hover { color:var(--lssr-text); }
${fleet} .mw-free button:is([aria-pressed=true],[aria-expanded=true]) {
    background:var(--lssr-primary); color:var(--lssr-on-primary); }
${fleet} .mw-free input { flex:1 1 180px; background:var(--lssr-surface); padding-inline:10px; }
${fleet} .mw-loaded { font-size:12px; color:var(--lssr-warning-text); font-weight:600; }
${fleet} #mission-form tr[data-mw-fit] > td[data-mw-column=vehicle] {
    box-shadow:inset 3px 0 var(--lssr-success); background:color-mix(in srgb,var(--lssr-success) 8%,transparent); }
${fleet} #mission-form tr[data-mw-fit] .mission_vehicle_label::before { content:'✓ '; color:var(--lssr-success-text); }
${fleet} #mission-form .missing_vehicles_load {
    display:flex; align-items:center; justify-content:center; gap:6px; min-height:32px; margin:0; border:0; border-radius:0;
    background:color-mix(in srgb,var(--lssr-info) 12%,var(--lssr-surface)); color:var(--lssr-text); font:600 12px var(--lssr-font);
    box-shadow:inset 3px 0 var(--lssr-info); text-shadow:none; }
${fleet} #mission-form .missing_vehicles_load:hover { background:color-mix(in srgb,var(--lssr-info) 20%,var(--lssr-surface)); }
${fleet} #mission-form #tabs { background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line); padding:0 6px; }
${fleet} #mission-form #tabs > li > a { padding:4px 9px; font-size:12px; color:var(--lssr-muted); background:transparent; border-bottom-width:2px; }
${fleet} #mission-form #tabs > li.active > a { color:var(--lssr-text); background:transparent; font-weight:600; }
${fleet} #mission-form thead tr.mw-columns > th { min-height:30px; background:var(--lssr-surface); font:500 12.5px var(--lssr-font); }
${fleet} #mission-form tbody tr.mw-columns { min-height:42px; box-shadow:inset 0 -1px var(--lssr-line); }
${fleet} #mission-form tr.mw-columns > td { min-height:0; border:0; background:transparent; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=status] { flex-basis:var(--mw-fms,42px); align-self:stretch; }
${fleet}[data-status=square] #mission-form tr.mw-columns > [data-mw-column=status] :is(.building_list_fms,span,label) {
    width:var(--mw-fms); height:100%; display:grid; place-items:center; margin:0; border-radius:0;
    font:700 20px/1 var(--lssr-font); }
/* Leave two lines for a roll-off container and its carrier without growing the row. */
${fleet}[data-status=square] #mission-form tr.mw-columns > td[data-mw-column=vehicle] {
    padding-block:0; line-height:17px; }
${fleet}[data-status=square] #mission-form tr.mw-columns > td[data-mw-column=vehicle] label { margin-block:0; }
${fleet} #mission-form tr.mw-columns .mission_vehicle_label { font:600 14px/1.25 var(--lssr-font); }
${fleet} #mission-form tr.mw-columns .mission_building_label { font-size:14px; }
${fleet} #mission-form tr.mw-columns > td[data-mw-time]::before { font:600 13px var(--mw-mono); }
${fleet} #mission-form tr.mw-columns > td[data-mw-column=station],
${fleet} #mission-form tr.mw-columns > th[data-mw-column=station]:not(:has(a,button,input,select),[tabindex],[aria-sort]) { display:none; }
${fleet} #mission-form tr.mw-columns[data-mw-station] { margin-top:29px; }
${fleet} #mission-form tr.mw-columns > [data-mw-column=time] { align-items:end; }
/* Bootstrap hides the normal link and repeats it under each vehicle in narrow windows. */
@media (max-width:767px) {
    ${fleet} #mission-form tr.mw-columns[data-mw-station] > td.hidden-xs[data-mw-distance]:not([hidden],[data-mw-filtered]) {
        display:block !important; }
    ${fleet} #mission-form tr.mw-columns > td[data-mw-column=vehicle] .visible-xs > .mission_building_label {
        display:none !important; }
}
/* Use the game's station cell as the group heading. Keep the text fallback for layouts without that cell. */
${fleet} #mission-form tr.mw-columns[data-mw-station]:has(> td[data-mw-distance]:not([data-mw-filtered],[hidden]))::before { content:""; }
${fleet} #mission-form tr.mw-columns[data-mw-station] > td[data-mw-distance] {
    display:block; position:absolute; inset:-29px 0 auto; height:29px; padding:6px 10px; box-sizing:border-box;
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--lssr-muted);
    font:400 11.5px/17px var(--lssr-font); letter-spacing:.045em; text-transform:uppercase; }
${fleet} #mission-form tr.mw-columns[data-mw-station] > td[data-mw-distance] .mission_building_label {
    display:inline; font:inherit; color:inherit; }
${fleet} #mission-form tr.mw-columns[data-mw-station] > td[data-mw-distance]::after { content:attr(data-mw-distance); }
${fleet} #mission-form tr.mw-columns[data-mw-station]::before {
    top:-29px; height:29px; padding-block:6px; background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line); box-sizing:border-box; font:400 11.5px/17px var(--lssr-font); }
${fleet} #mission-form tr:has(.vehicle_checkbox):hover { background:color-mix(in srgb,var(--lssr-text) 4%,transparent); }
${fleet} #mission-form tr.mw-columns > [data-mw-column=check] { align-self:stretch; padding:0; }
${fleet} #mission-form input.vehicle_checkbox { width:100%; height:100%; min-height:36px; border-radius:0; }
${fleet} #mission-form input.vehicle_checkbox::before { width:16px; height:16px; border-width:1.5px; font:500 14px/1 var(--lssr-font); }
${fleet} #mission-form input.vehicle_checkbox:enabled:hover { border-radius:0; background:var(--mw-tint); }
${fleet} #mission-form input.vehicle_checkbox:checked { color:var(--lssr-warning-text); }

/* Picked vehicles sit above the list in the same grid, marked by a blue edge. */
${a} .mw-live[data-sim-mode] .mw-picked { flex-wrap:nowrap; max-height:180px; overflow:auto; border-bottom:4px solid var(--lssr-surface-3); }
${a} .mw-live[data-sim-mode] .mw-picked > span {
    grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) 18% 44px; align-items:center; min-height:42px; gap:0;
    padding:0 0 0 50px; border:0; border-bottom:1px solid var(--lssr-line); box-shadow:inset 3px 0 var(--lssr-primary);
    font-size:14px; }
${a} .mw-live[data-sim-mode] .mw-picked > span[data-suggested] { box-shadow:inset 3px 0 var(--lssr-warning); }
${a} .mw-selection .mw-pick-reason {
    display:block; font:500 11px/1.35 var(--lssr-font); color:var(--lssr-warning-text);
    white-space:nowrap; text-overflow:ellipsis; overflow:hidden; }
${a} .mw-picked:has(.mw-gaps) { scroll-padding-bottom:90px; }
${a} .mw-picked .mw-gaps {
    position:sticky; bottom:0; flex:none; max-height:90px; overflow:auto; background:var(--lssr-surface); }
${a} .mw-selection .mw-gap {
    display:flex; flex:none; align-items:center; justify-content:space-between; flex-wrap:wrap;
    gap:4px 10px; padding:5px 10px; box-shadow:inset 3px 0 var(--lssr-warning);
    background:color-mix(in srgb,var(--lssr-warning) 7%,var(--lssr-surface));
    border-bottom:1px solid var(--lssr-line); font-size:13px; overflow-wrap:anywhere; }
${a} .mw-selection .mw-gap small { display:block; color:var(--mw-muted); font:12px/1.35 var(--lssr-font); }
${a} .mw-selection .mw-gap button { min-height:28px; padding:3px 9px; white-space:normal;
    font:600 12px var(--lssr-font); color:var(--lssr-text); background:var(--lssr-surface-3); }
${a} .mw-selection .mw-gap button:hover { background:var(--mw-tint-hover); }
${a} .mw-live[data-sim-mode] .mw-picked > span > b { font-weight:600; padding-inline-end:10px; }
${a} .mw-live[data-sim-mode] .mw-picked > span > span { padding-inline:8px; }
${a} .mw-live[data-sim-mode] .mw-picked > span > small { padding-inline:8px; font:600 13px var(--mw-mono); }
${a} .mw-live[data-sim-mode] .mw-picked > span > button {
    align-self:stretch; width:100%; height:auto; padding:0; border:0; background:transparent; color:var(--lssr-warning-text); font-size:20px; }
${a} .mw-live[data-sim-mode] .mw-picked > span > button:hover { background:var(--mw-tint); }

/* AAO strip as in v1. Rules in the player's categories keep their tabs on the same row. */
${aaoStrip} #mission-aao-group > div:has(> #aao-tabs) {
    display:flex; align-items:flex-start; gap:8px; flex:1 1 auto; min-width:0; }
${aaoStrip} #mission-aao-group > div > #aao-tabs { flex:none; border:0; }
${aaoStrip} #mission-aao-group > div > .tab-content { flex:1 1 0; min-width:0; }
${aaoStrip} .tab-pane > .row { display:flex; flex-wrap:wrap; gap:5px; margin:0; }
${aaoStrip} .tab-pane > .row > * { display:contents; }
${aaoStrip} .tab-pane br { display:none; }
${aaoStrip}:not([data-mw-expanded]) .tab-pane > .row {
    flex-wrap:nowrap; overflow-x:auto; scrollbar-width:thin; }
${aaoStrip}:not([data-mw-expanded]) .tab-pane .aao_btn { flex:none; white-space:nowrap; }
${a} .mw-live[data-sim-mode][data-panel=aao] #mission-aao-group > br,
${a} .mw-live[data-sim-mode][data-panel=aao] #mission_aao_no_category:not(:has(.aao_btn)) { display:none; }
${a} .mw-panel[data-panel=aao]:has(> .mw-live[data-sim-mode]) { background:var(--lssr-surface-2); }
/* Expanded categories get their own line so the tab bar does not consume half the list. */
${a} .mw-live[data-sim-mode][data-panel=aao][data-mw-expanded][data-mw-many] #mission-aao-group > div:has(> #aao-tabs) {
    display:block; width:100%; }
${a} .mw-live[data-sim-mode][data-panel=aao][data-mw-expanded][data-mw-many] #mission-aao-group > div > #aao-tabs {
    width:100%; }
/* Folded, the strip is one row that scrolls sideways; a few pixels of padding must not add a vertical scrollbar. */
${a} .mw-panel[data-panel=aao]:has(> .mw-live[data-sim-mode]:not([data-view=table],[data-mw-expanded])) { overflow-y:hidden; }
${a} .mw-live[data-sim-mode][data-panel=aao] #mission-aao-group .btn { border-radius:0; }
`;

const units = `${a} .mw-sim-frame .mw-units`;
export const simUnitsStyle = `
/* Assigned vehicles: one grid for all groups, so columns line up as in v1. */
${a} .mw-sim-frame .mw-panel:has(> .mw-units) > .mw-panel-title { display:none; }
${units} { gap:0; padding:0; font-size:14px; flex-flow:row wrap; align-content:flex-start; }
${units} > :not(a), ${units} .mw-unit-source tr:is([data-mwa-group],[data-mwa-footer]) { flex:1 0 100%; }
${units} > .mw-unit-summary { flex:1 1 auto; align-content:center; min-height:38px; }
${units} > .mw-unit-filter { flex:1 1 190px; max-width:calc(100% - 20px); box-sizing:border-box; }
${units} > .mw-unit-warning { order:-1; }
${units} > a[href*=backalarm] { flex:none; display:inline-flex; align-items:center; min-height:28px; width:auto; margin:6px 0 6px 10px;
    padding:0 12px; border:0; border-radius:0; background:var(--mw-tint); color:var(--lssr-text); font:600 12px var(--lssr-font); text-decoration:none; }
${units} > a[href*=backalarm]:hover { background:var(--mw-tint-2); }
${units} .mw-unit-filter { margin:6px 10px; width:auto; min-height:28px; border-radius:0; font-size:12px; }
${units} .mw-unit-heading { min-height:30px; padding:4px 10px; border-bottom:1px solid var(--lssr-line);
    background:var(--lssr-surface-2); color:var(--lssr-muted); font:600 11.5px var(--lssr-font); letter-spacing:.05em; text-transform:uppercase; }
${units} .mw-unit-heading[data-field=requests][data-active] { color:var(--lssr-error-text); border-inline-start-width:3px; }
/* Bootstrap moves station and owner into detail rows at this viewport width.
   Keep the shared action track for groups with controls and leave other editions intact. */
@media (max-width:767px) {
    ${units}:has(td.hidden-xs[data-mwa-column=station]):not(:has(td[data-mwa-column=station]:not(.hidden-xs))),
    ${units}.mwe-data { --mwa-station:0px; }
    ${units}:has(td.hidden-xs[data-mwa-column=owner]):not(:has(td[data-mwa-column=owner]:not(.hidden-xs))),
    ${units}.mwe-data { --mwa-owner:0px; }
    ${units}.mwe-data :is([data-mwa-column=station],[data-mwa-column=owner]) { display:none; }
}
${units} .mw-unit-source tr[data-mwa-group] {
    grid-template-columns:var(--mwa-sim-track);
    min-height:42px; box-shadow:inset 0 -1px var(--lssr-line); background:var(--lssr-surface) !important; }
${units} .mw-unit-source tr.tablesorter-headerRow { min-height:30px; }
${units} .mw-unit-source tr[data-mwa-group] > * { padding:4px 8px; font-size:14px; border:0; background:transparent !important; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=status] { grid-column:status; align-self:stretch; padding:0 !important; width:auto !important; min-width:0 !important; }
${units}[data-status=native] .mw-unit-source tr[data-mwa-group] > [data-mwa-column=status] { align-self:center; text-align:center; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=vehicle] { grid-column:vehicle; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
${units} .mw-unit-source tr[data-mwa-group] > :is([data-mwa-column=vehicle],[data-mwa-column=station],[data-mwa-column=owner]) * { white-space:nowrap; display:inline; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=station] { grid-column:station; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=eta] { grid-column:eta; text-align:start; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=crew] { grid-column:crew; text-align:center; font:600 13px var(--mw-mono); }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=owner] { grid-column:owner; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
${units} .mw-unit-source tr[data-mwa-group] > [data-mwa-column=actions] { grid-column:actions; justify-self:end; }
${units} .mw-unit-source tr.tablesorter-headerRow > * { font:500 12.5px var(--lssr-font); color:var(--lssr-text); }
${units}[data-status=square] .mw-unit-source tr[data-mwa-group] > [data-mwa-column=status] .building_list_fms {
    display:grid !important; place-items:center; width:var(--mw-fms); height:100%; margin:0; border-radius:0; font:700 20px/1 var(--lssr-font); }
${units} .mw-unit-source tr[data-mwa-group=requests] { background:color-mix(in srgb,var(--lssr-error) 16%,var(--lssr-surface)) !important; }
${units} .building_list_fms_5 { outline:0; }
${units} td[data-mw-time] { font-size:0 !important; }
${units} td[data-mw-time]::before { content:attr(data-mw-time); content:attr(data-mw-time) / ""; font:600 13px var(--mw-mono); }
/* Arrival times read as SimDispatcher's timeline chips: a small tinted block in the status 3 tone (gold). */
${units} tr[data-mwa-group] > td[data-mwa-column=eta][data-mw-time]::before {
    display:inline-block; padding:1px 6px; background:color-mix(in srgb,var(--lssr-warning) 22%,transparent);
    box-shadow:inset 3px 0 var(--lssr-warning); padding-inline-start:9px; font-size:12.5px; }
${units} td a:not(.btn) { color:var(--lssr-text); font-weight:600; text-decoration:none; }
${units} td[data-mwa-column=vehicle] small { color:var(--lssr-muted); font-weight:400; }
${units} td[data-mwa-column=owner] a:not(.btn) { color:var(--lssr-muted); font-weight:400; }
${units} td a:not(.btn):hover { text-decoration:underline; }
`;

const people = `${a} .mw-sim-frame .mw-live:is([data-panel=patients],[data-panel=prisoners])`;
export const simPeopleStyle = `
${people} { padding:0; }
${people} [data-field=summary] { padding:0; }
${people} :is(#patient_button_form,#prisoner_button_form):not([hidden]),
${people}[data-panel=prisoners] [data-field=list] > .mwp-line:not([hidden]) {
    display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; padding:4px 10px; margin:0;
    background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line); font-size:13px; }
${people} #patient_missing_requirements { margin:0; padding:6px 10px; border-radius:0; overflow-wrap:anywhere; }
${people} .mwp-controls { padding:4px 10px 6px; border-bottom:1px solid var(--lssr-line); }
${people} .mwp-line { gap:6px; }
${people} .mwp-line input { flex-basis:160px; }
${people} :is(.mwp-line input,.mwp-line button,.mwp-commands button,.mission_prisoner .btn-default,#toggle_button,#prisoner_button_form .btn-default) {
    min-height:28px; height:auto; border-radius:0; font-size:12px; }
${people} :is(.mwp-line button,.mwp-commands button,.mission_prisoner .btn-default:not([style*="color"]),#toggle_button,#prisoner_button_form .btn-default) {
    border:0; background:var(--mw-tint); color:var(--lssr-text); font-weight:600; padding:3px 8px; }
${people} :is(.mwp-line button,.mwp-commands button,.mission_prisoner .btn-default:not([style*="color"]),#toggle_button,#prisoner_button_form .btn-default):hover { background:var(--mw-tint-2); }
${people} .mwp-group { background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line); }
${people} .mwp-group > button:first-child { background:transparent; }
${people} .mwp-group > button:first-child:hover { background:var(--mw-tint); }
${people} :is(.mission_patient[data-mwp-row],.mission_prisoner) {
    min-height:42px; margin:0; padding:4px 10px; border-bottom:1px solid var(--lssr-line); font-size:13px; }
${people}[data-view=compact] .mission_patient[data-mwp-row] { gap:4px 10px; align-items:center; }
${people}[data-view=compact] .mission_patient > [data-mwp-field] { flex:0 1 max(95px,calc((100% - 40px) * .18)); }
${people}[data-view=compact] .mission_patient > [data-mwp-field=needs] { flex-basis:max(130px,calc((100% - 40px) * .28)); }
${people} :is([data-mwp-field=name],.prisoner_name) { font-weight:600; font-size:14px; }
${people} :is([data-mwp-field=status],[data-mwp-field=transport],.prisoner_detail) { color:var(--lssr-muted); }
${people} .mwp-percent { font:600 12px var(--mw-mono); }
${people} [data-mwp-field=needs]:not([hidden]) {
    justify-self:start; margin:0; padding:2px 6px; border:0; border-radius:0;
    background:color-mix(in srgb,var(--mwp-color) 16%,var(--lssr-surface)); color:var(--lssr-text); font-size:12px; }
${people} .mwp-commands { margin-inline-start:auto; }
${people}[data-view=compact] #patient_full_view { container-type:inline-size; }
@container (min-width:720px) {
    ${people}[data-view=compact] .mission_patient[data-mwp-row] {
        display:grid; grid-template-columns:repeat(var(--mwp-count),minmax(0,1fr)) 108px; }
    ${people}[data-view=compact] .mission_patient > [data-mwp-field] { grid-column:var(--mwp-index); }
    ${people}[data-view=compact] .mission_patient > .mwp-commands { grid-column:-2; max-width:100%; padding:0; }
    ${people} .mwp-commands button { max-width:100%; white-space:normal; overflow-wrap:anywhere; }
}
${people}[data-view=compact] .mission_prisoner > * + * { margin-inline-start:6px; }
${people} :is(.mission_prisoner,#mission_prisoners) { overflow-wrap:anywhere; }
${people} :is(.mission_prisoner,#mission_prisoners,#prisoner_button_form) :is(.btn,button,select,input) {
    max-width:100%; white-space:normal; overflow-wrap:anywhere; }
${people}[data-view=compact] :is(#mission_prisoners,#prisoner_full_view) .mission_prisoner { padding:5px 10px; }
${people} > .mw-empty { padding-inline:10px; }
`;

const pane = `${a} .mw-sim-frame > .mw-tabs`;
export const simPaneStyle = `
/* An empty tab reads as SimDispatcher's empty state: one quiet line in the middle of the pane. */
${pane} .mw-live:has(> .mw-empty:not([hidden])):not(:has(> :not(.mw-empty,[hidden],.mw-suppressed,script,style))) {
    display:grid; place-items:center; min-height:120px; height:100%; }
${pane} .mw-live:has(> .mw-empty:not([hidden])):not(:has(> :not(.mw-empty,[hidden],.mw-suppressed,script,style))) > .mw-empty {
    color:var(--lssr-muted); font-size:13px; }
/* A two-panel column in a tab gives an empty second panel (prisoners, usually) only its title row. */
${pane} .mw-split[data-kind=column]:has(> :nth-child(2):last-child > .mw-live > .mw-empty:not([hidden])):not(:has(> :first-child:nth-last-child(2) > .mw-live > .mw-empty:not([hidden]))) {
    grid-template-rows:minmax(0,1fr) auto !important; }
${pane} .mw-split[data-kind=column] > .mw-panel:nth-child(2):last-child:has(> .mw-live > .mw-empty:not([hidden])) > .mw-live { display:none; }
${pane} .mw-split[data-kind=column] > .mw-panel:nth-child(2):last-child:has(> .mw-live > .mw-empty:not([hidden])) > .mw-panel-title {
    display:flex; justify-content:space-between; color:var(--lssr-muted); }
${pane} .mw-split[data-kind=column] > .mw-panel:nth-child(2):last-child:has(> .mw-live > .mw-empty:not([hidden])) > .mw-panel-title::after { content:"–"; }
/* A tab with one panel needs no second heading: the tab names it. */
${pane} > .mw-panel > .mw-panel-title { display:none; }
${pane} > .mw-split > .mw-panel > .mw-panel-title {
    min-height:30px; padding:4px 10px; background:var(--lssr-surface-2); color:var(--lssr-muted);
    font:600 11.5px var(--lssr-font); letter-spacing:.05em; text-transform:uppercase; }

/* Actions: SimDispatcher rows, a quiet star, one 28px button per row. */
${pane} .mw-live[data-panel=actions] { padding:0; }
${pane} .mw-action-list { gap:0; }
${pane} .mw-action-list details { gap:0; }
${pane} .mw-action-filters { padding:6px 10px; gap:6px; border-bottom:1px solid var(--lssr-line); }
${pane} .mw-action-list :is(input,button) { min-height:28px; border-radius:0; font-size:12px; }
${pane} .mw-action-list button { border:0; background:var(--mw-tint); font-weight:600; padding:0 12px; }
${pane} .mw-action-list button:not(:disabled):hover { background:var(--mw-tint-2); }
${pane} .mw-action-list summary { min-height:30px; display:flex; align-items:center; gap:6px; padding:4px 10px; list-style:none;
    border-bottom:1px solid var(--lssr-line); color:var(--lssr-muted); font:600 11.5px var(--lssr-font); letter-spacing:.05em; text-transform:uppercase; cursor:pointer; }
${pane} .mw-action-list summary::-webkit-details-marker { display:none; }
${pane} .mw-action-list summary::before { content:"▾"; font-size:10px; }
${pane} .mw-action-list details:not([open]) > summary::before { content:"▸"; }
${pane} .mw-action-list[data-style=compact] { container-type:inline-size; }
${pane} .mw-action-list[data-style=compact] .mw-action-row {
    display:grid; grid-template-columns:var(--mw-star,0px) minmax(0,1fr) 110px minmax(190px,26%); gap:0 10px;
    box-sizing:border-box; padding:5px 10px; min-height:46px; }
${pane} .mw-action-row:has(> button:first-child) { --mw-star:28px; }
${pane} .mw-action-list[data-style=compact] .mw-action-meta { display:contents; }
${pane} .mw-action-list[data-style=compact] .mw-action-meta > :is(strong,small) { grid-column:2; overflow-wrap:anywhere; }
${pane} .mw-action-list[data-style=compact] .mw-action-meta > small:last-child { grid-column:3; grid-row:1 / 3; }
${pane} .mw-action-list[data-style=compact] .mw-action-row > button { grid-row:1 / 3; }
${pane} .mw-action-list[data-style=compact] .mw-action-row > [data-mw-action] { grid-column:4; }
@container (max-width:620px) {
    ${pane} .mw-action-list[data-style=compact] .mw-action-row { grid-template-columns:var(--mw-star,0px) minmax(0,1fr) minmax(0,36%); gap:2px 6px; }
    ${pane} .mw-action-list[data-style=compact] .mw-action-meta > small:last-child { grid-column:2; grid-row:3; }
    ${pane} .mw-action-list[data-style=compact] .mw-action-row > [data-mw-action] { grid-column:3; min-width:0; grid-row:1 / 4; }
}
${pane} .mw-action-row > button:first-child { width:28px; min-width:28px; padding:0; background:transparent; color:var(--lssr-muted); font-size:15px; }
${pane} .mw-action-row > button:first-child[aria-pressed=true] { color:var(--lssr-warning-text); box-shadow:none; }
${pane} .mw-action-meta { min-width:0; }
${pane} .mw-action-meta strong { font-size:13.5px; font-weight:600; }
${pane} .mw-action-meta small { font-size:12px; line-height:1.35; }
${pane} .mw-action-meta small + small { font-size:11px; }
${pane} .mw-action-row:is([data-entry=requests],[data-entry=reload]):has(> [data-mw-action]:enabled) {
    box-shadow:inset 3px 0 var(--lssr-error);
    background:color-mix(in srgb,var(--lssr-error) 7%,var(--lssr-surface)); }
${pane} .mw-action-row > [data-mw-action] { min-width:0; justify-content:center; }
${pane} .mw-action-row > [data-mw-action]:disabled { background:transparent; box-shadow:inset 0 0 0 1px var(--lssr-line); }
${pane} .mw-action-list button[data-mw-action=finish] { border:0; box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--lssr-warning) 60%,transparent); }
${pane} .mw-action-list button[data-mw-action=share]:enabled { background:var(--mw-share); color:var(--mw-share-text); }

`;
