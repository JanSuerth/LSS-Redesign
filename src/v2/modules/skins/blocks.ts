import { restyledBody } from './tokens.ts';
// Shared building blocks (#182). Every v2 surface draws these the same way in every skin: a block takes its colours,
// font and corners from the skin tokens and its height from the shared sizes (tokens.ts), never its own values.

/**
 * The window title bar: the grip on the left, the title, the window's own actions, and the close button on the right,
 * at the height of the panel heads. Used by the LSSR window and by every game window (mission, building, vehicle, …).
 * Markup: `.lssr-bar` > `.lssr-bar-grip` (button), `.lssr-bar-title`, optional actions, `.lssr-bar-close` (button).
 * The bar itself matches only a window's bar (`.lssr-window-bar`, `.lssr-frame-bar`): the desktop's tab row of a stack
 * is also an `.lssr-bar` and keeps its own look, also after the LSSR window brought these rules into the page.
 */
export const barCss = `
:where(.lssr-window-bar, .lssr-frame-bar).lssr-bar { display: flex; flex: none; align-items: center; gap: 6px; box-sizing: border-box; height: var(--lssr-size-head, 39px);
    margin: 0; padding: 0 6px 0 4px; border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .35));
    background: var(--lssr-surface-2, #f5f5f5); color: var(--lssr-text, #333); font: 600 14px/1.2 var(--lssr-font, sans-serif);
    cursor: grab; user-select: none; touch-action: none; }
.lssr-bar-title { flex: 1; min-width: 0; margin: 0; overflow: hidden; color: inherit; font: inherit; text-overflow: ellipsis;
    white-space: nowrap; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close) { position: relative; flex: none; width: 28px; height: 28px; margin: 0; padding: 0;
    border: 0; border-radius: var(--lssr-radius, 4px); background: none; color: inherit; }
.lssr-bar .lssr-bar-grip { width: 24px; cursor: grab; touch-action: none; }
.lssr-bar .lssr-bar-grip::before { content: ""; position: absolute; left: 4px; top: 2px; width: 16px; height: 24px; opacity: .55;
    background: radial-gradient(circle, currentColor 2px, transparent 2.4px) 0 0 / 8px 8px; }
.lssr-bar .lssr-bar-close { font: 400 22px/28px var(--lssr-font, sans-serif); opacity: .7; cursor: pointer; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close):hover { background: color-mix(in oklab, currentColor 14%, transparent); opacity: 1; }
.lssr-bar .lssr-bar-grip:hover::before { opacity: 1; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close):focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: -2px; }
`;

/**
 * A free window stands out from the desktop below it (#182, variant A): a clear shadow and a stronger edge, the same
 * for the game's window box and the LSSR window. `--lssr-window-edge` and `--lssr-window-shadow`.
 */
export const windowDepthCss = `
body[data-lssr-skin] { --lssr-window-edge: color-mix(in oklab, var(--lssr-text) 32%, transparent);
    --lssr-window-shadow: 0 16px 40px rgb(0 0 0 / .28), 0 2px 8px rgb(0 0 0 / .18); }
body[data-lssr-skin] :is(#lightbox_box, #lssr-window) { border: 1px solid var(--lssr-window-edge) !important;
    box-shadow: var(--lssr-window-shadow); }
body[data-lssr-skin] #lssr-window { border-radius: var(--lssr-radius); }
`;

/**
 * Where the shared blocks restyle the game's own controls: the overview's panels and the LSSR window, and every page
 * shown in a game window (`html[data-lssr-frame]`). The game's header, the map and pages opened in a tab of their own
 * keep the game's look. Wrapped in :where(), so the sim module's panel rules (with ids) stay more specific.
 */
const scope = ':where(#missions_outer, #buildings_outer, #chat_outer, #radio_outer, #lssr-window, html[data-lssr-frame] body > *)';

/**
 * Buttons, tabs, fields, tables, labels and alerts of the game (Bootstrap 3 classes), in the shapes of the approved
 * mockup (#182) and the colours of the skin. Only looks change: no element is added, moved or hidden, and an inline
 * colour the game or the player set (a dispatch rule's button colour, for example) still wins, since nothing here is
 * !important.
 */
