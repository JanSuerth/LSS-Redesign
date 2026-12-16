const actions = '.mw-stage:not([data-sim-mode]) #mw-area :is(.mw-quick,.mw-action-list,.mw-action-options)';

const sim = '.mw-stage[data-sim-mode] #mw-area .mw-sim-frame .mw-action-list';
export const actionStyle = `
.mw-action-sources:not([data-unmapped]), .mw-action-list [hidden], .mw-quick[hidden] { display:none !important; }
.mw-quick, .mw-action-filters, .mw-action-group, .mw-action-row { display:flex; flex-wrap:wrap; align-items:center; gap:4px; min-width:0; }
.mw-quick { margin-inline-start:auto; max-width:100%; }
.mw-live > .mw-quick { border-bottom:1px solid var(--lssr-line); padding-bottom:5px; margin-bottom:5px; }
.mw-navigation:has(.mw-quick) { flex-wrap:wrap; }
.mw-action-list, .mw-action-list details { display:grid; gap:4px; min-width:0; }
.mw-action-list summary { background:var(--lssr-surface-2); font-weight:600; }
.mw-action-list summary::marker { color:var(--lssr-primary); }
.mw-action-filters input { flex:1 1 124px; min-width:0; }
:is(.mw-quick,.mw-action-list,.mw-action-options) :is(input,button) {
    font:inherit; border:1px solid var(--lssr-field); color:var(--lssr-text); background:var(--lssr-surface);
    border-radius:var(--lssr-radius); min-height:30px; min-width:30px; max-width:100%; padding:3px 6px;
    white-space:normal; overflow-wrap:anywhere; }
:is(.mw-quick,.mw-action-list,.mw-action-options) button:not(:disabled) { cursor:pointer; }
:is(.mw-quick,.mw-action-list,.mw-action-options) button:not(:disabled):hover { background:var(--lssr-surface-3); }
:is(.mw-quick,.mw-action-list,.mw-action-options) button[aria-pressed=true] {
    font-weight:600; box-shadow:inset 0 -3px var(--lssr-primary); }
:is(.mw-quick,.mw-action-list,.mw-action-options) :is(button,input,summary):focus-visible { outline:2px solid var(--lssr-primary); outline-offset:-2px; }
:is(.mw-quick,.mw-action-list,.mw-action-options) button:disabled { color:var(--lssr-muted); cursor:default; }
:is(.mw-quick,.mw-action-list) button[data-mw-action=finish] { border-color:var(--lssr-warning); }
.mw-action-row { max-width:100%; }
.mw-action-row > [data-mw-action] { flex:1 1 68px; }
.mw-action-meta { flex:3 1 130px; }
.mw-action-meta small { display:block; font-size:12px; color:var(--lssr-muted); }
.mw-action-list[data-style=native] .mw-action-row { flex:1 1 152px; }
.mw-action-list[data-style=native] .mw-action-meta { display:none; }
.mw-action-list[data-style=compact] .mw-action-row { width:100%; border-bottom:1px solid var(--lssr-line); padding-block:4px; }
.mw-action-list[data-style=table] .mw-action-group { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(158px,100%),1fr)); align-items:stretch; }
.mw-action-list[data-style=table] .mw-action-row { padding:6px; border:1px solid var(--lssr-line); border-radius:var(--lssr-radius); align-content:space-between; }
.mw-action-list[data-style=table] .mw-action-meta { flex-basis:100%; order:-1; }
.mw-action-options { margin:auto; padding:8px; max-height:60vh; width:min(340px,90vw); overflow:auto;
    color:var(--lssr-text); background:var(--lssr-surface); border:1px solid var(--lssr-line); border-radius:var(--lssr-radius); }
.mw-action-options[open] { display:grid; gap:5px; }
.mw-action-options::backdrop { background:rgb(0 0 0 / 25%); }

${actions} :is(input,button) {
    min-height:var(--mw-control); border-radius:0; font:600 12px/1.35 var(--lssr-font);
}
${actions} input { font-weight:400; }
${actions} button { min-width:var(--mw-control); padding:4px 8px; border:0; background:var(--mw-tint); }
${actions} button:enabled:hover { background:var(--mw-tint-hover); }
${actions} button[data-mw-action=share]:enabled:is(:hover,:focus-visible) {
    background:var(--mw-share); color:var(--mw-share-text); filter:brightness(1.08);
}
${actions} button[data-mw-action=finish]:enabled { box-shadow:inset 0 -2px var(--lssr-warning); }
${actions} summary {
    display:list-item; padding:7px 8px; color:var(--mw-muted); background:var(--lssr-surface-2);
    font:600 11.5px/1.4 var(--lssr-font); letter-spacing:.04em; text-transform:uppercase;
}
${actions}[data-style=table] .mw-action-row, ${actions}.mw-action-options { border-radius:0; }

.mw-stage .mw-quick button[data-mw-action=finish]:has(.mw-coins) { display:inline-flex; align-items:center; gap:5px; }
.mw-quick .mw-coins { padding:2px 4px; background:color-mix(in srgb,var(--lssr-warning) 22%,transparent); font-size:11px; }
.mw-quick .mw-finish-label { display:none; }
@media (min-width:1200px) {
    .mw-stage[data-sim-mode] .mission_header_info .mw-finish-label { display:inline; }
}
/* The rail is an additional filter. Favorites, search and the game controls stay independent. */
.mw-stage[data-sim-mode] .mission_header_info .mw-quick button[data-mw-action=finish] {
    white-space:nowrap; padding-inline:6px; border:0; font:600 12px var(--lssr-font); }
.mw-stage[data-sim-mode] .mission_header_info .mw-quick button[data-mw-action=finish]:enabled {
    box-shadow:inset 0 -3px var(--lssr-warning); }
${sim} .mw-action-rail {
    display:flex; flex-wrap:wrap; gap:1px; min-width:0; background:var(--lssr-surface-2);
    padding-block:4px; border-bottom:1px solid var(--lssr-line); }
${sim} .mw-action-rail button {
    display:flex; align-items:center; gap:6px; min-height:32px; border:0;
    padding:3px 10px; font:400 13px var(--lssr-font); background:transparent; color:var(--lssr-muted); }
${sim} .mw-action-rail button[aria-pressed=true] {
    color:var(--lssr-text); font-weight:600; background:var(--lssr-surface); box-shadow:inset 3px 0 var(--lssr-primary); }
${sim} .mw-action-rail b { background:var(--lssr-surface-3); padding:0 5px; font:700 11px/16px var(--lssr-font); }
${sim} .mw-action-rail [data-group=open] b { background:var(--lssr-error); color:var(--lssr-on-error); }
${sim} .mw-action-filters button { padding:3px 8px; }
${sim} .mw-action-filters button[data-filter=onlyAvailable][aria-pressed=true] {
    color:var(--lssr-on-primary); background:var(--lssr-primary); }
${sim} .mw-action-filters [data-filter=showDone][aria-pressed=true] { background:transparent; box-shadow:none; }
${sim} .mw-action-filters [data-filter=showDone][aria-pressed=true]::before { content:'✓ '; content:'✓ ' / ''; }
${sim} .mw-action-row > button:is([data-mw-action=requests],[data-mw-action=reload]):enabled {
    color:var(--lssr-on-error); background:var(--lssr-error); }
${sim} .mw-action-row > button:is([data-mw-action=requests],[data-mw-action=reload]):enabled:hover,
${sim} .mw-action-filters button[data-filter=onlyAvailable][aria-pressed=true]:hover {
    outline:1px solid currentColor; outline-offset:-3px; }
`;
