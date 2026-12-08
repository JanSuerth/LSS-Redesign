    // Emoji symbols by the game's control ids; "new" and "started" keep the game's own symbols.
    const missionEmoji = {
        mission_select_emergency: '🚨',
        mission_select_krankentransporte: '🚑',
        mission_select_alliance: '🤝',
        mission_select_alliance_event: '🎉',
        mission_select_sicherheitswache: '🕓',
        mission_select_unattended: '🔺',
        mission_select_attended: '🟡',
        mission_select_finishing: '🟢',
    };

    // The mission list's layout and design are chosen apart (issue #146): the Custom layout arranges its head (types and
    // filters in one framed grid, the search row, the alliance actions menu), the Custom design gives it LSS-Redesign's
    // look. Either one works with the game's own version of the other.
    const listLayout = 'body.lssw-list-custom';
    const listLook = 'body.lssw-list-look';
    addStyle(`
        ${buttonStyles}
        ${uiStyles}
        ${missionListSimStyles()}
        ${missionListLayoutStyles()}
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel {
            border-radius: 8px;
            box-shadow: none;
        }
        body.lssw-tone.lssw-mission-cards #missions-panel-body .missionSideBarEntry > .panel {
            margin-bottom: 8px;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel > .panel-heading {
            padding: 7px 10px !important;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel > .panel-body {
            padding: 6px 10px !important;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry .map_position_mover {
            overflow-wrap: anywhere;
        }
        /* Building names use the free row width before wrapping; the Details button stays at the end. */
        body.lssw-tone #buildings_outer .building_list_caption > .flex,
        body.lssw-tone #buildings_outer .building_list_caption > .flex > .map_position_mover {
            flex: 1 1 auto;
            min-width: 0;
        }
        body.lssw-tone #buildings_outer .building_list_caption > .btn { flex: 0 0 auto; }
        body.lssw-tone #buildings_outer .building_list_vehicles {
            margin: 0 0 6px;
            padding-inline-start: 30px;
            color: var(--lssw-muted);
            font-size: 12px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn {
            min-height: 32px;
            padding: 5px 10px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn-xs {
            min-height: 28px;
            padding: 3px 8px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn-lg {
            min-height: 38px;
            padding: 7px 12px;
        }
        /* Keep native filter nodes and counters intact; widths must not depend on counts. */
        /* Mission types and filters decide what the list shows, so they share one frame. */
        ${listLayout} #missions-panel-head {
            --lssw-head-size: 32px;
            --lssw-head-gap: 5px;
        }
        ${listLook} #missions-panel-head {
            padding: 6px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 8px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
        }
        ${listLayout} #missions-panel-main {
            display: grid;
            grid-template-columns: auto repeat(5, minmax(0, 1fr)) 22px;
            gap: var(--lssw-head-gap);
            align-items: stretch;
        }
        ${listLayout} #missions-panel-main > .dropdown { grid-column: auto; display: flex; }
        /* The game's speed control is a label; give it the size, type and contrast of the buttons beside it. */
        ${listLook} #missions-panel-main .label-speedbutton:not([style*="none"]) {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-sizing: border-box;
            min-width: var(--lssw-head-size, 24px);
            min-height: var(--lssw-head-size, 24px);
            padding: 2px 7px;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1.3 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            text-decoration: none;
        }
        ${listLook} #missions-panel-main .label-speedbutton.label-warning {
            border-color: var(--lssw-pause-line);
            background: var(--lssw-pause-surface);
            color: var(--lssw-pause-text);
        }
        ${listLook} #missions-panel-main .label-speedbutton.label-danger {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
        }
        ${listLook} #missions-panel-main .label-speedbutton:is(:hover, :focus-visible, [aria-expanded="true"]) { border-color: currentColor; }
        ${listLook} #missions-panel-main .label-speedbutton > .glyphicon { top: 0; font-size: 10px; }
        /* Square symbol: pause, slower than 1x (outlined), 1x, faster than 1x. The text stays for assistive technology. */
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed]:not([style*="none"]) {
            width: var(--lssw-head-side, var(--lssw-head-size));
            height: var(--lssw-head-side, var(--lssw-head-size));
            align-self: flex-start;
            gap: 0;
            margin: 0;
            padding: 0;
            font-size: 0;
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed] > .glyphicon { display: none; }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed]::before {
            content: "";
            width: 16px;
            height: 16px;
            background: currentColor;
            mask: center / contain no-repeat var(--lssw-speed-icon);
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="pause"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Crect x='2' y='1.5' width='3' height='9'/%3E%3Crect x='7' y='1.5' width='3' height='9'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="slow"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 1.5v9l8-4.5z' fill='none' stroke='%23fff' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="normal"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M2.5 1.5v9l8-4.5z'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="fast"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M.5 2v8L6 6zM6 2v8l5.5-4z'/%3E%3C/svg%3E");
        }
        /* With our filter row in place, types and filters form one 2 × 5 grid: speed on the left and the
           alliance actions on the right are squares as tall as both rows. */
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) { display: contents; }
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) > .dropdown { grid-column: 1; grid-row: 1 / span 2; align-self: center; }
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) > .mission_selection { grid-row: 1; }
        ${listLayout} .lssw-mission-search {
            display: flex;
            align-items: center;
            gap: 5px;
            margin-block: 5px;
        }
        ${listLayout} .lssw-mission-search > #search_input_field_missions { flex: 1 1 auto; min-width: 0; }
        ${listLayout} #missions_outer .lssw-mission-search > .mission-sorting { flex: 0 1 42%; min-width: 0; width: auto; }
        .lssw-mission-menu { position: relative; flex: none; display: flex; }
        .lssw-mission-menu:not(:has(> .alliance_events_buttons:not([hidden]):not([style*="none"]))) { display: none; }
        ${listLayout} .lssw-mission-menu-toggle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: var(--lssw-head-side, var(--lssw-head-size));
            min-height: var(--lssw-head-side, var(--lssw-head-size));
            padding: 0;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
            font: 400 20px/1 system-ui, sans-serif;
            cursor: pointer;
        }
        ${listLayout} .lssw-mission-menu-toggle:hover,
        ${listLayout} .lssw-mission-menu-toggle[aria-expanded="true"] { background: var(--lssw-soft); }
        ${listLayout} .lssw-mission-menu-toggle:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: 1px; }
        ${listLayout} .lssw-mission-menu:not([data-open]) > .alliance_events_buttons { display: none !important; }
        ${listLayout} .lssw-mission-menu > .alliance_events_buttons:not([hidden]) {
            position: absolute;
            inset-block-start: calc(100% + 4px);
            inset-inline-end: 0;
            z-index: 20;
            display: flex;
            flex-direction: column;
            gap: 4px;
            width: max-content;
            max-width: min(280px, 80vw);
            padding: 5px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 8px;
            background: var(--lssw-surface);
            box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
        }
        ${listLayout} .lssw-mission-menu > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 6px;
            text-align: start;
            white-space: normal;
        }
        /* The filter buttons and their collapse toggle share the row below the mission types. */
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) {
            /* Speed and alliance actions are squares centred beside both rows, a little smaller than the rows. */
            --lssw-head-side: 48px;
            display: grid;
            grid-template-columns: var(--lssw-head-side) repeat(var(--lssw-head-types, 5), minmax(0, 1fr)) auto;
            column-gap: var(--lssw-head-gap);
            align-items: start;
        }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > * { grid-column: 1 / -1; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > #mission-filters-block { grid-column: 2 / -2; grid-row: 2; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > .lssw-mission-menu { grid-column: -2; grid-row: 1 / span 2; align-self: center; }
        /* The filters stay visible in this grid; the game's collapse toggle and its stored choice are left alone. */
        ${listLayout} #missions_outer #missions-panel-head > .lssw-filter-toggle { display: none; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) .mission-filters { display: flex !important; }
        .lssw-filter-toggle > :is(span:not([class]), .lssw-summary-badge) { display: none; }
        ${listLayout} #missions-panel-head > .alliance_events_buttons:not([hidden]) {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-block: 5px;
        }
        ${listLayout} #missions-panel-head > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 7px;
            white-space: normal;
            overflow-wrap: anywhere;
        }
        ${listLayout} #missions-panel-head .mission-filters-top { margin-top: var(--lssw-head-gap); }
        ${listLayout} #missions-panel-head .mission-filters {
            display: flex;
            flex-flow: row wrap;
            align-items: center;
            gap: 4px;
            min-width: 0;
        }
        ${listLayout} #missions-panel-head .mission-filters-row {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            flex: 1 1 210px;
            gap: var(--lssw-head-gap);
            margin: 0;
        }
        ${listLayout} #missions-panel-head :is(.mission-state-filters, .mission-participation-filters) {
            display: grid;
            grid-column: span 3;
            grid-template-columns: subgrid;
            gap: var(--lssw-head-gap);
            min-width: 0;
            margin: 0;
        }
        ${listLayout} #missions-panel-head .mission-participation-filters {
            grid-column: span 2;
        }
        ${listLayout} #missions_outer #missions-panel-head :is(.mission_selection, .filters-display-control:where(:not(.lssw-filter-toggle))) {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            min-width: 0;
            margin: 0;
            /* Counts such as 361/361 stay whole; the icon and the count stack when space runs out. */
            flex-wrap: wrap;
            white-space: nowrap;
        }
        ${listLook} #missions_outer #missions-panel-head :is(.mission_selection, .filters-display-control:where(:not(.lssw-filter-toggle))) {
            min-height: var(--lssw-head-size, 24px);
            padding: 2px 3px;
            font-size: 12px;
            border-radius: 6px;
            font-variant-numeric: tabular-nums;
            line-height: 1.3;
        }
        ${listLayout} #missions-panel-head .mission_selection { position: relative; overflow: hidden; }
        ${listLayout} #missions-panel-main .lssw-count-unattended { display: none; }
        @media (prefers-reduced-motion: no-preference) {
            ${listLayout} #missions_outer #missions-panel-main > .mission_selection.lssw-count-changed {
                animation: lssw-count-flash 900ms ease-out;
            }
            ${listLayout} #missions-panel-main > .mission_selection.lssw-count-changed[data-lssw-delta]::after {
                content: attr(data-lssw-delta);
                position: absolute;
                inset-inline-end: 5px;
                top: 50%;
                font-size: 10px;
                font-weight: 700;
                opacity: 0;
                pointer-events: none;
                animation: lssw-count-delta 1200ms ease-out;
            }
        }
        @keyframes lssw-count-flash { from { background-color: color-mix(in srgb, currentColor 28%, var(--lssw-surface)); } }
        @keyframes lssw-count-delta {
            from { opacity: 0; transform: translateY(-50%); }
            20% { opacity: 1; }
            to { opacity: 0; transform: translateY(-150%); }
        }
        ${listLayout} #missions-panel-head .mission_selection > :is(.icon, .glyphicon) {
            flex: 0 0 auto;
        }
        /* Soft tinted toggles. Excluded ones are struck through, so the state does not rely on color. */
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-success {
            border: 1px solid var(--lssw-on-line);
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            text-decoration: none;
        }
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            border: 1px solid var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
            text-decoration: none;
        }
        /* Excluded toggles are struck through corner to corner, so the state does not rely on color. */
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            background-image: linear-gradient(to top right, transparent calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% + 0.75px), transparent calc(50% + 0.75px));
        }
        /* Emoji symbols for the mission types and the first three state filters; "new" and "started" keep the
           game's symbols. The game's icon stays in the markup, and the emoji has no text alternative of its own. */
        ${listLook} #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')}) > :is(img.icon, .icon) { display: none; }
        ${listLook} #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')})::before {
            font: 13px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
            text-decoration: none;
        }
        ${Object.entries(missionEmoji).map(([id, emoji]) => `${listLook} #missions-panel-head #${id}::before { content: "${emoji}" / ""; }`).join('\n        ')}
        ${listLook} #missions_outer #missions-panel-head .mission_selection:is(.btn-success, .btn-danger):is(:hover, :focus-visible) {
            border-color: currentColor;
        }
        ${listLook} #missions-panel-head .mission_selection > img.icon { width: 13px; height: 13px; filter: var(--lssw-toggle-icon); }
        /* Building type filters: separate tinted toggles like the mission filters; hidden types are struck through. */
        body.lssw-tone #buildings_outer #btn-group-building-select { gap: 4px; margin-block-end: 7px; }
        /* The panel's "new building" and "new point of interest" buttons are 22 px; two more reach the target size. */
        body.lssw-tone #buildings_outer #building-list-header-buttons {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 4px;
        }
        body.lssw-tone #buildings_outer #building-list-header-buttons > .btn-xs {
            float: none;
            margin: 0;
            padding-block: 2px;
            border-radius: 6px;
        }
        /* The station search fills the heading's second row at the height of the mission search. */
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input {
            float: none !important;
            flex: 1 1 auto;
            min-width: 0;
            min-height: 30px;
            margin-block-start: 4px;
            padding: 4px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
        }
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input::placeholder { color: var(--lssw-muted); }
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        /* The chat's history and sound buttons are 22 px as well. */
        body.lssw-tone #chat_outer #chat_panel_heading .btn-group > .btn-xs { padding-block: 2px; }
        /* Mention and whisper icons beside each name: 16 px pictures in 24 px buttons with the shared ring. They reach
           2 px past the 20 px line, and messages sit 4 px apart, so buttons of neighbouring messages never overlap and
           a wrapped line stays with its message. */
        body.lssw-tone #chat_outer #mission_chat_messages > li + li {
            margin-block-start: 4px;
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img.alliance_chat_copy_username, a.alliance_chat_private_username)[role="button"] {
            box-sizing: border-box;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            inline-size: 24px;
            block-size: 24px;
            margin-block: -2px;
            padding: 4px;
            border-radius: 6px;
            vertical-align: top;
            cursor: pointer;
        }
        body.lssw-tone #chat_outer #mission_chat_messages a.alliance_chat_private_username[role="button"] > img {
            inline-size: 16px;
            block-size: 16px;
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img, a)[role="button"]:hover {
            background: var(--lssw-raised);
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img, a)[role="button"]:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: 0;
        }
        /* Names and links in chat messages (issue #26). The game keeps Bootstrap's link blue, which is dark grey-blue
           on the dark surface, and blue on the red of a message that mentions the player. Ordinary messages use the
           link token; a mention keeps the game's white text, underlined so the link stays recognisable. */
        body.lssw-tone #chat_outer #mission_chat_messages > li a:not([role="button"]) { color: var(--lssw-link); }
        body.lssw-tone #chat_outer #mission_chat_messages > li.chatToSelf a:not([role="button"]) { color: #fff; }
        body.lssw-tone #chat_outer #mission_chat_messages > li.chatToSelf .chat-message-text a { text-decoration: underline; }
        /* The game's 7 px gap under every item and its 22 px "show all" link; the row gap replaces the margin. */
        body.lssw-tone #buildings_outer #btn-group-building-select > .btn:not(.building_selection) {
            display: inline-flex;
            align-self: center;
            align-items: center;
            min-height: 24px;
            margin-block: 0;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:is(.btn-success, .btn-danger) {
            display: inline-flex;
            align-self: center;
            align-items: center;
            min-height: 24px;
            margin: 0;
            padding: 2px 8px;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1.3 system-ui, sans-serif;
            text-decoration: none;
        }
        /* Hidden types are struck through corner to corner, like excluded mission filters. */
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection.btn-danger:not(.btn-success) {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            background-image: linear-gradient(to top right, transparent calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% + 0.75px), transparent calc(50% + 0.75px));
            color: var(--lssw-off-text);
            text-decoration: none;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:is(.btn-success, .btn-danger):not(.btn-success.btn-danger):is(:hover, :focus-visible) {
            border-color: currentColor;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: 1px;
        }
        /* Same type as the tabs: semibold numbers, compact icons, a little air between them. */
        ${listLook} #missions_outer #missions-panel-head .mission_selection { gap: 5px; font-weight: 600; line-height: 1; }
        ${listLook} #missions-panel-head .mission_selection > .icon:not(img) { margin: 0; }
        ${listLook} #missions-panel-head .mission_selection > .icon > svg { filter: var(--lssw-status-icon); }
        ${listLook} #missions-panel-head .counter {
            min-width: 0;
            font-weight: 600;
        }
        ${listLayout} :is(#missions-panel-head, .lssw-mission-search) .mission-sorting { flex: 1 1 120px; width: auto; min-width: 0; }
        ${listLook} :is(#missions-panel-head, .lssw-mission-search) :is(#missions-sortable-select, #search_input_field_missions) {
            box-sizing: border-box;
            width: 100%;
            height: 24px;
            min-height: 24px;
            padding-block: 2px;
            font-size: 12px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background-color: var(--lssw-soft);
            color: var(--lssw-text);
        }
        ${listLook} #missions-panel-head #search_input_field_missions { margin: 4px 0 0; }
        ${listLayout} #missions_outer .lssw-mission-search :is(#search_input_field_missions, #missions-sortable-select) {
            height: 32px;
            margin: 0;
            border-radius: 6px;
            background: var(--lssw-surface);
        }
        ${listLook} :is(#missions-panel-head, .lssw-mission-search) :focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }

        /* Radio messages: shared columns (status, locate, vehicle, status text, mission) so every row reads the same.
           Rows use the list's columns (subgrid), so a longer mission label in another language widens all rows alike.
           The game's markup stays; the status text is its own text node and fills the first free cell, so every
           element sits in row 1 and an empty ::before holds the locate column when a message has no locate icon.
           Section names are drawn here and hidden from assistive technology; the lists carry them as aria-label. */
        body.lssw-tone #radio_panel_body :is(#radio_messages, #radio_messages_important) {
            display: grid;
            /* Both lists share fixed status and action widths so their columns line up. The name keeps room for a
               callsign; longer status texts and station buttons wrap instead. */
            grid-template-columns: 22px 16px minmax(min(7em, 100%), 1fr) minmax(0, 8.5em) minmax(0, 8em);
            column-gap: 8px;
            margin: 0;
            padding: 0;
            list-style: none;
        }
        body.lssw-tone #radio_panel_body #radio_messages_important:not(:has(> li:not([style*="none"]))) { display: none; }
        body.lssw-tone #radio_panel_body :is(#radio_messages, #radio_messages_important):has(> li:not([style*="none"]))::before {
            grid-column: 1 / -1;
            padding: 6px 4px 2px;
            color: var(--lssw-muted);
            font: 700 11px/1.2 system-ui, sans-serif;
            letter-spacing: 0.04em;
            text-transform: uppercase;
        }
        body.lssw-tone #radio_messages_important::before { content: "${radioLabels[0]}" / ""; color: var(--lssw-off-text) !important; }
        body.lssw-tone #radio_messages_important:has(> li:not([style*="none"])) ~ #radio_messages::before { content: "${radioLabels[1]}" / ""; }
        body.lssw-tone #radio_panel_body li.radio_message:not([style*="none"]) {
            display: grid;
            grid-column: 1 / -1;
            grid-template-columns: subgrid;
            align-items: center;
            padding: 5px 4px;
            border-bottom: 1px solid var(--lssw-line);
            border-radius: 6px;
            color: var(--lssw-muted);
            font: 12px/1.3 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_body li.radio_message:not([style*="none"])::before { content: ""; grid-area: 1 / 2; }
        body.lssw-tone #radio_panel_body li.radio_message > :is(.building_list_fms, img.vehicle_search, a) { grid-row: 1; }
        body.lssw-tone #radio_messages_important > li {
            border-bottom-color: transparent;
            background: var(--lssw-off-surface);
        }
        body.lssw-tone #radio_panel_body li.radio_message > .building_list_fms {
            grid-column: 1;
            display: grid;
            place-items: center;
            width: 22px;
            height: 22px;
            margin: 0;
            padding: 0;
            border-radius: 5px;
            font: 700 12px/1 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_body li.radio_message > img.vehicle_search { grid-column: 2; width: 16px; height: 16px; margin: 0; }
        body.lssw-tone #radio_panel_body li.radio_message > a:first-of-type {
            grid-column: 3;
            justify-self: start;
            max-width: 100%;
            margin: 0 !important;
            padding: 0;
            border: 0;
            background: none;
            color: var(--lssw-text);
            font: 600 13px/1.3 system-ui, sans-serif;
            text-align: start;
            text-decoration: none;
            /* Long names wrap instead of hiding their distinguishing end. */
            white-space: normal;
            overflow-wrap: anywhere;
        }
        body.lssw-tone #radio_panel_body li.radio_message > a:first-of-type:is(:hover, :focus-visible) { text-decoration: underline; }
        body.lssw-tone #radio_panel_body li.radio_message > a ~ a {
            grid-column: 5;
            justify-self: end;
            margin: 0 !important;
            padding: 5px 9px;
            border-radius: 6px;
            max-width: 100%;
            font: 600 12px/1.2 system-ui, sans-serif;
            text-align: end;
            text-decoration: none;
            white-space: normal;
        }
        body.lssw-tone #radio_panel_heading .btn_alliance_radio {
            margin-inline-start: 8px;
            padding: 5px 9px;
            text-decoration: none;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_heading .btn_alliance_radio.btn-danger {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
        }

        /* The window's close button: the game's black at 20% opacity is below 3:1. */
        body.lssw-tone #lightbox_close {
            display: grid;
            place-items: center;
            inline-size: 32px;
            block-size: 32px;
            border-radius: 7px;
            color: var(--lssw-muted);
            font-size: 26px;
            line-height: 1;
            opacity: 1;
            text-shadow: none;
        }
        body.lssw-tone #lightbox_close:hover { background: var(--lssw-raised); color: var(--lssw-text); }
        body.lssw-tone #lightbox_close:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_red { border-left: 4px solid var(--lssw-red) !important; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_yellow { border-left: 4px solid var(--lssw-yellow) !important; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_green { border-left: 4px solid var(--lssw-green) !important; }

        body.lssw-tone.lssw-mission-cards #missions_outer {
            background-color: var(--lssw-soft);
            color: var(--lssw-text);
        }
        .lssw-card-sections #missions_outer .lssw-card-native-need[data-requirement-type],
        .lssw-card-sections #missions_outer .lssw-card-patients[aria-expanded="false"] ~ :is([id^="patient_"]:has(.patient_progress), [id^="mission_patient_summary_"]) {
            display: none !important;
        }
        .lssw-card-needs > summary, .lssw-card-patients {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 5px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-soft);
            color: var(--lssw-text);
            font-weight: 600;
            text-align: start;
        }
        /* The game's patient row and its columns carry Bootstrap gutters; without them the button, the summary and
           the patients keep to the column of the progress bar and the needs. */
        .lssw-card-sections #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) {
            margin-inline: 0;
        }
        .lssw-card-sections #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) > [class*="col-"] {
            padding-inline: 0;
        }
        .lssw-card-patients { width: 100%; }
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] {
            float: none;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 2px 6px;
            width: auto;
            margin-block-start: 4px;
            padding: 5px 8px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-muted);
            font-size: 12px;
            line-height: 1.3;
        }
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > strong {
            color: var(--lssw-text);
            font-size: 13px;
        }
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > img {
            flex: none;
            width: 18px;
            height: 18px;
        }
        /* Each patient need ("1x Wir benötigen: NEF") is a compact pill in the summary's wrapping row instead of a
           full-width block, so several needs share a line (issue #21). */
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > .alert {
            flex: none;
            max-width: 100%;
            margin: 2px 0 0;
            padding: 1px 6px;
            border-radius: 5px;
            overflow-wrap: anywhere;
        }
        /* The collapsed "open needs" disclosure sits beside the progress bar rather than below it (issue #21). It
           takes the full width again when opened, and stays below when the game shows needs we do not group. */
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            column-gap: 8px;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) > * {
            flex: 1 1 100%;
            min-width: 0;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress:has(+ [id^="mission_missing_"] > .lssw-card-needs:not([open])) {
            flex: 1 1 120px;
            margin-block: 0;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress + [id^="mission_missing_"]:has(> .lssw-card-needs:not([open])):not(:has(> [data-requirement-type]:not(.lssw-card-native-need))) {
            flex: 0 1 auto;
            margin: 0;
            padding: 0;
            border: 0;
            background: transparent;
        }
        :is(.lssw-card-needs > summary, .lssw-card-patients):hover { background: var(--lssw-raised); }
        :is(.lssw-card-needs > summary, .lssw-card-patients)::after { margin-inline-end: 3px; }
        .lssw-card-needs > div { margin-block-start: 6px; }
        .lssw-card-needs .lssw-native-needs { margin: 2px 0 0; }
        .lssw-card-needs .lssw-native-needs > div {
            display: grid;
            grid-template-columns: minmax(0, 1fr) max-content;
            gap: 8px;
            align-items: baseline;
            padding: 3px 6px;
            border-block-start: 1px solid var(--lssw-line);
        }
        .lssw-card-needs dt { font-weight: 500; overflow-wrap: anywhere; }
        .lssw-card-needs dd { margin: 0; font-variant-numeric: tabular-nums; }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) {
            --lssw-mission-heading: var(--lssw-raised);
            background: var(--lssw-surface);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel-success {
            --lssw-mission-heading: var(--lssw-success-surface);
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) > .panel-heading {
            background: var(--lssw-mission-heading);
            border-color: var(--lssw-line);
            color: inherit;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) > .panel-body {
            background: transparent;
            color: inherit;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry .map_position_mover {
            color: var(--lssw-link);
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .missionSideBarEntry .alert-danger {
            background: #4a2932;
            border-color: #89515e;
            color: #ffe2e7;
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .mission_progress {
            background: #171d25;
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .missionSideBarEntryScrollInvisible {
            background-color: transparent;
        }

        .lssw-workspace {
            --lssw-sidebar-width: clamp(350px, 36%, 550px);
            position: relative;
            display: grid;
            grid-template-columns: minmax(0, 1fr) var(--lssw-sidebar-width);
            gap: 12px;
            block-size: max(280px, calc(100dvh - var(--lssw-top, 75px) - 16px));
            margin: 0 0 16px;
            clear: both;
        }
        .lssw-workspace[data-width="narrow"] { --lssw-sidebar-width: clamp(340px, 31%, 480px); }
        .lssw-workspace[data-width="wide"] { --lssw-sidebar-width: clamp(400px, 44%, 660px); }
        .row > .lssw-workspace { margin-inline: 15px; }
        .lssw-workspace.lssw-map-away {
            grid-template-columns: minmax(0, 1fr);
            gap: 0;
        }
        .lssw-workspace.lssw-map-away > .lssw-map-slot { display: none; }
        .lssw-map-slot, .lssw-sidebar {
            min-inline-size: 0;
            min-block-size: 0;
            border: 1px solid var(--lssw-line);
            border-radius: 12px;
            background: var(--lssw-surface);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-map-slot { padding: 3px; }
        .lssw-workspace #map_outer,
        .lssw-workspace .lssw-outer {
            position: relative;
            inset: auto;
            float: none;
            inline-size: 100% !important;
            block-size: 100% !important;
            min-inline-size: 0;
            min-block-size: 0;
            padding: 0;
            margin: 0;
        }
        .lssw-workspace .lssw-map-fill, .lssw-workspace #map {
            inline-size: 100% !important;
            block-size: 100% !important;
            margin: 0;
        }
        .lssw-workspace #map { border-radius: 8px; }
        .lssw-sidebar {
            display: flex;
            flex-direction: column;
            color: var(--lssw-text);
            font-family: system-ui, sans-serif;
        }
        .lssw-toolbar {
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 7px;
            border-bottom: 1px solid var(--lssw-line);
            border-radius: 11px 11px 0 0;
        }
        .lssw-tabs {
            display: flex;
            flex: 1;
            flex-wrap: wrap;
            gap: 3px;
            min-inline-size: 0;
            padding: 2px;
            border: 1px solid var(--lssw-line);
            border-radius: 9px;
            background: var(--lssw-soft);
        }
        .lssw-tab, .lssw-view summary, .lssw-view button {
            border: 1px solid transparent;
            border-radius: 7px;
            background: transparent;
            color: var(--lssw-muted);
            cursor: pointer;
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-tab {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 7px 6px;
        }
        /* Chat and Radio keep room for their unread dot, so it sits beside the label without touching it and the
           tabs do not move when a message arrives (issue #21). */
        :is(#lssw-tab-chat, #lssw-tab-radio).lssw-tab { padding-inline-end: 16px; }
        .lssw-tab[data-unread]::after {
            position: absolute;
            inset-block-start: calc(50% - 4px);
            inset-inline-end: 4px;
            inline-size: 8px;
            block-size: 8px;
            border-radius: 50%;
            background: var(--lssw-red);
            outline: 1px solid Canvas;
            content: '';
        }
        .lssw-tab:hover { color: var(--lssw-text); }
        #lssw-tab-view { margin-inline-start: auto; }
        .lssw-toolbar { container-type: inline-size; }
        @container (max-width: 400px) {
            /* Tighter tabs keep the row on one line in a narrow sidebar; Chat and Radio keep their dot room. */
            .lssw-tab { padding-inline: 4px; }
        }
        .lssw-brand-mark {
            padding: 1px 4px;
            border-radius: 4px;
            background: var(--lssw-focus);
            color: var(--lssw-surface);
            font: 700 10px/1.3 system-ui, sans-serif;
            letter-spacing: 0.04em;
            text-decoration: none;
        }
        .lssw-tab[aria-selected="true"] {
            text-decoration: underline 2px;
            text-underline-offset: 3px;
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-toolbar :focus-visible, .lssw-pane:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        .lssw-view { position: relative; flex: none; }
        .lssw-settings-dock {
            position: fixed;
            inset-inline-end: 14px;
            inset-block-end: 14px;
            z-index: 1031;
            color: var(--lssw-text);
            font-family: system-ui, sans-serif;
        }
        .lssw-settings-dock[hidden], .lssw-game-links[hidden], .lssw-view-hint[hidden] { display: none !important; }
        @media (max-width: 767px) {
            .lssw-settings-dock { inset-block-end: 68px; }
        }
        .lssw-settings-dock .lssw-view > summary {
            background: var(--lssw-surface);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-view summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 8px;
            list-style: none;
        }
        .lssw-view summary::-webkit-details-marker { display: none; }
        .lssw-view summary::after {
            content: "";
            inline-size: 5px;
            block-size: 5px;
            border: solid currentColor;
            border-width: 0 1px 1px 0;
            transform: translateY(-1px) rotate(45deg);
        }
        .lssw-view details[open] > summary::after, .lssw-view[open] > summary::after {
            transform: translateY(1px) rotate(225deg);
        }
        .lssw-view > summary { border-color: var(--lssw-line); }
        .lssw-view summary:hover, .lssw-view details[open] > summary,
        .lssw-view[open] > summary { background: var(--lssw-soft); color: var(--lssw-text); }
        .lssw-choices { overflow-wrap: anywhere; }
        .lssw-settings-dock .lssw-choices {
            position: absolute;
            inset-inline-end: 0;
            inset-block-end: calc(100% + 5px);
            z-index: 20;
            inline-size: clamp(235px, 28vw, 320px);
            max-block-size: calc(100dvh - 120px);
            overflow-y: auto;
            overscroll-behavior-y: contain;
            padding: 5px;
            background: var(--lssw-surface);
            border: 1px solid var(--lssw-line);
            border-radius: 8px;
            box-shadow: var(--lssw-shadow);
        }
        #lssw-pane-view .lssw-view > summary { display: none; }
        .lssw-subnav { display: none; }
        #lssw-pane-view .lssw-subnav {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2px;
            margin: 2px 3px 8px;
            padding: 2px;
            border-radius: 7px;
            background: var(--lssw-soft);
        }
        #lssw-pane-view .lssw-subnav button { padding: 6px 4px; text-align: center; overflow-wrap: anywhere; }
        #lssw-pane-view .lssw-subnav button[aria-selected="true"] {
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        #lssw-pane-view .lssw-choices[data-section="settings"] > :not(#lssw-view-settings),
        #lssw-pane-view .lssw-choices[data-section="news"] > :not(#lssw-view-news),
        #lssw-pane-view .lssw-choices[data-section="info"] > :not(#lssw-view-info):not(#lssw-version-picker),
        #lssw-pane-view .lssw-choices:not([data-section="info"]) > #lssw-version-picker,
        #lssw-pane-view .lssw-changelog-open { display: none; }
        .lssw-settings-dock .lssw-view-section + .lssw-view-section:not(:empty) {
            margin-block-start: 3px;
            padding-block-start: 3px;
            border-top: 1px solid var(--lssw-line);
        }
        #lssw-pane-view .lssw-game-links, #lssw-pane-view .lssw-versions { border-top: 0; }
        #lssw-pane-view .lssw-changelog.lssw-embedded .lssw-changelog-header > button { display: none; }
        .lssw-view button { display: block; width: 100%; padding: 8px; text-align: start; }
        .lssw-view button:hover { background: var(--lssw-soft); color: var(--lssw-text); }
        .lssw-setting-group {
            min-inline-size: 0;
            margin: 4px 3px 8px;
            padding: 3px 5px 5px;
            border: 1px solid var(--lssw-line);
            border-radius: 7px;
        }
        .lssw-setting-group legend {
            width: auto;
            margin: 0 2px;
            padding-inline: 4px;
            border: 0;
            color: var(--lssw-muted);
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-width-options {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2px;
            padding: 2px;
            border-radius: 6px;
            background: var(--lssw-soft);
        }
        .lssw-width-options button { padding: 6px 2px; text-align: center; overflow-wrap: anywhere; }
        .lssw-width-options:is(.lssw-language-options, .lssw-transfer-options) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lssw-settings-transfer > [role="status"]:empty { margin: 0; }
        .lssw-view .lssw-transfer-next { width: auto; margin: 0 8px 4px; border-color: var(--lssw-control-line); color: var(--lssw-link); }
        .lssw-transfer-next[hidden] { display: none; }
        .lssw-view button[aria-pressed="true"] {
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-view :focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        .lssw-view-hint {
            margin: 4px 8px 6px;
            color: var(--lssw-muted);
            font-size: 12px;
        }
        .lssw-feature-toggle {
            display: flex;
            align-items: center;
            gap: 7px;
            margin: 0;
            padding: 8px;
            color: var(--lssw-text);
            cursor: pointer;
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-feature-toggle input { margin: 0; flex: 0 0 auto; accent-color: var(--lssw-focus); }
        .lssw-feature-toggle:hover { background: var(--lssw-soft); border-radius: 6px; }
        /* Settings areas: the area's switch and what it covers, then its options on an indented rail. */
        .lssw-area > legend { color: var(--lssw-text); font-size: 13px; }
        .lssw-area > .lssw-area-toggle { font-size: 13px; }
        .lssw-area > .lssw-area-about { margin-block-start: 0; }
        .lssw-area-options {
            margin-inline-start: 12px;
            padding-inline-start: 4px;
            border-inline-start: 2px solid var(--lssw-line);
        }
        .lssw-area-options > .lssw-setting-group { margin-inline: 8px 0; padding-inline: 3px; }
        /* The narrow dock keeps the rail but gives its width to the choices. */
        .lssw-settings-dock .lssw-area-options { margin-inline-start: 6px; padding-inline-start: 2px; }
        .lssw-settings-dock .lssw-area-options > .lssw-setting-group { margin-inline: 2px 0; }
        .lssw-settings-dock .lssw-area-options .lssw-width-options button { padding-inline: 0; }
        .lssw-view-hint.lssw-option-note { margin-block-start: -4px; padding-inline-start: 20px; }
        .lssw-option-details { min-inline-size: 0; margin: 0; margin-inline-start: 20px; padding: 0; border: 0; }
        .lssw-option-details > legend {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .lssw-feature-toggle:has(input:disabled), .lssw-setting-select:has(select:disabled) { opacity: 0.65; cursor: default; }
        /* A choice among the options reads like a switch: same weight for its name, the list in regular text. */
        .lssw-area-options > .lssw-setting-select { padding-inline: 8px 3px; font-weight: 600; }
        .lssw-area-options > .lssw-setting-select > select { font-weight: 400; }
        :is(.lssw-first-responder-select, .lssw-setting-select) {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 4px;
            padding: 5px 8px;
            font-weight: 400;
            overflow-wrap: anywhere;
        }
        :is(.lssw-first-responder-select, .lssw-setting-select) > select {
            min-block-size: 24px;
            inline-size: 100%;
            min-inline-size: 0;
            box-sizing: border-box;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
            font: inherit;
        }
        .lssw-first-responder-types .lssw-feature-toggle {
            min-block-size: 24px;
            overflow-wrap: anywhere;
        }
        .lssw-first-responder-types > summary { overflow-wrap: anywhere; }
        .lssw-first-responder-types > [role="status"]:empty { margin: 0; }
        .lssw-first-responder-types > button[hidden] { display: none; }
        .lssw-game-links { margin: 3px 0 0; padding-top: 3px; border-top: 1px solid var(--lssw-line); }
        .lssw-versions {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 2px 8px;
            margin: 3px 0 0;
            padding: 6px 8px 3px;
            border-top: 1px solid var(--lssw-line);
            color: var(--lssw-muted);
            font-size: 11px;
        }
        .lssw-versions dt { font-weight: 400; }
        .lssw-versions dd { margin: 0; font-variant-numeric: tabular-nums; }
        .lssw-changelog {
            --lssw-changelog-bottom: 56px;
            position: fixed;
            z-index: 1032;
            inset-inline-end: 14px;
            inset-block-end: var(--lssw-changelog-bottom);
            display: flex;
            flex-direction: column;
            inline-size: min(390px, calc(100vw - 28px));
            max-block-size: min(420px, calc(100dvh - var(--lssw-changelog-bottom) - 14px));
            background: var(--lssw-surface);
            color: var(--lssw-text);
            border: 1px solid var(--lssw-line);
            border-radius: 12px;
            box-shadow: 0 9px 24px #0004;
            font: 14px/1.5 system-ui, sans-serif;
        }
        #lssw-pane-view .lssw-changelog {
            position: static;
            inline-size: auto;
            max-block-size: none;
            margin: 0 3px;
            box-shadow: none;
        }
        #lssw-pane-view .lssw-changelog-notes { overflow: visible; }
        .lssw-changelog[hidden] { display: none; }
        @media (max-width: 767px) {
            .lssw-changelog { --lssw-changelog-bottom: 114px; }
        }
        .lssw-changelog-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 10px;
            border-bottom: 1px solid var(--lssw-line);
        }
        .lssw-changelog-header h2 { margin: 0; color: inherit; font: 650 14px/1.3 system-ui, sans-serif; }
        :is(.lssw-changelog-header, .lssw-update-notice) button {
            min-block-size: 32px;
            padding-inline: 8px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: inherit;
        }
        :is(.lssw-changelog-header, .lssw-update-notice) button:hover { background: var(--lssw-soft); }
        .lssw-changelog :focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        .lssw-changelog-notes { overflow-y: auto; overscroll-behavior-y: contain; padding: 10px; }
        .lssw-changelog-notes h3 { margin: 0 0 5px; color: inherit; font: 650 13px/1.3 system-ui, sans-serif; }
        .lssw-changelog-notes ul { padding-inline-start: 20px; margin-block: 0 10px; }
        .lssw-changelog-notes summary { cursor: pointer; color: var(--lssw-muted); }
        .lssw-changelog-notes details > section { margin-block-start: 10px; }
        .lssw-update-notice {
            margin-block-end: 10px;
            padding: 8px 10px;
            border: 1px solid var(--lssw-line);
            border-radius: 8px;
            background: var(--lssw-soft);
        }
        .lssw-update-notice p { margin: 0; }
        .lssw-update-notice button { margin-block-start: 5px; }
        .lssw-update-notice a {
            display: inline-block;
            margin-block: 4px;
            color: var(--lssw-link, var(--lssw-focus));
            text-decoration: underline;
        }
        .lssw-footer-divider { display: none; }
        .lssw-site-footer { margin: 0; padding: 7px 8px 4px; color: var(--lssw-muted); }
        .lssw-site-footer :is(.pull-left, .pull-right) {
            display: block;
            float: none !important;
            margin-bottom: 6px;
        }
        .lssw-site-footer :is(.clearfix, br) { display: none; }
        .lssw-site-footer > div:has(.social-media-links) { text-align: start !important; }
        .lssw-site-footer .social-media-links { display: flex; flex-wrap: wrap; gap: 4px; }
        .lssw-site-footer .social-media-links a {
            display: inline-grid;
            place-items: center;
            inline-size: 28px;
            block-size: 28px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
        }
        .lssw-site-footer .social-media-links img { inline-size: 18px; }
        .lssw-site-footer a { display: inline-block; line-height: 1.65; }
        .lssw-site-footer a:hover { background: var(--lssw-soft); }
        .client-id.lssw-client-id {
            inline-size: auto;
            margin: 4px 8px;
            padding-block: 6px 2px;
            border-top: 1px solid var(--lssw-line);
            color: var(--lssw-muted);
            text-align: start;
            font: 11px/1.5 ui-monospace, monospace;
            overflow-wrap: anywhere;
        }
        .lssw-client-id::before {
            content: "Client-ID";
            display: block;
            font: 600 11px/1.5 system-ui, sans-serif;
        }
        .lssw-workspace .lssw-pane .form-control {
            border-radius: 7px;
            box-shadow: none;
        }
        .lssw-workspace .lssw-pane .form-control:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -1px;
        }
        body.lssw-tone .lssw-sidebar { color-scheme: light; }
        body.lssw-tone${nativeDark} .lssw-sidebar { color-scheme: dark; }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) :is(.panel-default, .panel-default > .panel-body):where(:not(.missionSideBarEntry *)) {
            background-color: var(--lssw-surface);
            border-color: var(--lssw-line);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .panel-default > :is(.panel-heading, .panel-footer):where(:not(.missionSideBarEntry *)) {
            background: var(--lssw-raised);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .form-control:not(:disabled, [readonly]) {
            background-color: var(--lssw-soft);
            border-color: var(--lssw-control-line);
            color: var(--lssw-text);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .form-control::placeholder {
            color: var(--lssw-muted);
        }
        body.lssw-tone .lssw-site-footer a { color: var(--lssw-link); }
        .lssw-pane {
            flex: 1;
            min-block-size: 0;
            min-inline-size: 0;
            overflow: auto;
            overscroll-behavior-y: contain;
            padding: 9px;
        }
        .lssw-pane[hidden] { display: none !important; }
        .lssw-flex {
            display: flex;
            flex-direction: column;
            flex: 1 1 auto;
            min-inline-size: 0;
            min-block-size: 0;
            block-size: auto !important;
            margin-bottom: 0;
        }
        .lssw-flex > :not(.lssw-flex, .lssw-scroll) { flex-shrink: 0; }
        .lssw-workspace .lssw-outer.lssw-flex { block-size: 100% !important; }
        .lssw-workspace .lssw-scroll {
            flex: 1 1 auto;
            block-size: auto !important;
            min-block-size: 0;
            max-block-size: none !important;
            margin-bottom: 0;
            padding-bottom: 8px;
            overflow-y: auto;
            overscroll-behavior-y: contain;
        }
        .lssw-workspace :is(.missions-panel-head, #building_panel_heading, #chat_panel_heading, #radio_panel_heading) {
            margin-bottom: 7px;
        }
    `);

