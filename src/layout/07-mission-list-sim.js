    // The SimModus design of the mission list (issue #146): the SimDispatcher look over the game's own arrangement, or
    // over any other list layout. It only colours and sizes: the game's markup, order, buttons and counters stay. The
    // skin tokens are the mission window's (21-mission-designs.js), so the list and the window share a design.
    function missionListSimStyles() {
        const list = 'body[data-lssw-list-design="sim"] #missions_outer';
        // Two ids, so these rules outrank the game's own and its dark theme rules for the same elements.
        // The SimModus list layout draws its own rows (07-mission-list-layout.js), so the cards are styled only without it.
        const entry = `body[data-lssw-list-design="sim"]:not(.lssw-list-sim) #missions_outer #missions-panel-body .missionSideBarEntry > .panel`;
        return `
            ${missionSkinTokens(id => `body[data-lssw-list-design="${id}"]`)}
            ${list} {
                --lssw-list-bar: 6px;
                color: var(--sm-tx);
                font-family: var(--sm-font);
            }
            ${list} :is(.panel, #missions-panel-head, #missions-panel-body) {
                background: var(--sm-b100);
                background-image: none;
                border-color: var(--sm-line);
                box-shadow: none;
            }
            ${list} #missions-panel-head {
                padding: 8px;
                border-block-end: 3px solid var(--sm-b300);
                border-radius: 0;
                background: var(--sm-b200);
            }

            /* Mission types and filters: an active one is filled, a deselected one is transparent with muted text,
               as in SimDispatcher. The game's own state stays in its classes and in aria-pressed. */
            ${list} #missions-panel-head :is(.mission_selection, .label-speedbutton) {
                border: 0;
                border-radius: 4px;
                background-image: none;
                box-shadow: none;
                font-family: var(--sm-font);
                font-weight: 600;
                text-decoration: none;
                text-shadow: none;
            }
            /* The game's head controls reach the 24 px target size here (WCAG 2.5.8). */
            ${list} #missions-panel-head :is(.mission_selection, .label-speedbutton, .filters-display-control) {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 3px;
                min-width: 24px;
                min-height: 24px;
            }
            ${list} #missions-panel-head .mission_selection.btn-success {
                background: color-mix(in oklab, var(--sm-tx) 12%, transparent);
                color: var(--sm-tx);
            }
            ${list} #missions-panel-main > .mission_selection.btn-success {
                background: var(--sm-primary);
                color: var(--sm-primary-c);
            }
            ${list} #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
                background: transparent;
                color: var(--sm-mut);
                font-weight: 400;
                text-decoration: none;
            }
            ${list} #missions-panel-head .mission_selection:is(:hover, :focus-visible) {
                box-shadow: inset 0 0 0 1px currentColor;
            }
            ${list} #missions-panel-head .label-speedbutton.label-warning { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${list} #missions-panel-head .label-speedbutton.label-success { background: var(--sm-success); color: var(--sm-success-c); }
            ${list} #missions-panel-head .label-speedbutton.label-danger { background: var(--sm-error); color: var(--sm-error-c); }
            ${list} :is(#search_input_field_missions, #missions-sortable-select) {
                border: 1px solid var(--sm-field);
                border-radius: 0;
                background: var(--sm-b100);
                box-shadow: none;
                color: var(--sm-tx);
                font-family: var(--sm-font);
                min-height: 28px;
            }
            ${list} #search_input_field_missions::placeholder { color: var(--sm-mut); }
            ${list} :focus-visible { outline: 2px solid var(--sm-primary); outline-offset: 1px; }

            /* Missions: rows on the list surface with a 4 px state stripe instead of the game's framed cards. */
            ${entry} {
                margin: 0;
                border: 0;
                border-block-end: 1px solid var(--sm-line);
                border-radius: 0;
                background: var(--sm-b100);
                box-shadow: inset 4px 0 var(--lssw-list-state, transparent);
            }
            ${entry}.mission_panel_red { --lssw-list-state: var(--sm-error); }
            ${entry}.mission_panel_yellow { --lssw-list-state: var(--sm-warning); }
            ${entry}.mission_panel_green { --lssw-list-state: var(--sm-success); }
            ${entry} > .panel-heading {
                padding: 6px 10px 2px 14px;
                border: 0;
                border-radius: 0;
                background: transparent;
                background-image: none;
                color: var(--sm-tx);
                line-height: 1.35;
            }
            ${entry} > .panel-heading .map_position_mover { color: var(--sm-tx); font-weight: 600; }
            ${entry} > .panel-heading .map_position_mover small { color: var(--sm-mut); font-weight: 400; }
            ${entry}.panel-success > .panel-heading .glyphicon,
            ${entry} > .panel-heading .glyphicon-asterisk { color: var(--sm-success); }
            ${entry} > .panel-heading .mission-alarm-button {
                margin-inline-end: 4px;
                border: 0;
                border-radius: 0;
                background: color-mix(in oklab, var(--sm-tx) 10%, transparent);
                background-image: none;
                color: var(--sm-tx);
                font: 600 12px/1.5 var(--sm-font);
                text-shadow: none;
            }
            ${entry} > .panel-heading .mission-alarm-button:is(:hover, :focus-visible) {
                background: var(--sm-primary);
                color: var(--sm-primary-c);
            }
            ${entry} > .panel-body { padding: 2px 10px 7px 14px; background: transparent; color: var(--sm-tx); }
            ${entry} .progress {
                height: var(--lssw-list-bar);
                margin-block: 3px 4px;
                border-radius: 0;
                background: var(--sm-line);
                background-image: none;
                box-shadow: none;
            }
            ${entry} .progress-bar { background-image: none; box-shadow: none; }
            ${entry} .progress-bar > .progress-striped-inner { display: none; }
            ${entry} .progress-bar-danger { background-color: var(--sm-error); }
            ${entry} .progress-bar-warning { background-color: var(--sm-warning); }
            ${entry} .progress-bar-success { background-color: var(--sm-success); }
            ${entry} .progress-bar-info { background-color: var(--sm-info); }
            /* Missing vehicles and personnel: a tinted box, as decided for this design. */
            ${entry} .alert-danger {
                margin-block: 4px;
                padding: 4px 8px;
                border: 0;
                border-radius: 0;
                background: color-mix(in oklab, var(--sm-error) 16%, var(--sm-b100));
                background-image: none;
                color: var(--sm-tx);
                font-size: 12px;
            }
            ${entry} .alert-danger b, ${entry} .alert-danger strong { color: var(--sm-error); }
            ${entry} .mission_overview_countdown { color: var(--sm-info-t); font-family: ui-monospace, Menlo, monospace; }
            ${entry} :is(.small, small) { color: var(--sm-mut); }
        `;
    }
