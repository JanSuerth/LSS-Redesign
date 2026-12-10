// The SimModus look of the overview's other panels (#157, approved mockup): square SimDispatcher panels with a 39px
// head, tab-look toggles, 28px controls and monospace numbers. Buildings list their vehicles inline with the status
// digit in the game's own FMS colours; the radio log shows a speak request as a red row. Only CSS over the game's
// nodes: nothing moves, and every button, counter and filter stays the game's own. Display values the game toggles
// to hide entries are never set here.

const on = 'body[data-lssr-skin="sim"]';
const panels = `${on} :is(#buildings_outer, #chat_outer, #radio_outer)`;

export const panelsCss = `
/* The page behind the desktop, above the game's light and dark page colours. */
html body[data-lssr-skin="sim"][data-lssr-skin] { background: var(--lssr-page); }
${panels} { color: var(--lssr-text); font-family: var(--lssr-font); }
${panels} .panel { margin: 0; border: 0; border-radius: 0; background: var(--lssr-surface); box-shadow: none; color: var(--lssr-text); }
/* The head: a 39px first line, so the desktop's grip (which sits on the heading's first line) lines up with the
   title. Controls that do not fit wrap onto further lines, and the head grows with them. */
${panels} .panel-heading.big_map_window_head {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0 6px; flex-shrink: 0; height: auto; min-height: 39px; box-sizing: border-box;
    padding-block: 0 5px; padding-inline-end: 10px; line-height: 39px; border: 0; border-block-end: 1px solid var(--lssr-line); border-radius: 0;
    background: var(--lssr-surface-2); background-image: none; color: var(--lssr-text);
    font: 600 14px/1.3 "Open Sans", var(--lssr-font); }
${panels} .panel-heading.big_map_window_head .clearfix { display: none; }
${panels} .panel-heading.big_map_window_head :is(.btn, input, .btn-group, .dropdown-menu) { line-height: 1.6; }
${panels} .panel-heading.big_map_window_head > * { min-width: 0; max-width: 100%; }
${panels} .panel-heading.big_map_window_head > :is(.btn-group.pull-right, .flex-row) { order: 2; margin-inline-start: auto; }
${panels} #radio_panel_heading > .flex-row { flex: 1; }
${panels} .panel-body { background: var(--lssr-surface); color: var(--lssr-text); }

/* Controls: 28px, square fields, buttons with a 4px radius. */
${panels} .btn { min-height: 24px; border-radius: 4px; background-image: none; box-shadow: none; text-shadow: none; font: 600 12px/1.6 var(--lssr-font); }
${panels} .btn-default { border-color: var(--lssr-field); background: transparent; color: var(--lssr-text); }
${panels} .btn-default:is(:hover, :focus-visible) { border-color: var(--lssr-primary); background: var(--lssr-primary); color: var(--lssr-on-primary); }
${panels} .btn-success:not(.building_selection) { border-color: var(--lssr-success); background: var(--lssr-success); color: var(--lssr-on-success); }
${panels} .btn-danger:not(.building_selection) { border-color: var(--lssr-error); background: var(--lssr-error); color: var(--lssr-on-error); }
${panels} :is(.form-control, .search-station-input, input[type="text"]) {
    min-height: 28px; border: 1px solid var(--lssr-field); border-radius: 0; background: var(--lssr-surface);
    box-shadow: none; color: var(--lssr-text); font: 13px var(--lssr-font); }
${panels} :is(.form-control, .search-station-input)::placeholder { color: var(--lssr-muted); }
${panels} .input-group-addon { border-color: var(--lssr-field); border-radius: 0; background: var(--lssr-surface-2); color: var(--lssr-text); }
${panels} :focus-visible { outline: 2px solid var(--lssr-primary); outline-offset: 1px; }
${panels} .alert-info {
    border: 0; border-inline-start: 2px solid var(--lssr-info); border-radius: 0;
    background: color-mix(in oklab, var(--lssr-info) 12%, var(--lssr-surface)); color: var(--lssr-text); }
${panels} .dropdown-menu { border: 1px solid var(--lssr-field); border-radius: 0; background: var(--lssr-surface-3); color: var(--lssr-text); }
${panels} .dropdown-menu > li > a { color: var(--lssr-text); }
${panels} .dropdown-menu > li > a:is(:hover, :focus) { background: var(--lssr-primary); color: var(--lssr-on-primary); }

/* Buildings: title, search and the two buttons in the head; the type filters as tab-look toggles, then one block
   per station with its vehicles inline. */
${on} #buildings_outer #building_panel_heading > #building-list-header-title { flex: 1 1 auto; }
${on} #buildings_outer #building_panel_heading > .building-list-header-block { float: none; margin: 0; }
${on} #buildings_outer #building-list-header-buttons { display: flex; gap: 4px; }
${on} #buildings_outer #building-list-header-buttons > .btn { float: none; margin: 0; }
${on} #buildings_outer #building-list-header-search { flex: 0 1 150px; }
${on} #buildings_outer #building-list-header-search .search-station-input { float: none; width: 100%; min-width: 80px; margin: 0; }
${on} #buildings_outer #building-list-header-buttons { flex-wrap: wrap; }
${on} #buildings_outer #btn-group-building-select {
    display: flex; flex-wrap: wrap; gap: 0 2px; margin: -15px -15px 0; padding: 0 8px;
    border-block-end: 1px solid var(--lssr-line); }
${on} #buildings_outer #btn-group-building-select > .building_selection {
    flex: none; min-height: 30px; margin: 0 0 -1px; padding: 5px 8px 3px; border: 0; border-block-end: 2px solid transparent;
    border-radius: 0; background: transparent; color: var(--lssr-muted); font-weight: 400; float: none; }
${on} #buildings_outer #btn-group-building-select > .building_selection.btn-success {
    border-block-end-color: var(--lssr-primary); color: var(--lssr-text); font-weight: 600; }
${on} #buildings_outer #btn-group-building-select > .building_selection:is(:hover, :focus-visible) {
    background: color-mix(in oklab, var(--lssr-text) 8%, transparent); color: var(--lssr-text); }
${on} #buildings_outer #btn-group-building-select > :not(.building_selection) { margin: 4px 0 4px auto; }
${on} #buildings_outer #building_list { margin: 0 -15px; padding: 0; list-style: none; }
${on} #buildings_outer #building_list > .building_list_li { padding: 6px 12px 8px; border-block-end: 1px solid var(--lssr-line); background: none; }
${on} #buildings_outer .building_list_caption { align-items: center; gap: 8px; }
${on} #buildings_outer .building_list_caption > .flex-row { flex: 1; align-items: center; gap: 6px; min-width: 0; }
${on} #buildings_outer .building_list_caption .building_marker_image { width: 16px; height: 16px; object-fit: contain; }
${on} #buildings_outer .building_list_caption .map_position_mover { color: var(--lssr-text); font-weight: 600; text-decoration: none; }
${on} #buildings_outer .building_list_vehicles { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0 0; padding: 0; list-style: none; }
${on} #buildings_outer .building_list_vehicle_element {
    flex: none; width: auto; max-width: 100%; min-width: 0; align-items: stretch; min-height: 22px; margin: 0; padding: 0; border: 1px solid var(--lssr-line);
    background: var(--lssr-surface-2); font-size: 12px; }
${on} #buildings_outer .building_list_vehicle_element > .vehicle_search { width: 14px; height: 14px; margin: auto 3px; opacity: .7; }
${on} #buildings_outer .building_list_vehicle_element > .building_list_fms {
    display: grid; place-items: center; min-width: 20px; margin: 0; padding: 0 4px; border-radius: 0;
    font: 700 12px ui-monospace, Menlo, monospace; }
${on} #buildings_outer .building_list_vehicle_element > .vehicle_building_list_button {
    display: block; min-width: 0; padding: 2px 7px; overflow: hidden; border-radius: 0; background: transparent; color: var(--lssr-text);
    font: 400 12px/1.4 var(--lssr-font); text-overflow: ellipsis; text-shadow: none; white-space: nowrap; }
${on} #buildings_outer .building_list_vehicle_element > .vehicle_building_list_button:is(:hover, :focus-visible) {
    background: var(--lssr-primary); color: var(--lssr-on-primary); }

/* Chat: a log with a line between messages. */
${on} #chat_outer #mission_chat_messages { margin: 0 -15px; padding: 0; list-style: none; }
${on} #chat_outer #mission_chat_messages > li { padding: 4px 12px; border-block-end: 1px solid var(--lssr-line); font-size: 13px; line-height: 1.45; }
${on} #chat_outer #mission_chat_messages .chat-username { color: var(--lssr-info-text); font-weight: 600; }
${on} #chat_outer #new_alliance_chat { margin-block: 0 8px; }

/* Radio: a status log; the status digit is a square block, a speak request (status 5) fills the row red. */
${on} #radio_outer :is(#radio_messages, #radio_messages_important) { margin: 0 -15px; padding: 0; list-style: none; }
${on} #radio_outer .radio_message { padding: 5px 12px; border-block-end: 1px solid var(--lssr-line); font-size: 13px; line-height: 24px; }
${on} #radio_outer .radio_message > * { vertical-align: middle; }
${on} #radio_outer .radio_message > .building_list_fms {
    display: inline-grid; place-items: center; min-width: 20px; height: 20px; margin-inline-end: 6px; padding: 0 4px; border-radius: 0;
    font: 700 12px ui-monospace, Menlo, monospace; }
${on} #radio_outer .radio_message:has(> .building_list_fms_5) { background: var(--lssr-error); color: var(--lssr-on-error); }
${on} #radio_outer .radio_message:has(> .building_list_fms_5) .btn-default { border-color: currentColor; color: inherit; }

/* The map's controls: square, in the skin's surface. The map itself stays. */
${on} #map .leaflet-bar { border: 1px solid var(--lssr-field); border-radius: 0; box-shadow: none; }
${on} #map .leaflet-bar a { border-radius: 0; border-color: var(--lssr-line); background: var(--lssr-surface); color: var(--lssr-text); }
${on} #map .leaflet-bar a:is(:hover, :focus-visible) { background: var(--lssr-surface-2); }
`;