export const controlsCss = `
html[data-lssr-frame] body[data-lssr-skin] { background-color: var(--lssr-surface); color: var(--lssr-text); font-family: var(--lssr-font); }
body[data-lssr-skin] ${scope} .btn { padding: 5px 12px; border: 1px solid var(--lssr-field); background-color: var(--lssr-surface);
    background-image: none; font: 600 12.5px/18px var(--lssr-font); text-shadow: none; box-shadow: none;
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
${scope} .btn { border-radius: var(--lssr-radius); }
/* A button with a colour of its own (a dispatch rule's, set inline) keeps the text colour the game gives it. */
body[data-lssr-skin] ${scope} .btn:not([style*="background"]) { color: var(--lssr-text); }
body[data-lssr-skin] ${scope} :is(.btn-sm, .btn-xs) { padding: 3px 8px; font-size: 12px; line-height: 16px; }
body[data-lssr-skin] ${scope} .btn:not([style*="background"]):is(:hover, :focus-visible) { background-color: var(--lssr-surface-2); color: var(--lssr-text); }
body[data-lssr-skin] ${scope} .btn:focus-visible { outline: 2px solid var(--lssr-primary); outline-offset: 1px; }
body[data-lssr-skin] ${scope} :is(.btn-primary, .btn-primary:hover, .btn-primary:focus-visible) { border-color: transparent;
    background-color: var(--lssr-primary); color: var(--lssr-on-primary); }
body[data-lssr-skin] ${scope} :is(.btn-success, .btn-success:hover, .btn-success:focus-visible) { border-color: transparent;
    background-color: var(--lssr-success); color: var(--lssr-on-success); }
body[data-lssr-skin] ${scope} :is(.btn-danger, .btn-danger:hover, .btn-danger:focus-visible) { border-color: transparent;
    background-color: var(--lssr-error); color: var(--lssr-on-error); }
body[data-lssr-skin] ${scope} :is(.btn-warning, .btn-warning:hover, .btn-warning:focus-visible) { border-color: transparent;
    background-color: var(--lssr-warning); color: var(--lssr-on-warning); }
body[data-lssr-skin] ${scope} :is(.btn-info, .btn-info:hover, .btn-info:focus-visible) { border-color: transparent;
    background-color: var(--lssr-info); color: var(--lssr-on-info); }
body[data-lssr-skin] ${scope} :is(.btn-primary, .btn-success, .btn-danger, .btn-warning, .btn-info):hover { filter: brightness(1.08); }
body[data-lssr-skin] ${scope} .btn:is(.active, :active) { box-shadow: inset 0 0 0 1px color-mix(in oklab, currentColor 35%, transparent); }

/* Tabs and pills: one underlined tab row. #tabs (the mission window's vehicle types) lifts these rules to the
   specificity of the game's own id rules for it, in its dark theme too. */
body[data-lssr-skin] ${scope} :is(.nav-tabs, .nav-pills, #tabs) { border-bottom: 1px solid var(--lssr-line); background: none; }
body[data-lssr-skin] ${scope} :is(.nav-tabs, .nav-pills, #tabs) > li { margin-bottom: -1px; }
body[data-lssr-skin] ${scope} :is(.nav-tabs, .nav-pills, #tabs) > li > a { margin: 0; padding: 7px 12px; border: 0; border-bottom: 2px solid transparent;
    border-radius: 0; background: none; color: var(--lssr-muted); font: 400 13px/18px var(--lssr-font); }
body[data-lssr-skin] ${scope} :is(.nav-tabs, .nav-pills, #tabs) > li > a:is(:hover, :focus-visible) { background: none; color: var(--lssr-text); }
body[data-lssr-skin] ${scope} :is(.nav-tabs, .nav-pills, #tabs) > li.active > a { border-bottom-color: var(--lssr-primary); background: none;
    color: var(--lssr-text); font-weight: 600; }

/* Fields. */
body[data-lssr-skin] ${scope} :is(.form-control, input:is([type="text"], [type="search"], [type="number"], [type="email"], [type="password"]), select) {
    height: var(--lssr-size-field); padding: 4px 9px; border: 1px solid var(--lssr-field); background-color: var(--lssr-surface);
    color: var(--lssr-text); font: 400 13px/20px var(--lssr-font); box-shadow: none; }
body[data-lssr-skin] ${scope} textarea.form-control { height: auto; }
${scope} :is(.form-control, input:is([type="text"], [type="search"], [type="number"], [type="email"], [type="password"]), select) {
    border-radius: var(--lssr-radius); }
body[data-lssr-skin] ${scope} :is(.form-control, input, select, textarea):focus { border-color: var(--lssr-primary);
    outline: 2px solid color-mix(in oklab, var(--lssr-primary) 35%, transparent); outline-offset: 0; box-shadow: none; }

/* Tables. */
body[data-lssr-skin] ${scope} .table { color: var(--lssr-text); background-color: var(--lssr-surface); }
body[data-lssr-skin] ${scope} .table > thead > tr > th { padding: 6px 8px; border-bottom: 1px solid var(--lssr-line); background-color: var(--lssr-surface-2);
    color: var(--lssr-muted); font: 600 11px/16px var(--lssr-font); letter-spacing: .04em; text-transform: uppercase; }
body[data-lssr-skin] ${scope} .table > tbody > tr > td { border-top: 0; border-bottom: 1px solid var(--lssr-line); }
body[data-lssr-skin] ${scope} .table-striped > tbody > tr:nth-of-type(odd) { background-color: color-mix(in oklab, var(--lssr-text) 3%, var(--lssr-surface)); }
body[data-lssr-skin] ${scope} .table-striped > tbody > tr:nth-of-type(even) { background-color: var(--lssr-surface); }
body[data-lssr-skin] ${scope} .table-hover > tbody > tr:hover { background-color: color-mix(in oklab, var(--lssr-primary) 8%, var(--lssr-surface)); }

/* Labels: square status chips. A chat name keeps the game's colour for the sender's role. */
body[data-lssr-skin] ${scope} .label:not(.chat-username) { padding: 2px 6px; font: 700 11px/1.2 var(--lssr-font); text-transform: none; }
${scope} .label:not(.chat-username) { border-radius: var(--lssr-radius); }
body[data-lssr-skin] ${scope} .label-default:not(.chat-username) { background-color: var(--lssr-surface-3); color: var(--lssr-text); }
body[data-lssr-skin] ${scope} .label-primary:not(.chat-username) { background-color: var(--lssr-primary); color: var(--lssr-on-primary); }
body[data-lssr-skin] ${scope} .label-success:not(.chat-username) { background-color: var(--lssr-success); color: var(--lssr-on-success); }
body[data-lssr-skin] ${scope} .label-danger:not(.chat-username) { background-color: var(--lssr-error); color: var(--lssr-on-error); }
body[data-lssr-skin] ${scope} .label-warning:not(.chat-username) { background-color: var(--lssr-warning); color: var(--lssr-on-warning); }
body[data-lssr-skin] ${scope} .label-info:not(.chat-username) { background-color: var(--lssr-info); color: var(--lssr-on-info); }

/* Alerts: a stripe in the accent on a tinted surface. */
body[data-lssr-skin] ${scope} .alert { padding: 8px 10px; border: 0; border-left: 3px solid var(--lssr-info); border-radius: 0;
    background-color: color-mix(in oklab, var(--lssr-info) 12%, var(--lssr-surface)); background-image: none; color: var(--lssr-text);
    box-shadow: none; text-shadow: none; }
body[data-lssr-skin] ${scope} .alert-success { border-left-color: var(--lssr-success); background-color: color-mix(in oklab, var(--lssr-success) 12%, var(--lssr-surface)); }
body[data-lssr-skin] ${scope} .alert-danger { border-left-color: var(--lssr-error); background-color: color-mix(in oklab, var(--lssr-error) 12%, var(--lssr-surface)); }
body[data-lssr-skin] ${scope} .alert-warning { border-left-color: var(--lssr-warning); background-color: color-mix(in oklab, var(--lssr-warning) 14%, var(--lssr-surface)); }
`;

