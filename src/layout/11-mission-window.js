    function styleMissionWindow() {
        const title = document.getElementById('missionH1');
        if (!title) return;

        const missionHeader = '.lssw-mission .mission_header_info:has(> #mission_general_info):has(> #mission_progress_info)';
        const alignedHeader = `${missionHeader}:has(> .lssw-scheduled-facts)`;
        const columnRow = '.row:has(> #col_left.col-lg-6):has(> #col_right.col-lg-6)';
        const vehicleTable = '.lssw-mission #mission-form table[id^="vehicle_show_table_"]';
        // The game's arrival time in the fourth column, and the game's five columns with nothing added. The travel
        // time script (mountTravelTimes) marks the tables; it runs whenever these styles apply.
        const timedVehicleTable = `${vehicleTable}[data-lssw-columns]`;
        const nativeVehicleTable = `${vehicleTable}[data-lssw-columns="native"]`;
        const vehicleLists = ':is(#mission_vehicle_at_mission, #mission_vehicle_driving, #mission-form table[id^="vehicle_show_table_"])';
        const unitTables = '.lssw-mission :is(#mission_vehicle_driving, #mission_vehicle_at_mission)';
        const header = title.closest('.mission_header_info');
        const columns = document.querySelector(columnRow);
        addStyle(`
            ${buttonStyles}
            ${uiStyles}
            ${simMissionStyles()}
            body.lssw-mission {
                color-scheme: light;
                --lssw-window-surface: var(--lssw-surface);
                --lssw-window-raised: var(--lssw-raised);
                --lssw-window-text: var(--lssw-text);
                --lssw-window-muted: var(--lssw-muted);
                --lssw-window-line: var(--lssw-line);
                --lssw-window-focus: var(--lssw-focus);
                --lssw-window-shadow: var(--lssw-shadow-color);
            }
            body.lssw-mission${nativeDark} { color-scheme: dark; }
            .lssw-mission .mission_header_info {
                margin: 0 0 10px;
                padding: 8px 0;
                border: 1px solid var(--lssw-window-line);
                border-radius: 10px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
                box-shadow: 0 1px 3px var(--lssw-window-shadow);
            }
            /* The game's own patient bar and toggle stay in charge; we style them and add live counts. */
            .lssw-mission #patient_button_form.lssw-patient-bar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 12px;
                margin-block: 0 8px !important;
                padding: 6px 9px;
                border: 1px solid var(--lssw-window-line);
                border-radius: 8px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
            }
            .lssw-patient-bar > #patient_button_text { display: inline-flex; align-items: center; gap: 6px; }
            .lssw-patient-bar > #patient_button_text > img { width: 20px; height: 20px; margin: 0; }
            .lssw-patient-bar > #toggle_button { max-inline-size: 100%; margin: 0; margin-inline-start: auto; }
            .lssw-mission #patient_button_form.lssw-patient-bar.lssw-patients-done {
                border-color: var(--lssw-green);
                background: var(--lssw-success-surface);
            }
            .lssw-patient-stats {
                display: flex;
                flex: 1 1 12rem;
                min-inline-size: 0;
                flex-wrap: wrap;
                gap: 0 12px;
                color: var(--lssw-window-muted);
                font-variant-numeric: tabular-nums;
            }
            .lssw-patient-stats > [data-open="true"] { color: var(--lssw-red); font-weight: 600; }
            .lssw-patient-stats > .lssw-patient-open { color: var(--lssw-window-text); }
            .lssw-patient-stats > [hidden] { display: none; }
            .lssw-patient-blocked {
                flex-basis: 100%;
                box-sizing: border-box;
                order: 1;
                padding: 3px 8px;
                border-inline-start: 3px solid var(--lssw-red);
                border-radius: 4px;
                background: color-mix(in srgb, var(--lssw-red) 12%, var(--lssw-window-surface));
                color: var(--lssw-red);
            }
            .lssw-patient-blocked::before { content: "⚠ "; }
            /* Shown patient cards continue the bar's frame, so bar and cards read as one box. */
            .lssw-mission #patient_button_form.lssw-patient-bar:has(~ #patient_full_view:not([style*="none"])) {
                margin-block-end: 0 !important;
                border-end-start-radius: 0;
                border-end-end-radius: 0;
            }
            .lssw-mission .lssw-patient-bar ~ #patient_full_view:not([style*="none"]) {
                display: flow-root;
                margin-block-end: 8px;
                padding: 6px 0 0;
                border: 1px solid var(--lssw-window-line);
                border-block-start: 0;
                border-radius: 0 0 8px 8px;
                background: var(--lssw-window-surface);
            }
            .lssw-mission .lssw-patients-done ~ #patient_full_view { border-color: var(--lssw-green); }
            /* Our bar shows the open needs, so the game's grouped list would repeat them. */
            .lssw-mission .lssw-patient-bar ~ #patient_missing_requirements { display: none !important; }
            ${missionHeader} {
                display: grid;
                grid-template-columns: minmax(0, 1fr);
                gap: 12px;
                margin-inline: 0;
                padding: 12px;
                align-items: start;
            }
            ${alignedHeader} {
                grid-template-areas: "title" "facts" "progress";
            }
            ${alignedHeader} > #mission_general_info { grid-area: title; }
            ${alignedHeader} > .lssw-scheduled-facts { grid-area: facts; }
            ${alignedHeader} > #mission_progress_info { grid-area: progress; }
            ${missionHeader}::before,
            ${missionHeader}::after { display: none; }
            ${missionHeader} > :is(#mission_general_info, #mission_progress_info) {
                width: auto;
                min-width: 0;
                padding: 0;
            }
            ${missionHeader} > #mission_progress_info {
                padding: 9px 11px;
                border-radius: 7px;
                background: var(--lssw-window-raised);
            }
            @media (min-width: 768px) {
                ${missionHeader} {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
                ${alignedHeader} { grid-template-areas: "title title" "facts progress"; }
            }
            .lssw-mission :is(#mission_vehicle_at_mission, #mission_vehicle_driving) :is(th, td),
            ${vehicleTable} > :is(thead, tbody, tfoot) > tr > :is(th, td),
            ${vehicleTable} :is(.mission_vehicle_label, a:not(.btn), .text-nowrap) {
                white-space: normal;
                overflow-wrap: anywhere;
            }
            ${vehicleTable} > :is(thead, tbody, tfoot) > tr > :is(th, td) {
                padding: 4px 6px;
            }
            /* The game's sort mark is a background image at the end of the heading, about 20px wide. */
            ${vehicleTable} > thead > tr > th.tablesorter-header:not(.sorter-false) { padding-inline-end: 22px; }
            /* The arrival time column is only as wide as its longest time (its heading may wrap), so spare width
               goes to the vehicle names. Only when the fourth column is the game's arrival time. */
            /* Short times leave the column narrower than a one-word heading ("Entfernung"), which then keeps its
               word whole instead of breaking between letters. Several words still wrap at their spaces. */
            ${timedVehicleTable} > thead > tr:first-child > th:nth-child(4) { width: 1%; overflow-wrap: normal; }
            /* Station names stay on one line, cut with an ellipsis at 30ch like the game's own .short-name.
               From 1200px the game puts the vehicle list in the right half of the mission window, which is 72px
               narrower than the browser, so on a 1280px laptop the list is only about 580px wide. There station
               names give way first and shrink with the window to about 16ch, so vehicle names keep about 160px;
               with enlarged text they can shrink to 100px. Only for the game's five columns: with a column
               from another script, station names wrap so the table still fits. */
            @media (min-width: 768px) {
                ${nativeVehicleTable} > tbody > tr > td > a.mission_building_label {
                    max-width: 30ch;
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                }
            }
            @media (min-width: 1200px) {
                ${nativeVehicleTable} > tbody > tr > td > a.mission_building_label {
                    max-width: clamp(min(14ch, 100px), 50vw - 34em, 30ch);
                }
            }
            /* A shortened station name shows in full while it has keyboard focus; the pointer gets a tooltip. */
            ${nativeVehicleTable} > tbody > tr > td > a.mission_building_label:focus-visible {
                overflow: visible;
                white-space: normal;
                overflow-wrap: anywhere;
            }
            /* Small native controls get at least 24px targets; vehicle checkboxes are drawn larger. */
            .lssw-mission :is(#col_left, #col_right) .btn-xs { min-block-size: 24px; }
            .lssw-mission #mission-form input.vehicle_checkbox {
                inline-size: 18px;
                block-size: 18px;
                margin: 0;
                vertical-align: middle;
            }
            /* The status becomes a tile: the game's own status colour fills the cell and the digit is large bold
               text, so the status column scans at a glance. Only the game's label with a lone status span. */
            /* The label covers the whole cell, however tall the row grows: a percentage height in a table cell
               resolves differently in Chromium and Firefox, an absolute inset does not. */
            ${vehicleTable} > tbody > tr > td:has(> label > .building_list_fms:only-child) {
                position: relative;
                block-size: 30px;
                inline-size: 34px;
                padding: 0;
            }
            ${vehicleTable} > tbody > tr > td > label:has(> .building_list_fms:only-child) {
                position: absolute;
                inset: 0;
                display: block;
                margin: 0;
            }
            ${vehicleTable} > tbody > tr > td > label > .building_list_fms:only-child {
                display: flex;
                align-items: center;
                justify-content: center;
                box-sizing: border-box;
                block-size: 100%;
                inline-size: 100%;
                padding: 0 4px;
                border-radius: 0;
                font-size: 19px;
                font-weight: 700;
                line-height: 1;
                font-variant-numeric: tabular-nums;
            }
            /* A narrow window gives the width to the vehicle names; the tile stays a coloured cell. */
            @media (max-width: 767px) {
                ${vehicleTable} > tbody > tr > td:has(> label > .building_list_fms:only-child) { inline-size: 26px; }
                ${vehicleTable} > tbody > tr > td > label > .building_list_fms:only-child {
                    padding: 0 2px;
                    font-size: 16px;
                }
            }
            /* Arrival times stay on one line so each vehicle keeps a single row. */
            ${vehicleTable} > tbody > tr > td:is([class^="alarm_distance"], [class*=" alarm_distance"]) {
                white-space: nowrap;
                overflow-wrap: normal;
            }
            /* Arrival times in short form, at the inline end with even digits. The game's text stays in the cell
               for screen readers and sorting; the short form has an empty alternative text. Without support for
               that syntax the game's text shows unchanged. */
            @supports (content: "a" / "") {
                ${timedVehicleTable} > thead > tr:first-child > th:nth-child(4) { text-align: end; }
                ${vehicleTable} > tbody > tr > td[data-lssw-time] {
                    font-size: 0;
                    text-align: end;
                }
                ${vehicleTable} > tbody > tr > td[data-lssw-time]::after {
                    content: attr(data-lssw-time) / "";
                    font-size: var(--lssw-time-size, 14px);
                    font-variant-numeric: tabular-nums;
                }
            }
            /* The mission's own vehicle tables (en route, at the mission) keep one line per vehicle: the status is a
               tile like in the vehicle list, the countdown and crew sit at the end, and station and owner are cut
               with an ellipsis instead of breaking between letters. Narrow windows hide those two, as the game does. */
            ${unitTables} > :is(thead, tbody) > tr > :is(th, td) {
                padding: 4px 6px;
                vertical-align: middle;
            }
            ${unitTables} > thead > tr > th { overflow-wrap: normal; }
            ${unitTables} > thead > tr > th.tablesorter-header:not(.sorter-false) { padding-inline-end: 22px; }
            ${unitTables} > tbody > tr > td:has(> .building_list_fms:only-child) {
                position: relative;
                block-size: 30px;
                inline-size: 34px;
                padding: 0;
            }
            /* The game sizes the status to fit its digit and adds a 5px margin; the tile takes the cell instead. */
            ${unitTables} > tbody > tr > td > .building_list_fms:only-child {
                position: absolute;
                inset: 0;
                inline-size: auto;
                block-size: auto;
                margin: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0 4px;
                border-radius: 0;
                font-size: 19px;
                font-weight: 700;
                line-height: 1;
                font-variant-numeric: tabular-nums;
            }
            ${unitTables} > tbody > tr > td[sortvalue] {
                white-space: nowrap;
                overflow-wrap: normal;
                text-align: end;
                font-variant-numeric: tabular-nums;
            }
            ${unitTables} > tbody > tr > td.hidden-xs { white-space: nowrap; overflow-wrap: normal; }
            ${unitTables} > tbody > tr > td.hidden-xs > :is(a, span) {
                display: inline-block;
                max-inline-size: 14ch;
                overflow: hidden;
                text-overflow: ellipsis;
                vertical-align: bottom;
            }
            @supports (content: "a" / "") {
                ${unitTables} > tbody > tr > td[data-lssw-time] { font-size: 0; }
                ${unitTables} > tbody > tr > td[data-lssw-time]::after {
                    content: attr(data-lssw-time) / "";
                    font-size: var(--lssw-time-size, 14px);
                }
            }
            /* Keep long dispatch-rule labels inside their native column instead of covering the next one. */
            .lssw-mission #mission-aao-group .row:has(> [class*="col-"] > .aao_btn) { margin-inline: -2px; }
            .lssw-mission #mission-aao-group .row > [class*="col-"]:has(> .aao_btn) { padding-inline: 2px; }
            /* Each column keeps the player's own grouping; its entries share the column width and line up. */
            .lssw-mission #mission-aao-group .row > [class*="col-"]:has(> .aao_btn) > br { display: none; }
            .lssw-mission #mission-aao-group .row > [class*="col-"] > .aao_btn {
                display: flex;
                align-items: center;
                gap: 4px;
                width: 100%;
                min-height: 24px;
                margin-block-end: 3px;
                max-width: 100%;
                padding-inline: 4px;
                white-space: normal;
                overflow-wrap: break-word;
                hyphens: auto;
                text-align: start;
            }
            /* A narrower availability mark gives the name about 7 px more room, so fewer names break mid-word. */
            .lssw-mission #mission-aao-group .aao_btn > .label {
                padding-inline: 3px;
            }
            /* White marks on the game's light green and red stay below 3:1; the same hues in darker shades pass. */
            .lssw-mission.lssw-game-buttons #mission-aao-group .aao_btn > .label-success {
                background-color: ${buttonColors.success[0]};
            }
            .lssw-mission.lssw-game-buttons #mission-aao-group .aao_btn > .label-danger {
                background-color: ${buttonColors.danger[0]};
            }
            /* A radio request asks for the player; its rows use the "pause" tint and a bar at the start. */
            ${unitTables} > tbody > tr:has(.building_list_fms_5) > td { background-color: var(--lssw-pause-surface); }
            ${unitTables} > tbody > tr:has(.building_list_fms_5) > td:nth-child(2) {
                box-shadow: inset 4px 0 0 var(--lssw-pause-text);
            }
            /* The game's link blue reaches only 4.3:1 on striped rows. Highlighted rows keep the game's colours in the
               dark theme, where their background is not known. */
            body.lssw-mission:not(${nativeDark}) ${vehicleLists} > tbody > tr > td a:not(.btn),
            body.lssw-mission${nativeDark} ${vehicleLists} > tbody > tr:not(.active, .success, .info, .warning, .danger) > td a:not(.btn) {
                color: var(--lssw-link);
            }
            /* A link followed by more text in its cell is underlined, so it does not rely on colour alone. */
            .lssw-mission ${vehicleLists} > tbody > tr > td :is(a:not(.btn):has(+ small), small > a:not(.btn)) {
                text-decoration-line: underline;
                text-decoration-thickness: 1px;
                text-underline-offset: 2px;
            }
            .lssw-mission #vehicle_list_step > .missing_vehicles_load.btn-xs { min-block-size: 24px; padding-block: 2px; }
            /* The game sets the title in capitals at 22 px; mixed case reads faster and usually fits one line, so
               the header leaves more of the first screen to requirements, dispatch rules and vehicles (issue #22). */
            .lssw-mission #missionH1 {
                margin-block: 0 5px;
                font: 650 clamp(16px, 1.6vw, 19px)/1.3 system-ui, sans-serif;
                text-transform: none;
                overflow-wrap: anywhere;
            }
            .lssw-mission dl.lssw-scheduled-facts {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 90px), 1fr));
                gap: 6px;
                margin: 0;
            }
            .lssw-scheduled-facts > div {
                min-width: 0;
                padding: 6px 9px;
                border-radius: 7px;
                background: var(--lssw-window-raised);
                overflow-wrap: anywhere;
            }
            .lssw-scheduled-facts > div:first-child {
                border-inline-start: 3px solid var(--lssw-window-focus);
            }
            .lssw-scheduled-facts dt {
                color: var(--lssw-window-muted);
                font-size: 12px;
                font-weight: 500;
            }
            .lssw-mission .lssw-scheduled-facts dd {
                font-weight: 650;
                font-variant-numeric: tabular-nums;
            }
            .lssw-needs-section {
                margin-block: 4px 8px;
                border: 1px solid var(--lssw-window-line);
                border-radius: 8px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
            }
            .lssw-needs-section > summary {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px 8px;
                font-weight: 600;
            }
            .lssw-mission .lssw-summary-badge[data-open="false"] {
                background: var(--lssw-success-surface);
            }
            .lssw-needs-section > summary:focus-visible { border-radius: 5px; }
            .lssw-needs-section[hidden],
            .lssw-mission #missing_text .lssw-mission-needs-source { display: none; }
            .lssw-mission .lssw-needs-section {
                --lssw-need-cell-block: 4px;
                --lssw-need-cell-inline: clamp(4px, 1.5vw, 8px);
            }
            .lssw-active-needs { container-type: inline-size; }
            .lssw-vehicle-breakdown {
                display: none;
                margin: 0 8px 4px;
                min-block-size: 30px;
                padding: 3px 8px;
                font-weight: inherit;
            }
            .lssw-mission-needs {
                --lssw-need-number: 72px;
                --lssw-need-numbers: 4;
                display: grid;
                /* Columns share the full width, like the personnel and other-resource lists below. */
                grid-template-columns: repeat(var(--lssw-need-columns, 1), minmax(0, 1fr));
                column-gap: 20px;
                width: 100%;
                margin-block: 4px 8px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
                font-variant-numeric: tabular-nums;
            }
            .lssw-active-needs .lssw-mission-needs { margin-block: 0; }
            .lssw-mission-needs > caption { display: block; grid-column: 1 / -1; }
            .lssw-mission-needs > :is(thead, tbody) { display: contents; }
            /* Rows side by side share a height, so the line sits on the row and the cells stretch to it. */
            .lssw-mission-needs tr {
                display: grid;
                grid-template-columns: minmax(0, 1fr) repeat(var(--lssw-need-numbers), var(--lssw-need-number));
                border-bottom: 1px solid var(--lssw-window-line);
            }
            .lssw-mission-needs thead tr { background: var(--lssw-window-raised); }
            .lssw-mission-needs thead :is(th, td) { align-content: end; }
            .lssw-mission-needs tr.lssw-need-head-copy { display: none; }
            @container (min-width: 960px) {
                .lssw-mission-needs:is([data-columns="2"], [data-columns="3"]) { --lssw-need-columns: 2; }
                .lssw-mission-needs:is([data-columns="2"], [data-columns="3"]) tr.lssw-need-head-copy:nth-child(2) { display: grid; }
            }
            @container (min-width: 1440px) {
                .lssw-mission-needs[data-columns="3"] { --lssw-need-columns: 3; }
                .lssw-mission-needs[data-columns="3"] tr.lssw-need-head-copy { display: grid; }
            }
            .lssw-mission-needs caption {
                padding: 5px 8px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-muted);
                text-align: start;
                font-size: 12px;
            }
            .lssw-mission-needs :is(th, td) {
                display: grid;
                align-content: center;
                padding: var(--lssw-need-cell-block) var(--lssw-need-cell-inline);
                overflow-wrap: anywhere;
                text-align: center;
            }
            .lssw-mission-needs tr > :first-child { text-align: start; }
            .lssw-mission-needs thead th {
                font-size: 12px;
                hyphens: auto;
                text-wrap: balance;
            }
            .lssw-mission-needs tbody th { font-weight: 500; }
            @container (max-width: 560px) {
                .lssw-vehicle-breakdown { display: block; }
                .lssw-mission-needs:not([data-breakdown]) :is(th, td):nth-child(3),
                .lssw-mission-needs:not([data-breakdown]) :is(th, td):nth-child(4) { display: none; }
                .lssw-mission-needs:not([data-breakdown]) { --lssw-need-numbers: 2; }
            }
            .lssw-mission-needs[hidden], .lssw-active-needs [hidden], .lssw-supplies [hidden] { display: none; }
            .lssw-mission-needs tbody td:last-child { font-weight: 700; }
            .lssw-mission-needs tr[data-open] td:last-child { background: var(--lssw-window-raised); }
            .lssw-mission-needs tr:not([data-open], [data-unverified]) td:last-child {
                background: var(--lssw-success-surface);
            }
            .lssw-mission #missing_text {
                border-radius: 8px;
                overflow-wrap: anywhere;
            }
            .lssw-native-needs, .lssw-supply-readouts {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 325px), 1fr));
                gap: 2px 12px;
            }
            .lssw-mission .lssw-native-needs {
                margin: 0;
                padding: 0 0 var(--lssw-need-cell-block);
                font-variant-numeric: tabular-nums;
                line-height: 1.25;
            }
            .lssw-native-needs > div {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                align-items: start;
                min-width: 0;
                gap: 0;
                border-block-end: 1px solid var(--lssw-window-line);
            }
            .lssw-native-needs :is(dt, dd) {
                padding: var(--lssw-need-cell-block) var(--lssw-need-cell-inline);
            }
            .lssw-native-needs dt { font-weight: 500; }
            .lssw-native-needs dd {
                min-inline-size: 3.5ch;
                margin: 0;
                background: var(--lssw-window-raised);
                font-weight: 700;
                text-align: center;
            }
            .lssw-native-needs dd[data-covered] { background: var(--lssw-success-surface); }
            .lssw-need-sort {
                display: flex;
                justify-content: flex-end;
                align-items: center;
                gap: 8px;
                margin: 0 0 5px;
                font-weight: 500;
            }
            .lssw-need-sort select {
                padding: 4px 8px;
                color: var(--lssw-text);
                background: var(--lssw-surface);
                border: 1px solid var(--lssw-control-line);
                border-radius: 5px;
            }
            .lssw-crew-note {
                margin: 3px 0 0;
                padding-inline: 8px;
                color: var(--lssw-muted);
                font-size: .92em;
            }
            .lssw-supply-readouts { margin: 0 8px 6px; }
            .lssw-supply-readouts .progress { margin: 3px 0 0; }
            .lssw-mission #missing_text [data-requirement-type="vehicles"] > :is(b, strong):first-child {
                font-weight: 650;
            }
            body.lssw-mission${nativeDark} #missing_text.alert-danger {
                background: #4a2932;
                border-color: #89515e;
                color: #ffe2e7;
            }
            .lssw-mission .lssw-active-needs:has(> summary > .lssw-summary-badge[data-open="true"]:not([hidden])) {
                border-color: var(--lssw-red);
            }
            .lssw-mission .lssw-active-needs:has(> summary > .lssw-summary-badge[data-open="false"]:not([hidden])) {
                border-color: var(--lssw-green);
            }
            /* With our sections inside, the game's red notice becomes a plain container with a status bar at its
               start: red while anything is open, green once only vehicles were needed and all are covered. The
               full red box around sections that carry their own borders only repeated that status. */
            body.lssw-mission #missing_text.alert-danger:has(> .lssw-needs-section),
            body.lssw-mission${nativeDark} #missing_text.alert-danger:has(> .lssw-needs-section) {
                padding: 0 0 0 8px;
                background: transparent;
                border: 0 solid transparent;
                border-inline-start: 4px solid var(--lssw-red);
                border-radius: 0;
                box-shadow: none;
            }
            body.lssw-mission #missing_text.alert-danger.lssw-vehicle-only:has(> .lssw-active-needs > summary > .lssw-summary-badge[data-open="false"]:not([hidden])) {
                border-inline-start-color: var(--lssw-green);
            }
            body.lssw-mission #missing_text:has(> .lssw-needs-section) > [data-requirement-type]:not(.lssw-mission-needs-source) {
                padding: 4px 8px;
            }
            /* The game's care notice (responders to look after, care staff on scene) as a card like the needs above. */
            body.lssw-mission .alert-danger:has(> .col-md-1 > #tooltip-affected_people) {
                position: relative;
                margin-block: 0 10px;
                padding: 6px 36px 6px 8px;
                background: var(--lssw-window-surface);
                border: 1px solid var(--lssw-window-line);
                border-inline-start: 4px solid var(--lssw-red);
                border-radius: 8px;
                color: var(--lssw-window-text);
            }
            body.lssw-mission .alert-danger:has(> .col-md-1 > #tooltip-affected_people) > .col-md-11 {
                float: none;
                width: auto;
                padding: 0;
            }
            body.lssw-mission .alert-danger:has(> .col-md-1 > #tooltip-affected_people) > .col-md-11 > div:first-child {
                font-weight: 600;
            }
            body.lssw-mission .alert-danger:has(> .col-md-1 > #tooltip-affected_people) > .col-md-1 {
                position: absolute;
                inset: 6px 8px auto auto;
                width: auto;
                padding: 0;
            }
            body.lssw-mission .alert-danger:has(> .col-md-1 > #tooltip-affected_people) #tooltip-affected_people {
                position: static;
            }
            /* The open vehicle needs at the start of the dispatch bar, as one row that scrolls sideways when long. */
            #container_navbar_alarm > .lssw-open-strip {
                display: flex;
                flex: 1 0 100%;
                align-items: center;
                gap: 2px 10px;
                box-sizing: border-box;
                min-width: 0;
                max-width: 100%;
                margin-block-end: 6px;
                padding: 4px 4px 4px 8px;
                font-size: 13px;
                line-height: 1.45;
                background: var(--lssw-window-raised, var(--lssw-raised));
                border: 1px solid var(--lssw-red);
                border-inline-start-width: 4px;
                border-radius: 6px;
                color: var(--lssw-window-text, var(--lssw-text));
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
            }
            #container_navbar_alarm > .lssw-open-strip[hidden] { display: none; }
            #container_navbar_alarm:has(> .container-fluid) > .lssw-open-strip { margin-inline: 10px; max-width: calc(100% - 20px); }
            #container_navbar_alarm > .lssw-open-strip[data-done] { border-color: var(--lssw-green); background: var(--lssw-success-surface); }
            .lssw-open-strip > ul {
                display: flex;
                flex: 1 1 0;
                gap: 0 12px;
                min-inline-size: 0;
                margin: 0;
                padding: 0;
                overflow-x: auto;
                scrollbar-width: thin;
                list-style: none;
            }
            /* The dispatch rules sit in a box whose header collapses them; while the lists scroll on their own, the rules
               scroll inside the box, with the scrollbar within its frame. */
            .lssw-mission .lssw-briefing {
                --lssw-state-surface: var(--lssw-pause-surface);
                --lssw-state-line: var(--lssw-pause-line);
                --lssw-state-text: var(--lssw-pause-text);
                margin-block: 0 10px;
            }
            /* Element and class, so the state colour wins over the shared box frame. */
            .lssw-mission div.lssw-briefing { border: 2px solid var(--lssw-state-line); }
            .lssw-mission .lssw-briefing[data-state="open"] {
                --lssw-state-surface: var(--lssw-off-surface);
                --lssw-state-line: var(--lssw-off-line);
                --lssw-state-text: var(--lssw-off-text);
            }
            .lssw-mission .lssw-briefing[data-state="done"] {
                --lssw-state-surface: var(--lssw-on-surface);
                --lssw-state-line: var(--lssw-on-line);
                --lssw-state-text: var(--lssw-on-text);
            }
            /* The toggle spans the whole header, so its chevron sits at the end like every other box; the sort
               control lies over the toggle's empty middle, just before the chevron, as a sibling, not inside it. */
            .lssw-mission .lssw-briefing-head {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto 32px;
                align-items: center;
                background: var(--lssw-state-surface);
                color: var(--lssw-state-text);
            }
            .lssw-mission .lssw-briefing-head:has(> [aria-expanded="true"]) { border-block-end: 1px solid var(--lssw-state-line); }
            .lssw-mission .lssw-briefing-head > .lssw-briefing-toggle {
                grid-area: 1 / 1 / 2 / 4;
                min-inline-size: 0;
                background: transparent;
                color: inherit;
            }
            .lssw-mission .lssw-briefing-head > .lssw-briefing-toggle[aria-expanded] { border-block-end: 0; }
            .lssw-mission .lssw-briefing-head > .lssw-briefing-toggle:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
            .lssw-mission .lssw-briefing-head > .lssw-briefing-toggle > .lssw-summary-badge {
                margin-inline-start: auto;
                background: var(--lssw-window-surface);
                color: var(--lssw-state-text);
            }
            .lssw-mission .lssw-briefing-sort { grid-area: 1 / 2 / 2 / 3; z-index: 1; }
            .lssw-mission .lssw-briefing-sort:empty,
            .lssw-mission .lssw-briefing-head:has(> [aria-expanded="false"]) > .lssw-briefing-sort { display: none; }
            .lssw-mission .lssw-briefing-sort > .lssw-need-sort {
                margin: 0;
                padding: 2px 8px;
                color: var(--lssw-state-text);
                font-size: 13px;
                white-space: nowrap;
            }
            .lssw-mission .lssw-briefing-sort > .lssw-need-sort select { padding-block: 2px; }
            /* In a narrow window the sort control takes a row of its own below the title. */
            @media (max-width: 640px) {
                .lssw-mission .lssw-briefing-sort { grid-area: 2 / 1 / 3 / 4; padding-block-end: 4px; }
            }
            /* Inside the box, the status strips at the start of the needs and the care notice only repeat its colour. */
            body.lssw-mission .lssw-briefing #missing_text.alert-danger:has(> .lssw-needs-section),
            body.lssw-mission${nativeDark} .lssw-briefing #missing_text.alert-danger:has(> .lssw-needs-section) {
                padding-inline-start: 0;
                border-inline-start: 0;
            }
            .lssw-mission .lssw-briefing .lssw-active-needs:has(> summary > .lssw-summary-badge[data-open]:not([hidden])) {
                border-color: var(--lssw-window-line);
            }
            /* Open, the needs below show the count themselves. */
            .lssw-mission .lssw-briefing-toggle[aria-expanded="true"] > .lssw-summary-badge { display: none; }
            .lssw-mission .lssw-briefing-toggle[aria-expanded="true"]::after { margin-inline-start: auto; }
            body.lssw-mission .lssw-briefing .alert-danger:has(> .col-md-1 > #tooltip-affected_people) {
                border-inline-start-width: 1px;
                border-inline-start-color: var(--lssw-window-line);
            }
            .lssw-mission .lssw-briefing[hidden] { display: none; }
            .lssw-mission .lssw-briefing-content { padding: 6px 8px 0; }
            .lssw-mission .lssw-briefing-content[hidden] { display: none; }
            .lssw-mission .lssw-briefing-toggle > .lssw-summary-badge[hidden] { display: none; }
            .lssw-mission :is(.lssw-rules-box, .lssw-briefing) {
                margin-block: 4px 8px;
                border: 1px solid var(--lssw-window-line);
                border-radius: 8px;
                background: var(--lssw-window-surface);
                overflow: hidden;
            }
            .lssw-mission :is(.lssw-rules-toggle, .lssw-briefing-toggle) {
                display: flex;
                align-items: center;
                gap: 8px;
                inline-size: 100%;
                min-block-size: 30px;
                margin: 0;
                padding: 4px 8px;
                border: 0;
                border-radius: 0;
                background: var(--lssw-window-raised);
                color: var(--lssw-window-text);
                font: inherit;
                font-weight: 600;
                text-align: start;
            }
            .lssw-mission :is(.lssw-rules-toggle, .lssw-briefing-toggle)[aria-expanded="true"] { border-block-end: 1px solid var(--lssw-window-line); }
            .lssw-mission :is(.lssw-rules-toggle, .lssw-briefing-toggle):hover { background: var(--lssw-window-line); }
            .lssw-mission .lssw-rules-box > #mission-aao-group { padding: 6px 8px 2px; }
            .lssw-mission .lssw-rules-box > #mission-aao-group.lssw-rules-collapsed { display: none; }
            /* The areas of the left column only take part in the layout while the lists scroll on their own. */
            .lssw-mission #col_left > .lssw-pane { display: contents; }
            body.lssw-mission-panes #col_left {
                display: flex;
                flex-direction: column;
                block-size: var(--lssw-pane-left);
                overflow: hidden;
            }
            body.lssw-mission-panes #col_left > .lssw-pane {
                display: block;
                min-block-size: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                scrollbar-width: thin;
            }
            body.lssw-mission-panes #col_left > .lssw-pane-facts { flex: 0 1 auto; max-block-size: 30%; }
            /* The rules take what they need, up to 60%; the vehicles at the mission keep the rest, however few. */
            body.lssw-mission-panes #col_left > .lssw-rules-box {
                display: flex;
                flex: 0 1 auto;
                flex-direction: column;
                min-block-size: 0;
                max-block-size: 60%;
            }
            body.lssw-mission-panes .lssw-rules-box > .lssw-rules-toggle { flex: none; }
            /* The game's AAO grid is a Bootstrap row with negative side margins; its buttons stay inside the box. */
            body.lssw-mission-panes .lssw-rules-box > #mission-aao-group {
                flex: 0 1 auto;
                min-block-size: 0;
                overflow-x: hidden;
                overflow-y: auto;
                overscroll-behavior: contain;
                scrollbar-width: thin;
            }
            body.lssw-mission-panes #col_left > .lssw-pane-units {
                flex: 1 1 0;
                padding-block-start: 4px;
            }
            /* The maximum distance choices open from a gear at the end of the vehicle categories, styled as one of them. */
            .lssw-mission .lssw-vehicle-filters {
                display: flex;
                align-items: flex-start;
                gap: 8px;
            }
            .lssw-mission .lssw-vehicle-filters > #tabs { flex: 1 1 auto; min-inline-size: 0; }
            .lssw-mission .lssw-distance-toggle {
                display: inline-flex;
                flex: none;
                align-items: center;
                justify-content: center;
                inline-size: 28px;
                block-size: 28px;
                margin: 0;
                padding: 0;
                border: 1px solid var(--lssw-window-line);
                border-radius: 6px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
                cursor: pointer;
            }
            .lssw-mission .lssw-distance-toggle:hover {
                border-color: currentColor;
                background: var(--lssw-window-raised);
            }
            .lssw-mission .lssw-distance-toggle[aria-expanded="true"] {
                border-color: var(--lssw-on-line);
                background: var(--lssw-on-surface);
                color: var(--lssw-on-text);
            }
            .lssw-mission .lssw-distance-toggle:focus-visible {
                outline: 2px solid var(--lssw-window-focus);
                outline-offset: -2px;
            }
            .lssw-mission .lssw-distance-panel {
                margin-block: 0 8px;
                padding: 6px 8px 8px;
                border: 1px solid var(--lssw-window-line);
                border-radius: 8px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
            }
            .lssw-mission .lssw-distance-panel[hidden] { display: none; }
            .lssw-mission .lssw-distance-panel > .btn-group {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                float: none;
                margin: 0;
            }
            .lssw-mission .lssw-distance-panel > .btn-group + .btn-group { margin-block-start: 8px; }
            .lssw-mission .lssw-distance-panel > .btn-group > h4 {
                flex-basis: 100%;
                margin: 0 0 4px;
                font-size: 13px;
                font-weight: 600;
            }
            .lssw-mission .lssw-distance-panel > .btn-group > .btn {
                float: none;
                min-block-size: 24px;
            }
            /* On extra small screens the game shows its own copies of the choices instead. */
            @media (max-width: 767px) {
                .lssw-mission :is(.lssw-distance-toggle, .lssw-distance-panel) { display: none !important; }
            }
            /* The window does not scroll; the vehicle table scrolls under its dispatch buttons and categories. */
            body.lssw-mission-panes #iframe-inside-container { overflow: hidden !important; }
            body.lssw-mission-panes #vehicle_list_step {
                display: flex;
                flex-direction: column;
                block-size: var(--lssw-pane-right);
            }
            body.lssw-mission-panes #vehicle_list_step > * { flex: none; }
            body.lssw-mission-panes #vehicle_list_step > .tab-content {
                flex: 1 1 0;
                min-block-size: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                scrollbar-width: thin;
                scroll-padding-block-start: var(--lssw-pane-head, 0px);
            }
            /* Collapsed borders keep a sticky heading from covering the rows cleanly in Chromium; the game's rows
               only draw borders on one side, so separate borders look the same. */
            body.lssw-mission-panes #vehicle_list_step > .tab-content table:has(> thead) {
                border-collapse: separate;
                border-spacing: 0;
            }
            body.lssw-mission-panes #vehicle_list_step > .tab-content table > thead {
                position: sticky;
                inset-block-start: 0;
                z-index: 2;
            }
            body.lssw-mission-panes #vehicle_list_step > .tab-content table > thead > tr > th {
                background-color: var(--lssw-window-surface);
            }
            body.lssw-mission-panes :is(#col_left, #col_right) :is(a, button, input, select, textarea, summary) {
                scroll-margin-block-start: 4px;
            }
            /* Keyboard focus in the vehicle column scrolls clear of a sticky mission header. */
            .lssw-mission #col_right :is(a, button, input, select, textarea, summary) {
                scroll-margin-block-start: calc(var(--lssw-mission-header-offset, 0px) + 8px);
            }
            /* Dark mode in one family of surfaces (issue #23). Live, the game's dark mission page is #505050 grey with
               rows alternating #505050 and #323232, a white reply field and #e74c3c patient notices (white text,
               3.8:1); our boxes are blue-grey. The page takes the soft surface, striped rows alternate with the box
               surface, the reply field follows the field style, and red notices use the calm red state. */
            html body.lssw-mission${nativeDark} { background-color: var(--lssw-soft); }
            body.lssw-mission${nativeDark} :is(#col_left, #col_right) table.table-striped
                > tbody > tr:not(.active, .success, .info, .warning, .danger) { background-color: transparent; }
            body.lssw-mission${nativeDark} :is(#col_left, #col_right) table.table-striped
                > tbody > tr:nth-of-type(odd):not(.active, .success, .info, .warning, .danger) { background-color: var(--lssw-surface); }
            body.lssw-mission${nativeDark} #new_mission_reply #mission_reply_content {
                border-color: var(--lssw-control-line);
                background-color: var(--lssw-surface);
                color: var(--lssw-text);
            }
            body.lssw-mission${nativeDark} #new_mission_reply #mission_reply_content::placeholder { color: var(--lssw-muted); }
            body.lssw-mission${nativeDark} :is(#col_left, #col_right) .alert-danger:not(#missing_text, :has(> .col-md-1 > #tooltip-affected_people)) {
                border-color: var(--lssw-off-line);
                background: var(--lssw-off-surface);
                color: var(--lssw-off-text);
            }
            body.lssw-mission${nativeDark} :is(#col_left, #col_right) .alert-info {
                background: #183746;
                border-color: #437285;
                color: #e1f4ff;
            }
            body.lssw-mission${nativeDark} :is(#col_left, #col_right) .alert-info a:not(.btn) {
                color: inherit;
                text-decoration: underline;
            }
            body.lssw-mission${nativeDark} #col_right table[id^="vehicle_show_table_"]
                > tbody > tr:not(.active, .success, .info, .warning, .danger) .text-muted {
                color: #c0cddd;
            }
            /* Vehicle and dispatch-rule categories are wrapping chips like the mission list filters. Players can
               have any number of categories with names of their own, so no count or length is assumed and a long
               name wraps inside its chip. The game's tab roles, links and handlers stay as they are. */
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                margin-block-end: 8px;
                border-bottom: 0;
            }
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs::before,
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs::after { display: none; }
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs > li {
                float: none;
                min-width: 0;
                max-width: 100%;
                margin: 0;
            }
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs > li > a {
                margin: 0;
                padding: 5px 9px;
                border: 1px solid var(--lssw-window-line);
                border-radius: 6px;
                background: var(--lssw-window-surface);
                color: var(--lssw-window-text);
                font: 600 12px/16px system-ui, sans-serif;
                text-decoration: none;
                white-space: normal;
                overflow-wrap: anywhere;
            }
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs > li:not(.active, .disabled) > a:hover {
                border-color: currentColor;
                background: var(--lssw-window-raised);
            }
            /* The underline marks the active category without color, also in forced colors. */
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs > li.active > a {
                border-color: var(--lssw-on-line);
                background: var(--lssw-on-surface);
                color: var(--lssw-on-text);
                text-decoration: underline 2px;
                text-underline-offset: 3px;
            }
            .lssw-mission :is(#tabs, #aao-tabs).nav-tabs > li.disabled > a { color: var(--lssw-window-muted); }
            .lssw-mission table[id^="vehicle_show_table_"] > thead > tr > th {
                background-color: var(--lssw-window-raised);
                color: var(--lssw-window-text);
                border-bottom-color: var(--lssw-window-line);
            }
            .lssw-mission #container_navbar_alarm {
                background-color: var(--lssw-window-surface);
                background-image: none;
                border-top-color: var(--lssw-window-line);
                box-shadow: 0 -3px 12px var(--lssw-window-shadow);
            }
            .lssw-mission.lssw-game-buttons #lightbox_close_inside { border-radius: 7px; }
            /* Picked vehicles: the row gets the soft "on" tint and a bar at its start, which also shows without colour. */
            :is(.lssw-mission, .lssw-sim) table[id^="vehicle_show_table_"] > tbody > tr:has(input.vehicle_checkbox:checked) > td {
                background-color: var(--lssw-on-surface);
            }
            :is(.lssw-mission, .lssw-sim) table[id^="vehicle_show_table_"] > tbody > tr:has(input.vehicle_checkbox:checked) > td:first-child {
                box-shadow: inset 4px 0 0 var(--lssw-on-text);
            }
            #container_navbar_alarm > .lssw-first-responder {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 8px;
                min-inline-size: 0;
            }
            #container_navbar_alarm:has(> .container-fluid) > .lssw-first-responder {
                margin: 0 10px 6px;
            }
            .lssw-first-responder > button {
                max-inline-size: 100%;
                white-space: normal;
                overflow-wrap: anywhere;
            }
            .lssw-first-responder > button[data-shared] {
                border-color: var(--lssw-green);
                background: var(--lssw-success-surface);
                color: var(--lssw-on-text);
            }
            .lssw-first-responder > button[data-shared]:hover { background: var(--lssw-on-surface); }
            .lssw-first-responder > button:disabled {
                background: var(--lssw-soft);
                color: var(--lssw-muted);
                cursor: default;
            }
            .lssw-first-responder > span { color: var(--lssw-muted); }
            /* The picked vehicles as one row of chips at the start of the dispatch bar. The row scrolls sideways
               instead of growing, so the bar keeps its height however many vehicles are picked. Clearing the
               selection sits beside the row, outside the scrolling area. The top padding keeps the chips off the
               bar's edge (issue #84). */
            .lssw-mission #container_navbar_alarm > .lssw-picked {
                display: flex;
                flex: 1 0 100%;
                align-items: center;
                gap: 8px;
                min-width: 0;
                max-width: 100%;
                margin-block-end: 6px;
                padding-block: 8px 2px;
            }
            .lssw-mission #container_navbar_alarm > .lssw-picked > .lssw-picked-list {
                display: flex;
                flex: 0 1 auto;
                gap: 6px;
                min-width: 0;
                padding-block: 2px;
                overflow-x: auto;
                overscroll-behavior-x: contain;
                scrollbar-width: thin;
            }
            .lssw-mission #container_navbar_alarm > .lssw-picked > .lssw-picked-clear {
                flex: none;
                min-height: 28px;
                margin: 0;
                white-space: nowrap;
            }
            .lssw-mission #container_navbar_alarm > .lssw-picked[hidden] { display: none; }
            /* The game's bar has no padding of its own; its buttons sit 10px in. */
            .lssw-mission #container_navbar_alarm:has(> .container-fluid) > .lssw-picked { margin-inline: 10px; }
            .lssw-mission .lssw-picked-chip {
                position: relative;
                display: inline-flex;
                flex: none;
                align-items: center;
                gap: 6px;
                min-height: 28px;
                max-width: 22em;
                margin: 0;
                padding: 2px 8px 2px 2px;
                border: 1px solid var(--lssw-on-line);
                border-radius: 6px;
                background: var(--lssw-on-surface);
                color: var(--lssw-on-text);
                font: inherit;
                font-size: 13px;
                line-height: 1.2;
                white-space: nowrap;
                cursor: pointer;
            }
            .lssw-mission .lssw-picked-chip:not(:has(> .lssw-picked-status:not([hidden]))) { padding-inline-start: 8px; }
            .lssw-mission .lssw-picked-chip > .lssw-picked-status {
                display: inline-grid;
                place-items: center;
                min-width: 22px;
                min-height: 22px;
                margin: 0;
                padding: 0 4px;
                border-radius: 4px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
            }
            .lssw-mission .lssw-picked-chip > .lssw-picked-status[hidden] { display: none; }
            .lssw-mission .lssw-picked-name {
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .lssw-mission .lssw-picked-remove { font-size: 11px; opacity: .8; }
            .lssw-mission .lssw-picked-action:empty { display: none; }
            .lssw-mission .lssw-picked-action {
                position: absolute;
                width: 1px;
                height: 1px;
                overflow: hidden;
                clip-path: inset(50%);
                white-space: nowrap;
            }
            .lssw-mission .lssw-picked-chip:hover { border-color: currentColor; }
            .lssw-mission .lssw-picked-chip:hover > .lssw-picked-remove { opacity: 1; }
            /* The head's personnel counts and the dispatch button's vehicle count: white on the game's orange and
               green, or green on white, is below 3:1. The shared button colours keep each hue. */
            ${['danger', 'warning', 'success', 'info', 'primary'].map(variant => `
                .lssw-mission.lssw-game-buttons #amount_of_people .label-${variant} {
                    background-color: ${buttonColors[variant][0]};
                    color: #fff;
                }
            `).join('')}
            .lssw-mission.lssw-game-buttons :is(#mission_alarm_btn, #mission_alarm_btn_mobile) .badge.vehicle_amount_selected {
                background-color: #fff;
                color: ${buttonColors.success[0]};
            }
            /* Reply form: the heading and the alliance chat switch share one row above the field. */
            /* Names and mission links in the replies keep 4.5:1 on the mission surface in both themes (issue #26). */
            .lssw-mission #mission_replies a:not(.btn, [role="button"]) { color: var(--lssw-link); }
            .lssw-mission #new_mission_reply {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 12px;
                margin-block-end: 6px;
            }
            .lssw-mission #new_mission_reply > #h2_write_feedback {
                flex: 1 1 auto;
                margin: 0;
            }
            .lssw-mission #new_mission_reply > .form-group { margin: 0; }
            /* Long localized words wrap instead of widening the column. */
            .lssw-mission #new_mission_reply > :is(#h2_write_feedback, .form-group) {
                min-width: 0;
                max-width: 100%;
                overflow-wrap: anywhere;
            }
            .lssw-mission #new_mission_reply > .clearfix { display: none; }
            .lssw-mission #new_mission_reply > .input-group {
                flex: 1 0 100%;
                margin: 0;
            }
            /* The whole label is a 24 px target for the switch. */
            .lssw-mission #new_mission_reply .checkbox label {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                min-height: 24px;
                margin: 0;
                padding-inline-start: 0;
            }
            .lssw-mission #new_mission_reply .checkbox input[type="checkbox"] {
                position: static;
                flex: none;
                margin: 0;
            }
            /* The game paints the send button through inline styles on its addon, below text contrast. */
            .lssw-mission.lssw-game-buttons #new_mission_reply .input-group-addon:has(> .btn) {
                padding: 0;
                border: 0;
                background: none !important;
            }
            .lssw-mission.lssw-game-buttons #new_mission_reply .input-group-addon > .btn {
                min-height: 34px;
                border: 1px solid var(--lssw-btn-line) !important;
                border-radius: 0;
                border-start-end-radius: 4px;
                border-end-end-radius: 4px;
                background: var(--lssw-btn-bg) !important;
                color: var(--lssw-btn-fg);
            }
            .lssw-mission.lssw-game-buttons #new_mission_reply .input-group-addon > .btn:not(:disabled):is(:hover, :focus-visible, :active) {
                background: var(--lssw-btn-hover) !important;
            }
            /* Outside each control, the focus ring contrasts with the page instead of the field, box or filled button. */
            .lssw-mission #new_mission_reply :is(input, .btn):focus-visible {
                position: relative;
                z-index: 3;
                outline: 2px solid var(--lssw-window-focus);
                outline-offset: 2px;
            }
            .lssw-mission :is(#mission-form, #aao-tabs, #container_navbar_alarm, #new_mission_reply) :focus-visible,
            .lssw-mission #lightbox_close_inside:focus-visible {
                outline: 2px solid var(--lssw-window-focus);
                outline-offset: -2px;
            }
        `);

        // LSSM v4 uses a sibling spacer for its fixed header. Focus scrolls clear of a fixed or sticky header.
        const refreshStickyHeader = () => {
            const headerStyle = header && getComputedStyle(header);
            const offset = headerStyle && ['fixed', 'sticky'].includes(headerStyle.position)
                ? header.getBoundingClientRect().height + (parseFloat(headerStyle.top) || 0) : 0;
            if (offset) documentBody.style.setProperty('--lssw-mission-header-offset', `${offset}px`);
            else documentBody.style.removeProperty('--lssw-mission-header-offset');
            if (header?.nextElementSibling?.id.endsWith('ecw-sticky_header-heightdiv')) {
                header.dispatchEvent(new Event('resize'));
            }
        };
        const headerSize = header ? new ResizeObserver(refreshStickyHeader) : undefined;
        let scheduledSummary;
        let removeVehicleNeeds;
        let removePatients;
        let removeNames;
        let removeReplyName;
        let removeStationTitles;
        let removeTravelTimes;
        let removePicked;
        let removeFirstResponder;
        let removePanes;
        let removeDistance;
        let removeBriefing;
        let showFacts;
        let showNeeds;
        let removeSim;
        let mountedSimFeatures;
        const syncStyle = () => {
            // One window at a time: the SimModus window (a layout choice) leaves before the standard one mounts, and
            // arrives after it left. First Responder is a feature of its own and also runs in the game's unstyled window.
            // The layout (arrangement) and the design (colours) are chosen apart: every layout takes every design.
            // The Custom layout is our restyled window, the standard layout the game's own, which a design other
            // than the game's own only colours (lssw-mission-skin).
            const layout = missionWindowValue();
            const sim = layout === 'sim';
            const design = optionValue('missionDesign');
            const enabled = layout === 'custom';
            const skin = layout === 'standard' && design !== 'standard';
            const firstResponder = optionOn('firstResponder');
            // The SimModus window builds its features in once, so it is built again when one of them changes.
            const simFeatures = ['firstResponder', 'vehicleSuggestion', 'replyTemplates'].map(id => optionOn(id)).join();
            if (!sim || simFeatures !== mountedSimFeatures) {
                removeSim?.();
                removeSim = undefined;
            }
            documentBody.classList.toggle('lssw-sim', sim);
            documentBody.classList.toggle('lssw-mission-skin', skin);
            // The design's skin tokens (21-mission-designs.js) apply while a styled window shows.
            if (sim || enabled || skin) documentBody.dataset.lsswDesign = design;
            else delete documentBody.dataset.lsswDesign;
            documentBody.classList.toggle('lssw-mission', enabled);
            documentBody.classList.toggle('lssw-ui', enabled || firstResponder);
            documentBody.classList.toggle('lssw-game-buttons', enabled && optionOn('gameButtons'));
            if (enabled) {
                removePatients ??= mountMissionPatients(document.getElementById('iframe-inside-container') ?? documentBody);
                removeNames ??= mountMissionNames(document.getElementById('iframe-inside-container') ?? documentBody, header);
            } else {
                removePatients?.();
                removePatients = undefined;
                removeNames?.();
                removeNames = undefined;
            }
            if (enabled) {
                removeReplyName ??= mountReplyName();
                removeStationTitles ??= mountStationTitles();
                removeTravelTimes ??= mountTravelTimes();
                removePicked ??= mountPickedVehicles();
                removePanes ??= mountMissionPanes(columns);
                removeDistance ??= mountDistanceMenu();
            } else {
                removeDistance?.();
                removeDistance = undefined;
                removeBriefing?.();
                removeBriefing = undefined;
                removePanes?.();
                removePanes = undefined;
                removeReplyName?.();
                removeReplyName = undefined;
                removeStationTitles?.();
                removeStationTitles = undefined;
                removeTravelTimes?.();
                removeTravelTimes = undefined;
                removePicked?.();
                removePicked = undefined;
            }
            // First Responder sits in the game's own dispatch bar. The SimModus window mounts it in its own action bar.
            if (firstResponder && !sim) removeFirstResponder ??= mountFirstResponder();
            else {
                removeFirstResponder?.();
                removeFirstResponder = undefined;
            }
            const nextFacts = optionOn('missionFacts');
            const nextNeeds = optionOn('missionNeeds');
            if (showFacts !== nextFacts || showNeeds !== nextNeeds) {
                const wasOpen = scheduledSummary?.details?.open;
                removeVehicleNeeds?.();
                scheduledSummary?.restore();
                scheduledSummary = nextFacts || nextNeeds ? mountScheduledMissionSummary(nextFacts, nextNeeds, columns) : undefined;
                if (wasOpen !== undefined && scheduledSummary?.details) scheduledSummary.details.open = wasOpen;
                removeVehicleNeeds = nextNeeds
                    ? mountMissionVehicleNeeds(scheduledSummary) : undefined;
                showFacts = nextFacts;
                showNeeds = nextNeeds;
            }
            // After the needs, which the briefing box then takes in.
            if (enabled) removeBriefing ??= mountMissionBriefing(columns, header);
            if (enabled) headerSize?.observe(header);
            else headerSize?.disconnect();
            refreshStickyHeader();
            mountedSimFeatures = simFeatures;
            if (sim) removeSim ??= mountSimMission(() => {
                storeMissionWindow(optionChecked('missionStyle') ? 'custom' : 'standard');
                syncStyle();
            });
        };
        const watchKeys = new Set(['missionWindow', 'missionDesign', 'missionStyle', 'firstResponder', 'missionFacts', 'missionNeeds', 'gameButtons', 'vehicleSuggestion',
            'replyTemplates'].flatMap(optionWatchKeys));
        // The window's fallback follows the installer's own SimModus key.
        watchKeys.add(missionLayoutKey);
        for (const key of watchKeys) {
            addValueChangeListener(settingKey(key), syncStyle);
        }
        syncStyle();
    }

