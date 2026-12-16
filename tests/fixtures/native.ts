// Native behavior simulation. This file never contacts a game service.
if (document.getElementById('vehicle_details')) {
    // Like the game: a tab click or a distance click fetches the pane again and replaces its contents.
    const distances = [1, 5, 10, 20, 50];
    let distance = 10;
    function render(pane: Element) {
        pane.innerHTML = `
            <div class="btn-group btn-group-xs" role="group" id="group_max_distance" style="margin-bottom: 10px;">
                <h4>Maximum distance from vehicle:</h4>
                ${distances.map(value => `<a distance="${value}" class="btn-distance-filter btn ${value === distance ? 'btn-success' : 'btn-default'}" href="#distance-${value}">${value} km</a>`).join(' ')}
            </div>
            <table class="table"><thead><tr><th scope="col">Mission</th><th scope="col">Distance</th><th scope="col"></th></tr></thead>
            <tbody><tr><td><a href="#mission">Training fire</a></td><td>${distance / 2} km</td>
            <td><form><input type="submit" value="Dispatch" class="btn btn-success" data-native-action></form></td></tr></tbody></table>`;
    }
    const container = document.getElementById('iframe-inside-container')!;
    container.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return;
        const filter = event.target.closest('.btn-distance-filter');
        const tab = event.target.closest<HTMLAnchorElement>('#nav_container a');
        if (event.target.closest('form')) event.preventDefault();
        if (!filter && !tab) return;
        event.preventDefault();
        if (filter) distance = Number(filter.getAttribute('distance'));
        if (tab) {
            for (const item of container.querySelectorAll('#nav_container li')) item.classList.toggle('active', item.contains(tab));
            for (const link of container.querySelectorAll('#nav_container a')) link.setAttribute('aria-expanded', String(link === tab));
            for (const pane of container.querySelectorAll('.tab-pane')) pane.classList.toggle('active', pane.id === tab.dataset.targetTab);
        }
        render(container.querySelector('.tab-pane.active')!);
    });
    render(container.querySelector('.tab-pane.active')!);
}
document.getElementById('form_settings')?.addEventListener('submit', event => {
    window.__nativeActions = (window.__nativeActions ?? 0) + 1;
    event.preventDefault();
});

