// Native behavior simulation. This file never contacts a game service.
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
    document.querySelector('main').addEventListener('click', event => {
        if (event.target.closest('[data-native-action]')) window.__nativeActions++;
    });
    const filterToggle = document.querySelector('.filters-display-control');
    if (filterToggle) {
        filterToggle.textContent = '';
        filterToggle.addEventListener('click', () => {
            document.querySelector('#mission-filters-block .mission-filters').classList.toggle('hidden');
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
        missions.querySelector('#missions-panel-body').append(original);
        window.__allianceActionsGroup = group;
        missions.addEventListener('click', event => {
            if (event.target.closest('a.building_ajax')) event.preventDefault();
        });
    }
    window.__mapResizes = 0;
    window.map = { getContainer: () => document.getElementById('map'), invalidateSize: () => window.__mapResizes++ };
    const left = document.getElementById('col_left');
    const kind = query.get('kind');
    if (left && (kind === 'own' || kind === 'alliance')) {
        if (query.has('nativeLightbox')) document.getElementById('iframe-inside-container').style.width = '1193px';
        const words = language === 'de' ? {
            own: 'Übung im Gerätehaus', alliance: 'Verbandsübung am Trainingsplatz',
            progress: 'Einsatzfortschritt', rules: 'Alarm- und Ausrückeordnung', aao: 'Übungsalarm',
            selected: 'Ausgewählte Fahrzeuge', vehicle: 'Fahrzeug', select: 'Auswahl',
            engine: 'Übungs-Löschfahrzeug', dispatch: 'Alarmieren', close: 'Schließen',
            reply: 'Nachricht zum Einsatz', send: 'Senden', message: 'Übungsleitung: Bereit zur Übung.',
        } : {
            own: 'Station training exercise', alliance: 'Alliance training exercise',
            progress: 'Mission progress', rules: 'Alarm and response regulations', aao: 'Training response',
            selected: 'Selected vehicles', vehicle: 'Vehicle', select: 'Select',
            engine: 'Training engine', dispatch: 'Dispatch', close: 'Close',
            reply: 'Mission message', send: 'Send', message: 'Training coordinator: Ready for the exercise.',
        };
        document.body.classList.add('fixture-active-mission');
        document.title = words[kind];
        document.getElementById('missionH1').textContent = words[kind];
        document.querySelector('#mission_progress_info progress').setAttribute('aria-label', words.progress);

        const controls = document.getElementById('fixture-active-mission').content.cloneNode(true);
        const [rulesTab, response] = controls.querySelectorAll('button');
        rulesTab.textContent = words.rules;
        response.textContent = words.aao;
        const selection = controls.querySelector('.fixture-selection');
        selection.querySelector('span').textContent = words.selected;
        const counter = selection.querySelector('output');
        left.append(controls.querySelector('#mission-aao-group'));
        if (query.has('aaoGrid')) {
            // The game's dispatch-rule grid: six columns of small buttons with an availability mark. Names are synthetic.
            const columns = [
                [['AB', true], ['Ambulance', true], ['Command unit', false], ['Hazmat', true]],
                [['Water rescue', false], ['Signalling', true], ['Helicopter', false], ['Engine', true]],
                [['Ambulance', true, '#fae914'], ['Ladder', false], ['Rescue', true]],
                [['Boat', true], ['Coastguard', false, '#d0000e', '#fff']],
                [['Pump', true], ['Foam', false], ['Police unit', true, '#0e3b6e', '#fff']],
                [['Tow truck', true], ['Specialist', false]],
            ];
            const grid = document.createElement('div');
            grid.id = 'mission_aao_no_category';
            grid.className = 'row';
            for (const entries of columns) {
                const column = document.createElement('div');
                column.className = 'aao-tab active col-sm-2 col-xs-4';
                for (const [name, available, background, color] of entries) {
                    const button = document.createElement('a');
                    button.href = '#';
                    button.className = 'btn btn-xs btn-default aao aao_searchable aao_btn';
                    button.dataset.nativeAction = '';
                    if (background) button.style.cssText = `background-color: ${background}; color: ${color ?? '#000'};`;
                    button.innerHTML = `<span class="label ${available ? 'label-success' : 'label-danger'}"><span class="glyphicon ${available ? 'glyphicon-ok' : 'glyphicon-remove'}"></span></span>`;
                    button.append(` ${name}`);
                    button.addEventListener('click', event => event.preventDefault());
                    column.append(button, ' ');
                }
                grid.append(column);
            }
            document.getElementById('mission-aao-group').append(grid);
        }

        const form = document.getElementById('mission-form');
        if (kind === 'alliance' || query.has('shared')) {
            const replies = document.getElementById('fixture-alliance-replies').content.cloneNode(true);
            replies.querySelector('label').textContent = words.reply;
            replies.querySelector('button').textContent = words.send;
            replies.querySelector('p').textContent = words.message;
            form.before(replies);
        }
        const table = document.getElementById('vehicle_show_table_all');
        const heading = table.tHead.rows[0];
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
            const firstVehicle = form.querySelector('input[type="checkbox"]');
            firstVehicle.checked = true;
            firstVehicle.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const alarmBar = document.getElementById('container_navbar_alarm');
        const dispatch = form.querySelector('button');
        dispatch.setAttribute('form', form.id);
        dispatch.textContent = words.dispatch;
        if (query.has('next')) {
            dispatch.addEventListener('click', () => {
                query.delete('next');
                query.set('kind', 'alliance');
                location.assign(`/missions/2?${query}`);
            });
        }
        document.getElementById('lightbox_close_inside').textContent = words.close;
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
            left.append(text, document.createElement('br'));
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
            const node = document.getElementById(countdown.id);
            node.textContent = String(Number(node.textContent) - 1);
        }, 250);
    }
    if (left && query.has('vehicleNeeds')) {
        const fixture = document.getElementById('fixture-vehicle-needs').content.cloneNode(true);
        if (!kind || query.has('scheduled')) fixture.querySelector('#missing_text').remove();
        if (!query.has('scheduled') && kind && language === 'en') {
            fixture.querySelector('[data-requirement-type="vehicles"]').innerHTML = '<b>Required vehicles</b> 2 Fire Engines.';
            fixture.querySelector('[data-requirement-type="personnel"]').innerHTML = '<b>Required personnel</b> 4 firefighters.';
        }
        if (kind && !query.has('scheduled') && query.has('parity')) {
            const notice = fixture.querySelector('#missing_text');
            const vehicle = { de: 'Löschfahrzeuge', nl: 'Tankautospuiten', en: location.hostname.endsWith('.co.uk') ? 'Fire engines' : 'Firetrucks' }[language];
            notice.querySelector('[data-requirement-type="vehicles"]').innerHTML = `<b>Vehicles:</b> 2 ${vehicle}`;
            notice.querySelector('[data-requirement-type="personnel"]').innerHTML = '<b>Personnel:</b> 4 responders';
            notice.insertAdjacentHTML('beforeend', '<div data-requirement-type="other"><b>Other resources:</b> 1000 L. Water</div>');
        }
        left.prepend(fixture);
        const table = document.querySelector('#mission-form table[id^="vehicle_show_table_"] tbody');
        if (!kind) table.innerHTML = '<tr><td>Auswahl</td></tr>';
        const types = [3, 34, 3, 2, 28, 1];
        for (const [index, type] of types.entries()) {
            const row = table.rows[index] ?? table.insertRow();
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
    if (left && query.has('sticky')) {
        const header = document.querySelector('.mission_header_info');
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