/**
 * The head of the overview's stations, chat and radio panels, in every skin (#182): one 39px row like a window's title
 * bar, its title in the middle of the row and level with the desktop's grip, the game's own buttons and search after
 * it. Controls that do not fit wrap onto further rows and the head grows with them. Only the layout and the skin's
 * surface change: every button, field and counter stays the game's own.
 */
const heads = 'body[data-lssr-skin] :is(#buildings_outer, #chat_outer, #radio_outer) .panel-heading.big_map_window_head';
export const panelHeadCss = `
${heads} { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; flex-shrink: 0; box-sizing: border-box;
    height: auto; min-height: var(--lssr-size-head); padding-block: 4px; padding-inline-end: 6px; border: 0;
    border-bottom: 1px solid var(--lssr-line); border-radius: 0; background: var(--lssr-surface-2); background-image: none;
    color: var(--lssr-text); font: 600 14px/1.2 var(--lssr-font); }
${heads} .clearfix { display: none; }
${heads} > * { min-width: 0; max-width: 100%; float: none; margin: 0; }
${heads} > :is(.btn-group.pull-right, .flex-row) { order: 2; margin-inline-start: auto; }
body[data-lssr-skin] #radio_panel_heading > .flex-row { flex: 1; align-items: center; }
body[data-lssr-skin] #building_panel_heading > #building-list-header-title { flex: 1 1 auto; }
body[data-lssr-skin] #building-list-header-buttons { display: flex; flex-wrap: wrap; gap: 4px; }
/* Bootstrap's clearfix would occupy two extra slots in this flex row. */
body[data-lssr-skin] #building-list-header-buttons::before,
body[data-lssr-skin] #building-list-header-buttons::after { content: none; }
body[data-lssr-skin] #building-list-header-buttons > .btn { float: none; margin: 0; min-height: 24px; }
@container (width < 340px) {
    /* Only the title row needs the 28px reserved for the desktop grip. Keep it clear even without a search box. */
    #lssr-desktop .lssr-stack:not([data-stacked]) .lssr-headed:has(> #building-list-header-buttons.header-is-wrapped)
        > #building-list-header-title { min-height: 24px; align-content: center; }
    #lssr-desktop .lssr-stack:not([data-stacked]) .lssr-headed:has(> #building-list-header-title)
        > #building-list-header-buttons.header-is-wrapped {
        order: 3; margin-left: -28px; flex-basis: calc(100% + 28px); max-width: calc(100% + 28px); }
}
body[data-lssr-skin] #building-list-header-buttons.header-is-wrapped > .btn-xs {
    flex: 1 1 min-content; white-space: normal;
    padding: 3px; font-size: 12px; line-height: 16px; }
body[data-lssr-skin] #building-list-header-search { flex: 0 1 150px; }
body[data-lssr-skin] #building-list-header-search .search-station-input { float: none; width: 100%; min-width: 80px; margin: 0; }

/* The stations' type filters: a row of tab-look toggles under the head, one line high per row (the game's "Show all"
   sits in the middle of its row). Use a fixed weight so changing the selection never moves the next filter. */
body[data-lssr-skin] #buildings_outer #btn-group-building-select {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0 2px; margin: -15px -15px 0; padding: 0 8px;
    border-bottom: 1px solid var(--lssr-line); }
/* Only Bootstrap bodies have gutters. Keep any native controls above the filters clear. */
body[data-lssr-skin] #building_panel_body:not(.panel-body) #btn-group-building-select { margin: 0; }
body[data-lssr-skin] #building_panel_body > * + #btn-group-building-select { margin-top: 0; }
body[data-lssr-skin] #buildings_outer #btn-group-building-select > .building_selection {
    flex: none; min-height: 30px; margin: 0 0 -1px; padding: 5px 8px 3px; border: 0; border-bottom: 2px solid transparent;
    border-radius: 0; background: transparent; color: var(--lssr-muted); font: 500 12px/20px var(--lssr-font); float: none; text-decoration: none; }
body[data-lssr-skin] #buildings_outer #btn-group-building-select > .building_selection.btn-success {
    border-bottom-color: var(--lssr-info-text); color: var(--lssr-text);
    background: color-mix(in oklab, var(--lssr-info-text) 8%, transparent); }
body[data-lssr-skin] #buildings_outer #btn-group-building-select > .building_selection:not(.btn-success):is(:hover, :focus-visible) {
    background: color-mix(in oklab, var(--lssr-text) 8%, transparent); color: var(--lssr-text); }
body[data-lssr-skin] #buildings_outer #btn-group-building-select > .building_selection:focus-visible {
    outline: 2px solid currentColor; outline-offset: -3px; }
@media (forced-colors: active) {
    body[data-lssr-skin] #buildings_outer #btn-group-building-select > .building_selection:not(.btn-success) {
        border-bottom: 0; padding-bottom: 5px; }
}
body[data-lssr-skin] #buildings_outer #btn-group-building-select > :not(.building_selection) { margin: 0 0 0 auto; float: none; }
/* A station's name takes the room beside its Details button and wraps there, instead of running over the next row. */
body[data-lssr-skin] #building_list .building_list_caption > .flex-row { flex: 1 1 auto; min-width: 0; align-items: center; }
`;