(async () => {
    await window.__gmReady;
    const query = new URLSearchParams(location.search);
    const language = query.get('lang') ?? 'en';
    document.documentElement.lang = language;
    const theme = query.get('theme') ?? 'light';
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    function applyTheme() {
        document.body.classList.toggle('dark', theme === 'dark' || theme === 'auto' && scheme.matches);
        document.body.classList.toggle('bright', theme === 'light' || theme === 'auto' && !scheme.matches);
    }
    applyTheme();
    scheme.addEventListener('change', applyTheme);
    window.__nativeActions = 0;
    document.querySelector('main')!.addEventListener('click', event => {
        if ((event.target as Element).closest('[data-native-action]')) window.__nativeActions++;
    });
    const filterToggle = document.querySelector('.filters-display-control');
    if (filterToggle) {
        filterToggle.textContent = '';
        filterToggle.addEventListener('click', () => {
            document.querySelector('#mission-filters-block .mission-filters')!.classList.toggle('hidden');
        });
    }
    const missions = document.querySelector('#missions_outer > .panel');
    if (missions && query.has('allianceActions')) {
        missions.id = 'missions';
        const group = document.createElement('div');
        group.className = 'alliance_true btn-group alliance_events_buttons';
        for (const [action, path, text] of [
            ['mission', '/missionAllianceNew', 'Verbands-Großeinsatz erstellen'],
            ['event', '/missionAllianceEventNew', 'Verbands-Event starten'],
        ]) {
            const button = document.createElement('a');
            button.id = `btn-alliance-new-${action}`;
            button.className = 'btn btn-default btn-xs building_ajax';
            button.href = path;
            button.textContent = text;
            button.dataset.nativeAction = '';
            group.append(button);
        }
        const original = document.createElement('div');
        original.className = 'fixture-alliance-actions-origin';
        original.append(group);
        missions.querySelector('#missions-panel-body')!.append(original);
        window.__allianceActionsGroup = group;
        missions.addEventListener('click', event => {
            if ((event.target as Element).closest('a.building_ajax')) event.preventDefault();
        });
    }
    // Synthetic radio messages in the game's shape: status, locate icon, vehicle link, optional mission link, text.
    const radioBody = document.getElementById('radio_panel_body');
    if (radioBody && query.has('radioMessages')) {
        const message = (status: number, title: string, vehicle: string, mission: boolean) => `<li class="radio_message">`
            + `<span title="${title}" class="building_list_fms building_list_fms_${status}">${status}</span>`
            + `<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" class="vehicle_search">`
            + `<a href="/vehicles/1" class="btn btn-xs btn-default btn-wrap lightbox-open" style="margin-right: 5px">${vehicle}</a>`
            + (mission ? `<a href="/missions/1" class="btn btn-xs btn-default btn-wrap lightbox-open mission-radio-button" style="margin-right: 5px">To mission</a>` : '')
            + ` ${title} </li>`;
        radioBody.innerHTML = '<div id="radio_no_message" class="alert alert-info" style="display: none;">No radio messages.</div>'
            + `<ul id="radio_messages_important">${message(5, 'Request to speak', 'Ambulance 1', true)}`
            + '<li class="radio_message radio_message_alliance" style="display:none"><span class="building_list_fms building_list_fms_5">5</span></li></ul>'
            + `<ul id="radio_messages">${message(3, 'En route', 'Engine 20/1', true)}`
            + `${message(3, 'En route', 'Synthetic county tanker 3000 with a long name', true)}`
            + `${message(4, 'On scene', 'Boat 7/1', true)}${message(1, 'Available via radio', 'Ladder 23-12', false)}</ul>`;
        document.getElementById('radio_panel_heading')!.insertAdjacentHTML('beforeend',
            '<a href="#" class="btn_alliance_radio btn btn-danger" id="alliance_radio_off">Alliance radio: off</a>');
    }
    // Synthetic stations in the game's shape: caption with marker and name, Details button, vehicle list.
    const buildingList = document.getElementById('building_list');
    if (buildingList && query.has('stations')) {
        const vehicle = (id: number, status: number, name: string) => `<li id="vehicle_list_${id}" class="building_list_vehicle_element">`
            + `<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" class="vehicle_search">`
            + `<span class="building_list_fms building_list_fms_${status}">${status}</span>`
            + `<a id="vehicle_button_${id}" href="/vehicles/${id}" class="label label-default vehicle_building_list_button lightbox-open">${name}</a></li>`;
        const station = (id: number, name: string, vehicles: string[]) => `<li id="building_list_${id}" class="building_list building_list_li buildings_searchable">`
            + `<div id="building_list_caption_${id}" class="building_list_caption flex flex-row"><div class="flex flex-row">`
            + `<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" class="building_marker_image">`
            + `<a href="#" class="map_position_mover">${name}</a></div>`
            + `<a id="building_button_${id}" href="/buildings/${id}" class="btn btn-xs pull-right btn-default lightbox-open">Details</a></div>`
            + `<ul id="vehicle_building_${id}" class="building_list_vehicles">${vehicles.join('')}</ul></li>`;
        buildingList.innerHTML = station(11, 'Synthetic station one', [vehicle(101, 2, 'Engine 1'), vehicle(102, 3, 'Ladder with a rather long synthetic name'), vehicle(103, 6, 'Tanker')])
            + station(12, 'Synthetic station two', [vehicle(201, 1, 'Ambulance 1'), vehicle(202, 2, 'Ambulance 2')]);
    }
    // Synthetic chat rows; `addChat(kind)` appends one later, as the game does: '' (plain), 'chatToSelf' or 'chatWhisper'.
    const chatPanelBody = document.getElementById('chat_panel_body');
    if (chatPanelBody && query.has('chatMessages')) {
        chatPanelBody.insertAdjacentHTML('beforeend', '<ul id="mission_chat_messages"><li id="chat_message_1"><span class="mission_chat_message_username">[10:00] '
            + '<a href="/profile/1" class="lightbox-open chat-username">Player A:</a></span><span class="chat-message-text">Synthetic hello</span></li></ul>');
        let next = 2;
        window.addChat = kind => document.getElementById('mission_chat_messages')!.insertAdjacentHTML('afterbegin',
            `<li id="chat_message_${next++}" class="${kind}"><span class="mission_chat_message_username">[10:0${next % 10}] `
            + '<a href="/profile/2" class="lightbox-open chat-username">Player B:</a></span><span class="chat-message-text">Synthetic text</span></li>');
    }
    window.__mapResizes = 0;
    window.map = { getContainer: () => document.getElementById('map'), invalidateSize: () => window.__mapResizes++ };
    const left = document.getElementById('col_left');
    const kind = query.get('kind');
    if (left && (kind === 'own' || kind === 'alliance')) {
        if (query.has('nativeLightbox')) document.getElementById('iframe-inside-container')!.style.width = '1193px';
        const words = language === 'de' ? {
            own: 'Übung im Gerätehaus', alliance: 'Verbandsübung am Trainingsplatz',
            rules: 'Alarm- und Ausrückeordnung', aao: 'Übungsalarm',
            selected: 'Ausgewählte Fahrzeuge', vehicle: 'Fahrzeug', select: 'Auswahl',
            engine: 'Übungs-Löschfahrzeug', dispatch: 'Alarmieren', close: 'Schließen',
            reply: 'Antwort schreiben', chat: 'Im Verbandschat posten', send: 'Senden', message: 'Bereit zur Übung.',
        } : {
            own: 'Station training exercise', alliance: 'Alliance training exercise',
            rules: 'Alarm and response regulations', aao: 'Training response',
            selected: 'Selected vehicles', vehicle: 'Vehicle', select: 'Select',
            engine: 'Training engine', dispatch: 'Dispatch', close: 'Close',
            reply: 'Write a reply', chat: 'Post in alliance chat', send: 'Send', message: 'Ready for the exercise.',
        };
        document.body.classList.add('fixture-active-mission');
        document.title = words[kind];
        document.getElementById('missionH1')!.textContent = words[kind];

        const controls = (document.getElementById('fixture-active-mission') as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
        const [rulesTab, response] = controls.querySelectorAll('button');
        rulesTab.textContent = words.rules;
        response.textContent = words.aao;
        const selection = controls.querySelector('.fixture-selection')!;
        selection.querySelector('span')!.textContent = words.selected;
        const counter = selection.querySelector('output')!;
        left.append(controls.querySelector('#mission-aao-group')!);
        if (query.has('aaoGrid')) {
            // The game's dispatch-rule grid: six columns of small buttons with an availability mark. Names are synthetic.
            const columns: [string, boolean, string?, string?, string?][][] = [
                [['AB', true], ['Ambulance', true], ['Command unit', false], ['Hazmat', true]],
                [['Water rescue', false], ['Signalling', true], ['Helicopter', false], ['Engine', true]],
                [['Ambulance', true, '#fae914'], ['Ladder', false], ['Rescue', true]],
                [['Boat', true], ['Coastguard', false, '#d0000e', '#fff']],
                [['Pump', true], ['Foam', false], ['Police unit', true, '#0e3b6e', '#fff']],
                [['Tow truck', true], ['Specialist', false, '', '', 'k']],
            ];
            const grid = document.createElement('div');
            grid.id = 'mission_aao_no_category';
            grid.className = 'row';
            for (const entries of columns) {
                const column = document.createElement('div');
                column.className = 'aao-tab active col-sm-2 col-xs-4';
                for (const [name, available, background, color, accesskey] of entries) {
                    const button = document.createElement('a');
                    button.href = '#';
                    button.className = 'btn btn-xs btn-default aao aao_searchable aao_btn';
                    button.dataset.nativeAction = '';
                    // The live game writes an empty accesskey on rules without a shortcut.
                    button.setAttribute('accesskey', accesskey ?? '');
                    if (background) button.style.cssText = `background-color: ${background}; color: ${color ?? '#000'};`;
                    // With aaoPending the game has not worked out availability yet: grey labels, as the page arrives.
                    const label = query.has('aaoPending') ? 'label-default' : available ? 'label-success' : 'label-danger';
                    button.dataset.fixtureAvailable = String(available);
                    button.innerHTML = `<span class="label ${label}"><span class="glyphicon ${available ? 'glyphicon-ok' : 'glyphicon-remove'}"></span></span>`;
                    button.append(` ${name}`);
                    button.addEventListener('click', event => event.preventDefault());
                    column.append(button, ' ');
                }
                grid.append(column);
            }
            document.getElementById('mission-aao-group')!.append(grid);
        }

        const form = document.getElementById('mission-form')!;
        if (kind === 'alliance' || query.has('shared') || query.get('firstResponder') === 'shared') {
            const replies = (document.getElementById('fixture-alliance-replies') as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
            replies.querySelector('#h2_write_feedback')!.textContent = words.reply;
            replies.querySelector('label.checkbox')!.append(words.chat);
            replies.querySelector('button')!.textContent = words.send;
            replies.querySelector('.fixture-reply-text')!.textContent = words.message;
            // Sending stays a native action; the fixture never leaves the page.
            replies.querySelector('form')!.addEventListener('submit', event => event.preventDefault());
            form.before(replies);
        }
        const table = document.getElementById('vehicle_show_table_all') as HTMLTableElement;
        const heading = table.tHead!.rows[0];
        heading.cells[0].textContent = words.vehicle;
        const selectHeading = document.createElement('th');
        selectHeading.scope = 'col';
        selectHeading.textContent = words.select;
        heading.prepend(selectHeading);
        const vehicles = table.tBodies[0];
        vehicles.replaceChildren();
        for (let index = 1; index <= 16; index++) {
            const name = `${words.engine} ${index}`;
            const row = vehicles.insertRow();
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = 'vehicle_ids[]';
            checkbox.value = String(index);
            checkbox.setAttribute('aria-label', name);
            row.insertCell().append(checkbox);
            const nameCell = row.insertCell();
            if (query.has('longVehicles')) {
                const label = document.createElement('label');
                label.className = 'mission_vehicle_label text-nowrap';
                label.textContent = `${name} ${'ÜberörtlicheEinsatzreserve'.repeat(7)}`;
                nameCell.setAttribute('vehicle_type_id', '1');
                nameCell.append(label);
                const station = row.insertCell();
                station.className = 'text-nowrap';
                const stationName = document.createElement('a');
                stationName.href = '/buildings/1';
                stationName.textContent = `Ausbildungsstandort Nord ${'Feuerwehrübungszentrum'.repeat(4)}`;
                station.append(stationName);
                row.insertCell().textContent = '12 km';
            } else {
                nameCell.textContent = name;
            }
        }
        if (query.has('longVehicles')) {
            for (const text of ['Wache', 'Entfernung']) {
                const cell = document.createElement('th');
                cell.scope = 'col';
                cell.textContent = text;
                heading.append(cell);
            }
        }
        form.addEventListener('change', () => {
            counter.value = String(form.querySelectorAll('input:checked').length);
        });
        response.addEventListener('click', () => {
            const firstVehicle = form.querySelector('input[type="checkbox"]')!;
            (firstVehicle as HTMLInputElement).checked = true;
            firstVehicle.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const alarmBar = document.getElementById('container_navbar_alarm')!;
        const dispatch = form.querySelector('button')!;
        dispatch.setAttribute('form', form.id);
        dispatch.textContent = words.dispatch;
        if (query.has('next')) {
            dispatch.addEventListener('click', () => {
                query.delete('next');
                query.set('kind', 'alliance');
                location.assign(`/missions/2?${query}`);
            });
        }
        document.getElementById('lightbox_close_inside')!.textContent = words.close;
        alarmBar.prepend(selection, dispatch);
    }
    if (left && (!kind || query.has('scheduled'))) {
        const words = {
            de: ['Beginn in', 'Dauer', 'Verdienst', 'Benötigte Fahrzeuge'],
            nl: ['Begint', 'Duur', 'Verdiensten', 'Benodigde voertuigen'],
            en: ['Starts in', 'Duration', 'Reward', 'Required vehicles'],
        }[language] ?? ['Starts in', 'Duration', 'Reward', 'Required vehicles'];
        const countdown = document.createElement('span');
        countdown.id = 'mission_countdown_start_in_sample';
        countdown.textContent = '120';
        window.__nativeCountdown = countdown;
        left.append(`${words[0]}: `, countdown, document.createElement('br'));
        const needs = query.has('parity') ? [
            { de: 'Löschfahrzeuge', nl: 'Tankautospuiten', en: location.hostname.endsWith('.co.uk') ? 'Fire engines' : 'Firetrucks' }[language] + ': 2',
            { de: 'Personal: 4', nl: 'Personeel: 4', en: 'Personnel: 4' }[language],
            { de: 'Wasser: 1.000 L.', nl: 'Water: 1.000 L.', en: 'Water: 1,000 L.' }[language],
        ] : query.has('vehicleNeeds') ? ['Benötigte Löschfahrzeuge: 2', 'Benötigte RTW: 1', 'Benötigte ELW 1: 1,000',
            'Benötigte Sonderfahrzeuge: 2'] : [`${words[3]}: 2`];
        const duration = language === 'nl' ? 'een uur' : '30 minutes';
        for (const text of [`${words[1]}: ${duration}`, `${words[2]}: 1,000 credits`, ...needs]) {
            left.append(text!, document.createElement('br'));
        }
        const button = document.createElement('button');
        button.textContent = 'Native dispatch rules';
        button.className = 'btn btn-default';
        button.dataset.nativeAction = '';
        const rules = document.createElement('div');
        rules.id = 'mission-aao-group';
        rules.append(button);
        left.append(rules);
        // Deliberately look up the live node on each tick, as a native countdown can do.
        window.__countdownTimer = setInterval(() => {
            const node = document.getElementById(countdown.id)!;
            node.textContent = String(Number(node.textContent) - 1);
        }, 250);
    }
    if (left && query.has('vehicleNeeds')) {
        const fixture = (document.getElementById('fixture-vehicle-needs') as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
        if (!kind || query.has('scheduled')) fixture.querySelector('#missing_text')!.remove();
        // The full unit tables replace the template's one-line stand-ins: the game has each id once.
        if (query.has('unitTables')) for (const table of fixture.querySelectorAll('table')) table.remove();
        if (!query.has('scheduled') && kind && language === 'en') {
            fixture.querySelector('[data-requirement-type="vehicles"]')!.innerHTML = '<b>Required vehicles</b> 2 Fire Engines.';
            fixture.querySelector('[data-requirement-type="personnel"]')!.innerHTML = '<b>Required personnel</b> 4 firefighters.';
        }
        if (kind && !query.has('scheduled') && query.has('parity')) {
            const notice = fixture.querySelector('#missing_text')!;
            const vehicle = { de: 'Löschfahrzeuge', nl: 'Tankautospuiten', en: location.hostname.endsWith('.co.uk') ? 'Fire engines' : 'Firetrucks' }[language];
            notice.querySelector('[data-requirement-type="vehicles"]')!.innerHTML = `<b>Vehicles:</b> 2 ${vehicle}`;
            notice.querySelector('[data-requirement-type="personnel"]')!.innerHTML = '<b>Personnel:</b> 4 responders';
            notice.insertAdjacentHTML('beforeend', '<div data-requirement-type="other"><b>Other resources:</b> 1000 L. Water</div>');
        }
        // In the game's mission frame the needs notice sits between the header and the columns.
        const notice = fixture.querySelector('#missing_text');
        if (notice && query.has('gameFrame')) left.parentElement!.before(notice);
        left.prepend(fixture);
        const table = document.querySelector('#mission-form table[id^="vehicle_show_table_"] tbody')!;
        if (!kind) table.innerHTML = '<tr><td>Auswahl</td></tr>';
        const types = [3, 34, 3, 2, 28, 1];
        for (const [index, type] of types.entries()) {
            const row = (table as HTMLTableElement).rows[index] ?? (table as HTMLTableElement).insertRow();
            const cell = row.cells[0] ?? row.insertCell();
            const input = cell.querySelector('input') ?? document.createElement('input');
            input.type = 'checkbox';
            input.className = 'vehicle_checkbox';
            input.value = String(index + 1);
            input.setAttribute('vehicle_type_id', String(type));
            input.setAttribute('aria-label', `Testfahrzeug ${index + 1}`);
            cell.replaceChildren(input);
        }
    }
    // The game's vehicle step: category tabs (any number, player-chosen names) and the five-column vehicle table.
    if (left && query.has('unitTables')) {
        // The game's tables of vehicles en route and at the mission, as in a live capture with synthetic names: a
        // sortable header, a status cell, the vehicle with its type, the station (cut at 20 characters by the game),
        // a ticking arrival countdown, the crew size and the owner. Names and owners are synthetic.
        const header = (cells: string[][]) => '<thead><tr class="tablesorter-headerRow" role="row">' + cells.map(([text, extra = '']) =>
            `<th class="tablesorter-header tablesorter-headerUnSorted${extra}" scope="col"><div class="tablesorter-header-inner">${text}</div></th>`).join('') + '</tr></thead>';
        const crew = '<img src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 18 18%22%3E%3Ccircle cx=%229%22 cy=%226%22 r=%224%22/%3E%3C/svg%3E" title="Personal" style="height: 18px;width:18px;">';
        const driving: [string, string, string, string, number, string][] = [['Florian Sampletown 80-18-03', 'MTW', 'Volunteer fire station Exampleville', '00:07:55', 1, 'Coordinator72'],
            ['Florian Sampletown 01-27W-01 HLP', 'TLF 3000 W', 'Mobile wildfire unit Sampletown', '00:19:01', 3, 'Dispatcher-Exampleville'],
            ['Rescue 12-191', 'RTW', 'Fire station Sampletown Centre', '01:02:03', 2, 'A']];
        const atMission: [string, string, string, number, string, number][] = [['Patrol 41.08', 'FuStW', 'Police team Sampletown South', 2, 'Coordinator72', 4],
            ['Engine 12-131', 'LF 20', 'Fire station Sampletown Centre', 9, 'Dispatcher-Exampleville-North', 5]];
        const station = (name: string) => `<span class="short-name sn-20">${name.length > 20 ? `${name.slice(0, 17)}...` : name}</span>`;
        // Large missions have dozens of vehicles at the scene; the names stay synthetic.
        if (query.has('manyVehicles')) {
            for (let index = 0; index < 30; index++) atMission.push([`Unit ${100 + index}`, 'LF 10', 'Fire station Sampletown Centre', 6, 'Coordinator72', 4]);
        }
        left.insertAdjacentHTML('beforeend', '<h4 id="h2_vehicle_driving">Vehicles en route</h4>'
            + '<table id="mission_vehicle_driving" class="table table-striped tablesorter tablesorter-default" role="grid">'
            + header([['', ' sorter-false'], ['Vehicle'], ['Station', ' hidden-xs'], ['ETA'], [crew], ['Owner', ' hidden-xs'], ['', ' sorter-false']])
            + '<tbody>' + driving.map(([name, type, home, eta, people, owner], index) => `<tr id="vehicle_row_${index + 1}">`
                + '<td><span class="building_list_fms building_list_fms_3">3</span></td>'
                + `<td><a href="/vehicles/${index + 1}" vehicle_type_id="1">${name}</a> <small class="vehicle_caption">(${type})</small></td>`
                + `<td class="hidden-xs">${station(home)}</td>`
                + `<td sortvalue="${index * 100}" id="vehicle_drive_${index + 1}">${eta}</td>`
                + `<td sortvalue="${people}">${people}</td>`
                + `<td class="hidden-xs"><a href="/profile/${index + 1}">${owner}</a></td><td class="hidden-xs"></td></tr>`).join('') + '</tbody></table>'
            + '<h4>Vehicles at the mission</h4>'
            + '<table id="mission_vehicle_at_mission" class="table table-striped tablesorter tablesorter-default" role="grid">'
            + header([['', ' sorter-false'], ['Vehicle'], ['Station', ' hidden-xs'], [crew], ['Owner', ' hidden-xs'], ['', ' sorter-false']])
            + '<tbody>' + atMission.map(([name, type, home, people, owner, status], index) => `<tr id="vehicle_row_${index + 11}">`
                + `<td><span class="building_list_fms building_list_fms_${status}">${status}</span></td>`
                + `<td><a href="/vehicles/${index + 11}" vehicle_type_id="1">${name}</a> <small>(${type})</small></td>`
                + `<td class="hidden-xs">${station(home)}</td><td>${people}</td>`
                + `<td class="hidden-xs"><a href="/profile/${index + 11}">${owner}</a></td><td><div class="btn-group"></div></td></tr>`).join('') + '</tbody></table>');
        // The game counts each arrival down once a second by replacing the cell's text.
        window.__unitTimer = setInterval(() => {
            for (const cell of document.querySelectorAll('#mission_vehicle_driving td[id^="vehicle_drive_"]')) {
                const seconds = Math.max(0, cell.textContent.split(':').reduce((total, part) => total * 60 + Number(part), 0) - 1);
                cell.textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
            }
        }, 1000);
    }
    // Patients, the care notice, a request to speak and the special-rights switch, in the shape of live captures
    // (issue #131). Names are synthetic.
    if (left && query.has('patients')) {
        const need = { de: 'Wir benötigen', nl: 'Wij hebben nodig', en: 'We need' }[language] ?? 'We need';
        // As live: the name is the card's own text, the details are pairs of labels in a small block.
        const card = (id: number, name: string, width: number, missing?: string) => `<div class="col-sm-4 col-xs-6 mission_patient"> ${name} `
            + `<div class="progress patient_progress"><div id="mission_patients_${id}" class="progress-bar progress-bar-danger" style="width: ${width}%"></div></div>`
            + '<small><span class="label label-default label-left">Transport:</span> <span class="label label-warning label-right">Ja</span></small>'
            + (missing ? `<div class="alert alert-danger">${need}: ${missing}</div>` : '') + '</div>';
        left.insertAdjacentHTML('afterbegin', '<div id="patient_button_form"><span id="patient_button_text"><strong>3</strong></span>'
            + ' <input type="button" id="toggle_button" class="btn btn-default btn-xs" value="Toggle"></div>'
            + '<div id="patient_missing_requirements" class="alert alert-danger" style="display: none;"></div>'
            + `<div id="patient_full_view">${card(1, 'Sample A.', 60, 'NEF')}${card(2, 'Sample B.', 100)}${card(3, 'Sample C.', 30, 'RTW')}`
            // "patients=40" adds synthetic casualties for a mass-casualty incident.
            + Array.from({ length: Math.max(0, ...query.getAll('patients').map(Number)) - 3 }, (_, index) => card(index + 4, `Sample ${index + 4}.`,
                (index * 37) % 100, ['NEF', 'RTW', '', 'RTH'][index % 4])).join('') + '</div>'
            + '<div class="clearfix"></div>');
        const care = { de: 'Betroffene müssen versorgt werden', nl: 'Getroffenen moeten verzorgd worden', en: 'Affected people need care' }[language];
        const [staff, helpers, and, cooks] = { de: ['Benötigtes Personal', 'Betreuungshelfer', 'und', 'Verpflegungshelfer'],
            nl: ['Benodigd personeel', 'Verzorgers', 'en', 'Koks'] }[language] ?? ['Required personnel', 'Care helpers', 'and', 'Cooks'];
        document.querySelector('.mission_header_info')!.insertAdjacentHTML('afterend', '<div class="flex-row flex-nowrap justify-between align-items-center">'
            + `<div class="alert alert-danger"><div class="col-md-11"><div>12 ${care}.</div><div>${staff}: 3 ${helpers} ${and} 1 ${cooks}</div></div>`
            + '<div class="col-md-1"><div id="tooltip-affected_people"></div></div></div></div>');
    }
    // The head's creation time sits in the title's tooltip; the state picture names its state in the file name.
    if (left && query.has('missionMeta')) {
        const title = document.getElementById('missionH1')!;
        title.setAttribute('data-original-title', { de: 'Einsatz eingegangen: 06. Dezember, 20:59 Uhr', nl: 'Inzet begonnen: 07 dec 19:29' }[language] ?? 'Created at: 07 Dec 13:24');
        (document.querySelector('#mission_general_info img') as HTMLImageElement).src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=#mission_gelb.png';
    }
    // The mission's type and expansions, as the game writes them on the mission, and its help link.
    if (left && query.has('missionType')) {
        const info = document.getElementById('mission_general_info')!;
        info.dataset.missionType = query.get('missionType')!;
        info.dataset.additiveOverlays = query.get('overlays') ?? '';
        const help = document.createElement('a');
        help.id = 'mission_help';
        help.className = 'btn btn-default btn-xs';
        help.href = `/einsaetze/${query.get('missionType')}${query.get('overlays') ? `?additive_overlays=${query.get('overlays')}` : ''}`;
        help.textContent = '?';
        info.append(help);
    }
    // A running credits event in the game's top bar.
    if (query.has('creditEvent')) {
        const event = document.createElement('p');
        event.className = 'credit-modifier-event navbar-text timer-event';
        event.textContent = 'Credits x2';
        document.body.prepend(event);
    }
    // Content another script adds to the window, outside the game's columns.
    if (left && query.has('extraContent')) {
        document.getElementById('iframe-inside-container')!.insertAdjacentHTML('beforeend', '<div class="fixture-extra">Extra script panel</div>'
            + '<div class="alert alert-danger fixture-speak">Ein Fahrzeug hat einen Sprechwunsch!</div>');
    }
    // The water bar as live: each part a bar of its own with the amounts in data attributes. Numbers are synthetic.
    if (left && query.has('supplies')) {
        const bar = (part: string, has: number, width: number, text: string, extra = '') => `<div data-water-has="${has}" data-water-modifier="0" data-need_water="12000" `
            + `class="mission_water_bar_${part}_1 progress-bar progress-bar-mission-window-water" style="width: ${width}%;${extra}" role="progressbar">${text}</div>`;
        left.insertAdjacentHTML('afterbegin', '<div id="mission_water_holder_1" role="button" title="Wasser benötigt">'
            + '<div class="progress mission_water_progress_1" aria-hidden="true">'
            + bar('at_mission', 6000, 50, 'Einsatzstelle: 6.000') + bar('driving', 3600, 30, 'Anfahrt: 3.600')
            + bar('selected', 0, 0, 'Ausgewählt: 0', ' display: none;') + bar('missing', 2400, 20, 'Fehlen: 2.400') + '</div></div>');
    }
    if (left && query.has('speak')) {
        document.querySelector('#mission_vehicle_at_mission tbody .building_list_fms')?.classList.replace('building_list_fms_4', 'building_list_fms_5');
    }
    if (left && query.has('specialRights')) {
        const label = { nl: 'Prio 1', en: 'Priority' }[language] ?? 'Priority';
        // As live: the switch is the link itself, the field beside it.
        document.getElementById('mission-form')?.insertAdjacentHTML('afterbegin', `<a class="btn btn-success btn-xs" href="#" id="sonderrechte_switch" data-native-action><img alt="" id="sonderreche_icon"> <span id="sonderrechte_text">${label}</span></a>`
            + '<input type="hidden" id="sonderrechte" name="sonderrechte" value="1">');
        document.getElementById('sonderrechte_switch')?.addEventListener('click', event => event.preventDefault());
    }
    if (left && query.has('vehicleTable')) {
        const step = document.getElementById('vehicle_list_step')!;
        const categories = ['All', 'Fire engines', 'Other fire', 'Ambulance', 'Police', 'Water rescue', 'Technical aid',
            'Signalling', 'Recovery', 'Military police', 'Industrial fire fighting & hazardous materials', 'Railway incidents',
            'Follow-up', 'Ourverylongcategorynamewithoutanyspacesforspecialunitsandreserves'];
        const tabs = categories.map((name: string, index: number) => `<li role="presentation"${index ? '' : ' class="active"'}>`
            + `<a href="#category_${index}" role="tab" data-toggle="tab" aria-controls="category_${index}">${name}</a></li>`).join('');
        step.insertAdjacentHTML('afterbegin', `<ul class="nav nav-tabs" role="tablist" id="tabs">${tabs}</ul>`);
        // Each tab controls a pane; the vehicle table sits in the first one, as in the game.
        const panes = document.createElement('div');
        panes.className = 'tab-content';
        panes.innerHTML = categories.map((name: string, index: number) => `<div role="tabpanel" class="tab-pane${index ? '' : ' active'}" id="category_${index}"></div>`).join('');
        step.querySelector('#tabs')!.after(panes);
        panes.firstElementChild!.append(document.getElementById('vehicle_show_table_all')!);
        step.querySelector('#tabs')!.addEventListener('click', event => {
            const link = (event.target as Element).closest('a[role="tab"]');
            if (!link) return;
            event.preventDefault();
            for (const item of link.closest('ul')!.children) item.classList.toggle('active', item.contains(link));
            window.__categorySwitches = (window.__categorySwitches ?? 0) + 1;
        });
        // As in the game, only station names over 30 characters get the one-line shortening (short-name sn-30).
        // Far vehicles show hours.
        const vehicles = [['Engine 12-131', 'Fire station Sampletown Centre'], ['Patrol 41.08', 'Police team Sampletown South'],
            ['Heavy rescue tanker 4x4 from the northern district', 'Fire station Exampleville North'],
            ['Ambulance 17-104', 'Volunteer fire station Exampleville North industrial park'],
            ['Patrol 41.27', 'Police team Sampletown South'], ['Rescue 12-191', 'Fire station Sampletown Centre'],
            ['Officer 12-901', 'Fire station Exampleville North'], ['Patrol 41.16', 'Police team Sampletown South']];
        if (query.has('manyVehicles')) {
            for (let index = 0; index < 40; index++) vehicles.push([`Reserve unit ${200 + index}`, 'Fire station Exampleville North']);
        }
        const time = (index: number) => (index >= 8 ? `0${index % 10} minutes 30 seconds` : index === 7 ? '01 hours 04 minutes 12 seconds' : `0${index} minutes ${10 + index * 5} seconds`);
        const station = (name: string, index: number) => `<a class="mission_building_label${name.length > 30 ? ' short-name sn-30' : ''}" href="/buildings/${index + 1}">${name}</a>`;
        const rows = vehicles.map(([vehicle, name], index) => `<tr><td class="text-center"><input type="checkbox" class="vehicle_checkbox" value="${index + 1}" id="vehicle_checkbox_${index + 1}" name="vehicle_ids[]"></td>`
            + `<td><label for="vehicle_checkbox_${index + 1}"><span class="building_list_fms building_list_fms_2">2</span></label></td>`
            + `<td><label for="vehicle_checkbox_${index + 1}" class="mission_vehicle_label">${vehicle}</label>`
            + `<label for="vehicle_checkbox_${index + 1}" style="display: block; width: 100%"><small class="visible-xs">`
            + `${station(name, index)}</small></label></td>`
            + `<td class="alarm_distance_${index}_1">${time(index)}</td>`
            + `<td class="hidden-xs">${station(name, index)}</td></tr>`).join('');
        document.getElementById('vehicle_show_table_all')!.innerHTML = '<thead><tr><th style="width: 20px" aria-label="Select"><span class="fixture-column-name">Select</span></th>'
            + '<th style="width: 20px" aria-label="Status"><span class="fixture-column-name">Status</span></th><th>Vehicle</th><th>Travel time</th><th class="hidden-xs">Station</th></tr>'
            + '<tr><th colspan="5"><input type="text" class="mission_vehicle_search_input" aria-label="Search vehicles"></th></tr></thead>'
            + `<tbody>${rows}</tbody>`;
    }
    if (left && query.has('firstResponder')) {
        const scenario = query.get('firstResponder');
        const bar = document.getElementById('container_navbar_alarm')!;
        const form = document.getElementById('mission-form')!;
        const actions = (document.getElementById('fixture-first-responder') as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
        if (scenario === 'shared' || scenario === 'unavailable') {
            for (const action of actions.querySelectorAll('.alert_next_alliance, #mission_alliance_share_btn')) action.remove();
        }
        // The game can show the share link without the combined dispatch-and-share control.
        if (scenario === 'linkOnly') for (const action of actions.querySelectorAll('.alert_next_alliance')) action.remove();
        if (query.has('noNext')) actions.querySelector('#mission_next_mission_btn')!.remove();
        if (scenario === 'involved') {
            const icon = document.createElement('span');
            icon.className = 'glyphicon glyphicon-user';
            icon.setAttribute('aria-hidden', 'true');
            document.getElementById('missionH1')!.prepend(icon);
        }
        const alarm = bar.querySelector('button[form="mission-form"]')!;
        alarm.id = 'alert_btn';
        (alarm as HTMLElement).dataset.frAction = 'alarm';
        bar.append(actions);

        const boxes = [...form.querySelectorAll('input.vehicle_checkbox')];
        boxes.forEach((box, index) => box.setAttribute('vehicle_type_id', index === 0 ? '8' : index === 4 ? '1' : '0'));
        (boxes[1] as HTMLInputElement).disabled = true;
        boxes[2].closest('tr')!.style.display = 'none';
        (boxes[3] as HTMLInputElement).checked = true;
        form.dispatchEvent(new Event('change'));
        window.__firstResponderActions = [];
        form.addEventListener('click', event => {
            if ((event.target as Element).matches('input.vehicle_checkbox')) window.__firstResponderActions.push(`select:${(event.target as HTMLInputElement).value}`);
        });
        bar.addEventListener('click', event => {
            const action = (event.target as Element).closest<HTMLElement>('[data-fr-action]');
            if (!action) return;
            event.preventDefault();
            window.__firstResponderActions.push(action.dataset.frAction!);
        });
    }
    if (left && query.has('liveBar')) {
        // As live in the German game (2026-12-15): the bar's own controls sit in Bootstrap wrappers, and the submit
        // button with its "dispatch and continue" twin sits in a button group at the top of the vehicle form.
        const bar = document.getElementById('container_navbar_alarm')!;
        for (const node of bar.querySelectorAll('#mission_alarm_btn, button[form="mission-form"]')) node.remove();
        bar.insertAdjacentHTML('afterbegin', '<div class="container-fluid"><div class="navbar-header flex-row flex-nowrap align-items-center">'
            + '<div class="flex-row flex-nowrap"><a id="mission_alarm_btn" class="btn btn-success hidden-xs navbar-btn btn-sm vehicle_amount_selected_title" href="#dispatch" data-native-action>Dispatch <span class="badge vehicle_amount_selected">0</span></a>'
            + '<a class="btn btn-success navbar-btn hidden-xs btn-sm alert_next" href="#next" data-native-action><span class="glyphicon glyphicon-arrow-right"></span></a></div>'
            + '<div class="btn-group"><a id="mission_previous_mission_btn" class="btn btn-sm btn-default navbar-btn" href="/missions/0">Previous</a>'
            + '<a id="mission_next_mission_btn" class="btn btn-sm btn-success navbar-btn" href="/missions/2">Next</a></div>'
            + '<div class="flex-row flex-nowrap"></div><div id="navbar-alarm-spacer" class="flex-grow-1 hidden-xs"></div></div></div>');
        const form = document.getElementById('mission-form')!;
        form.insertAdjacentHTML('afterbegin', '<div class="pull-right"><div class="btn-group" id="dispatch_buttons">'
            + '<input type="submit" id="alert_btn" class="btn btn-success" value="Dispatch" data-native-action>'
            + '<a id="alert_next_btn" class="btn btn-success alert_next" href="#next" data-native-action><span class="glyphicon glyphicon-arrow-right"></span></a></div></div>');
        form.addEventListener('submit', event => event.preventDefault());
    }
    if (left && query.has('aaoCategories')) {
        // Rules sorted into the player's own categories: one tab per category above a grid of columns.
        const group = document.getElementById('mission-aao-group')!;
        const names = ['Engine', 'Ladder', 'Ambulance', 'Patrol', 'Command unit', 'Rescue', 'Hazmat', 'Boat', 'Pump', 'Foam', 'Tow truck', 'Helicopter'];
        const columns = [0, 1, 2, 3, 4, 5].map(index => `<div class="col-sm-2 col-xs-4">${names.slice(index * 2, index * 2 + 2)
            .map(name => `<a href="#" class="btn btn-xs btn-default aao aao_searchable aao_btn" data-native-action><span class="label label-success"><span class="glyphicon glyphicon-ok"></span></span> ${name}</a><br>`).join('')}</div>`).join('');
        group.insertAdjacentHTML('beforeend', '<div><ul class="nav nav-tabs" id="aao-tabs"><li class="active"><a href="#aao_category_1">Units</a></li><li><a href="#aao_category_2">Extra</a></li></ul>'
            + `<div class="tab-content"><div id="aao_category_1" class="aao-tab tab-pane fade active in"><div class="row">${columns}</div></div>`
            + '<div id="aao_category_2" class="aao-tab tab-pane fade"><div class="row"></div></div></div></div><br><div id="aao_without_category" class="aao-tab active pull-right"></div><div class="clearfix"></div>');
        for (const link of group.querySelectorAll('a')) link.addEventListener('click', event => event.preventDefault());
    }
    if (left && query.has('distance')) {
        // The game's maximum distance choices: links that reload the mission, at the foot of the left column, with
        // copies for extra small screens in the right column.
        const group = (id: string, heading: string, values: number[], active: number, xs: boolean) => `<div class="btn-group btn-group-xs ${xs ? 'visible-xs clearfix' : 'hidden-xs'}" role="group" id="${id}">`
            + `<h4>${heading}</h4>` + values.map(value => `<a class="btn ${value === active ? 'btn-success' : 'btn-default'}" href="/missions/1?${id === 'group_max_distance' ? 'distance_max' : 'distance_max_aircraft'}=${value}">${value} km</a>`).join(' ') + '</div>';
        const groups = (xs: boolean) => group('group_max_distance', 'Maximale Entfernung von den Fahrzeugen:', [1, 5, 10, 20, 50, 100, 200], 100, xs)
            + (xs ? '' : '<br>') + group('group_aircraft_max_distance', 'Maximale Entfernung von den Luftfahrzeugen:', [50, 100, 200, 500], 100, xs);
        left.insertAdjacentHTML('beforeend', groups(false));
        document.getElementById('col_right')!.insertAdjacentHTML('beforeend', groups(true));
        if (!document.querySelector('#mission-form > .pull-right')) {
            document.getElementById('mission-form')!.insertAdjacentHTML('afterbegin', '<div class="pull-right"><div class="btn-group" id="dispatch_buttons"></div></div><h4 id="h2_free_vehicles">Freie Fahrzeuge</h4><div class="clearfix"></div>');
        }
    }
    if (left && query.has('gameFrame')) {
        // As in the game's mission frame: no page margin, and the container is the scroller, sized by the game to
        // the frame's height while the dispatch bar sits fixed at its foot.
        document.body.style.padding = '0';
        const container = document.getElementById('iframe-inside-container')!;
        const size = () => { container.style.height = `${innerHeight - 32}px`; };
        container.style.overflowY = 'auto';
        container.style.paddingBlockEnd = '0';
        container.style.paddingInline = '15px';
        size();
        addEventListener('resize', size);
    }
    if (left && query.has('sticky')) {
        const header = document.querySelector('.mission_header_info')!;
        const spacer = document.createElement('div');
        spacer.id = 'fixture-ecw-sticky_header-heightdiv';
        header.after(spacer);
        header.classList.add(query.get('sticky') === 'fixed' ? 'fixture-fixed' : 'fixture-sticky');
        window.__stickyResizes = 0;
        header.addEventListener('resize', () => {
            window.__stickyResizes++;
            spacer.style.height = `${header.getBoundingClientRect().height}px`;
        });
    }
    if (query.get('loader') === 'extension') {
        // A real userscript manager injects the layout. The game renders this markup on the server,
        // so the marker tells the test build when the simulated native page is complete.
        document.documentElement.dataset.fixtureReady = 'true';
        return;
    }
    // Building type filters, like the game: a click toggles between shown (success) and hidden (danger), and a
    // double click shows only that type. Handlers sit on each link, so a replaced group needs them again.
    window.__bindBuildingFilters = () => {
        const filters = [...document.querySelectorAll('.building_selection')];
        const show = (filter: Element, shown: boolean) => {
            filter.classList.toggle('btn-success', shown);
            filter.classList.toggle('btn-danger', !shown);
        };
        for (const filter of filters) {
            filter.addEventListener('click', event => {
                event.preventDefault();
                window.__buildingFilterClicks = (window.__buildingFilterClicks ?? 0) + 1;
                show(filter, !filter.classList.contains('btn-success'));
            });
            filter.addEventListener('dblclick', event => {
                event.preventDefault();
                for (const other of filters) show(other, other === filter);
            });
        }
    };
    window.__bindBuildingFilters();
    // The alliance chat, like the game: a heading with history and sound menu, then the message field and the log.
    // Each name has two mouse-only icons: one adds "@name " to the field, the other starts a whisper "/w name ".
    const chatBody = document.getElementById('chat_panel_body');
    if (chatBody && query.has('chat')) {
        document.getElementById('chat_panel_heading')!.insertAdjacentHTML('afterbegin', `
            <div class="btn-group pull-right">
                <a class="lightbox-open btn-xs btn-default btn" href="#chat-history"><span class="glyphicon glyphicon-book"></span> History</a>
                <button type="button" class="btn btn-default dropdown-toggle btn-xs" aria-haspopup="true" aria-expanded="false">
                    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='15'/%3E" style="width:15px;height:15px;">
                </button>
            </div>`);
        const message = (id: number, time: string, name: string, text: string) => `
            <li id="chat_message_${id}"><span class="mission_chat_message_username" title="5 December ${time}">[${time}] <img username="${name}" class="alliance_chat_copy_username" src="${icon('#4788c7')}"><a username="${name}" class="alliance_chat_private_username"> <img class="alliance_chat_private_username" src="${icon('#4788c7')}"></a> <a href="#profile-${id}" class="lightbox-open chat-username ">${name}:</a></span> <span class="chat-message-text">${text}</span></li>`;
        const icon = (color: string) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect x='2' y='2' width='12' height='12' fill='none' stroke='${encodeURIComponent(color)}' stroke-width='2'/%3E%3C/svg%3E`;
        chatBody.innerHTML = `
            <div id="alliance_chat">
                <div id="alliance_chat_header_info" class="alert alert-info">Welcome to the alliance chat.</div>
                <form id="new_alliance_chat" action="#chat" data-native-action>
                    <div class="input-group"><label class="input-group-addon" for="alliance_chat_message">Message</label><input class="form-control" type="text" id="alliance_chat_message"></div>
                </form>
                <ul id="mission_chat_messages">${message(2, '10:05', 'Dispatcher Two', 'Station 4 needs a second ambulance.')}${message(1, '09:58', 'Dispatcher One', 'Good morning everyone, the weekend event starts at noon.')}</ul>
            </div>`;
        const field = document.getElementById('alliance_chat_message')!;
        chatBody.addEventListener('click', event => {
            const mention = (event.target as Element).closest('.alliance_chat_copy_username');
            const whisper = (event.target as Element).closest('a.alliance_chat_private_username');
            if (mention) (field as HTMLInputElement).value += `@${mention.getAttribute('username')} `;
            else if (whisper) (field as HTMLInputElement).value = `/w ${whisper.getAttribute('username')} `;
            else return;
            field.focus();
        });
    }
    if (window.__fixtureStartsInstaller) return;
    const source = document.createElement('script');
    source.src = '/layout.js';
    source.onload = () => {
        if (window.__testInstaller) {
            const installer = document.createElement('script');
            installer.src = '/installer.js';
            document.head.append(installer);
        } else {
            window.lssRedesignStart('fixture');
        }
    };
    document.head.append(source);
})();
