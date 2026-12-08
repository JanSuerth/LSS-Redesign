    // SimModus mission window (issue #131). It runs instead of the restyled window, never next to it, so the two
    // layouts never move the same native nodes. The window is a frame of our own: a top bar, a column with the mission
    // data and tabs. The game's own nodes move into it, with their ids, listeners and live counters, and return to their
    // places when the player leaves the mode. Every game action stays on the game's own controls.
    // styleMissionWindow() runs before the translations part, so this part uses function declarations and its own
    // texts, never `strings`. The texts follow the player's interface language.
    function simMissionTexts() {
        const english = {
            region: 'Sim mode mission window',
            back: 'Standard window',
            backTitle: 'Back to the standard mission window',
            details: 'Mission data',
            mission: 'Mission',
            needs: 'Requirements',
            scene: 'On scene',
            care: 'Care',
            patients: 'Patients',
            patientCount: count => `${count} ${count === '1' ? 'patient' : 'patients'}`,
            toPatients: 'Open the Patients tab',
            tabs: 'Mission sections',
            units: 'Assigned',
            vehicles: 'Vehicles',
            log: 'Log',
            selected: 'selected',
            speak: 'Request to speak',
        };
        const rules = { de: 'AAO', en: 'Dispatch rules', nl: 'Uitrukvoorstellen' }[gameTextLanguage()] ?? 'Dispatch rules';
        return Object.assign({
            de: {
                region: 'SimModus-Einsatzfenster',
                back: 'Standardfenster',
                backTitle: 'Zurück zum Standard-Einsatzfenster',
                details: 'Einsatzdaten',
                mission: 'Einsatz',
                needs: 'Bedarf',
                scene: 'Lage',
                care: 'Betreuung',
                patients: 'Patienten',
                patientCount: count => `${count} ${count === '1' ? 'Patient' : 'Patienten'}`,
                toPatients: 'Zum Tab Patienten',
                tabs: 'Einsatzbereiche',
                units: 'Im Einsatz',
                vehicles: 'Fahrzeuge',
                log: 'Dokumentation',
                selected: 'ausgewählt',
                speak: 'Sprechwunsch',
            },
            en: english,
            nl: {
                region: 'SimModus-inzetvenster',
                back: 'Standaardvenster',
                backTitle: 'Terug naar het standaard inzetvenster',
                details: 'Inzetgegevens',
                mission: 'Inzet',
                needs: 'Benodigd',
                scene: 'Ter plaatse',
                care: 'Verzorging',
                patients: 'Patiënten',
                patientCount: count => `${count} ${count === '1' ? 'patiënt' : 'patiënten'}`,
                toPatients: 'Naar het tabblad Patiënten',
                tabs: 'Onderdelen van de inzet',
                units: 'Ingezet',
                vehicles: 'Voertuigen',
                log: 'Logboek',
                selected: 'geselecteerd',
                speak: 'Spraakaanvraag',
            },
        }[language] ?? english, { rules });
    }

    /** Styles of the SimModus window, added once with the mission styles and scoped to body.lssw-sim. */
    function simMissionStyles() {
        return `
            body.lssw-sim { color-scheme: light; }
            body.lssw-sim${nativeDark} { color-scheme: dark; }
            body.lssw-sim #lssw-sim {
                --lssw-sim-side: clamp(260px, 28vw, 360px);
                display: grid;
                grid-template-columns: var(--lssw-sim-side) minmax(0, 1fr);
                grid-template-areas: "top top" "side main";
                margin: 0 0 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 6px;
                background: var(--lssw-surface);
                color: var(--lssw-text);
                font: 13px/1.4 system-ui, sans-serif;
            }
            body.lssw-sim .lssw-sim-top {
                grid-area: top;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px 12px;
                min-width: 0;
                padding: 6px 10px;
                border-bottom: 1px solid var(--lssw-line);
                background: var(--lssw-soft);
            }
            body.lssw-sim .lssw-sim-top > .lssw-sim-progress { flex: 1 1 320px; min-width: 0; }
            body.lssw-sim .lssw-sim-progress #mission_progress_info {
                float: none;
                width: auto;
                padding: 0;
            }
            body.lssw-sim .lssw-sim-progress .progress { margin: 2px 0; }
            body.lssw-sim .lssw-sim-progress small { color: var(--lssw-muted); }
            body.lssw-sim .lssw-sim-back { margin-inline-start: auto; }
            body.lssw-sim .lssw-sim-side {
                grid-area: side;
                min-width: 0;
                border-inline-end: 1px solid var(--lssw-line);
            }
            body.lssw-sim .lssw-sim-side-toggle {
                display: none;
                align-items: center;
                gap: 8px;
                width: 100%;
                min-height: 32px;
                padding: 4px 10px;
                border: 0;
                border-bottom: 1px solid var(--lssw-line);
                background: none;
                color: var(--lssw-text);
                font: 600 13px/1.4 system-ui, sans-serif;
                text-align: start;
            }
            body.lssw-sim .lssw-sim-section {
                min-width: 0;
                padding: 8px 10px;
                border-bottom: 1px solid var(--lssw-line);
                overflow-wrap: anywhere;
            }
            body.lssw-sim .lssw-sim-section:last-child { border-bottom: 0; }
            body.lssw-sim .lssw-sim-section[hidden] { display: none; }
            body.lssw-sim .lssw-sim-section > h2 {
                margin: 0 0 6px;
                color: var(--lssw-muted);
                font: 600 12px/1.3 system-ui, sans-serif;
                letter-spacing: 0.02em;
                text-transform: uppercase;
            }
            body.lssw-sim .lssw-sim-section #mission_general_info {
                float: none;
                width: auto;
                padding: 0;
            }
            body.lssw-sim .lssw-sim-section #missionH1 {
                margin: 0 0 2px;
                font-size: 17px;
                line-height: 1.3;
            }
            body.lssw-sim .lssw-sim-section :is(#missing_text, .alert) { margin: 0; }
            body.lssw-sim .lssw-sim-section #amount_of_people { float: none; }
            body.lssw-sim .lssw-sim-patients {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
            }
            body.lssw-sim .lssw-sim-main {
                grid-area: main;
                min-width: 0;
            }
            body.lssw-sim .lssw-sim-messages:not(:has(*)) { display: none; }
            body.lssw-sim .lssw-sim-messages { padding: 8px 10px 0; }
            body.lssw-sim .lssw-sim-messages > .alert { margin: 0 0 6px; }
            body.lssw-sim .lssw-sim-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: 2px;
                padding: 4px 6px 0;
                border-bottom: 1px solid var(--lssw-line);
            }
            body.lssw-sim .lssw-sim-tab {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                min-height: 34px;
                padding: 4px 12px;
                border: 0;
                border-bottom: 3px solid transparent;
                background: none;
                color: var(--lssw-muted);
                font: 600 14px/1.3 system-ui, sans-serif;
                cursor: pointer;
            }
            body.lssw-sim .lssw-sim-tab[hidden] { display: none; }
            body.lssw-sim .lssw-sim-tab:hover { color: var(--lssw-text); }
            body.lssw-sim .lssw-sim-tab[aria-selected="true"] {
                border-bottom-color: var(--lssw-focus);
                color: var(--lssw-text);
            }
            body.lssw-sim :is(.lssw-sim-tab, .lssw-sim-side-toggle, .lssw-sim-panel):focus-visible {
                outline: 2px solid var(--lssw-focus);
                outline-offset: -2px;
            }
            body.lssw-sim .lssw-sim-count {
                min-width: 20px;
                padding: 0 6px;
                border-radius: 999px;
                background: var(--lssw-raised);
                color: var(--lssw-text);
                font: 600 12px/20px system-ui, sans-serif;
                font-variant-numeric: tabular-nums;
                text-align: center;
            }
            body.lssw-sim .lssw-sim-count:empty { display: none; }
            body.lssw-sim .lssw-sim-speak {
                padding: 0 6px;
                border-radius: 4px;
                background: var(--lssw-off-surface);
                color: var(--lssw-off-text);
                font: 600 12px/20px system-ui, sans-serif;
            }
            body.lssw-sim .lssw-sim-speak[hidden] { display: none; }
            /* A request to speak waits on the Assigned tab: its label blinks red, the counts stay still. */
            @keyframes lssw-sim-alert { 50% { color: var(--lssw-red); } }
            body.lssw-sim .lssw-sim-tab[data-alert] > .lssw-sim-tab-label { animation: lssw-sim-alert 1.2s steps(1) infinite; }
            @media (prefers-reduced-motion: reduce) {
                body.lssw-sim .lssw-sim-tab[data-alert] > .lssw-sim-tab-label { animation: none; color: var(--lssw-red); }
            }
            body.lssw-sim .lssw-sim-panel {
                min-width: 0;
                padding: 8px 10px;
                overflow-wrap: anywhere;
            }
            body.lssw-sim .lssw-sim-panel[hidden] { display: none; }
            body.lssw-sim .lssw-sim-panel table { width: 100%; }
            body.lssw-sim .lssw-sim-facts { margin-top: 6px; }
            body.lssw-sim .lssw-sim-aao-toggle {
                display: flex;
                align-items: center;
                gap: 8px;
                width: 100%;
                min-height: 30px;
                margin: 0 0 6px;
                padding: 2px 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 6px;
                background: var(--lssw-soft);
                color: var(--lssw-text);
                font: 600 13px/1.4 system-ui, sans-serif;
                text-align: start;
            }
            body.lssw-sim .lssw-sim-aao-toggle:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
            body.lssw-sim .lssw-sim-panel[data-aao-collapsed] > #mission-aao-group { display: none; }
            /* The AAO columns share the tab's width instead of the game's fixed 6-column grid, so no button is cut off. */
            body.lssw-sim #lssw-sim #mission-aao-group .row {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                gap: 0 6px;
                margin-inline: 0;
            }
            body.lssw-sim #lssw-sim #mission-aao-group .row::before,
            body.lssw-sim #lssw-sim #mission-aao-group .row::after { content: none; }
            body.lssw-sim #lssw-sim #mission-aao-group .row > * {
                float: none;
                width: auto;
                min-width: 0;
                padding-inline: 0;
            }
            body.lssw-sim #lssw-sim #mission-aao-group .row .btn {
                max-width: 100%;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            body.lssw-sim .lssw-sim-panel :is(#mission_vehicle_driving, #mission_vehicle_at_mission) .building_list_fms {
                display: inline-grid;
                place-items: center;
                min-width: 26px;
                min-height: 26px;
                font-weight: 700;
            }
            /* Narrow windows fold the mission data above the tabs. */
            @media (max-width: 999px) {
                body.lssw-sim #lssw-sim {
                    grid-template-columns: minmax(0, 1fr);
                    grid-template-areas: "top" "side" "main";
                }
                body.lssw-sim .lssw-sim-side { border-inline-end: 0; border-bottom: 1px solid var(--lssw-line); }
                body.lssw-sim .lssw-sim-side-toggle { display: flex; }
                body.lssw-sim .lssw-sim-side[data-collapsed] > .lssw-sim-section { display: none; }
            }
        ` + simMissionToolStyles();
    }

    /**
     * Mounts the SimModus window and returns its teardown.
     * @param {() => void} leave switches the player back to the standard window
     */
    function mountSimMission(leave) {
        const texts = simMissionTexts();
        const tools = simToolTexts();
        const container = document.getElementById('iframe-inside-container') ?? documentBody;
        const byId = id => document.getElementById(id);
        const element = (tag, className, text) => {
            const node = document.createElement(tag);
            if (className) node.className = className;
            if (text !== undefined) node.textContent = text;
            return node;
        };
        // A comment marks each native node's place, so the teardown puts every node back where the game had it.
        const moved = [];
        const cleanup = [];
        const move = (node, target) => {
            if (!node || node === shell) return false;
            // A node already in the frame changes place inside it; its marker stays where the game had it.
            if (moved.some(([, other]) => other === node)) {
                target.append(node);
                return true;
            }
            const marker = document.createComment('lssw-sim');
            node.before(marker);
            moved.push([marker, node]);
            target.append(node);
            return true;
        };

        const shell = element('section');
        shell.id = 'lssw-sim';
        shell.lang = language;
        shell.setAttribute('aria-label', texts.region);

        const top = element('div', 'lssw-sim-top');
        const progress = element('div', 'lssw-sim-progress');
        const back = createButton(texts.back, 'lssw-sim-back');
        back.title = texts.backTitle;
        back.addEventListener('click', () => {
            const title = byId('missionH1');
            leave();
            // The SimModus window is gone now. Keep the keyboard in the mission instead of at the page start.
            if (title && !title.hasAttribute('tabindex')) {
                title.tabIndex = -1;
                title.addEventListener('blur', () => title.removeAttribute('tabindex'), { once: true });
            }
            title?.focus({ preventScroll: true });
        });
        // The creation time, the mission state and the mission number, from the game's title, picture and address.
        const meta = element('div', 'lssw-sim-meta');
        const created = element('span', 'lssw-sim-created');
        const state = element('span', 'lssw-sim-state');
        const missionNumber = element('span', 'lssw-sim-number');
        missionNumber.title = tools.number;
        meta.append(created, state, missionNumber);
        top.append(progress, meta, back);

        const side = element('div', 'lssw-sim-side');
        side.id = 'lssw-sim-side';
        const sideToggle = element('button', 'lssw-sim-side-toggle lssw-disclosure', texts.details);
        sideToggle.type = 'button';
        sideToggle.setAttribute('aria-expanded', 'true');
        sideToggle.setAttribute('aria-controls', side.id);
        sideToggle.addEventListener('click', () => {
            const collapsed = side.toggleAttribute('data-collapsed');
            sideToggle.setAttribute('aria-expanded', String(!collapsed));
        });
        side.append(sideToggle);
        const section = title => {
            const box = element('section', 'lssw-sim-section');
            box.append(element('h2', '', title));
            return box;
        };

        const main = element('div', 'lssw-sim-main');
        const messages = element('div', 'lssw-sim-messages');
        const tabList = element('div', 'lssw-sim-tabs');
        tabList.setAttribute('role', 'tablist');
        tabList.setAttribute('aria-label', texts.tabs);
        main.append(messages, tabList);
        shell.append(top, side, main);

        const tabs = new Map();
        const addTab = (key, label) => {
            const tab = element('button', 'lssw-sim-tab');
            tab.type = 'button';
            tab.id = `lssw-sim-tab-${key}`;
            tab.dataset.tab = key;
            tab.setAttribute('role', 'tab');
            const count = element('span', 'lssw-sim-count');
            tab.append(element('span', 'lssw-sim-tab-label', label), count);
            const panel = element('div', 'lssw-sim-panel');
            panel.id = `lssw-sim-panel-${key}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            panel.tabIndex = 0;
            tab.setAttribute('aria-controls', panel.id);
            tabList.append(tab);
            main.append(panel);
            const entry = { tab, panel, count };
            tabs.set(key, entry);
            return entry;
        };
        const units = addTab('units', texts.units);
        const speak = element('span', 'lssw-sim-speak', texts.speak);
        speak.hidden = true;
        units.tab.append(speak);
        const vehicles = addTab('vehicles', texts.vehicles);
        const patients = addTab('patients', texts.patients);
        const actions = addTab('actions', tools.actions);
        const log = addTab('log', texts.log);

        // Header: the mission data on the side, the progress, countdown and creation time at the top.
        const missionBox = section(texts.mission);
        const generalInfo = byId('mission_general_info');
        const header = generalInfo?.closest('.mission_header_info') ?? byId('mission_progress_info')?.parentElement;
        move(generalInfo, missionBox);
        const sceneBox = section(texts.scene);
        move(byId('amount_of_people'), sceneBox);
        move(byId('mission_progress_info'), progress);
        move(byId('flash_insert_point'), messages);
        move(byId('infoBox'), messages);
        const needsBox = section(texts.needs);
        move(byId('missing_text'), needsBox);
        const careBox = section(texts.care);
        move(byId('tooltip-affected_people')?.closest('.alert'), careBox);

        // Patients: the summary on the side, the game's cards in their tab.
        for (const id of ['patient_button_form', 'patient_missing_requirements', 'patient_full_view']) {
            move(byId(id), patients.panel);
        }
        const patientsBox = section(texts.patients);
        const patientSummary = element('div', 'lssw-sim-patients');
        const patientText = element('span');
        const toPatients = createButton(texts.toPatients);
        patientSummary.append(patientText, toPatients);
        patientsBox.append(patientSummary);

        // Log: the reply form and the replies.
        move(byId('new_mission_reply'), log.panel);
        move(byId('mission_replies'), log.panel);
        // The left column starts with the mission facts (for a planned mission its start countdown, duration,
        // earnings and requirements as plain text), then the AAO, then the vehicles en route and on scene.
        // The facts join the mission data, the vehicles the Assigned tab. Text nodes move too, so nothing stays behind.
        const left = byId('col_left');
        const aao = byId('mission-aao-group');
        const facts = element('div', 'lssw-sim-facts');
        const leftNodes = [...left?.childNodes ?? []];
        const split = aao?.parentElement === left ? leftNodes.indexOf(aao) : 0;
        const keep = node => node.nodeType === Node.ELEMENT_NODE ? node.tagName !== 'SCRIPT'
            : node.nodeType === Node.TEXT_NODE && node.data.trim() !== '';
        for (const node of leftNodes.slice(0, split)) if (keep(node)) move(node, facts);
        // Vehicles: the AAO behind a disclosure, then the whole dispatch form, which keeps its inputs, buttons and
        // vehicle list together. The collapsed AAO is the same choice as in the standard window.
        if (aao) {
            const aaoKey = 'lssw-aao-collapsed';
            const aaoToggle = element('button', 'lssw-disclosure lssw-sim-aao-toggle', texts.rules);
            aaoToggle.type = 'button';
            aaoToggle.setAttribute('aria-controls', aao.id);
            const collapse = collapsed => {
                aaoToggle.setAttribute('aria-expanded', String(!collapsed));
                vehicles.panel.toggleAttribute('data-aao-collapsed', collapsed);
            };
            try { collapse(localStorage.getItem(aaoKey) === '1'); } catch { collapse(false); }
            aaoToggle.addEventListener('click', () => {
                const collapsed = aaoToggle.getAttribute('aria-expanded') === 'true';
                collapse(collapsed);
                try { localStorage.setItem(aaoKey, collapsed ? '1' : '0'); } catch {}
            });
            vehicles.panel.append(aaoToggle);
            move(aao, vehicles.panel);
            cleanup.push(() => aaoToggle.remove());
        }
        // Everything else of both columns keeps the game's order. Nothing the game or another script adds there
        // gets lost.
        for (const node of [...left?.childNodes ?? []]) if (keep(node)) move(node, units.panel);
        for (const node of [...byId('col_right')?.childNodes ?? []]) if (keep(node)) move(node, vehicles.panel);
        if (facts.hasChildNodes()) missionBox.append(facts);

        for (const box of [missionBox, needsBox, patientsBox, careBox, sceneBox]) {
            if (box === patientsBox || box.childElementCount > 1) side.append(box);
        }
        if (header?.parentElement === container) header.after(shell);
        else container.prepend(shell);
        // Now that the frame is in the page, the game's ids resolve again.
        // Actions: the distance limits of the vehicle list and the prisoner transport controls.
        for (const node of document.querySelectorAll('[id="group_max_distance"], [id="group_aircraft_max_distance"], #prisons-load-error, #prisons-load-control')) {
            move(node, actions.panel);
        }
        cleanup.push(mountSimSuggestion(vehicles.panel));
        cleanup.push(mountSimReplyTools(log.panel, missionLayoutSetting));
        // Whatever else the game or another script shows in the window keeps a place: the game's notices above the
        // tabs, anything else in a disclosure, so nothing gets lost. Empty wrappers, the close button and scripts stay
        // where they are.
        const more = element('details', 'lssw-sim-more');
        const moreSummary = element('summary', 'lssw-disclosure', tools.more);
        more.append(moreSummary);
        const skipped = new Set(['toast_layer', 'lightbox_close_inside']);
        for (const node of [...container.children]) {
            if (node === shell || node === header || skipped.has(node.id) || node.matches('script, style, .clearfix')) continue;
            if (node.matches('#container_navbar_alarm, #iframe-bottom-content') || node.querySelector('#col_left, #col_right, #container_navbar_alarm')) continue;
            const look = getComputedStyle(node);
            if (look.display === 'none' || look.position === 'fixed' || look.position === 'sticky') continue;
            if (!node.textContent.trim() && !node.querySelector('img, input, button, select, a, svg')) continue;
            // The game's own notices, like a request to speak, stay in sight above the tabs.
            move(node, node.matches('.alert') ? messages : more);
        }
        if (more.childElementCount > 1) actions.panel.append(more);

        // Tabs: one is open, arrow keys move between them, and the choice lasts for this browser tab.
        const storageKey = 'lssw-sim-tab';
        const select = (key, focus) => {
            const chosen = tabs.get(key)?.tab.hidden === false ? key : 'vehicles';
            for (const [name, { tab, panel }] of tabs) {
                const active = name === chosen;
                tab.setAttribute('aria-selected', String(active));
                tab.tabIndex = active ? 0 : -1;
                panel.hidden = !active;
            }
            try { sessionStorage.setItem(storageKey, chosen); } catch {}
            if (focus) tabs.get(chosen).tab.focus();
        };
        toPatients.addEventListener('click', () => select('patients', true));
        tabList.addEventListener('click', event => {
            const tab = event.target.closest('.lssw-sim-tab');
            if (tab) select(tab.dataset.tab, true);
        });
        tabList.addEventListener('keydown', event => {
            const list = [...tabs.values()].filter(({ tab }) => !tab.hidden);
            const index = list.findIndex(({ tab }) => tab === document.activeElement);
            const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 }[event.key];
            if (index < 0 || next === undefined) return;
            event.preventDefault();
            select(list[(next + list.length) % list.length].tab.dataset.tab, true);
        });

        // Counts and states follow the game's live markup.
        const locale = language === 'de' ? 'de-DE' : language === 'nl' ? 'nl-NL' : 'en-GB';
        const number = value => value.toLocaleString(locale);
        const setCount = (key, value, label) => {
            const { count } = tabs.get(key);
            const text = value ? number(value) : '';
            if (count.textContent !== text) count.textContent = text;
            if (label && value) count.setAttribute('aria-label', `${text} ${label}`);
            else count.removeAttribute('aria-label');
        };
        const refresh = () => {
            const assigned = [...shell.querySelectorAll('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr')];
            setCount('units', assigned.filter(row => row.querySelector('td')).length);
            const waiting = Boolean(shell.querySelector(':is(#mission_vehicle_driving, #mission_vehicle_at_mission) .building_list_fms_5'));
            units.tab.toggleAttribute('data-alert', waiting);
            if (speak.hidden === waiting) speak.hidden = !waiting;
            setCount('vehicles', shell.querySelectorAll('#mission-form input.vehicle_checkbox:checked').length, texts.selected);
            const cards = patients.panel.querySelectorAll('.mission_patient').length;
            setCount('patients', cards);
            patients.tab.hidden = !cards && !patients.panel.querySelector('#patient_missing_requirements');
            patientsBox.hidden = patients.tab.hidden;
            const summary = texts.patientCount(number(cards));
            if (patientText.textContent !== summary) patientText.textContent = summary;
            setCount('log', log.panel.querySelectorAll('#mission_replies > li').length);
            log.tab.hidden = !log.panel.childElementCount;
            units.tab.hidden = !units.panel.childElementCount;
            actions.tab.hidden = !actions.panel.childElementCount;
            const head = readSimMissionMeta();
            if (created.textContent !== head.created) created.textContent = head.created;
            if (state.textContent !== (head.state ? tools.state[head.state] : '')) state.textContent = head.state ? tools.state[head.state] : '';
            state.dataset.state = head.state;
            state.title = head.stateName;
            if (missionNumber.textContent !== (head.number && `#${head.number}`)) missionNumber.textContent = head.number && `#${head.number}`;
            // The game hides its needs box once every vehicle is there.
            const missing = byId('missing_text');
            needsBox.hidden = !missing || getComputedStyle(missing).display === 'none';
            const current = tabList.querySelector('[aria-selected="true"]');
            if (current?.hidden) select('vehicles');
        };
        let queued = false;
        const schedule = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                if (shell.isConnected) refresh();
            });
        };
        const watcher = new MutationObserver(schedule);
        watcher.observe(shell, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'src', 'data-original-title'] });
        shell.addEventListener('change', schedule);
        refresh();
        let saved;
        try { saved = sessionStorage.getItem(storageKey); } catch {}
        select(saved ?? 'vehicles');

        return () => {
            watcher.disconnect();
            for (const undo of cleanup) undo();
            for (const [marker, node] of moved.reverse()) {
                if (marker.isConnected) marker.replaceWith(node);
                else container.append(node);
            }
            shell.remove();
        };
    }
