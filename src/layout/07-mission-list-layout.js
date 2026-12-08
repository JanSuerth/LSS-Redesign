    // The SimModus layout of the mission list (issue #146): every mission is one row, as in SimDispatcher, optionally
    // grouped by state. It arranges the game's own nodes with CSS and moves none of them, so the game's counters,
    // filters, sorting and links keep working. Colours come only from the skin tokens of the chosen design
    // (missionSkinTokens, emitted with the SimModus design in 07-mission-list-sim.js), so the layout takes the Standard (the game's palette), Custom and SimModus designs alike.
    // A function, so the styles built earlier in the joined layout can use it. The states in their order.
    function simListStates() { return ['unattended', 'attended', 'finishing']; }

    function missionListLayoutStyles() {
        // `when` adds conditions to the body: the grouping, the density or the design.
        const at = (when = '') => `body.lssw-list-sim${when} #missions_outer`;
        const list = at();
        const body = `${list} #missions-panel-body`;
        // Two ids, so these rules outrank the game's own and its dark theme rules for the same elements.
        const row = `${body} .missionSideBarEntry > .panel`;
        return `
            ${list} {
                /* The game's muted grey is too light for small text on its own panel colours. */
                --lssw-list-mut: color-mix(in oklab, var(--sm-mut) 60%, var(--sm-tx));
                color: var(--sm-tx);
                font-family: var(--sm-font);
            }
            ${list} #missions-panel-head {
                padding: 6px 8px;
                border-block-end: 1px solid var(--sm-line);
                background: var(--sm-b200);
            }
            ${list} #missions-panel-main { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
            /* Every control in the head stays at least 24px for the pointer (WCAG 2.5.8), in every design. */
            ${list} #missions-panel-head :is(.mission_selection, .label-speedbutton, .filters-display-control) {
                min-width: 24px;
                min-height: 24px;
            }
            ${list} #missions-panel-head :is(#search_input_field_missions, #missions-sortable-select) { min-height: 28px; }
            /* One column of rows: the game's lists only group the nodes, so their missions join one flex column and
               can be ordered by state while each state keeps the game's own sorting. */
            ${body} {
                display: flex;
                flex-direction: column;
                padding: 0;
                background: var(--sm-b100);
            }
            ${body} > :is(#mission_list, [id^="mission_list_"]) { display: contents; }
            /* The payout and event notes stay on top; the game's other parts, such as the alliance buttons, at the end. */
            ${body} > :not(:is(#mission_list, [id^="mission_list_"], .lssw-list-group)) { order: 9; }
            ${body} > :is(#payoutInfo, #eventInfo) { order: -1; }
            ${simListStates().map((state, index) => `
                ${at('.lssw-list-grouped')} #missions-panel-body .lssw-list-group[data-state="${state}"] { order: ${index * 2}; }
                ${at('.lssw-list-grouped')} #missions-panel-body .missionSideBarEntry[data-mission-state-filter="${state}"] { order: ${index * 2 + 1}; }
            `).join('')}
            ${body} .missionSideBarEntry { order: 1; }
            ${at(':not(.lssw-list-grouped)')} #missions-panel-body .lssw-list-group,
            ${body} .lssw-list-group[data-count="0"] { display: none; }
            ${body} .lssw-list-group {
                position: sticky;
                top: 0;
                z-index: 2;
                display: flex;
                align-items: center;
                gap: 6px;
                min-height: 24px;
                margin: 0;
                padding: 0 10px;
                border-block-end: 1px solid var(--sm-line);
                background: var(--sm-b200);
                color: var(--lssw-list-mut);
                font: 600 12px/1.2 var(--sm-font);
            }
            ${at('[data-lssw-list-design="sim"]')} #missions-panel-body .lssw-list-group {
                font-weight: 400;
                letter-spacing: 0.05em;
                text-transform: uppercase;
            }
            ${body} .lssw-list-group > b { color: var(--sm-tx); font-variant-numeric: tabular-nums; }

            /* A mission row: state and mission icon, markers, name and address, patients, time, the window link. */
            ${row} {
                --lssw-row-state: var(--sm-mut);
                position: relative;
                display: grid;
                grid-template-columns: 38px auto minmax(0, 1fr) auto auto auto;
                grid-template-areas: "state flag name patients time open";
                align-items: center;
                min-height: 44px;
                margin: 0;
                border: 0;
                border-block-end: 1px solid var(--sm-line);
                border-radius: 0;
                background: var(--sm-b100);
                background-image: none;
                box-shadow: none;
                color: var(--sm-tx);
            }
            ${row}.mission_panel_red { --lssw-row-state: var(--sm-error); }
            ${row}.mission_panel_yellow { --lssw-row-state: var(--sm-warning); }
            ${row}.mission_panel_green { --lssw-row-state: var(--sm-success); }
            ${row} > :is(.panel-heading, .panel-body), ${row} > .panel-body > .row, ${row} > .panel-body > .row > [class*="col-"] {
                display: contents;
            }
            /* The game's mission icon already shows the state in its colour; the cell adds a stripe and a tint. */
            ${row} .mission_vehicle_state {
                grid-area: state;
                align-self: stretch;
                box-sizing: border-box;
                width: 38px;
                max-width: none;
                height: 100%;
                min-height: 34px;
                padding: 8px 7px;
                object-fit: contain;
                background: color-mix(in oklab, var(--lssw-row-state) 22%, var(--sm-b100));
                box-shadow: inset 4px 0 var(--lssw-row-state);
            }
            ${row} > .panel-heading > .glyphicon { grid-area: flag; margin-inline-start: 8px; color: var(--sm-success); font-size: 11px; }
            ${row} > .panel-heading > .glyphicon.hidden { display: none; }
            ${row} .map_position_mover {
                grid-area: name;
                min-width: 0;
                padding: 4px 9px;
                overflow: hidden;
                color: var(--sm-tx);
                font-weight: 600;
                line-height: 1.25;
                text-decoration: none;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            ${row} .map_position_mover:is(:hover, :focus-visible) { text-decoration: underline; }
            ${row} .map_position_mover small {
                display: block;
                overflow: hidden;
                color: var(--lssw-list-mut);
                font-size: 11.5px;
                font-weight: 400;
                text-overflow: ellipsis;
            }
            ${at('.lssw-list-compact')} #missions-panel-body .missionSideBarEntry > .panel { min-height: 34px; }
            ${at('.lssw-list-compact')} #missions-panel-body .missionSideBarEntry > .panel .map_position_mover small { display: none; }
            ${row}[data-lssw-patients]::after {
                content: "${'\\1F9D1'}\\FE0E  " attr(data-lssw-patients);
                grid-area: patients;
                padding-inline-end: 8px;
                color: var(--sm-tx);
                font-size: 12px;
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
            }
            ${row} .mission_overview_countdown {
                grid-area: time;
                padding-inline-end: 8px;
                color: var(--sm-tx);
                font: 600 12px ui-monospace, Menlo, monospace;
                white-space: nowrap;
            }
            ${row} .mission_overview_countdown:empty { display: none; }
            ${row} .mission-alarm-button {
                grid-area: open;
                min-width: 24px;
                min-height: 24px;
                margin-inline-end: 6px;
            }
            /* Progress: a line along the bottom of the row, after the state cell. */
            ${row} .mission_progress {
                position: absolute;
                inset: auto 0 -1px 38px;
                height: 2px;
                margin: 0;
                border-radius: 0;
                background: var(--sm-line);
                box-shadow: none;
            }
            ${row} .mission_progress .progress-bar { background-image: none; box-shadow: none; }
            ${row} .mission_progress .progress-striped-inner { display: none; }
            ${row} .progress-bar-danger { background-color: var(--sm-error); }
            ${row} .progress-bar-warning { background-color: var(--sm-warning); }
            ${row} .progress-bar-success { background-color: var(--sm-success); }
            /* Details (missing requirements, pumping, patients, prisoners) open below the row while it is hovered or
               holds focus, and Escape closes them; they stay in the markup for assistive technology. */
            ${row} :is([id^="mission_missing_"], [id^="mission_pump_progress_"], [id^="mission_patients_"], [id^="mission_prisoners_"]) {
                display: none;
            }
            ${row}:is(:hover, :focus-within):not([data-lssw-quiet]) [id^="mission_missing_"]:not([id^="mission_missing_short_"]):not(:empty) {
                position: absolute;
                inset: calc(100% + 1px) 6px auto 44px;
                z-index: 5;
                display: block;
                margin: 0;
                padding: 6px 9px;
                border: 1px solid var(--sm-field);
                border-radius: 0;
                background: var(--sm-b300);
                background-image: none;
                box-shadow: 0 6px 18px rgb(0 0 0 / 28%);
                color: var(--sm-tx);
                font-size: 12px;
            }
            ${row} [id^="mission_missing_"] :is(b, strong) { color: var(--sm-error); }
            ${body} .missionSideBarEntry:has(> .panel:is(:hover, :focus-within)) { z-index: 3; position: relative; }

            @media (prefers-reduced-motion: no-preference) {
                ${row}.lssw-list-new { animation: lssw-list-flash 1.2s ease-out 3; }
            }
            @keyframes lssw-list-flash { from { background-color: color-mix(in oklab, var(--sm-success) 35%, var(--sm-b100)); } }
        `;
    }

    /**
     * Mounts the SimModus list's own parts: a heading per state, the patient count of each mission, the flash of a
     * new mission and Escape for the details. Returns the teardown.
     * @param {Element} missionsOuter
     */
    function mountSimMissionList(missionsOuter) {
        const listBody = missionsOuter.querySelector('#missions-panel-body');
        if (!listBody) return () => {};
        const groups = simListStates().map((state, index) => {
            const group = document.createElement('h3');
            group.className = 'lssw-list-group';
            group.dataset.state = state;
            const name = document.createElement('span');
            const count = document.createElement('b');
            group.append(name, ' ', count);
            listBody.append(group);
            return { state, index, group, name, count };
        });
        const known = new WeakSet();
        const timers = new Set();
        let frame = 0;
        let started = false;
        const patientsOf = panel => {
            const holder = panel.querySelector('[id^="mission_patients_"]');
            if (!holder) return 0;
            const summary = holder.querySelector('[id^="mission_patient_summary_"]');
            const total = summary?.textContent.match(/\d+/u)?.[0];
            return total ? Number(total) : holder.querySelectorAll(':scope > [id^="patient_"]').length;
        };
        const sync = () => {
            frame = 0;
            const counts = new Map(simListStates().map(state => [state, 0]));
            for (const entry of /** @type {NodeListOf<HTMLElement>} */ (listBody.querySelectorAll('.missionSideBarEntry'))) {
                const panel = entry.querySelector(':scope > .panel');
                if (!known.has(entry)) {
                    known.add(entry);
                    // Missions the game adds after the first look flash briefly.
                    if (started && panel) {
                        panel.classList.add('lssw-list-new');
                        const timer = setTimeout(() => {
                            panel.classList.remove('lssw-list-new');
                            timers.delete(timer);
                        }, 3700);
                        timers.add(timer);
                    }
                }
                if (panel) {
                    const patients = patientsOf(panel);
                    const value = patients ? String(patients) : null;
                    if (panel.getAttribute('data-lssw-patients') !== value) {
                        if (value) panel.setAttribute('data-lssw-patients', value);
                        else panel.removeAttribute('data-lssw-patients');
                    }
                }
                const state = entry.getAttribute('data-mission-state-filter');
                if (counts.has(state) && !entry.classList.contains('hidden') && entry.offsetParent !== null) {
                    counts.set(state, counts.get(state) + 1);
                }
            }
            started = true;
            for (const { state, index, group, name, count } of groups) {
                // The game's own state filter names the group in every edition.
                const filter = missionsOuter.querySelector(`#mission_select_${state}`);
                const label = filter?.getAttribute('title')?.trim() || strings.listGroups[index];
                if (name.textContent !== label) name.textContent = label;
                const value = String(counts.get(state));
                if (count.textContent !== value) count.textContent = value;
                if (group.dataset.count !== value) group.dataset.count = value;
                if (!group.isConnected) listBody.append(group);
            }
        };
        const schedule = () => { frame ||= requestAnimationFrame(sync); };
        const observer = new MutationObserver(records => {
            if (records.every(record => groups.some(({ group }) => group.contains(record.target)))) return;
            schedule();
        });
        observer.observe(listBody, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
        // Escape closes the details of the hovered or focused mission until the pointer or focus leaves it.
        const quiet = event => {
            if (event.key !== 'Escape') return;
            const panel = /** @type {Element} */ (event.target).closest?.('.missionSideBarEntry > .panel') ??
                listBody.querySelector('.missionSideBarEntry > .panel:hover');
            panel?.setAttribute('data-lssw-quiet', '');
        };
        const loud = event => /** @type {Element} */ (event.target).closest?.('.missionSideBarEntry > .panel')
            ?.removeAttribute('data-lssw-quiet');
        document.addEventListener('keydown', quiet);
        listBody.addEventListener('pointerleave', loud, true);
        listBody.addEventListener('focusout', loud);
        sync();
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            for (const timer of timers) clearTimeout(timer);
            document.removeEventListener('keydown', quiet);
            listBody.removeEventListener('pointerleave', loud, true);
            listBody.removeEventListener('focusout', loud);
            for (const { group } of groups) group.remove();
            for (const panel of listBody.querySelectorAll('.missionSideBarEntry > .panel')) {
                panel.classList.remove('lssw-list-new');
                panel.removeAttribute('data-lssw-patients');
                panel.removeAttribute('data-lssw-quiet');
            }
        };
    }
