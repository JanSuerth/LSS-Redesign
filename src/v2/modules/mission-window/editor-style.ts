export const editorCss = `
dialog.lssr-mw-editor {
    position:fixed; inset:0; margin:0; padding:0; border:0; width:100%; height:100%; max-width:none; max-height:none;
    color:var(--lssr-text); background:var(--lssr-page); overflow:hidden; font:14px/1.35 var(--lssr-font);
}
:where(body:has(dialog.lssr-mw-editor[open])) { overflow:hidden !important; }
.lssr-mw-editor *, .lssr-mw-editor { box-sizing:border-box; }
.lssr-mw-editor :is(.mwe-tool,.mwe-bar) :is(button,input,select) {
    font:inherit; line-height:1.3; border-radius:var(--lssr-radius); border:1px solid var(--lssr-field);
    background:var(--lssr-surface); color:var(--lssr-text); padding:3px 6px; min-height:26px; min-width:26px;
}
.lssr-mw-editor button, .lssr-mw-editor summary { cursor:pointer; }
.lssr-mw-editor :is(.mwe-tool,.mwe-bar) button:disabled { cursor:default; opacity:.55; }
.lssr-mw-editor :is(.mwe-tool,.mwe-bar) button:where(:enabled:hover) { background:var(--lssr-surface-2); }
.lssr-mw-editor :focus-visible { outline:2px solid var(--lssr-link); outline-offset:-2px; }
.lssr-mw-editor .mwe-tool summary { font-weight:600; padding:5px 0; min-height:26px; }
.lssr-mw-editor .mwe-canvas { position:relative; }
.lssr-mw-editor .mwe-empty { margin:auto; padding:18px; border:1px dashed var(--lssr-link); }
.lssr-mw-editor .mwe-notice:empty { display:none; }
.lssr-mw-editor [data-mwe-node=new_mission_reply] {
    display:flex; flex-wrap:wrap; align-items:center; gap:4px 12px; padding:6px 8px 8px; font:13px/1.45 var(--lssr-font); }
.lssr-mw-editor [data-mwe-node=new_mission_reply] h4 { flex:auto; margin:0; }
.lssr-mw-editor .mission_reply_alliance_chat { display:flex; align-items:center; gap:6px; min-height:24px; }
.lssr-mw-editor .mission_reply_content { display:flex; flex:1 0 100%; min-width:0; }
.lssr-mw-editor .mission_reply_content input {
    flex:1; min-width:0; background:var(--lssr-surface); color:var(--lssr-text); padding:4px 8px; border:1px solid var(--lssr-field); }
.lssr-mw-editor .mission_reply_content .input-group-addon { display:flex; flex:none; width:auto; }
.lssr-mw-editor .mission_reply_content .btn { background:var(--lssr-primary); color:var(--lssr-on-primary); }
.lssr-mw-editor .progress-bar { display:block; height:100%; background:var(--lssr-success); }
.lssr-mw-editor .mwe-mission-icon {
    display:grid; place-items:center; width:40px; height:40px; flex:none;
    background:var(--mw-tone); color:var(--mw-tone-text);
}
.lssr-mw-editor .mw-sim-left:not([data-mwe-track-override]) > .mw-panel { min-height:min-content; }
.lssr-mw-editor .mwe-data[data-panel=info] .mwe-sample-line { padding:0; border:0; }
.lssr-mw-editor .mwe-current { outline:2px solid var(--lssr-link); outline-offset:-2px; }
.lssr-mw-editor .mwe-bar {
    position:absolute; inset:0 0 auto auto; z-index:2; display:flex; gap:1px;
    background:var(--lssr-surface-2); opacity:0;
}
.lssr-mw-editor .mwe-card:is(:hover,:focus-within) > .mwe-bar { opacity:1; }
@media (hover:none) {
    .lssr-mw-editor .mwe-bar { opacity:1; }
}
.lssr-mw-editor .mwe-bar button { border:0; padding:2px; font-size:16px; }
.lssr-mw-editor [draggable=true]:enabled { cursor:grab; }
.lssr-mw-editor .mwe-sample-line { padding:3px 0; border-bottom:1px solid var(--lssr-line); }
.lssr-mw-editor .mwe-data[data-view=compact] .mwe-sample-line { padding:1px 0; font-size:12px; }
.lssr-mw-editor .mwe-compare { float:right; color:var(--lssr-warning-text); font-variant-numeric:tabular-nums; }
.lssr-mw-editor .mwe-sample-line > b { display:inline-block; min-width:42%; }
.lssr-mw-editor .mw-unit-heading { align-content:center; }
.lssr-mw-editor .mw-live[data-sim-mode] tr.mw-columns { display:flex; }
.lssr-mw-editor :is(tr.mw-columns > :is(th,td),.mw-unit-source th) { text-align:start; }
.lssr-mw-editor .mw-unit-source th[data-mwa-column=crew] { text-align:center; }
@layer {
:where(.lssr-mw-editor .mw-tree) .building_list_fms {
    background:var(--lssr-success); color:var(--lssr-on-success);
}
:where(.lssr-mw-editor .mw-tree) .building_list_fms_3 { background:var(--lssr-warning); color:var(--lssr-on-warning); }
:where(.lssr-mw-editor .mw-tree) .building_list_fms_4 { background:var(--lssr-error); color:var(--lssr-on-error); }
:where(.lssr-mw-editor .mw-tree) .building_list_fms_5 { background:var(--lssr-info); color:var(--lssr-on-info); }
}
.lssr-mw-editor .mw-split { position:relative; }
.lssr-mw-editor .mw-split > .mwe-divider {
    position:absolute; z-index:2; border:0; border-radius:0; padding:0; min-width:0; min-height:0;
    background:transparent; touch-action:none;
}
.lssr-mw-editor .mw-split > .mwe-divider:is(:hover,:focus-visible,:active) { background:var(--lssr-primary); }
.lssr-mw-editor .mw-split[data-kind=row] > .mwe-divider { right:-6px; top:0; bottom:0; width:7px; cursor:col-resize; }
.lssr-mw-editor .mw-split[data-kind=column] > .mwe-divider { bottom:-6px; left:0; right:0; height:7px; cursor:row-resize; }
/* SimModus fixes these tracks in the game. An explicit editor resize previews
   the new sizes in the draft while keeping the preset's panel styling. */
@container (min-width:1000px) {
    .lssr-mw-editor .mw-stage[data-sim-mode] .mw-sim-frame[data-mwe-track-override] {
        grid-template-columns:var(--mwe-tracks) !important;
    }
}
.lssr-mw-editor .mw-stage[data-sim-mode] .mw-sim-left[data-mwe-track-override] {
    grid-template-rows:var(--mwe-tracks) !important;
}
.lssr-mw-editor .mwe-targets {
    position:absolute; inset:0; z-index:3; display:grid; grid-template:repeat(3,minmax(0,1fr))/repeat(3,minmax(0,1fr));
    gap:2px; background:color-mix(in srgb,var(--lssr-surface) 65%,transparent);
}
.lssr-mw-editor .mwe-targets button {
    background:transparent; min-height:0; min-width:0; font-size:16px; padding:0; border:1px dashed var(--lssr-link); color:var(--lssr-link);
}
.lssr-mw-editor .mwe-targets::after {
    content:attr(data-target); pointer-events:none; position:absolute; left:5px; top:3px; font-size:12px;
    background:var(--lssr-surface); color:var(--lssr-text); padding:0 3px; font-weight:600;
}
.lssr-mw-editor .mwe-targets:has(button:is(.mwe-over,:hover,:focus-visible))::before {
    content:""; position:absolute; inset:0; pointer-events:none; outline:2px solid var(--lssr-primary);
    outline-offset:-2px; background:color-mix(in srgb,var(--lssr-primary) 24%,transparent);
}
.lssr-mw-editor .mwe-targets:has([data-zone=left]:is(.mwe-over,:hover,:focus-visible))::before { right:50%; }
.lssr-mw-editor .mwe-targets:has([data-zone=right]:is(.mwe-over,:hover,:focus-visible))::before { left:50%; }
.lssr-mw-editor .mwe-targets:has([data-zone=top]:is(.mwe-over,:hover,:focus-visible))::before { bottom:50%; }
.lssr-mw-editor .mwe-targets:has([data-zone=bottom]:is(.mwe-over,:hover,:focus-visible))::before { top:50%; }
.lssr-mw-editor .mwe-targets button[data-zone=top] { grid-area:1/2; }
.lssr-mw-editor .mwe-targets button[data-zone=bottom] { grid-area:3/2; }
.lssr-mw-editor .mwe-targets button[data-zone=left] { grid-area:1/1/4/2; }
.lssr-mw-editor .mwe-targets button[data-zone=right] { grid-area:1/3/4/4; }
.lssr-mw-editor .mwe-targets button[data-zone=tabs] { grid-area:2/2; }
.lssr-mw-editor .mwe-edges {
    grid-template:27px 1fr 27px/27px 1fr 27px; background:transparent; pointer-events:none; z-index:4;
}
.lssr-mw-editor .mwe-edges > button { pointer-events:auto; background:var(--lssr-surface-2); }
.lssr-mw-editor .mwe-targets button:is(.mwe-over,:enabled:hover,:focus-visible) {
    color:var(--lssr-on-primary); background:var(--lssr-primary); border-style:solid;
}
.lssr-mw-editor .mwe-tool {
    position:absolute; z-index:5; border:1px solid var(--lssr-field); background:var(--lssr-surface);
    box-shadow:0 12px 36px color-mix(in srgb,var(--lssr-text) 20%,transparent);
    border-radius:var(--lssr-radius); display:flex; flex-direction:column; font-size:13px; overflow:hidden;
}
.lssr-mw-editor .mwe-tool .mwe-handle {
    background:var(--lssr-primary); color:var(--lssr-on-primary); border:0; padding:6px 10px;
    font-weight:600; text-align:left; border-radius:0; cursor:move; touch-action:none;
}
.lssr-mw-editor .mwe-handle:focus-visible { outline-color:var(--lssr-on-primary); }
.lssr-mw-editor .mwe-tool > .mwe-line { margin:7px 9px; }
.lssr-mw-editor .mwe-tool > .mwe-line select { max-width:74%; }
.lssr-mw-editor :is(.mwe-controls,.mwe-pages,.mwe-line,.mwe-notice) { display:flex; gap:4px; align-items:center; margin:0; }
.lssr-mw-editor .mwe-pages { gap:0; padding:0 6px; border-bottom:1px solid var(--lssr-line); }
.lssr-mw-editor .mwe-pages button { flex:auto; border:0; padding:5px 3px; border-bottom:3px solid transparent; }
.lssr-mw-editor .mwe-pages button[aria-pressed=true] { border-color:var(--lssr-primary); font-weight:600; color:var(--lssr-link); }
.lssr-mw-editor .mwe-notice { background:var(--lssr-surface-2); padding:3px 8px; justify-content:space-between; }
.lssr-mw-editor .mwe-section { flex:1; overflow:auto; padding:8px; scrollbar-width:thin; }
.lssr-mw-editor .mwe-section > * { margin-bottom:6px; }
.lssr-mw-editor .mwe-section > strong { display:block; padding:4px 0; }
.lssr-mw-editor .mwe-section input[type=search] { width:100%; }
.lssr-mw-editor .mwe-line { min-height:28px; justify-content:space-between; font-weight:400; margin-block:3px; }
.lssr-mw-editor .mwe-line span { margin-right:auto; overflow-wrap:anywhere; }
.lssr-mw-editor .mwe-line :is(input,select) { max-width:50%; min-width:0; }
.lssr-mw-editor .mwe-line input[type=number] { width:65px; margin-left:auto; }
.lssr-mw-editor .mwe-line input[type=number][placeholder] { width:116px; flex:none; }
.lssr-mw-editor .mwe-line input[type=text]:first-child { width:44px; }
.lssr-mw-editor .mwe-line input[type=text]:nth-child(2) { flex:1; }
.lssr-mw-editor .mwe-section > details summary { overflow-wrap:anywhere; }
.lssr-mw-editor .mwe-library { display:grid; gap:4px; }
.lssr-mw-editor .mwe-entry { position:relative; }
.lssr-mw-editor .mwe-entry > button {
    text-align:left; display:grid; grid-template-columns:1fr auto; gap:0 5px;
    width:100%; padding:6px 8px; margin-bottom:3px; border-color:var(--lssr-line); background:var(--lssr-surface-2);
}
.lssr-mw-editor .mwe-entry > button small { grid-column:1/-1; color:var(--lssr-muted); font-size:12px; }
.lssr-mw-editor .mwe-entry > button span { grid-row:1; grid-column:2; font-size:11px; }
.lssr-mw-editor .mwe-entry > .mwe-data {
    display:none; z-index:2; pointer-events:none; background:var(--lssr-surface); border:1px solid var(--lssr-field);
    position:absolute; inset:auto 0 100%; max-height:72px; overflow:hidden;
}
.lssr-mw-editor .mwe-entry:is(:hover,:focus-within) > .mwe-data { display:block; }
.lssr-mw-editor .mwe-controls { border-top:1px solid var(--lssr-line); padding:6px; }
.lssr-mw-editor .mwe-cancel { margin-left:auto; }
.lssr-mw-editor .mwe-controls .mwe-save { background:var(--lssr-primary); color:var(--lssr-on-primary); }
.lssr-mw-editor .mwe-controls .mwe-corner { border:0; padding:0; touch-action:none; cursor:nwse-resize; }
/* Reserve a compact editing strip instead of covering the preview with a toolbox. */
dialog.lssr-mw-editor.mwe-direct[open] { display:grid; grid-template-rows:minmax(0,1fr) auto; }
.mwe-direct .mwe-canvas { min-height:0; }
.lssr-mw-editor.mwe-direct .mwe-tool {
    position:static; flex-direction:row; flex-wrap:wrap; align-items:center; gap:4px 12px;
    padding:7px 12px; border:0; border-top:2px solid var(--lssr-primary); border-radius:0; box-shadow:none;
    max-height:40vh; overflow:auto;
}
.mwe-direct .mwe-tool .mwe-section, .mwe-direct .mwe-tool .mwe-controls {
    display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; padding:0; border:0;
}
.mwe-direct .mwe-tool .mwe-section { flex:1 1 350px; }
.mwe-direct .mwe-tool .mwe-section > * { margin:0; }
.mwe-direct .mwe-tool .mwe-line select { max-width:190px; }
.mwe-direct .mwe-tool .mwe-controls { margin-left:auto; gap:5px; }
.mwe-direct .mwe-tool button { min-height:32px; min-width:32px; }
.mwe-direct .mwe-tool .mwe-save { padding-inline:16px; font-weight:600; }
.mwe-direct .mwe-tool .mwe-notice:not(:empty) { flex:1 0 100%; }
.mwe-direct .mwe-tool:has(.mwe-notice:not(:empty)) .mwe-section { display:none; }
.mwe-direct .mwe-card { cursor:pointer; outline:1px dashed var(--lssr-field); outline-offset:-1px; }
.mwe-direct .mwe-card:is(:hover,.mwe-current,:focus-within) { outline:2px solid var(--lssr-link); outline-offset:-2px; }

@media (hover:hover) {
    .mwe-direct .mwe-targets:not(.mwe-edges):not(:hover,:focus-within,:has(.mwe-over)) { opacity:0; }
}
.mwe-direct .mwe-card > .mwe-data { pointer-events:none; }
.mwe-direct .mwe-card:not(:hover,:focus-within) > .mwe-bar { pointer-events:none; }
@media (hover:none) {
    .mwe-direct .mwe-card:not(:hover,:focus-within) > .mwe-bar { pointer-events:auto; }
}
.lssr-mw-editor .mwe-preview-tag { padding:3px 8px; color:var(--lssr-on-primary); background:var(--lssr-primary);
    font-size:12px; white-space:normal; max-width:190px; border-radius:var(--lssr-radius); }
.lssr-mw-editor:not(.mwe-direct) .mwe-tool .mwe-advanced { margin:6px 9px 0; color:var(--lssr-link); }
.mwe-direct .mwe-data[data-panel=info]:not([data-sim-mode]) > [data-field]:has(.mwe-sample-line) {
    display:inline-block; margin-inline-end:12px; }
.mwe-direct .mwe-data[data-panel=info] .mwe-sample-line { display:inline; }
.mwe-direct .mwe-data[data-panel=missing][data-view=native] > [data-field]:has(.mwe-sample-line) {
    display:inline-block; margin-inline-end:12px; }
.mwe-direct .mwe-card [data-mwe-node=container_navbar_alarm] :is(button,a) {
    background:var(--lssr-surface-2) !important; color:var(--lssr-text) !important;
    border-color:var(--lssr-line) !important; box-shadow:none !important; animation:none !important; }
.mwe-direct .mwe-card .mwe-bar { border-inline-start:1px solid var(--lssr-line); }
@media (min-width:760px) and (max-width:1099px) {
    .lssr-mw-editor.mwe-direct .mwe-tool { min-height:86px; }
}
.mwe-direct .mw-split > .mwe-divider { background:var(--lssr-line); }
.mwe-direct .mw-split > .mwe-divider::after {
    content:''; display:block; margin:auto; border-radius:2px; background:var(--lssr-muted); }
.mwe-direct .mw-split[data-kind=column] > .mwe-divider::after { width:32px; height:3px; }
.mwe-direct .mw-split[data-kind=row] > .mwe-divider::after { height:32px; width:3px; }
`;