/**
 * The mission list's type filters, in every skin (#182): one underlined tab row as the panel's 39px head line, like
 * the tabs in a window. A shown type is a selected tab (several can be, as the game allows); a hidden one is muted.
 * They stay the game's own buttons, with its state in their classes; its white type icons blend to the text colour.
 */
const typeRow = 'body[data-lssr-skin] #missions_outer #missions-panel-head > #missions-panel-main';
const typeTab = `${typeRow} > .mission_selection`;
export const missionTabsCss = `
${typeRow} { display: flex; flex-wrap: wrap; align-items: stretch; gap: 0; box-sizing: border-box; min-height: var(--lssr-size-head);
    margin: 0; padding: 4px 6px 0; border-bottom: 1px solid var(--lssr-line); background: var(--lssr-surface-2); line-height: 1.2; }
${typeTab} { display: inline-flex; flex: none; min-height: 28px; align-items: center; gap: 5px; min-width: 24px; margin: 0 0 -1px; padding: 0 12px;
    overflow: hidden; border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent;
    background-image: none; box-shadow: none; color: var(--lssr-list-mut, var(--lssr-muted)); font: 400 13px/18px var(--lssr-font);
    text-decoration: none; text-shadow: none; white-space: nowrap; }
${typeTab}.btn-success:not(.btn-danger) { border-bottom-color: var(--lssr-primary); background: var(--lssr-surface);
    color: var(--lssr-text); font-weight: 600; }
${typeTab}:is(:hover, :focus-visible) { background: color-mix(in oklab, var(--lssr-text) 8%, var(--lssr-surface-2)); color: var(--lssr-text); }
${typeTab} > img { order: 0; flex: none; mix-blend-mode: difference; }
${typeTab}.btn-danger:not(.btn-success) > img { opacity: .6; }
/* The game's other controls in that row (the speed menu in its skin) sit in the middle of the tab line. */
${typeRow} > :not(.mission_selection) { align-self: center; margin-block: -4px 0; }
${typeRow} > .filters-display-control { margin-inline-start: auto; }
`;

