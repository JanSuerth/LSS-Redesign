export const editorCss = `
dialog.lssr-mw-editor {
    position:fixed; inset:0; margin:0; padding:0; border:0; width:100%; height:100%; max-width:none; max-height:none;
    color:var(--lssr-text); background:var(--lssr-page); overflow:hidden; font:14px/1.35 var(--lssr-font);
}
:where(body:has(dialog.lssr-mw-editor[open])) { overflow:hidden !important; }
.lssr-mw-editor *, .lssr-mw-editor { box-sizing:border-box; }
.lssr-mw-editor :is(button,input,select) {
    font:inherit; line-height:1.3; border-radius:var(--lssr-radius); border:1px solid var(--lssr-field);
    background:var(--lssr-surface); color:var(--lssr-text); padding:3px 6px; min-height:26px; min-width:26px;
}
.lssr-mw-editor button, .lssr-mw-editor summary { cursor:pointer; }
.lssr-mw-editor button:disabled { cursor:default; opacity:.55; }
.lssr-mw-editor button:where(:enabled:hover) { background:var(--lssr-surface-2); }
.lssr-mw-editor :focus-visible { outline:2px solid var(--lssr-link); outline-offset:-2px; }
.lssr-mw-editor summary { font-weight:600; padding:5px 0; min-height:26px; }
.lssr-mw-editor .mwe-canvas { display:flex; flex-direction:column; height:100%; position:relative; }
.lssr-mw-editor .mwe-preview { min-height:0; display:flex; flex:1 1 0; padding:5px; }
.lssr-mw-editor .mwe-empty { margin:auto; padding:18px; border:1px dashed var(--lssr-link); }
.lssr-mw-editor :is(.mwe-preview-head,.mwe-preview-foot) {
    display:flex; align-items:center; flex-wrap:wrap; gap:10px; padding:8px 12px; background:var(--lssr-surface);
}
.lssr-mw-editor .mwe-preview-head strong { color:var(--lssr-link); }
.lssr-mw-editor .mwe-preview-head progress { accent-color:var(--lssr-success); width:20%; }
.lssr-mw-editor .mwe-preview-foot:empty,.lssr-mw-editor .mwe-notice:empty { display:none; }
.lssr-mw-editor .mwe-arrows { margin-left:auto; }
.lssr-mw-editor .mw-panel > .mwe-card {
    display:flex; flex-direction:column; min-height:0; padding:0; flex:1 1 auto; position:relative;
}
.lssr-mw-editor .mw-panel:has(> .mwe-current) { outline:2px solid var(--lssr-link); outline-offset:-2px; }
.lssr-mw-editor .mwe-bar {
    display:flex; align-items:center; background:var(--lssr-surface-2); border-bottom:1px solid var(--lssr-line);
    padding:3px; gap:2px; font-size:13px;
}
.lssr-mw-editor .mwe-bar strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-right:auto; }
.lssr-mw-editor .mwe-current > .mwe-bar { color:var(--lssr-link); }
.lssr-mw-editor .mwe-bar button { border:0; padding:2px; font-size:16px; }
.lssr-mw-editor [draggable=true]:enabled { cursor:grab; }
.lssr-mw-editor .mwe-data { padding:5px 8px; overflow:auto; scrollbar-width:thin; font-size:13px; }
.lssr-mw-editor .mwe-data > div { padding:3px 0; border-bottom:1px solid var(--lssr-line); }
.lssr-mw-editor .mwe-data[data-view=compact] > div { padding:1px 0; font-size:12px; }
.lssr-mw-editor .mwe-state {
    display:inline-grid; place-content:center; margin-right:6px; min-width:17px; height:17px; border-radius:var(--lssr-radius);
    background:var(--lssr-success); color:var(--lssr-on-success); font-weight:600; vertical-align:middle;
}
.lssr-mw-editor .mwe-state[data-style=square] { width:26px; height:26px; border-radius:0; }
.lssr-mw-editor [data-sample-field=requests] .mwe-state { background:var(--lssr-error); color:var(--lssr-on-error); }
.lssr-mw-editor [data-sample-field=driving] .mwe-state { background:var(--lssr-warning); color:var(--lssr-on-warning); }
.lssr-mw-editor .mwe-data progress { width:20%; margin-left:8px; accent-color:var(--lssr-success); }
.lssr-mw-editor .mwe-compare { float:right; color:var(--lssr-warning-text); font-variant-numeric:tabular-nums; }
.lssr-mw-editor .mwe-data b { display:inline-block; min-width:42%; }
.lssr-mw-editor .mwe-data[data-panel=dispatch] { display:flex; gap:4px; flex-wrap:wrap; }
.lssr-mw-editor .mwe-data[data-panel=dispatch] > div {
    padding:4px 8px; border-radius:var(--lssr-radius); background:var(--lssr-surface-2); border:1px solid var(--lssr-field);
}
.lssr-mw-editor .mwe-data[data-panel=dispatch] > [data-sample-field=dispatch] {
    background:var(--lssr-primary); color:var(--lssr-on-primary);
}
.lssr-mw-editor .mw-split { position:relative; }
.lssr-mw-editor .mw-split > .mwe-divider {
    position:absolute; z-index:2; border:0; border-radius:0; padding:0; min-width:0; min-height:0;
    background:transparent; touch-action:none;
}
.lssr-mw-editor .mw-split > .mwe-divider:is(:hover,:focus-visible,:active) { background:var(--lssr-primary); }
.lssr-mw-editor .mw-split[data-kind=row] > .mwe-divider { right:-6px; top:0; bottom:0; width:7px; cursor:col-resize; }
.lssr-mw-editor .mw-split[data-kind=column] > .mwe-divider { bottom:-6px; left:0; right:0; height:7px; cursor:row-resize; }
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
`;
