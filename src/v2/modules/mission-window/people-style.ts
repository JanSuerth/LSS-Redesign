const people = '.mw-stage:not([data-sim-mode]) #mw-area .mw-live';
const patients = `${people}[data-panel=patients]`;
const simCare = '.mw-stage[data-sim-mode] .mw-live[data-panel=care]';

export const peopleStyle = `
.mw-live .mwp-line { display:flex; flex-wrap:wrap; gap:4px; align-items:center; padding:2px 0; min-width:0; }
.mw-live .mwp-line input { flex:1 1 124px; min-width:0; max-width:100%; }
.mw-live .mwp-line button { max-width:100%; white-space:normal; overflow-wrap:anywhere; }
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
.mw-live .mwp-group > button:first-child { flex:1 1 120px; text-align:left; }
.mw-live #patient_full_view[data-mwp-grouped]:not([hidden]) { display:flex; flex-wrap:wrap; }
.mw-live #patient_full_view[data-mwp-grouped] > .mission_patient { order:var(--mwp-sort); }
.mw-live [data-mwp-out], .mw-live [data-mwp-concealed] { display:none !important; }
.mw-live:is([data-view=compact],[data-view=table]) [data-mwp-row] { border-left:3px solid var(--mwp-color); min-width:0; }
.mw-live[data-view=compact] [data-mwp-row], .mw-live[data-view=table] [data-mwp-row] {
  flex:0 0 100%; float:none; width:100%; padding:4px; align-items:center; border-bottom:1px solid var(--lssr-line); gap:5px; }
.mw-live[data-view=compact] [data-mwp-row] { display:flex; flex-wrap:wrap; }
.mw-live[data-view=table] [data-mwp-row], .mw-live .mwp-heading { display:grid; grid-template-columns:var(--mwp-tracks); gap:5px; }
.mw-live .mwp-heading { padding:4px 4px 4px 7px; background:var(--lssr-surface-2); font-weight:600; font-size:12px; }
.mw-live [data-mwp-pairs] { display:contents; }
.mw-live [data-mwp-pairs] > br { display:none; }
.mw-live [data-mwp-pairs] > [data-mwp-field] { grid-column:var(--mwp-index); }
.mw-live [data-mwp-field] { order:var(--mwp-index); min-width:0; overflow-wrap:anywhere; }
.mw-live[data-view=table] [data-mwp-field] { grid-column:var(--mwp-index); }
.mw-live [data-mwp-field=name] { font-weight:600; }
.mw-live [data-mwp-field=status] { font-size:12px; color:var(--lssr-text); background:transparent; font-weight:normal; padding:0; white-space:normal; }
.mw-live [data-mwp-field=progress] { display:flex; gap:4px; align-items:center; min-width:min(68px,100%); }
.mw-live [data-mwp-field=progress] > .patient_progress { flex:1 1 32px; margin:0; height:7px; overflow:hidden; }
.mw-live[data-view] [data-mwp-completion] > .patient_progress.progress { background:var(--mwp-color); transform:scaleX(-1); }
.mw-live[data-view] [data-mwp-completion] > .patient_progress .progress-bar { height:100%; background:var(--lssr-surface-3); box-shadow:none; }
.mw-live [data-mwp-percent] > .patient_progress { display:none; }
.mw-live .mwp-percent { color:inherit; font-size:12px; font-weight:normal; padding:0; }
.mw-live:is([data-view=compact],[data-view=table]) [data-mwp-row] .alert { padding:2px; margin:0; }
.mw-live [data-mwp-row] .mwp-commands { order:99; grid-column:1/-1; display:flex; gap:3px; flex-wrap:wrap; }
.mw-live [data-mwp-row] .mwp-commands:not(:has(> :not([hidden]))) { display:none; }
.mw-live .mwp-counts { display:flex; flex-wrap:wrap; gap:4px 10px; padding:4px 0; }
.mw-live .mwp-care { width:100%; font-size:13px; border-collapse:collapse; }
.mw-live .mwp-care :is(td,th) { padding:3px; border-bottom:1px solid var(--lssr-line); text-align:end; }
.mw-live .mwp-care :is(td,th):first-child { text-align:start; }
.mw-live .mwp-care progress { display:block; accent-color:var(--lssr-primary); width:100%; height:7px; }
.mw-live[data-view=compact] :is(#mission_prisoners,#prisoner_full_view) :is(.mission_prisoner,td) { padding:3px; width:auto; float:none; }
.mw-live[data-view=compact] .mission_prisoner:has(> [data-mwp-field]) {
  display:flex; flex-wrap:wrap; align-items:center; gap:4px; }
.mw-live[data-view=table] :is(#mission_prisoners,#prisoner_full_view) .mission_prisoner {
  display:grid; grid-template-columns:var(--mwp-tracks); align-items:center; padding:4px; gap:6px; border-bottom:1px solid var(--lssr-line); }
.mw-live[data-view=table]:is([data-panel=patients],[data-panel=prisoners]) [data-field=list] { overflow-x:auto; }

${patients}.mw-panel-body { padding:0; }
${patients} > :is([data-field=summary],[data-field=controls],.mwp-controls) { padding:4px 8px; }
${patients} #patient_button_form:not([hidden]) { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:0; font-family:var(--mw-mono); }
${patients} .mwp-controls {
  border-bottom:1px solid var(--lssr-line); background:var(--lssr-surface-2);
}
${patients} .mwp-line :is(input,button), ${patients} :is(#toggle_button,.mwp-suggest) {
  min-height:var(--mw-control); border-radius:0; font:600 12px/1.3 var(--lssr-font);
}
${patients} .mwp-line input { font-weight:400; }
${patients} .mwp-line button, ${patients} :is(#toggle_button,.mwp-suggest) {
  color:var(--lssr-text); background:var(--mw-tint); padding:3px 8px; border:0;
}
${patients} .mwp-line button:hover, ${patients} :is(#toggle_button,.mwp-suggest):hover { background:var(--mw-tint-hover); }
${patients} :is(.mwp-heading,.mwp-group) {
  padding-inline:8px; color:var(--mw-muted); font:600 11.5px/1.4 var(--lssr-font);
}
${patients} .mission_patient[data-mwp-row] {
  min-height:var(--mw-row); padding:5px 8px; gap:6px 10px; border-inline-start:3px solid var(--mwp-color);
  border-bottom:1px solid var(--lssr-line);
}
${patients} .mission_patient[data-mwp-row] > [data-mwp-field=needs] {
  padding:2px 6px; margin:0; border:0; border-radius:0; color:var(--lssr-text);
  background:color-mix(in srgb,var(--mwp-color) 14%,var(--lssr-surface));
}
${patients} :is([data-mwp-field=transport],[data-mwp-field=status]) { color:var(--mw-muted); }
${patients} .mwp-percent { font:600 12px/1.3 var(--mw-mono); white-space:nowrap; }
${patients} .mwp-commands { padding:0; }
${people} :is(.mwp-care td:last-child,.mwp-counts strong) { font:600 12px/1.4 var(--mw-mono); }
${people} .mwp-care :is(td,th) { padding:5px 0; }

${simCare} :is([data-field],.mwp-care-original,.mwp-care td,.mwp-care th,.mwp-suggest) {
  min-width:0; overflow-wrap:anywhere; }
${simCare} .mwp-counts { gap:3px 12px; padding:0 0 4px; color:var(--lssr-muted); font-size:12px; }
${simCare} .mwp-care-value, ${simCare} .mwp-care td:not([data-care-field=need],[data-care-field=suggest]) {
  color:var(--lssr-text); font:600 12px/1.4 var(--mw-mono); }
${simCare} :is(.mwp-care-original,.mwp-care th) {
  color:var(--lssr-muted); font:600 12px/1.4 var(--lssr-font); }
${simCare} .mwp-care-original > summary { min-height:24px; padding-block:4px; }
${simCare} .mwp-care { table-layout:auto; }
${simCare} .mwp-care :is(td,th) {
  padding:4px; vertical-align:middle; text-align:end; background:transparent; }
${simCare} .mwp-care [data-care-field=need] { width:100%; text-align:start; }
${simCare} .mwp-care :is(td,th):first-child { padding-inline-start:0; }
${simCare} .mwp-care :is(td,th):last-child { padding-inline-end:0; }
${simCare} .mwp-care :is([data-care-field=fulfilled],th[data-care-field=suggest]) { white-space:nowrap; }
${simCare} .mwp-care progress { max-width:9ch; margin-inline-start:auto; }
${simCare} .mwp-suggest { white-space:normal; }
${simCare} .mwp-care .mwp-suggest { white-space:nowrap; }
`;
