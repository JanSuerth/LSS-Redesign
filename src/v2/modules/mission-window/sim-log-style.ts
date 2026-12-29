const log = '.mw-stage[data-sim-mode] #mw-area .mw-live[data-panel=log]';
const messages = `${log} #mission_replies`;
const form = `${log} #new_mission_reply`;

// Preserve the game's order and its single-line input. The green edge follows
// the game's chat checkbox even when its state is changed outside this panel.
export const simLogStyle = `
${log} { padding:0; display:flex; flex-direction:column; min-height:100%; container-type:inline-size; }
${log} > [data-field=messages] { flex:1 1 auto; }
${messages} { display:grid; gap:10px; padding:16px 40px; margin:0; list-style:none; }
${messages} > li {
    display:flow-root; max-width:none; align-self:stretch; padding:10px 14px; border:0; border-inline-start:3px solid var(--lssr-info);
    border-radius:0; background:var(--lssr-surface-2); font:13px/1.5 var(--lssr-font); overflow-wrap:anywhere; }
${messages} > li:is(.own,.own_message,[data-own=true],[data-mw-own]) { border-inline-start-color:var(--lssr-warning); }
${log}[data-view=table] #mission_replies { display:flex; flex-direction:column; }
${log}[data-view=table] #mission_replies > li { align-self:flex-start; max-width:85%; border-radius:10px 10px 10px 0; }
${log}[data-view=table] #mission_replies > li:is(.own,.own_message,[data-own=true],[data-mw-own]) {
    align-self:flex-end; background:var(--lssr-surface-3); border-radius:10px 10px 0 10px; }
${messages} > li:is(:hover,:focus-within) { box-shadow:inset 0 0 0 1px var(--lssr-line); }
${messages} > li > :is(.mw-log-time,time,.mission_reply_time) {
    float:inline-end; font:500 12px/24px var(--mw-mono); color:var(--lssr-muted); margin-inline-start:10px; }
${messages} > li > :is(a[href^="/profile/"],.mw-log-author) { color:var(--lssr-text); font-weight:700; line-height:24px; text-decoration:none; }
${messages} a:hover { text-decoration:underline; }
${messages} .mw-mention {
    float:inline-end; margin-inline-start:10px; min-width:28px; min-height:24px; padding:1px 5px;
    background:var(--lssr-surface); border:1px solid var(--lssr-line); color:var(--lssr-text);
    cursor:pointer; font:600 14px/1.3 var(--lssr-font); }
${messages} .mw-mention::before { content:'@'; }
${messages} .mw-mention:is(:hover,:focus-visible) { border-color:var(--lssr-primary); }
${log} > [data-field=reply] { position:sticky; bottom:0; z-index:1; padding:8px 40px 16px; background:var(--lssr-surface); }
${log} > [data-field=reply]:first-child { top:0; bottom:auto; }
${form} { display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; margin:0; padding:0; background:transparent; }
${form} > h4 { flex:auto; margin:0; font:700 13px/1.4 var(--lssr-font); }
@media (forced-colors:none) {
    ${form} .mission_reply_alliance_chat input[type=checkbox] {
        appearance:none; cursor:pointer; display:grid; align-items:center; box-sizing:border-box; flex:none;
        width:34px; height:18px; padding:2px; margin:0; border:0; border-radius:9px;
        background:var(--lssr-surface-3); box-shadow:inset 0 0 0 1px var(--lssr-field); }
    ${form} .mission_reply_alliance_chat input[type=checkbox]::before {
        content:''; width:14px; height:14px; border-radius:50%; background:var(--lssr-muted); }
    ${form} .mission_reply_alliance_chat input[type=checkbox]:checked { background:var(--lssr-success); box-shadow:none; }
    ${form} .mission_reply_alliance_chat input[type=checkbox]:checked::before { justify-self:end; background:var(--lssr-on-success); }
}
${form} .mission_reply_content { display:flex; flex:1 0 100%; gap:8px; min-width:0; }
${form} .mission_reply_content :is(.form-control,.btn,.input-group-addon) { min-width:0; height:34px; border-radius:0; box-shadow:none; }
${form} .mission_reply_content .input-group-addon { display:flex; flex:none; width:auto; padding:0; border:0; background:var(--lssr-primary) !important; }
${form} .input-group-addon > .btn { padding:0 16px; border:0; background:transparent; color:var(--lssr-on-primary); font:600 13px var(--lssr-font); }
${form}:has(.mission_reply_alliance_chat input:checked) .mission_reply_content .form-control {
    border-color:var(--lssr-success); box-shadow:inset 3px 0 var(--lssr-success); }
${form}:has(.mission_reply_alliance_chat input:checked) .input-group-addon { background:var(--lssr-success) !important; }
${form}:has(.mission_reply_alliance_chat input:checked) .btn { color:var(--lssr-on-success); }
${form} .input-group-addon:hover { filter:brightness(1.08); }
${log} :is(.mw-mention,button,input,a):focus-visible { outline:2px solid var(--lssr-info-text); outline-offset:1px; }
${form} .input-group-addon > .btn:focus-visible { outline:2px solid currentColor; outline-offset:-4px; }
@container (max-width:760px) {
    ${messages}, ${log} > [data-field=reply] { padding-inline:16px; }
}
@container (max-width:420px) {
    ${messages}, ${log} > [data-field=reply] { padding-inline:6px; }
    ${messages} > li { padding:6px 8px; }
}
`;