const simMission = `html[data-lssr-v2="mission"] ${restyledBody}`;
const assigned = `${simMission} :is(#mission_vehicle_driving, #mission_vehicle_at_mission)`;
const replyForm = `${simMission} #new_mission_reply`;
const replies = `${simMission} #mission_replies`;

/**
 * The mission window's own areas (#182): its head (address, progress, people on site) and the alarm bar at the bottom
 * take the skin's surfaces instead of the game's dark grey and red. The progress keeps its meaning: the game's danger,
 * warning and success bars in the skin's error, warning and success colours, with the game's stripes (matched with the
 * mission head's id, as the game's own rules are).
 */
export const missionCss = `
/* Mission log (#156). Keep the native form, its chat switch and each incoming reply in document order. */
${replyForm}, ${replies} {
    font: 13px/1.45 var(--lssr-font); color: var(--lssr-text); background: var(--lssr-surface);
    overflow-wrap: anywhere;
}
${replyForm} {
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px;
    padding: 6px 8px 8px; margin: 0; background: var(--lssr-surface-2);
}
${replyForm} > #h2_write_feedback { flex: 1 1 auto; margin: 0; font: 600 14px/1.4 var(--lssr-font); }
${replyForm} > .form-group { margin: 0; min-width: 0; max-width: 100%; }
${replyForm} > .clearfix { display: none; }
${replyForm} .checkbox { margin: 0; }
${replyForm} .checkbox label {
    display: inline-flex; align-items: center; min-height: var(--lssr-size-control-sm);
    gap: 6px; margin: 0; padding: 0; cursor: pointer;
}
${replyForm} .checkbox input[type="checkbox"] { position: static; flex: none; margin: 0; }
${replyForm} > .mission_reply_content { display: flex; flex: 1 0 100%; min-width: 0; margin: 0; padding: 0; }
${replyForm} #mission_reply_content {
    flex: 1; min-width: 0; height: var(--lssr-size-field); padding: 4px 8px;
    border: 1px solid var(--lssr-field); border-radius: var(--lssr-radius) 0 0 var(--lssr-radius);
    background: var(--lssr-surface); color: var(--lssr-text); font: inherit; box-shadow: none;
}
/* The game paints a gradient inline on the wrapper and makes the submit button transparent. */
${replyForm} .mission_reply_content > .input-group-addon {
    display: flex; flex: none; width: auto; padding: 0; border: 0;
    border-radius: 0 var(--lssr-radius) var(--lssr-radius) 0; background: var(--lssr-primary) !important;
}
${replyForm} .input-group-addon > .btn {
    min-height: var(--lssr-size-control); padding: 4px 12px; color: var(--lssr-on-primary);
    font: 600 13px/1.4 var(--lssr-font); text-shadow: none;
}
@media (forced-colors: active) {
    ${replyForm} .input-group-addon > .btn:not(:focus-visible) { outline: 1px solid ButtonText; outline-offset: -1px; }
}
${replyForm} :focus-visible, ${replies} a:focus-visible {
    position: relative; z-index: 3; outline: 2px solid var(--lssr-info-text); outline-offset: 1px;
}
${replyForm} .input-group-addon > .btn:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }
${replies} { list-style: none; margin: 0 0 10px; padding: 0; font-variant-numeric: tabular-nums; }
${replies} > li { padding: 5px 8px; border-bottom: 1px solid var(--lssr-line); }
${replies} a:not(.btn) { color: var(--lssr-info-text); text-decoration: underline; }

/* SimModus assigned vehicles (#156). Keep the native sortable columns, live times and status digits. */
${assigned} {
    width: 100%; border-collapse: collapse; background: var(--lssr-surface);
    color: var(--lssr-text); font: 13px/1.35 var(--lssr-font); font-variant-numeric: tabular-nums;
}
${assigned} > thead > tr > th {
    padding: 4px 6px; background-color: var(--lssr-surface-2); color: var(--lssr-text);
    border-bottom: 1px solid var(--lssr-line); text-align: start;
}
/* The mission window moves these tables into a grid with its own cell padding. */
${assigned} > thead > tr > th.tablesorter-header:not(.sorter-false),
${simMission} #mw-area .mw-unit-source :is(#mission_vehicle_driving, #mission_vehicle_at_mission) th.tablesorter-header:not(.sorter-false) {
    padding-inline-end: 22px;
}
${assigned} th .tablesorter-header-inner > img:only-child {
    vertical-align: middle; background: var(--lssr-on-primary); border-radius: var(--lssr-radius);
}
${assigned} > tbody > tr > td {
    padding: 3px 6px; vertical-align: middle; border-bottom: 1px solid var(--lssr-line);
    background-color: var(--lssr-surface); overflow-wrap: anywhere;
}
${assigned} .short-name { min-width: 0; white-space: normal; text-wrap: balance; }
${assigned} a:not(.btn) { color: var(--lssr-info-text); }
${assigned} td[id^="vehicle_drive_"] { white-space: nowrap; text-align: end; font-weight: 600; }
${assigned} td > .building_list_fms {
    display: inline-grid; place-items: center; min-width: var(--lssr-size-control-sm);
    min-height: var(--lssr-size-control-sm); margin: 0; padding: 0; border-radius: var(--lssr-radius);
    font-weight: 700;
}
/* A request to speak follows the game's live FMS change, including in forced colours. */
${assigned} > tbody > tr:has(> td > .building_list_fms_5) > td {
    background-color: color-mix(in oklab, var(--lssr-error) 12%, var(--lssr-surface));
}
${assigned} td > .building_list_fms_5 { outline: 2px solid var(--lssr-text); outline-offset: 1px; }

html[data-lssr-frame] body[data-lssr-skin] .mission_header_info { border-bottom: 1px solid var(--lssr-line);
    background-color: var(--lssr-surface-2); background-image: none; color: var(--lssr-text); }
html[data-lssr-frame] body[data-lssr-skin] .mission_header_info :is(small, #amount_of_people) { color: var(--lssr-muted); }
html[data-lssr-frame] body[data-lssr-skin] .progress { border-radius: var(--lssr-radius); background-color: var(--lssr-surface-3); box-shadow: none; }
html[data-lssr-frame] body[data-lssr-skin] :is(#mission_progress_info, body) .progress-bar { background-color: var(--lssr-primary); color: var(--lssr-on-primary); box-shadow: none; }
html[data-lssr-frame] body[data-lssr-skin] :is(#mission_progress_info, body) .progress-bar-danger { background-color: var(--lssr-error); color: var(--lssr-on-error); }
html[data-lssr-frame] body[data-lssr-skin] :is(#mission_progress_info, body) .progress-bar-warning { background-color: var(--lssr-warning); color: var(--lssr-on-warning); }
html[data-lssr-frame] body[data-lssr-skin] :is(#mission_progress_info, body) .progress-bar-success { background-color: var(--lssr-success); color: var(--lssr-on-success); }
/* A page's own navigation bar (the alliance pages): the skin's head surface, like every other head. */
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) { border: 0; border-bottom: 1px solid var(--lssr-line);
    border-radius: 0; background-color: var(--lssr-surface-2); background-image: none; box-shadow: none; }
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) :is(.navbar-brand, .navbar-nav > li > a) {
    color: var(--lssr-text); text-shadow: none; }
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) .navbar-brand { font: 600 15px/20px var(--lssr-font); }
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) .navbar-nav > li > a { font: 400 13px/20px var(--lssr-font); }
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) .navbar-nav > :is(li > a:hover, li > a:focus-visible, .active > a, .open > a) {
    background-color: var(--lssr-surface-3); color: var(--lssr-text); }
html[data-lssr-frame] body[data-lssr-skin] .navbar:not(.navbar-fixed-bottom) .navbar-nav > li > a[aria-current="page"] {
    box-shadow: inset 0 -2px var(--lssr-primary); font-weight: 600; }
/* Dispatch rule buttons sit in narrow columns: their names in regular weight with less padding, so they fit. */
html[data-lssr-frame] body[data-lssr-skin] .btn.aao_btn { padding-inline: 5px; font-weight: 400; }
html[data-lssr-frame] body[data-lssr-skin] #iframe-bottom-content > .navbar { border: 0; border-top: 1px solid var(--lssr-line);
    background-color: var(--lssr-surface-2); background-image: none; box-shadow: none; }
`;
