    // Model of the SimModus mission window (issue #131). It reads everything the window shows from the game's own
    // markup, which stays in the page, hidden, with its forms, inputs and live counters. Every game action stays on
    // the game's own controls: the window only finds them here and clicks them for one deliberate player action.
    // Like the window itself these are function declarations, because the mission window starts before the later
    // parts run.

    /** Valid saved reply templates: up to 20 distinct names, each with a text of 1 to 500 characters. */
    function validSimTemplates(value) {
        return Array.isArray(value) && value.length <= 20
            && value.every(item => item !== null && typeof item === 'object' && !Array.isArray(item)
                && Object.keys(item).length === 2
                && typeof item.name === 'string' && item.name.trim() === item.name && item.name.length > 0 && item.name.length <= 60
                && typeof item.text === 'string' && item.text.trim() === item.text && item.text.length > 0 && item.text.length <= 500)
            && new Set(value.map(item => item.name)).size === value.length;
    }

    function simText(node) {
        return node?.textContent.replace(/\s+/gu, ' ').trim() ?? '';
    }

    /** The text of a node without the parts that only narrow screens show. */
    function simCleanText(node) {
        if (!node) return '';
        const copy = node.cloneNode(true);
        for (const hidden of copy.querySelectorAll('.visible-xs, script, style, .glyphicon')) hidden.remove();
        return simText(copy);
    }

    /**
     * The game's own one-key shortcuts on a mission page (its `checkCombinations`). They keep working while SimModus
     * hides the game's window, so SimModus names them instead of adding keys of its own that could clash.
     * @returns {Record<string, string>}
     */
    function simGameKeys() {
        simGameKeys.found ??= [...document.scripts].some(script => script.textContent?.includes('function checkCombinations'));
        return simGameKeys.found ? { dispatch: 'X', dispatchNext: 'S', share: 'W', dispatchShare: 'E', loadMore: 'N', previous: 'A', next: 'D' } : {};
    }
    /** @type {boolean | undefined} */
    simGameKeys.found = undefined;

    /** Seconds of a countdown the game writes as h:mm:ss, mm:ss or a plain number of seconds; undefined otherwise. */
    function simSeconds(text) {
        const value = String(text ?? '').trim();
        if (/^\d+$/u.test(value)) return Number(value);
        if (!/^\d{1,3}(?::\d{2}){1,2}$/u.test(value)) return undefined;
        return value.split(':').reduce((total, part) => total * 60 + Number(part), 0);
    }

    /**
     * The clock time a planned mission starts at: the game's own fact when it names a time, otherwise now plus the
     * start countdown, so the player reads "18:30" rather than the countdown twice.
     */
    function simStartClock(model) {
        const fact = model.facts.find(item => /start|begin|beginn/iu.test(item.label))?.value ?? '';
        if (fact && fact !== model.start && simSeconds(fact) === undefined) return fact;
        const seconds = simSeconds(model.start);
        if (seconds === undefined) return fact;
        return new Date(Date.now() + seconds * 1000).toLocaleTimeString(gameTextLanguage(), { hour: '2-digit', minute: '2-digit' });
    }

    /**
     * The standard maximum crew of a vehicle type, as "type:max" per edition. Read from the game's vehicle data
     * (custom_personal_max, the same for every vehicle of a type); a player's per-vehicle change is not on the page.
     */
    function simCrewMax(typeId) {
        simCrewMax.table ??= new Map(({
            'www.leitstellenspiel.de': '0:9,1:9,2:3,3:3,4:3,5:3,6:9,7:9,8:9,9:9,10:3,11:3,12:3,13:3,14:6,15:3,16:3,17:3,18:3,19:3,20:3,21:3,22:6,23:3,24:3,25:3,26:3,27:3,28:2,29:2,30:9,31:2,32:2,33:9,34:6,35:3,36:9,37:6,38:2,39:9,40:4,41:9,42:3,43:0,44:0,45:6,46:3,47:0,48:0,49:0,50:9,51:3,52:2,53:6,54:0,55:1,56:1,57:2,58:2,59:2,60:6,61:3,62:0,63:2,64:6,65:2,66:0,67:0,68:0,69:2,70:0,71:0,72:5,73:6,74:3,75:3,76:2,77:0,78:0,79:4,80:9,81:4,82:9,83:9,84:3,85:3,86:3,87:3,88:6,89:6,90:9,91:5,92:0,93:5,94:2,95:1,96:0,97:3,98:2,100:7,101:0,102:0,103:2,104:6,105:6,106:6,107:9,108:0,109:9,110:0,111:0,112:0,113:0,115:0,116:0,121:3,122:3,123:3,124:7,125:4,126:5,127:4,130:3,131:9,132:0,133:3,134:4,136:0,137:6,144:4,145:7,146:0,147:7,148:4,157:2,159:9,160:2,161:4,165:5,166:2,167:2,169:0,184:2',
            'www.missionchief.com': '0:6,2:3,3:3,4:4,5:3,6:3,7:3,8:4,9:6,10:2,12:6,13:6,14:5,15:2,16:6,17:4,18:6,19:2,20:6,21:5,22:0,24:7,25:6,26:4,29:2,30:5,31:3,33:6,34:12,35:5,39:2,41:3,47:2,50:3,55:2,59:3,61:3,62:2,64:3,65:0,79:2,87:4,90:4,92:0,93:0,97:0,107:2,116:0,126:2,129:0,130:0',
            'www.meldkamerspel.com': '0:2,1:9,2:3,3:1,4:3,5:3,6:9,7:7,9:5,10:9,11:4,12:9,14:7,15:5,16:2,17:7,18:3,19:1,20:4,21:9,22:2,23:4,24:2,25:2,26:3,27:0,28:3,29:0,30:2,31:3,32:0,33:6,34:3,35:1,36:0,37:4,38:1,39:4,40:8,41:3,42:3,44:2,45:0,46:1,47:2,48:2,49:9,50:9,51:0,52:1,56:1,57:1,58:2,59:2,60:2,61:0,62:7,63:1,64:8,65:4,66:6,67:0,68:3,69:0,70:0,71:0,72:0,73:4,74:0,75:2,76:1,77:6,78:4,79:6,80:3,81:2,82:1,84:4,85:3,86:9,87:1,88:2,89:0,90:7,91:0,92:9,94:2,98:2,99:2,100:6,101:8,102:2,103:3,104:2,105:2,108:2,109:2,113:2,114:2,115:2,116:2,117:2,118:0,120:4,121:0,122:4,123:0,124:1,125:3,126:3,127:0,129:3,130:3,131:3,132:3,133:7,134:0,135:6,136:0,137:6,138:0,139:7,141:0,142:7,143:6,144:2,145:1,146:2,147:2,148:2,149:0,150:2,151:8,153:6,154:0,155:6,156:0,158:6',
        }[editionHost] ?? '').split(',').filter(Boolean).map(pair => pair.split(':').map(Number)));
        return simCrewMax.table.get(Number(typeId));
    }
    /** @type {Map<number, number> | undefined} */
    simCrewMax.table = undefined;

    /** Names a game shortcut in a control's tooltip and for assistive technology. */
    function simKeyHint(node, key) {
        if (!key || !(node instanceof HTMLElement)) return;
        const label = node.title || node.textContent?.trim() || '';
        node.title = `${label.replace(/ \([A-Z]\)$/u, '')} (${key})`;
        node.setAttribute('aria-keyshortcuts', key);
    }

    function simVisible(node) {
        return Boolean(node?.isConnected) && node.style.display !== 'none' && !node.closest('[style*="display: none"], [style*="display:none"]');
    }

    /**
     * The mission type in the keys of the game's mission type list: "205", with its expansions "205/ab", or with an
     * overlay index "2-0".
     * @param {{ typeId: string, overlays: string, overlayIndex: string }} model
     */
    function simMissionTypeKey({ typeId, overlays, overlayIndex }) {
        if (!/^\d+$/u.test(typeId)) return '';
        if (/^[a-z]+$/u.test(overlays)) return `${typeId}/${overlays}`;
        return /^\d+$/u.test(overlayIndex) ? `${typeId}-${overlayIndex}` : typeId;
    }

    /**
     * The game's mission type list (/einsaetze.json), cut down to what the mission window shows and kept in the
     * browser for a day per game address. The window never waits for it: on the first visit of a day it is loaded
     * after the window is drawn, and `loaded` runs once it arrives.
     * @param {() => void} loaded
     * @returns {Record<string, SimMissionType> | null | undefined} undefined while it loads, null if it cannot load
     *
     * @typedef {{ name: string, credits: number | null, chances: Record<string, number>, patientsMin: number,
     *   patients: number, expansions: number[], followups: number[] }} SimMissionType
     */
    function simMissionTypes(loaded) {
        const key = 'lssw-mission-types';
        const day = 24 * 60 * 60 * 1000;
        // Kept on the function: this part runs before the parts after it, so it cannot use a variable of its own.
        const self = /** @type {typeof simMissionTypes & { state?: any }} */ (simMissionTypes);
        const state = self.state ??= { types: null, failed: false, read: false, loading: false, waiting: new Set() };
        if (!state.read) {
            state.read = true;
            try {
                const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
                if (saved?.version === 1 && saved.time > Date.now() - day && saved.types && typeof saved.types === 'object') state.types = saved.types;
                // Another window of the same game address loads the list right now.
                else if (saved?.loading > Date.now() - 60 * 1000) state.retry = true;
            } catch {}
        }
        if (state.types) return state.types;
        if (state.failed) return null;
        state.waiting.add(loaded);
        if (state.loading) return undefined;
        state.loading = true;
        const fetchList = () => fetch('/einsaetze.json', { mode: 'same-origin', redirect: 'error' })
            .then(response => (response.ok ? response.json() : null))
            .then(list => {
                if (!Array.isArray(list)) return;
                const ids = value => (Array.isArray(value) ? value.filter(Number.isSafeInteger) : []);
                const types = {};
                for (const item of list) {
                    if (typeof item?.id !== 'string') continue;
                    const more = item.additional ?? {};
                    const chances = {};
                    for (const [name, chance] of Object.entries(item.chances ?? {})) {
                        if (Number.isFinite(chance) && chance > 0 && chance < 100) chances[name] = chance;
                    }
                    types[item.id] = {
                        // The names are only needed for the links to other missions, which name their base types.
                        name: /^\d+$/u.test(item.id) && typeof item.name === 'string' ? item.name : '',
                        credits: Number.isFinite(item.average_credits) ? item.average_credits : null,
                        chances,
                        patientsMin: Number.isSafeInteger(more.possible_patient_min) ? more.possible_patient_min : 0,
                        patients: Number.isSafeInteger(more.possible_patient) ? more.possible_patient : 0,
                        expansions: ids(more.expansion_missions_ids),
                        followups: [...new Set([...ids(more.followup_missions_ids), ...ids(more.subsequent_missions_ids)])],
                    };
                }
                state.types = types;
                try {
                    localStorage.setItem(key, JSON.stringify({ version: 1, time: Date.now(), types }));
                } catch {}
            });
        // Start after the window is drawn, so reading the list never holds it up.
        // A load that ends without a list, or a page left while loading, takes its mark back, so the next window
        // does not wait for a load that no longer runs.
        const unmark = () => {
            try {
                if (JSON.parse(localStorage.getItem(key) ?? 'null')?.loading) localStorage.removeItem(key);
            } catch {}
        };
        setTimeout(() => {
            try {
                if (!state.retry) localStorage.setItem(key, JSON.stringify({ version: 1, loading: Date.now() }));
            } catch {}
            addEventListener('pagehide', unmark, { once: true });
            (state.retry ? new Promise(resolve => setTimeout(resolve, 3000)).then(() => {
                // The other window may have stored the list meanwhile.
                try {
                    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
                    if (saved?.version === 1 && saved.time > Date.now() - day && saved.types) {
                        state.types = saved.types;
                        return undefined;
                    }
                } catch {}
                return fetchList();
            }) : fetchList())
                .catch(() => {})
                .finally(() => {
                    removeEventListener('pagehide', unmark);
                    if (!state.types) unmark();
                    state.failed = !state.types;
                    for (const done of state.waiting) done();
                    state.waiting.clear();
                });
        }, 0);
        return undefined;
    }

    /**
     * The factor of a running credits event, as the game's top bar shows it ("x2"), or ''. A mission window in the
     * game's frame reads the bar of the page around it.
     */
    function simCreditFactor() {
        let event = null;
        for (const view of [window, window.top]) {
            try {
                event = view?.document.querySelector('.credit-modifier-event') ?? null;
            } catch {}
            if (event) break;
        }
        const text = simText(event);
        const factor = /[x×]\s*(\d+(?:[.,]\d+)?)/iu.exec(text)?.[1] ?? /(\d+(?:[.,]\d+)?)\s*[x×]/iu.exec(text)?.[1];
        return factor ? `×${factor}` : '';
    }

    /** Short vehicle names of the optional vehicles in the mission type list, per game edition. */
    function simChanceNames() {
        return {
            'www.leitstellenspiel.de': {
                battalion_chief_vehicles: 'ELW 1', civil_patrolcar: 'Zivilstreifenwagen', diver_units: 'GW-Taucher', firetrucks: 'LF',
                fwk: 'FwK', gwmess: 'GW-Mess', gwoil: 'GW-Öl', hazmat_dekon: 'Dekon-P', hazmat_vehicles: 'GW-Gefahrgut',
                heavy_rescue_vehicles: 'Rüstwagen', height_rescue_units: 'GW-Höhenrettung', helicopter: 'RTH', k9: 'DHuFüKW',
                mobile_air_vehicles: 'GW-A', mobile_command_vehicles: 'ELW 2', nef: 'NEF',
                oneof_police_patrol_or_motorcycle: 'FuStW oder Polizeimotorrad', patient_other_treatment: 'Tragehilfe',
                platform_trucks: 'Drehleiter', police_cars: 'FuStW', rettungstreppe: 'Rettungstreppe', thw_brmg_r: 'BRmG R',
                thw_lkw: 'THW-LKW', turboloescher: 'Turbolöscher', ulf: 'ULF', water_tankers: 'Schlauchwagen',
            },
            'www.meldkamerspel.com': {
                battalion_chief_vehicles: 'OvD-B', bike_police: 'Biketeam', boats: 'Bootaanhanger', coastal_helicopter: 'SAR-heli',
                diver_units: 'Waterongevallenvoertuig', elw3: 'Commandowagen', elw_airport: 'AFO/OSC', firetrucks: 'TS',
                gwmess: 'Verkenningseenheid', hazmat_vehicles: 'AGS', heavy_rescue_vehicles: 'Hulpverleningsvoertuig',
                mobile_air_vehicles: 'Adembeschermingsvoertuig', mobile_command_vehicles: 'HOVD', nef: 'MMT-arts', ovdp: 'OvD-P',
                platform_trucks: 'Hoogwerker', spokesman: 'Voorlichter', water_tankers: 'Slangenwagen',
            },
            'www.missionchief.com': {
                atv_carrier: 'Police ATV Trailer', battalion_chief_vehicles: 'Battalion Chief', fbi: 'FBI Unit', firetrucks: 'Firetruck',
                fwk: 'Fire Crane', hazmat_vehicles: 'HazMat', heavy_rescue_vehicles: 'Heavy Rescue', k9: 'K-9 Unit',
                mobile_air_vehicles: 'Mobile Air', mobile_command_vehicles: 'Mobile Command', platform_trucks: 'Platform Truck',
                police_cars: 'Police', water_tankers: 'Water Tanker',
            },
            'www.missionchief.co.uk': {
                battalion_chief_vehicles: 'Fire Officer', coastal_helicopter: 'Coastguard Helicopter', hazmat_vehicles: 'HazMat/CBRN',
                heavy_rescue_vehicles: 'Rescue Support Unit', k9: 'Dog Support Unit', kdow_orgl: 'Operational Team Leader',
                large_coastal_boat: 'ILB', mobile_air_vehicles: 'BA Support Unit', patient_critical_care: 'Critical Care',
                platform_trucks: 'Aerial Appliance', police_cars: 'Police', traffic_car: 'Traffic Car', water_tankers: 'Water Carrier',
            },
        }[editionHost] ?? {};
    }

    /**
     * Reads the lines of free text the game writes as text nodes and <br>s, as in the facts of planned or shared
     * missions. A countdown inside a line is read with it.
     * @param {ChildNode[]} nodes
     */
    function simTextLines(nodes) {
        const lines = [];
        let line = '';
        for (const node of nodes) {
            if (node.nodeName === 'BR') {
                if (line.trim()) lines.push(line.replace(/\s+/gu, ' ').trim());
                line = '';
            } else if (node.nodeType === Node.TEXT_NODE || (node instanceof HTMLElement && !node.matches('script, style, div, table, form, h1, h2, h3, h4, ul'))) {
                line += node.textContent;
            }
        }
        if (line.trim()) lines.push(line.replace(/\s+/gu, ' ').trim());
        return lines.map(text => {
            const match = /^([^:：]{1,60})[:：]\s*(.+)$/u.exec(text);
            return match ? { label: match[1].trim(), value: match[2].trim() } : { label: '', value: text };
        });
    }

    /** The vehicle type ids each requirement label can mean, with exact types where the game's pages name them. */
    function simVehicleTypes() {
        const { typesByLabel, normalize } = missionVehicleTypes();
        const exact = {
            'www.missionchief.com': [
                [['Patrol car', 'Patrol cars'], [10]],
                [['Police Supervisor / Sheriff', 'Police Supervisors / Sheriffs'], [47]],
            ],
        }[editionHost] ?? [];
        for (const [labels, types] of exact) {
            for (const label of labels) if (!typesByLabel.has(normalize(label))) typesByLabel.set(normalize(label), types);
        }
        return { typesByLabel, normalize };
    }

    /** Reads the whole mission window from the game's markup. */
    function readSimModel() {
        const byId = id => document.getElementById(id);
        const all = selector => [...document.querySelectorAll(selector)];
        const number = /^\/missions\/(\d+)/u.exec(location.pathname)?.[1] ?? '';
        const info = byId('mission_general_info');
        const heading = byId('missionH1');

        // Head: title, creation time, state, progress and remaining time.
        const created = (heading?.getAttribute('data-original-title') || heading?.getAttribute('title') || '').trim();
        const createdMatch = /^(.*?)[:：]\s*(.+)$/u.exec(created);
        const picture = info?.querySelector('img');
        const pictureState = /_(rot|gelb|gruen)\.(?:png|svg|gif)/u.exec(picture?.getAttribute('src') ?? '')?.[1];
        const bar = all('[id^="mission_bar_"]').find(node => !node.id.startsWith('mission_bar_holder'));
        // The game's bar draws the work still left; the window shows the progress made.
        const percent = bar ? missionProgressDone(bar) : undefined;
        const countdown = byId(`mission_countdown_${number}`) ?? all('[id^="mission_countdown_"]').find(node => !/start/u.test(node.id));
        const start = all('[id^="mission_countdown_start_in"]')[0];

        // Assigned vehicles: the tables of vehicles en route and at the mission.
        const readAssigned = (table, driving) => [...table?.tBodies[0]?.rows ?? []].filter(row => row.cells.length > 2).map(row => {
            const cells = [...row.cells];
            const status = row.querySelector('.building_list_fms');
            const link = cells[1]?.querySelector('a[href^="/vehicles/"]');
            const typeText = simText(cells[1]?.querySelector('small:not(.visible-xs)')).replace(/^\((.*)\)$/u, '$1');
            const stationCell = cells[2];
            const stationLink = stationCell?.querySelector('a[href^="/buildings/"]');
            const owner = row.querySelector('td.hidden-xs a[href^="/profile/"]') ?? row.querySelector('a[href^="/profile/"]');
            const recall = row.querySelector('a[href*="backalarm"]');
            const countCell = driving ? cells[4] : cells[3];
            return {
                key: row.id || link?.getAttribute('href') || simText(cells[1]),
                row,
                driving,
                fms: /building_list_fms_(\d+)/u.exec(status?.className ?? '')?.[1] ?? simText(status),
                fmsClass: status?.className ?? '',
                name: simText(link) || simCleanText(cells[1]),
                link,
                type: typeText,
                typeId: link?.getAttribute('vehicle_type_id') ?? '',
                station: simCleanText(stationCell),
                stationTitle: stationCell?.querySelector('[title]')?.getAttribute('title') ?? '',
                stationLink,
                eta: driving ? simText(cells[3]) : '',
                crew: /^\d+$/u.test(simText(countCell)) ? simText(countCell) : '',
                owner: simText(owner),
                ownerLink: owner,
                own: Boolean(recall),
                recall,
            };
        });
        const assigned = [...readAssigned(byId('mission_vehicle_driving'), true), ...readAssigned(byId('mission_vehicle_at_mission'), false)];

        // Free vehicles: the dispatch form's table and its category tabs.
        const vehicleTabs = all('#vehicle_list_step #tabs a, #vehicle_list_step .nav-tabs a').map(link => ({
            key: link.getAttribute('tabload') ?? (link.getAttribute('href') ?? '').replace(/^#/u, ''),
            label: simText(link),
            link,
        })).filter(tab => tab.key && tab.label);
        const tabKeys = vehicleTabs.map(tab => tab.key).filter(key => key !== 'all' && key !== 'occupied');
        const vehicles = all('#mission-form input.vehicle_checkbox').filter(box => box instanceof HTMLInputElement).map(box => {
            const row = box.closest('tr');
            const cells = [...row?.cells ?? []];
            const label = row?.querySelector('.mission_vehicle_label');
            const stationLink = row?.querySelector('td.hidden-xs a[href^="/buildings/"], a.mission_building_label');
            const timeCell = cells.find(cell => /alarm_distance/u.test(cell.className)) ?? cells[3];
            return {
                key: box.value || box.id,
                box,
                row,
                checked: box.checked,
                disabled: box.disabled,
                name: simText(label) || row?.getAttribute('vehicle_caption') || box.getAttribute('aria-label') || box.value,
                type: row?.getAttribute('vehicle_type') ?? '',
                typeId: Number(box.getAttribute('vehicle_type_id')),
                station: row?.getAttribute('building') || simText(stationLink),
                stationId: (box.getAttribute('building_id') ?? '').split('_')[0] || /\/buildings\/(\d+)/u.exec(stationLink?.getAttribute('href') ?? '')?.[1] || '',
                distance: Number.parseFloat(row?.getAttribute('data-distance') ?? box.getAttribute('data-distance') ?? ''),
                time: simText(timeCell),
                fms: box.getAttribute('fms') ?? /building_list_fms_(\d+)/u.exec(row?.querySelector('.building_list_fms')?.className ?? '')?.[1] ?? '',
                fmsClass: row?.querySelector('.building_list_fms')?.className ?? '',
                tabs: tabKeys.filter(key => row?.getAttribute(key) === '1'),
            };
        });

        // Dispatch rules (AAO): the player's categories, colours, hotkeys and availability.
        const aaoGroup = byId('mission-aao-group');
        const aaoCategories = all('#aao-tabs a, #mission-aao-group .nav-tabs a').map(link => ({
            id: (link.getAttribute('href') ?? '').replace(/^#/u, ''),
            label: simText(link),
        })).filter(category => category.id);
        const aao = [...aaoGroup?.querySelectorAll('a.aao_btn, .aao_btn, a.aao') ?? []]
            .filter((node, index, list) => node instanceof HTMLElement && list.indexOf(node) === index).map((node, index) => {
            const button = /** @type {HTMLElement} */ (node);
            const id = button.getAttribute('aao_id') ?? button.id.replace(/^aao_/u, '');
            // The game marks availability in a label with the AAO's id, inside or next to the button.
            const available = (id ? byId(`available_aao_${id}`) : null) ?? button.querySelector('.label-success, .label-danger, .label-warning') ??
                button.querySelector('.label-default');
            const pane = button.closest('.tab-pane, [id^="aao_category_"]');
            return {
                key: button.id || id || `aao-${index}`,
                button,
                name: button.getAttribute('title') || simText(button),
                accesskey: button.getAttribute('accesskey') ?? '',
                background: button.style.backgroundColor,
                color: button.style.color,
                available: !available || available.classList.contains('label-default') ? 'unknown' : available.classList.contains('label-success') ? 'ok'
                    : available.classList.contains('label-danger') ? 'no' : 'part',
                category: pane?.id ?? '',
                // The game renders the labels grey (label-default) and greys the buttons out while it works out which
                // rules the free vehicles can serve. Its first pass ends shortly after the window opens.
                pending: button.classList.contains('aao_btn-disabled') || Boolean(available?.classList.contains('label-default')),
            };
        });

        // Requirements: the game's notice of what is still missing, by kind.
        const missing = byId('missing_text');
        const missingShown = Boolean(missing && missing.style.display !== 'none' && simText(missing));
        const needs = [];
        if (missingShown) {
            const blocks = [...missing.querySelectorAll('[data-requirement-type]')];
            for (const block of blocks.length ? blocks : [missing]) {
                for (const entry of parseNativeNeeds(block)) {
                    if (entry) needs.push({ kind: block.getAttribute('data-requirement-type') ?? 'vehicles', label: entry.label, amount: entry.amount, countText: entry.countText });
                }
            }
        }

        // Care for affected people and responders.
        const careNode = byId('tooltip-affected_people')?.closest('.alert');
        const careText = simText(careNode);
        const careNumbers = [...careText.matchAll(/\d+(?:[.,]\d{3})*/gu)].map(match => readCount(match[0]));
        // "148 Betroffene und 202 Einsatzkräfte müssen versorgt werden. Benötigtes Personal: 22 Betreuungshelfer und
        // 4 Verpflegungshelfer. Benötigte …ausstattung: 2" – each sentence with a colon names needs.
        // Live, each sentence is a line of its own without a full stop; older pages join them with full stops.
        const careLines = [...careNode?.querySelectorAll('div') ?? []].filter(line => !line.querySelector('div')).map(simText).filter(Boolean);
        const careNeeds = (careLines.length ? careLines : careText.split(/\.(?!\d)\s*/u)).flatMap(sentence => {
            const match = /^(.+?)[:：]\s*(.+)$/u.exec(sentence.trim().replace(/\.$/u, ''));
            if (!match) return [];
            // "und" splits items only before a number: "Betreuungs- und Verpflegungsausstattung" stays whole.
            return match[2].split(/\s*,\s*|\s+(?:und|en|and)\s+(?=\d)/u).map(part => {
                const item = /^(\d+(?:[.,]\d{3})*)\s*(.*)$/u.exec(part.trim());
                const label = item?.[2] || match[1].trim().replace(/^(?:benötigte?s?|benodigde?|required|needed)\s+/iu, '');
                return item ? { label, amount: readCount(item[1]) } : undefined;
            }).filter(Boolean);
        });

        // Patients.
        const patientNodes = all('.mission_patient');
        const patients = patientNodes.map((card, index) => {
            const progress = card.querySelector('.progress-bar');
            const needAlert = card.querySelector('.alert-danger, .alert-warning');
            const nameCopy = card.cloneNode(true);
            // Live, the name is the card's own text; the details are pairs of labels in a small block.
            for (const remove of nameCopy.querySelectorAll('.progress, .alert, script, style, .label, small:has(.label)')) remove.remove();
            const pairs = [...card.querySelectorAll('.label-left')].map(left => `${simText(left)} ${simText(left.nextElementSibling)}`.trim());
            const details = pairs.length ? pairs.join(' · ') : simText(card.querySelector('.patient_detail, .small, table'));
            const needText = simText(needAlert).replace(/^[^:：]*[:：]\s*/u, '');
            return {
                key: progress?.id || String(index),
                name: simText(nameCopy) || `#${index + 1}`,
                // Like the mission bar, the patient's bar draws the treatment still left.
                percent: 100 - Math.max(0, Math.min(100, Number.parseFloat(progress?.style.width ?? '') || 0)),
                running: Boolean(card.querySelector('.progress-striped-inner-active')),
                tone: progress?.classList.contains('progress-bar-success') ? 'g' : progress?.classList.contains('progress-bar-warning') ? 'y' : 'r',
                needs: needText ? needText.split(/\s*,\s*/u).filter(Boolean) : [],
                details,
            };
        });
        const patientMissing = byId('patient_missing_requirements');

        // People on scene and the water supply.
        const people = all('#amount_of_people .amount_of_people_label').map(label => {
            const badge = label.querySelector('.label');
            const copy = label.cloneNode(true);
            copy.querySelector('.label')?.remove();
            return { label: simText(copy), value: simText(badge), tone: badge?.classList.contains('label-danger') ? 'miss' : badge?.classList.contains('label-success') ? 'ok' : '' };
        });
        // Water, foam and pumping: the game's bars of what is on scene and en route.
        // Each bar names its part in its class (at_mission, driving, selected, missing) and carries the amounts.
        const supplies = all('[id^="mission_water_holder_"], [id^="mission_foam_holder_"], [id^="mission_pump_holder_"]').map(holder => {
            const bars = [...holder.querySelectorAll('.progress-bar')].map(node => {
                const part = /_at_mission_/u.test(node.className) ? 'at' : /_driving_/u.test(node.className) ? 'driving'
                    : /_selected_/u.test(node.className) ? 'selected' : /_missing_/u.test(node.className) ? 'missing' : 'at';
                const amount = node.getAttribute('data-water-has');
                return {
                    part,
                    width: node.style.display === 'none' ? 0 : Math.max(0, Math.min(100, Number.parseFloat(node.style.width) || 0)),
                    amount: amount !== null && part !== 'missing' ? readCount(amount) : readCount(/[\d.,]+\s*$/u.exec(simText(node))?.[0] ?? ''),
                    need: readCount(node.getAttribute('data-need_water') ?? ''),
                };
            });
            const sum = part => bars.filter(bar => bar.part === part).reduce((total, bar) => total + (Number.isFinite(bar.amount) ? bar.amount : 0), 0);
            const need = bars.map(bar => bar.need).find(Number.isFinite);
            const have = sum('at') + sum('driving');
            const missingBar = bars.find(bar => bar.part === 'missing');
            return {
                key: holder.id,
                kind: /water/u.test(holder.id) ? 'water' : /foam/u.test(holder.id) ? 'foam' : 'pump',
                text: simText(holder),
                have,
                need: Number.isFinite(need) ? need : undefined,
                // Live, the missing bar carries 0 in its data; its text and the need tell the amount.
                missing: Number.isFinite(need) ? Math.max(0, need - have) : missingBar && Number.isFinite(missingBar.amount) ? missingBar.amount : 0,
                bars: bars.filter(bar => bar.part !== 'missing' && bar.width > 0),
            };
        });

        // Facts the game writes as lines before the dispatch rules (planned and shared missions).
        const left = byId('col_left');
        const leftNodes = [...left?.childNodes ?? []];
        const aaoIndex = aaoGroup?.parentElement === left ? leftNodes.indexOf(aaoGroup) : -1;
        const facts = simTextLines(aaoIndex >= 0 ? leftNodes.slice(0, aaoIndex) : leftNodes.filter(node => node.nodeType === Node.TEXT_NODE || node.nodeName === 'BR' || node.nodeName === 'SPAN'));

        // Replies.
        const replies = all('#mission_replies > li').map((item, index) => {
            const author = item.querySelector('a[href^="/profile/"]');
            const time = item.querySelector('.mission_reply_time, time, small, .text-muted');
            const copy = item.cloneNode(true);
            for (const remove of copy.querySelectorAll('a[href^="/profile/"], .mission_reply_time, time, small, .text-muted, .lssw-sim-reply-to, script')) remove.remove();
            // Live, the time leads the line in brackets: "[05:17] Name: text".
            const stamp = /^\s*\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*/u.exec(simText(copy));
            return {
                key: item.id || item.getAttribute('data-message-time') || String(index),
                author: simText(author).replace(/[:：]$/u, ''),
                authorLink: author?.getAttribute('href') ?? '',
                time: simText(time) || stamp?.[1] || '',
                text: simText(copy).replace(/^\s*\[\d{1,2}:\d{2}(?::\d{2})?\]\s*/u, '').replace(/^[:：]\s*/u, ''),
                alliance: /alliance|verband/iu.test(item.className),
            };
        });
        const replyForm = byId('new_mission_reply');

        // The game's own controls.
        const shareButton = byId('mission_alliance_share_btn') ?? document.querySelector('a[href$="/alliance"].btn');
        /** @type {(node: Element | null | undefined) => HTMLElement | null} */
        const control = node => (node instanceof HTMLElement ? node : null);
        const controls = {
            previous: control(byId('mission_previous_mission_btn')),
            next: control(byId('mission_next_mission_btn')),
            share: control(shareButton),
            shareNext: control(document.querySelector('.alert_next_alliance')),
            finish: control(byId('mission_finish_now_btn')),
            help: control(document.querySelector('#mission_help') ?? [...document.querySelectorAll('a[href^="/einsaetze/"]')].find(link => !link.closest('.visible-xs')) ?? document.querySelector('a[href^="/einsaetze/"]')),
            alarm: control(byId('alert_btn')),
            alarmNext: control(document.querySelector('#alert_next_btn, .alert_next')),
            loadMore: control(document.querySelector('.missing_vehicles_load')),
            reload: control(all('[id^="mission_reload_request_"]').find(simVisible)?.querySelector('a')),
            siren: control(byId('sonderrechte_switch')),
            sirenInput: /** @type {HTMLInputElement | null} */ (byId('sonderrechte')),
            // The game repeats its distance buttons for small screens; the first group is the one it shows.
            distance: /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[id="group_max_distance"]')[0]?.querySelectorAll('a') ?? []]),
            aircraftDistance: /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[id="group_aircraft_max_distance"]')[0]?.querySelectorAll('a') ?? []]),
            vehicleModes: [...document.querySelectorAll('#mission-form [name^="vehicle_mode"]')],
            recallAll: /** @type {HTMLElement[]} */ (all('a[href*="backalarm"]').filter(link => !link.closest('tr'))),
            replyField: byId('mission_reply_content'),
            replyAlliance: /** @type {HTMLInputElement | null} */ (replyForm?.querySelector('input[type="checkbox"]') ?? null),
            replySubmit: control(replyForm?.querySelector('[type="submit"]') ?? null),
        };

        // The vehicles and the game's missing list decide. The picture comes last: on alliance missions it stays red
        // while only other players' vehicles are there.
        // Before its start, a planned mission is "planned" even with vehicles on the way, as in the mockup.
        const state = start && ((simSeconds(simText(start)) ?? 0) > 0 || (!assigned.length && !simText(countdown))) ? 'b'
            : assigned.length ? (missingShown ? 'y' : 'g')
                : pictureState === 'gelb' ? 'y' : pictureState === 'gruen' ? 'g' : 'r';
        return {
            number,
            title: simCleanText(heading) || info?.getAttribute('data-mission-title') || '',
            address: info?.getAttribute('data-address') ?? '',
            typeId: info?.getAttribute('data-mission-type') ?? '',
            overlays: info?.getAttribute('data-additive-overlays') ?? '',
            overlayIndex: info?.getAttribute('data-overlay-index') ?? '',
            generatingBuilding: info?.getAttribute('data-generating-building-id') ?? '',
            picture: picture?.getAttribute('src') ?? '',
            createdLabel: createdMatch?.[1] ?? '',
            created: createdMatch?.[2] ?? created,
            creator: heading?.closest('#mission_general_info')?.querySelector('a[href^="/profile/"]') ?? null,
            involved: Boolean(heading?.querySelector('.glyphicon-user')),
            shared: Boolean(replyForm),
            state,
            planned: Boolean(start),
            start: simText(start),
            percent,
            countdown: simText(countdown),
            facts,
            needs,
            missingShown,
            care: { shown: Boolean(careNode), text: careText, numbers: careNumbers, needs: careNeeds },
            patients,
            patientSummary: simText(byId('patient_button_text')),
            patientMissing: patientMissing && simVisible(patientMissing) ? simText(patientMissing) : '',
            people,
            supplies,
            assigned,
            vehicles,
            vehicleTabs,
            aao,
            aaoPending: aao.some(rule => rule.pending),
            aaoCategories,
            replies,
            controls,
        };
    }

    /**
     * Plans the vehicles for the open vehicle requirements: vehicles the player already picked count first, then the
     * nearest free vehicles in the game's order. Picks nothing; returns what fits.
     * @param {ReturnType<typeof readSimModel>} model
     * @param {{ label: string, amount: number }[]} [wanted] other needs than the mission's, such as its patients'
     */
    function planSimVehicles(model, wanted) {
        const { typesByLabel, normalize } = simVehicleTypes();
        const entries = (wanted ?? model.needs.filter(need => need.kind === 'vehicles')).map(need => {
            const types = typesByLabel.get(normalize(need.label));
            if (types || !wanted) return { ...need, types };
            // A patient's need names a vehicle type ("NEF"); take the free vehicles of that exact type.
            const byName = [...new Set(model.vehicles.filter(vehicle => normalize(vehicle.type) === normalize(need.label)).map(vehicle => vehicle.typeId))];
            return { ...need, types: byName.length ? byName : undefined };
        });
        const counted = new Set();
        const picks = [];
        const open = [];
        // Requirements with fewer vehicle types first, so a flexible one does not take a vehicle a strict one needs.
        for (const entry of entries.filter(entry => entry.types).sort((a, b) => a.types.length - b.types.length)) {
            const fits = vehicle => !counted.has(vehicle) && !vehicle.disabled && entry.types.includes(vehicle.typeId);
            let left = entry.amount;
            for (const vehicle of model.vehicles) {
                if (left <= 0) break;
                if (vehicle.checked && fits(vehicle)) {
                    counted.add(vehicle);
                    left--;
                }
            }
            const afterSelection = left;
            for (const vehicle of model.vehicles) {
                if (left <= 0) break;
                if (vehicle.checked || !fits(vehicle)) continue;
                counted.add(vehicle);
                picks.push({ vehicle, label: entry.label });
                left--;
            }
            open.push({ label: entry.label, afterSelection, afterPicks: left, unknown: false });
        }
        const unknown = entries.filter(entry => !entry.types).map(entry => ({ label: entry.label, afterSelection: entry.amount, afterPicks: entry.amount, unknown: true }));
        return { picks, open: [...open, ...unknown], types: entries };
    }

    /**
     * Fills the variables of a reply template from the mission.
     * @param {string} text
     * @param {ReturnType<typeof readSimModel>} model
     */
    function fillSimTemplate(text, model) {
        const own = model.assigned.filter(vehicle => vehicle.own && vehicle.driving);
        // The game's "[Verband]" or "[Alliance]" prefix says nothing in a reply to the alliance.
        const title = model.title.replace(/^\s*\[[^\]]+\]\s*/u, '');
        const values = {
            einsatz: title,
            mission: title,
            ort: model.address,
            address: model.address,
            fortschritt: model.percent === undefined ? '' : `${model.percent} %`,
            progress: model.percent === undefined ? '' : `${model.percent} %`,
            fehlt: model.needs.map(need => `${need.countText} ${need.label}`).join(', '),
            missing: model.needs.map(need => `${need.countText} ${need.label}`).join(', '),
            restzeit: model.countdown,
            remaining: model.countdown,
            ankunft: own.map(vehicle => vehicle.eta).filter(Boolean).sort().at(-1) ?? '',
            arrival: own.map(vehicle => vehicle.eta).filter(Boolean).sort().at(-1) ?? '',
            patienten: String(model.patients.length),
            patients: String(model.patients.length),
            meine_fahrzeuge: own.map(vehicle => vehicle.name).join(', '),
            my_vehicles: own.map(vehicle => vehicle.name).join(', '),
        };
        // Dutch names of the same variables.
        Object.assign(values, { inzet: values.einsatz, locatie: values.ort, voortgang: values.fortschritt, ontbreekt: values.fehlt,
            resterend: values.restzeit, aankomst: values.ankunft, mijn_voertuigen: values.meine_fahrzeuge });
        return text.replace(/\{([a-z_]+)\}/gu, (match, name) => (Object.hasOwn(values, name) ? values[name] : match));
    }
