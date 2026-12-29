// Keep the localized panel heading, filters and native rules in their original
// reading order. Custom layouts can move the native tabs out of the list.
const panel = '.mw-stage:not([data-sim-mode]) #mw-area .mw-panel[data-panel=aao]';
const rules = `${panel} #mission-aao-group`;
const strip = `${panel} .mw-live[data-view=compact]:not([data-mw-expanded]) #mission-aao-group`;

export const aaoStyle = `
/* Only automatic rows use this track. Leave manually sized layouts intact. */
#mw-area .mw-split:has(> .mw-panel[data-panel=aao] > .mw-live:not([data-sim-mode],[data-mw-folded]):is([data-view=native],[data-mw-expanded])) {
    --mw-aao-height:fit-content(clamp(120px,36vh,380px)); }
/* Keep the first shortcuts reachable even when the editor takes up two lines.
   A manual resize or measured track always takes precedence. */
#mw-area .mw-split:not([data-mwe-track-override]) > [data-mw-auto-aao]:has(> .mw-live:not([data-sim-mode],[data-mw-folded]) .aao_btn) {
    min-height:var(--mw-aao-min,84px); }
#mw-area [data-mw-auto-aao]:has(> .mw-live:is([data-view=native],[data-mw-expanded]) .aao_btn) {
    --mw-aao-min:clamp(128px,25vh,160px); }
/* Bootstrap sizes columns against the window, even when AAO has only half its width.
   Keep the game's column groups and share the available panel width evenly. */
#mw-area .mw-live[data-view=native] #mission-aao-group .tab-pane.active { float:none; width:100%; padding:0; }
#mw-area .mw-live[data-view=native] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) {
    display:flex; gap:3px; margin:0; }
#mw-area .mw-live[data-view=native] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) > div {
    flex:1 1 0; min-width:0; width:auto; padding:0; }
#mw-area .mw-live[data-view=native][data-panel=aao] > [data-field=list] { padding-block:2px; }
#mw-area .mw-live[data-view=native] #mission-aao-group .aao_btn {
    min-height:24px; padding:2px 3px; line-height:16px; overflow-wrap:break-word; }
#mw-area .mw-live:is([data-view=native],[data-mw-expanded]) #aao_without_category:has(.aao_btn) {
    display:flex; flex-wrap:wrap; gap:4px; float:none; width:100%; padding:0; margin-top:4px; }
#mw-area .mw-live[data-mw-expanded] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) {
    display:flex; flex-wrap:wrap; gap:4px; margin:0; }
#mw-area .mw-live[data-mw-expanded] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) > div { display:contents; }
#mw-area .mw-live[data-mw-expanded] #mission-aao-group br { display:none; }

#mw-area .mw-panel[data-panel=aao]:not([hidden]):has(> .mw-live > .mw-filters) {
    display:grid; grid-template-columns:fit-content(35%) minmax(0,1fr); align-content:start;
    background:var(--lssr-surface-2); container-type:inline-size; }
#mw-area .mw-live[data-panel=aao]:has(> .mw-filters) { display:contents; }
#mw-area .mw-panel[data-panel=aao] > .mw-panel-title {
    position:sticky; top:0; z-index:4; display:flex; align-items:center; padding:4px 9px; font-size:12px; }
#mw-area .mw-live[data-panel=aao] .mw-filters {
    position:sticky; top:0; z-index:4; background:var(--lssr-surface-2);
    flex-wrap:nowrap; padding:4px 6px 4px 0; gap:7px; margin:0; border-bottom:1px solid var(--lssr-line);
    overflow-x:auto; scrollbar-width:thin; white-space:nowrap; }
#mw-area .mw-live[data-panel=aao] .mw-filters > input { max-width:210px; min-width:90px; }
#mw-area .mw-live[data-panel=aao] .mw-filters > button { border-color:transparent; background:transparent; font-weight:600; }
#mw-area .mw-live[data-panel=aao] .mw-filters > button:first-of-type { margin-inline-start:auto; }
#mw-area .mw-live[data-panel=aao] .mw-filters > button:hover { background:var(--lssr-surface); }
/* Keep the first checkbox clear of the adjacent search field even at the compact gap. */
#mw-area .mw-live[data-panel=aao] .mw-filters label { padding-inline-start:3px; }
#mw-area .mw-live[data-panel=aao] .mw-filters label:has(:checked) { color:var(--lssr-text); font-weight:600; }
#mw-area .mw-live[data-panel=aao] > :not(.mw-filters) { grid-column:1 / -1; min-width:0; padding:8px 7px; }
#mw-area .mw-live[data-panel=aao] #aao-tabs {
    display:inline-flex; vertical-align:middle; gap:4px; list-style:none; margin:0; padding:0; flex:none; }
#mw-area .mw-live[data-groups=true] #aao-tabs { display:none; }
#mw-area #aao-tabs li { flex:none; }
#mw-area #aao-tabs li > a { display:block; white-space:nowrap; color:var(--lssr-text); padding:4px 7px; }
#mw-area #aao-tabs li.active > a { border-bottom:2px solid var(--lssr-primary); }
#mw-area #mission-aao-group, #mw-area #mission_aao_no_category { margin:0; }
#mw-area #mission-aao-group #aao-tabs .btn {
    color:var(--lssr-text); border-color:transparent; background:transparent; font-weight:600; }
#mw-area #mission-aao-group .btn {
    font-size:12px; line-height:18px; padding:4px 6px; min-height:28px; margin:0;
    border-radius:var(--lssr-radius); text-decoration:none; }
#mw-area #mission-aao-group .aao_btn.btn-default:not([style*="color"]) {
    border-color:transparent; background:var(--lssr-surface-3); }
#mw-area #mission-aao-group .aao_btn > .label { font-size:10px; padding:1px 3px; vertical-align:1px; }
#mw-area #mission-aao-group .aao_btn { scroll-margin:3px; }
#mw-area #mission-aao-group .btn:hover { outline:1px solid var(--lssr-primary); outline-offset:-1px; }
#mw-area .mw-live[data-panel=aao] :focus-visible { outline:2px solid var(--lssr-text); outline-offset:-2px; }
#mw-area .mw-live[data-view=compact]:not([data-mw-expanded]) #mission-aao-group {
    display:flex; align-items:center; gap:5px; overflow-x:auto; scrollbar-width:thin; }
#mw-area .mw-live[data-view=compact]:not([data-mw-expanded]) #mission-aao-group > * { flex:none; }
#mw-area .mw-live[data-view=compact]:not([data-mw-expanded]) #mission_aao_no_category {
    align-items:center; width:max-content; overflow:visible; }
/* Empty game columns should not take space away from populated ones. */
#mw-area .mw-live[data-view=native] #mission-aao-group .tab-pane > .row > div:not(:has(.aao_btn)) {
    display:contents; }
/* Six columns at laptop split-screen widths can split even a vehicle abbreviation. */
@container (max-width:500px) {
    /* Keep short vehicle names together even with wider system fonts. */
    ${rules} #mission_aao_no_category:has(.aao_btn) { gap:2px; }
    ${rules} #mission_aao_no_category .aao_btn { padding:2px 3px; min-height:24px; line-height:16px; }
    ${rules} #mission_aao_no_category .aao_btn > .label { padding-inline:2px; }
    #mw-area .mw-live[data-view=native] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) { flex-wrap:wrap; }
    #mw-area .mw-live[data-view=native] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) > div { display:contents; }
    #mw-area .mw-live[data-view=native] #mission-aao-group :is(:where(#mission_aao_no_category),.tab-pane > .row) br { display:none; }
}
@container (max-width:435px) {
    #mw-area .mw-live[data-panel=aao] .mw-filters { gap:3px; }
    #mw-area .mw-live[data-panel=aao] .mw-filters > input { min-width:64px; }
    #mw-area .mw-live[data-panel=aao] .mw-filters > button { padding-inline:4px; white-space:normal; line-height:1.1; min-width:max-content; }
    #mw-area .mw-live[data-panel=aao] .mw-filters > button:not([aria-label]) { min-width:90px; }
    #mw-area #mission-aao-group #aao-tabs .btn { max-width:120px; white-space:normal; padding:2px; line-height:1.15; }
}

${panel} > .mw-panel-title { background:var(--lssr-surface-2); }
${panel} .mw-filters { gap:5px; padding-block:4px; }
${panel} .mw-filters > input { flex-basis:80px; min-width:62px; }
${panel} .mw-filters > button { border:0; background:var(--mw-tint); }
${panel} .mw-filters > button:not([aria-label]) { min-width:max-content; }
${panel} .mw-filters > button[aria-expanded=true]:not([aria-label]) { box-shadow:inset 0 -2px var(--lssr-primary); }
${rules} { background:var(--lssr-surface); padding:5px 8px; }
${rules} [id=aao-tabs] { gap:0; border:0; background:var(--lssr-surface-3); }
${rules} [id=aao-tabs] li > :is(a,button) {
    display:flex; align-items:center; min-height:var(--mw-control); margin:0; padding:3px 8px; border:0; border-radius:0;
    color:var(--mw-muted); font:600 12px/1.3 var(--lssr-font); text-decoration:none;
}
${rules} [id=aao-tabs] li.active > :is(a,button) {
    color:var(--lssr-text); background:var(--lssr-surface); box-shadow:inset 0 -2px var(--lssr-primary);
}
${rules} .aao_btn { border-radius:0; }
${rules} .aao_btn > .label { font-family:var(--mw-mono); }
${strip} { align-items:start; }
${strip} > div:has(> #aao-tabs) { display:flex; gap:5px; align-items:start; }
${strip} .tab-pane > .row { display:flex; gap:4px; margin:0; }
${strip} .tab-pane > .row > .aao-tab { display:contents; }
${strip} .tab-pane .aao_btn { flex:none; white-space:nowrap; }
${strip} > br, ${strip} #mission_aao_no_category:not(:has(.aao_btn)) { display:none; }
/* In narrow columns keep the search field and the row toggle in view together. */
@container (max-width:640px) {
    ${panel} .mw-live[data-view=compact] .mw-filters > button[aria-expanded]:not([aria-label]) {
        min-width:30px; font-size:0; }
    ${panel} .mw-live[data-view=compact] .mw-filters > button[aria-expanded]:not([aria-label])::before {
        content:'⌄' / ''; font-size:18px; }
    ${panel} .mw-live[data-view=compact] .mw-filters > button[aria-expanded=true]:not([aria-label])::before {
        content:'⌃' / ''; }
}
/* Keep narrow category bars on one line. Longer lists still scroll horizontally. */
@container (max-width:435px) {
    ${rules} #aao-tabs li > a { padding-inline:4px; }
}
@container (max-width:360px) {
    ${rules} #aao-tabs li > a { font-size:11px; padding-inline:1px; }
}
/* Leave room for the first vehicle row and respect manual sizing. */
#mw-area .mw-split:has(> [data-mw-auto-aao] > .mw-live[data-mw-many][data-view=native]:not([data-mw-folded],[data-sim-mode])) {
    --mw-aao-height:fit-content(clamp(160px,43vh,500px)); }
#mw-area .mw-split:not([data-mwe-track-override]) > [data-mw-auto-aao]:has(> .mw-live[data-mw-many][data-view=native]:not([data-mw-folded],[data-sim-mode]) .aao_btn) {
    min-height:clamp(160px,31vh,240px); }
#mw-area .mw-live[data-panel=aao] #mission-aao-group #aao-tabs:has(a[href^="#"]) {
    position:sticky; top:var(--mw-filter-height,36px); z-index:3; max-width:100%;
    overflow-x:auto; scrollbar-width:thin; background:var(--lssr-surface-2); }
#mw-area .mw-live[data-panel=aao][data-mw-many]:not([data-sim-mode]):is([data-mw-expanded],[data-view=native]) #mission-aao-group #aao-tabs:has(a[href^="#"]) {
    width:100%; }
#mw-area .mw-live[data-panel=aao]:is([data-mw-expanded],[data-view=native],[data-mw-searching]) #mission-aao-group > div:has(> #aao-tabs) {
    display:block; min-width:0; width:100%; }
#mw-area .mw-live[data-panel=aao][data-mw-searching] #mission-aao-group .tab-content {
    display:flex; flex-wrap:wrap; gap:4px; }
#mw-area .mw-live[data-panel=aao][data-mw-searching] #mission-aao-group .tab-content :is(.tab-pane,.tab-pane > .row,.tab-pane > .row > div) {
    display:contents; flex-wrap:wrap; opacity:1; }
#mw-area .mw-live[data-panel=aao][data-mw-searching] #mission-aao-group .tab-content br { display:none; }
`;
