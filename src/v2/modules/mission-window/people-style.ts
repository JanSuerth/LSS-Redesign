export const peopleStyle = `
.mw-live .mwp-line { display:flex; flex-wrap:wrap; gap:4px; align-items:center; padding:2px 0; min-width:0; }
.mw-live .mwp-line input { flex:1 1 124px; min-width:0; max-width:100%; }
.mw-live :is(.mwp-line button,.mwp-line input,.mwp-commands button,.mwp-suggest) {
  font:12px/1.3 var(--lssr-font); color:var(--lssr-text); background:var(--lssr-surface);
  border:1px solid var(--lssr-field); border-radius:var(--lssr-radius); min-width:24px; min-height:24px; height:auto; padding:2px 5px; }
.mw-live .mwp-line input::placeholder { color:inherit; opacity:.85; }
.mw-live :is(.mwp-line button,.mwp-commands button,.mwp-suggest):hover { background:var(--lssr-surface-2); }
.mw-live :is(.mwp-line button,.mwp-line input,.mwp-commands button,.mwp-suggest):focus-visible { outline:2px solid var(--lssr-primary); }
.mw-live .mwp-line:has(> span:empty):not(:has(button:not([hidden]))) { display:none; }
.mw-live .mwp-counts:empty { display:none; }
.mw-live .mwp-line button[aria-pressed=true] { box-shadow:inset 0 -3px var(--lssr-primary); }
.mw-live .mwp-distribution { display:flex; flex-basis:100%; height:5px; background:var(--lssr-surface-3); }
.mw-live [data-mwp-state=needs] { --mwp-color:var(--lssr-error); }
.mw-live [data-mwp-state=running] { --mwp-color:var(--lssr-success); }
.mw-live [data-mwp-state=stopped] { --mwp-color:var(--lssr-warning); }
.mw-live .mwp-distribution i { background:var(--mwp-color); }
.mw-live .mwp-group { flex:0 0 100%; background:var(--lssr-surface-2); border-inline-start:4px solid var(--mwp-color); padding-inline:4px; }
.mw-live .mwp-group > button:first-child { flex:1; text-align:left; white-space:normal; }
.mw-live #patient_full_view[data-mwp-grouped] { display:flex; flex-wrap:wrap; }
.mw-live #patient_full_view[data-mwp-grouped] > .mission_patient { order:var(--mwp-sort); }
.mw-live [data-mwp-out], .mw-live [data-mwp-concealed] { display:none !important; }
.mw-live:is([data-view=compact],[data-view=table]) [data-mwp-row] { border-left:3px solid var(--mwp-color); min-width:0; }
.mw-live[data-view=compact] [data-mwp-row], .mw-live[data-view=table] [data-mwp-row] {
  flex:0 0 100%; float:none; width:100%; padding:4px; align-items:center; border-bottom:1px solid var(--lssr-line); gap:5px; }
.mw-live[data-view=compact] [data-mwp-row] { display:flex; flex-wrap:wrap; }
.mw-live[data-view=table] [data-mwp-row], .mw-live .mwp-heading { display:grid; grid-template-columns:var(--mwp-tracks); gap:5px; }
.mw-live .mwp-heading { padding:4px 4px 4px 7px; background:var(--lssr-surface-2); font-weight:600; font-size:12px; }
.mw-live [data-mwp-field] { order:var(--mwp-index); min-width:0; }
.mw-live[data-view=table] [data-mwp-field] { grid-column:var(--mwp-index); }
.mw-live [data-mwp-field=name] { font-weight:600; }
.mw-live [data-mwp-field=status] { font-size:12px; color:var(--lssr-text); background:transparent; font-weight:normal; padding:0; white-space:normal; }
.mw-live [data-mwp-field=progress] { display:flex; gap:4px; align-items:center; min-width:68px; }
.mw-live [data-mwp-field=progress] > .patient_progress { flex:1 1 32px; margin:0; height:7px; overflow:hidden; }
.mw-live[data-view] [data-mwp-completion] > .patient_progress.progress { background:var(--mwp-color); transform:scaleX(-1); }
.mw-live[data-view] [data-mwp-completion] > .patient_progress .progress-bar { height:100%; background:var(--lssr-surface-3); box-shadow:none; }
.mw-live [data-mwp-percent] > .patient_progress { display:none; }
.mw-live .mwp-percent { color:inherit; font-size:12px; font-weight:normal; padding:0; }
.mw-live:is([data-view=compact],[data-view=table]) [data-mwp-row] .alert { padding:2px; margin:0; }
.mw-live [data-mwp-row] .mwp-commands { order:99; grid-column:1/-1; display:flex; gap:3px; flex-wrap:wrap; }
.mw-live [data-mwp-row] .mwp-commands:empty { display:none; }
.mw-live .mwp-counts { display:flex; flex-wrap:wrap; gap:4px 10px; padding:4px 0; }
.mw-live .mwp-care { width:100%; font-size:13px; border-collapse:collapse; }
.mw-live .mwp-care :is(td,th) { padding:3px; border-bottom:1px solid var(--lssr-line); text-align:end; }
.mw-live .mwp-care :is(td,th):first-child { text-align:start; }
.mw-live .mwp-care progress { display:block; accent-color:var(--lssr-primary); width:100%; height:7px; }
.mw-live[data-view=compact] :is(#mission_prisoners,#prisoner_full_view) :is(.mission_prisoner,td) { padding:3px; width:auto; float:none; }
.mw-live[data-view=table] :is(#mission_prisoners,#prisoner_full_view) .mission_prisoner {
  display:grid; grid-template-columns:var(--mwp-tracks); align-items:center; padding:4px; gap:6px; border-bottom:1px solid var(--lssr-line); }
`;
