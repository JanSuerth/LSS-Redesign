    function missionPatientLabels(code) {
        const captions = {
            de: ['Patienten vor Ort', 'in Behandlung', 'mit offenem Bedarf'],
            en: ['Patients on scene', 'in treatment', 'with outstanding needs'],
            nl: ['Patiënten ter plaatse', 'in behandeling', 'met openstaande behoeften'],
        };
        return captions[code] ?? captions.en;
    }

    // Patients cannot be treated until the edition's medical commander is on scene.
    // Type IDs are listed only where verified in the live game (KdoW-LNA, December 2026).
    function patientCommander() {
        return {
            'www.leitstellenspiel.de': { label: 'LNA', types: [55] },
            'www.meldkamerspel.com': { label: 'OvD-G' },
            'www.missionchief.com': { label: 'EMS Chief' },
        }[location.hostname];
    }

    // "Wir benötigen: NEF, LNA" → ['NEF', 'LNA']
    function patientNeedItems(alert) {
        return alert.textContent.replace(/\s+/gu, ' ').split(/[:：]/u).pop().split(',').map(item => item.trim()).filter(Boolean);
    }

    function patientsNeed(container, label) {
        const wanted = label.toLowerCase();
        return [...container.querySelectorAll('.mission_patient .alert.alert-danger')]
            .some(alert => patientNeedItems(alert).some(item => item.toLowerCase() === wanted));
    }

    // The game's reply field has a visible heading but no label. While the style is on, the heading names it.
    // A name from the game or another script wins, and only the name added here is removed again.
    function mountReplyName() {
        const headingId = 'h2_write_feedback';
        const relevant = `#new_mission_reply, #${headingId}, #mission_reply_content`;
        let named;
        let frame;
        const unname = () => {
            if (named?.getAttribute('aria-labelledby') === headingId) named.removeAttribute('aria-labelledby');
            named = undefined;
        };
        const sync = () => {
            frame = undefined;
            const field = /** @type {HTMLInputElement | null} */ (document.getElementById('mission_reply_content'));
            const usable = Boolean(document.getElementById(headingId)?.textContent.trim());
            if (named && (named !== field || !usable || named.getAttribute('aria-labelledby') !== headingId)) unname();
            if (!field || named === field || !usable || field.labels?.length
                || field.hasAttribute('aria-label') || field.hasAttribute('aria-labelledby')) return;
            field.setAttribute('aria-labelledby', headingId);
            named = field;
        };
        // Only changes in or of the reply form count; the vehicle list in the same column stays out.
        const observer = new MutationObserver(records => {
            if (records.some(({ target, addedNodes, removedNodes }) =>
                (target instanceof Element ? target : target.parentElement)?.closest('#new_mission_reply') ||
                [...addedNodes, ...removedNodes].some(node => node instanceof Element &&
                    (node.matches(relevant) || node.querySelector(relevant))))) frame ??= requestAnimationFrame(sync);
        });
        sync();
        const column = document.getElementById('col_right') ?? document.getElementById('new_mission_reply')?.parentElement;
        if (column) {
            observer.observe(column, {
                childList: true, subtree: true, characterData: true,
                attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'],
            });
        }
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            frame = undefined;
            unname();
        };
    }

    function mountMissionPatients(container) {
        const [, treating, needs] = missionPatientLabels(gameTextLanguage());
        const patientSelector = '.mission_patient';
        // The v4 collapse module owns the same rows, including when its disclosure is open.
        const lssmSelector = '.patients-collapsed, .alert.alert-danger.col-xs-12:has(> .clearfix + svg[data-icon*="chevron"])';
        // Counts join the game's patient bar; its own toggle keeps showing or hiding the patient cards.
        const stats = document.createElement('span');
        stats.className = 'lssw-patient-stats';
        const inTreatment = document.createElement('span');
        const outstanding = document.createElement('span');
        const openNeeds = document.createElement('span');
        openNeeds.className = 'lssw-patient-open';
        stats.append(inTreatment, outstanding, openNeeds);
        const blocked = document.createElement('strong');
        blocked.className = 'lssw-patient-blocked';
        const commander = patientCommander();
        const blockedText = commander && {
            de: `${commander.label} fehlt – keine Behandlung möglich`,
            nl: `${commander.label} ontbreekt – geen behandeling mogelijk`,
        }[gameTextLanguage()] || (commander && `${commander.label} missing – no treatment possible`);
        const detach = () => {
            stats.remove();
            blocked.remove();
            container.querySelector('#patient_button_form')?.classList.remove('lssw-patient-bar', 'lssw-patients-done');
        };

        let refreshFrame;
        const refresh = () => {
            refreshFrame = undefined;
            const patients = [...container.querySelectorAll(patientSelector)];
            const bar = container.querySelector('#patient_button_form');
            const label = bar?.querySelector('#patient_button_text');
            if (!patients.length || !label || container.querySelector(lssmSelector)) {
                detach();
                return;
            }

            // The game groups outstanding needs itself while its patient cards are hidden.
            const activeTreatment = patients.filter(patient => patient.querySelector('.progress-striped-inner-active')).length;
            const outstandingNeeds = patients.filter(patient => patient.querySelector('.alert.alert-danger')).length;
            // Count patients per needed unit; the commander gets its own warning and a row in the vehicle table.
            const perUnit = new Map();
            for (const patient of patients) {
                const items = new Set([...patient.querySelectorAll('.alert.alert-danger')].flatMap(patientNeedItems));
                for (const item of items) perUnit.set(item, (perUnit.get(item) ?? 0) + 1);
            }
            const commanderKey = commander && [...perUnit.keys()].find(item => item.toLowerCase() === commander.label.toLowerCase());
            const commanderNeeded = Boolean(commanderKey && perUnit.delete(commanderKey));
            const openText = [...perUnit].sort((a, b) => b[1] - a[1]).map(([item, count]) => `${item} ${count}`).join(' · ');
            if (openNeeds.textContent !== openText) openNeeds.textContent = openText;
            openNeeds.hidden = !openText;
            for (const [element, text] of /** @type {Array<[HTMLElement, string]>} */ ([
                [inTreatment, `${activeTreatment} ${treating}`],
                [outstanding, `${outstandingNeeds} ${needs}`],
            ])) {
                if (element.textContent !== text) element.textContent = text;
            }
            outstanding.dataset.open = String(outstandingNeeds > 0);
            bar.classList.add('lssw-patient-bar');
            // Green once every patient is being treated and nothing is outstanding.
            bar.classList.toggle('lssw-patients-done', !outstandingNeeds && activeTreatment === patients.length);
            if (label.nextElementSibling !== stats) label.after(stats);
            if (commanderNeeded) {
                if (blocked.textContent !== blockedText) blocked.textContent = blockedText;
                if (stats.nextElementSibling !== blocked) stats.after(blocked);
            } else {
                blocked.remove();
            }
        };
        const relevant = `${patientSelector}, ${lssmSelector}`;
        const observer = new MutationObserver(records => {
            const changed = records.some(({ target, addedNodes, removedNodes, oldValue }) => {
                const element = target instanceof Element ? target : target.parentElement;
                return element?.closest(relevant) || oldValue?.split(/\s+/u).includes('patients-collapsed') ||
                    [...addedNodes, ...removedNodes].some(node => node instanceof Element &&
                        (node.matches(relevant) || node.querySelector(relevant)));
            });
            if (changed) refreshFrame ??= requestAnimationFrame(refresh);
        });
        refresh();
        observer.observe(container, {
            childList: true, subtree: true, characterData: true,
            attributes: true, attributeFilter: ['class'], attributeOldValue: true,
        });
        return () => {
            observer.disconnect();
            if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
            detach();
        };
    }

    // Station names in the vehicle list are cut with an ellipsis; a pointer gets the full name as a tooltip.
    function mountStationTitles() {
        const titled = new Set();
        const onPointer = event => {
            const link = event.target.closest?.('#mission-form a.mission_building_label');
            if (!link || link.hasAttribute('title') || link.scrollWidth <= link.clientWidth) return;
            link.title = link.textContent.trim();
            titled.add(link);
        };
        documentBody.addEventListener('pointerover', onPointer);
        return () => {
            documentBody.removeEventListener('pointerover', onPointer);
            for (const link of titled) link.removeAttribute('title');
        };
    }

    // Jumps to the mission's sections. After the dispatch rules and the vehicle list, the row reads as the
    // situation: vehicles en route with the next arrival, vehicles at the mission and, only while there are any,
    // vehicles with a radio request (status 5). These follow the game's tables as they change; they are not a live
    // region, since the countdown ticks every second.
    function mountMissionJumps(columns, header, before) {
        const captions = {
            de: ['Zum Einsatzbereich', 'Zur AAO', 'Zur Fahrzeugliste', 'Auf Anfahrt', 'Vor Ort', 'Sprechwunsch', 'nächstes in'],
            en: ['Jump to mission section', 'To dispatch rules', 'To vehicle list', 'En route', 'At the mission',
                'Radio request', 'next in'],
            nl: ['Naar inzetonderdeel', 'Naar uitrukvoorstellen', 'Naar voertuigenlijst', 'Onderweg', 'Ter plaatse',
                'Spraakaanvraag', 'eerste over'],
        };
        const [label, toRules, toVehicles, enRoute, atScene, request, nextIn] = captions[gameTextLanguage()];
        const links = [
            [columns.querySelector('#col_left #mission-aao-group'), toRules],
            [columns.querySelector('#col_right #mission-form'), toVehicles],
        ].filter(([target]) => target);
        if (!links.length) return;

        const group = document.createElement('div');
        group.className = 'lssw-mission-jumps';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', label);
        const temporaryTargets = [];
        const jump = (target, focus = target) => {
            if (focus === target && !target.hasAttribute('tabindex')) {
                target.tabIndex = -1;
                temporaryTargets.push(target);
            }
            const headerStyle = header && getComputedStyle(header);
            const headerOffset = headerStyle && ['fixed', 'sticky'].includes(headerStyle.position)
                ? header.getBoundingClientRect().height + (parseFloat(headerStyle.top) || 0) : 0;
            columns.style.setProperty('--lssw-mission-jump-offset', `${headerOffset + 8}px`);
            focus.focus({ preventScroll: true });
            target.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
        };
        for (const [target, text] of links) {
            const button = createButton(text);
            button.addEventListener('click', () => jump(target));
            group.append(button);
        }

        const situationButton = (text, className) => {
            const button = createButton('', `lssw-situation ${className}`);
            const name = document.createElement('span');
            name.textContent = text;
            const count = createBadge();
            const next = document.createElement('span');
            next.className = 'lssw-situation-next';
            button.append(name, count, next);
            button.hidden = true;
            group.append(button);
            return { button, count, next };
        };
        const driving = situationButton(enRoute, 'lssw-situation-driving');
        const arrived = situationButton(atScene, 'lssw-situation-arrived');
        const radio = situationButton(request, 'lssw-situation-radio');
        const vehicleRows = table => [...(table?.tBodies[0]?.rows ?? [])].filter(row => row.querySelector('a[href*="/vehicles/"]'));
        const tableStart = table => (table.previousElementSibling?.matches('h1, h2, h3, h4, h5') ? table.previousElementSibling : table);
        const seconds = text => {
            const parts = /^(\d{1,3}):(\d{2}):(\d{2})$/u.exec(text.trim())?.slice(1).map(Number);
            return parts ? (parts[0] * 60 + parts[1]) * 60 + parts[2] : undefined;
        };
        const show = ({ button, count, next }, amount, nextText = '') => {
            button.hidden = amount === undefined;
            if (count.textContent !== String(amount ?? '')) count.textContent = String(amount ?? '');
            if (next.textContent !== nextText) next.textContent = nextText;
            next.hidden = !nextText;
        };
        const render = () => {
            const drivingTable = /** @type {HTMLTableElement | null} */ (document.getElementById('mission_vehicle_driving'));
            const arrivedTable = /** @type {HTMLTableElement | null} */ (document.getElementById('mission_vehicle_at_mission'));
            const drivingRows = vehicleRows(drivingTable);
            const arrivals = drivingRows.map(row => row.querySelector('td[sortvalue][id]')?.textContent ?? '')
                .map(seconds).filter(value => value !== undefined);
            const soonest = arrivals.length ? Math.min(...arrivals) : undefined;
            const soonestText = soonest === undefined ? '' : shortClock([Math.floor(soonest / 3600), Math.floor(soonest / 60) % 60,
                soonest % 60].map(part => String(part).padStart(2, '0')).join(':'));
            show(driving, drivingTable && drivingRows.length ? drivingRows.length : undefined, soonestText ? `${nextIn} ${soonestText}` : '');
            show(arrived, arrivedTable && vehicleRows(arrivedTable).length ? vehicleRows(arrivedTable).length : undefined);
            const requests = [drivingTable, arrivedTable].flatMap(vehicleRows).filter(row => row.querySelector('.building_list_fms_5'));
            show(radio, requests.length || undefined);
        };
        driving.button.addEventListener('click', () => {
            const table = document.getElementById('mission_vehicle_driving');
            if (table) jump(tableStart(table));
        });
        arrived.button.addEventListener('click', () => {
            const table = document.getElementById('mission_vehicle_at_mission');
            if (table) jump(tableStart(table));
        });
        radio.button.addEventListener('click', () => {
            const row = document.querySelector(':is(#mission_vehicle_driving, #mission_vehicle_at_mission) > tbody > tr:has(.building_list_fms_5)');
            const link = row?.querySelector('a[href*="/vehicles/"]');
            if (row && link) jump(/** @type {HTMLElement} */ (row), /** @type {HTMLElement} */ (link));
        });
        let frame;
        const observer = new MutationObserver(() => {
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                render();
            });
        });
        observer.observe(columns, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
        render();

        before.before(group);
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            group.remove();
            columns.style.removeProperty('--lssw-mission-jump-offset');
            for (const target of temporaryTargets) {
                if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
            }
        };
    }

    function orderMissionNeeds(rows, mode, label, amount) {
        if (mode === 'game') return rows;
        const { code } = missionResourceLabels();
        const byName = (a, b) => label(a).localeCompare(label(b), code || gameTextLanguage(), { numeric: true, sensitivity: 'base' });
        return [...rows].sort(mode === 'amount' ? (a, b) => amount(b) - amount(a) || byName(a, b) : byName);
    }

    function crewNeedRows(entries, vehicles, locale) {
        // Type eligibility and standard crew sizes come from the regional LSSM vehicle catalogs.
        // https://github.com/LSS-Manager/LSSM-V.4/tree/master/src/modules/extendedCallWindow/i18n
        const groups = {
            'www.leitstellenspiel.de': [
                [['Feuerwehrmann', 'Feuerwehrleute'], [
                    [1, 9, [0, 1, 6, 7, 8, 9, 30, 90, 107, 163]],
                    [1, 3, [2, 3, 4, 5, 10, 11, 12, 17, 18, 19, 20, 21, 23, 24, 25, 26, 87, 121]],
                    [1, 6, [22, 34, 37, 88, 89]], [1, 2, [166, 167]], [0, 3, [187, 188, 189]],
                    [4, 5, [128]], [4, 6, [129]],
                ]],
                [['Polizisten'], [[1, 2, [32, 103]], [2, 2, [184]]]],
                [['THW-Einsatzkräfte'], [[1, 9, [39, 41]], [1, 4, [40]], [1, 3, [42]]]],
                [['Rettungsdienstler'], [[1, 2, [28, 29, 59]], [3, 3, [74]]]],
                [['Einsatzleiter 2'], [[1, 6, [34]], [4, 6, [129]]]],
            ],
            'www.meldkamerspel.com': [
                [['Handcrew'], [[7, 9, [86]]]],
                [['Verzorger', 'Verzorgers'], [[2, 4, [120]]]],
                [['Hygiënemedewerker', 'Hygiënemedewerkers'], [[2, 4, [122]]]],
                [['Bereden Brigade eenheid (paard)', 'Bereden Brigade eenheden (paarden)'], [[1, 4, [73]]]],
            ],
            'www.missionchief.com': [
                [['HazMat'], [[1, 6, [9]], [1, 3, [50]]]],
                [['EMS Mobile Command'], [[6, 6, [60]]]],
                [['SWAT Personnel'], [[6, 6, [16]], [2, 4, [26]]]],
                [['Smoke Jumpers (in Smoke Jumper Planes)', 'Required Smoke Jumpers (in Smoke Jumper Planes)'], [[10, 20, [76]]]],
            ],
            'www.missionchief.co.uk': [
                [['Armed Response Personnel (In Armed Vehicles)'], [[1, 4, [13]], [1, 2, [25, 82]], [1, 9, [52]], [1, 6, [56]]]],
                [['more firefighter', 'more firefighters', 'firefighter', 'firefighters'],
                    [[1, 9, [0, 16]], [1, 5, [1, 4]], [1, 3, [2, 3, 6, 14, 26]], [1, 6, [7, 15, 17, 39]],
                        [1, 1, [18]], [1, 12, [23]], [1, 2, [35, 36, 40]], [2, 9, [37, 38]]]],
            ],
        };
        const roles = groups[location.hostname] ?? [];
        const used = new Set();
        return entries.map(entry => {
            const role = roles.find(([labels]) => labels.some(label => label.toLowerCase() === entry.label.toLowerCase()));
            if (!role || used.has(role)) return entry;
            used.add(role);
            let minimum = 0;
            let maximum = 0;
            for (const vehicle of vehicles) {
                const match = role[1].find(([, , types]) => types.includes(vehicle.type));
                if (!match) continue;
                const [min, max] = match;
                minimum += vehicle.crew ?? min;
                maximum += vehicle.crew ?? max;
            }
            if (!maximum) return entry;
            const low = Math.max(0, entry.amount - maximum);
            const high = Math.max(0, entry.amount - minimum);
            const text = high.toLocaleString(locale);
            return { ...entry, remaining: high,
                countText: `${entry.countText} → ${low === high ? text : `${low.toLocaleString(locale)}–${text}`}` };
        });
    }

    // The game's mission pictures end in the mission's state: red unattended, yellow attended without all
    // requirements met, green all met. Other pictures carry no state.
    function missionStateName(source, code) {
        const state = /_(rot|gelb|gruen)\.(?:png|svg|gif)(?:\?.*)?$/u.exec(source ?? '')?.[1];
        const names = {
            de: { rot: 'Unbearbeitet', gelb: 'In Bearbeitung, nicht alle Anforderungen erfüllt', gruen: 'In Bearbeitung, alle Anforderungen erfüllt' },
            nl: { rot: 'Onverwerkt', gelb: 'Verwerkt, niet aan alle voorwaarden voldaan', gruen: 'In uitvoering, aan alle voorwaarden voldaan' },
            en: { rot: 'Unattended', gelb: 'Attended, not all requirements met', gruen: 'In progress, all requirements met' },
        };
        return state ? (names[code] ?? names.en)[state] : '';
    }

    // The progress made, from a game bar that draws the work still left as a percentage width. Only an empty bar is
    // complete; anything else is unknown.
    function missionProgressDone(bar) {
        const left = Number(/^(\d+(?:\.\d+)?)%$/u.exec(bar.style.width.trim())?.[1] ?? Number.NaN);
        return Number.isFinite(left) ? Math.floor(100 - Math.min(100, left) + 1e-9) : undefined;
    }

    // The head's progress bar has neither name nor value, and the mission's state picture has no text. The bar shows
    // the work still left; it is exposed as the progress made. Attributes the game sets itself are kept.
    function missionProgressName(code) {
        return { de: 'Einsatzfortschritt', nl: 'Inzetvoortgang' }[code] ?? 'Mission progress';
    }

    // Other pictures and icon links of the mission window that have no text: the equipment icon before a vehicle's
    // equipment load and the table's search toggle. The icon on the special rights button only repeats its label.
    function mountMissionNames(root, header) {
        const { code } = missionResourceLabels();
        const name = missionProgressName(code);
        const [equipment, search] = {
            de: ['Ausrüstung', 'Fahrzeuge suchen'],
            nl: ['Uitrusting', 'Voertuigen zoeken'],
        }[code] ?? ['Equipment', 'Search vehicles'];
        const range = ['aria-valuemin', 'aria-valuemax', 'aria-valuenow'];
        const owned = new Map();
        const release = records => {
            for (const { target, attributeName } of records) owned.get(target)?.delete(attributeName);
        };
        const sync = records => {
            observer.disconnect();
            release(records);
            const wanted = new Map();
            const want = (element, attribute, value) => wanted.set(element, (wanted.get(element) ?? new Map()).set(attribute, value));
            const bar = header?.querySelector('#mission_progress_info .progress > .progress-bar[role="progressbar"]');
            if (bar) {
                want(bar, 'aria-label', name);
                const done = missionProgressDone(bar);
                if (done !== undefined && !range.some(attribute => bar.hasAttribute(attribute) && !owned.get(bar)?.has(attribute))) {
                    want(bar, 'aria-valuemin', '0');
                    want(bar, 'aria-valuemax', '100');
                    want(bar, 'aria-valuenow', String(done));
                }
            }
            // The picture tells whether the required units are there, which the progress alone does not.
            const state = header?.querySelector('#mission_general_info > div > img:only-child');
            if (state) want(state, 'alt', missionStateName(state.getAttribute('src'), code));
            for (const icon of root.querySelectorAll('#sonderrechte_switch > img')) {
                if (icon.parentElement.textContent.trim()) want(icon, 'alt', '');
            }
            for (const icon of root.querySelectorAll('.capacity-info > img:first-child')) {
                if (/(?:^|\/)equipment(?:_dark)?\.(?:png|svg)(?:\?.*)?$/u.test(icon.getAttribute('src') ?? '')) want(icon, 'alt', equipment);
            }
            for (const link of root.querySelectorAll('a.show_hide_search')) {
                if (!link.textContent.trim() && !link.querySelector('img')) want(link, 'aria-label', search);
            }
            apply(wanted);
            for (const target of targets) {
                observer.observe(target, {
                    subtree: true, childList: true,
                    attributes: true, attributeFilter: ['id', 'class', 'style', 'src', 'role', 'alt', 'aria-label', ...range],
                });
            }
        };
        const targets = header && !root.contains(header) ? [root, header] : [root];
        const apply = wanted => {
            for (const [element, attributes] of owned) {
                for (const attribute of attributes) {
                    if (wanted.get(element)?.has(attribute)) continue;
                    element.removeAttribute(attribute);
                    attributes.delete(attribute);
                }
                if (!attributes.size) owned.delete(element);
            }
            for (const [element, attributes] of wanted) {
                for (const [attribute, value] of attributes) {
                    const mine = owned.get(element) ?? new Set();
                    if (!mine.has(attribute) && element.hasAttribute(attribute)) continue;
                    if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
                    owned.set(element, mine.add(attribute));
                }
            }
        };
        const observer = new MutationObserver(sync);
        sync([]);
        return () => {
            // Writes still waiting in the observer were someone else's; they must not be removed with the layout's.
            release(observer.takeRecords());
            observer.disconnect();
            apply(new Map());
        };
    }

    function missionResourceLabels() {
        const host = location.hostname;
        const gameLanguage = document.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
        const code = /(?:^|\.)leitstellenspiel\.de$/u.test(host) ? 'de'
            : /(?:^|\.)meldkamerspel\.com$/u.test(host) ? 'nl' : gameLanguage;
        const labels = {
            de: ['Fahrzeugbedarf', 'Personalbedarf', 'Weitere Ressourcen', 'Startzeit'],
            nl: ['Benodigde voertuigen', 'Benodigd personeel', 'Overige middelen', 'Starttijd'],
            en: ['Vehicle requirements', 'Personnel requirements', 'Other resources', 'Start time'],
        };
        return { code, labels: labels[code] ?? labels.en };
    }

    function parseSupplyNeeds(source) {
        const labels = {
            water: /^(?:l\.? |lit(?:er|re)s? |gal\.? )?(water|wasser)$/iu,
            foam: /^(?:l\.? |lit(?:er|re)s? |gal\.? )?(svm|sonderlöschmittel|schaummittel|foam)$/iu,
            pump: /^(?:l\/min |gal\/min )?(pomp capaciteit|pumpenleistung|pumping process)(?: l\/min)?$/iu,
        };
        const heading = source?.firstElementChild;
        const plain = heading?.matches('b, strong') && heading === source.lastElementChild &&
            !heading.children.length && source.textContent.trim().startsWith(heading.textContent.trim());
        const text = plain ? source.textContent.trim().slice(heading.textContent.trim().length)
            .replace(/^\s*[:：]?\s*/u, '').trim() : '';
        return text ? text.split(/,(?!\d{3}(?:\D|$))/u).map(clause => {
            const original = clause.trim().replace(/\.$/u, '');
            const suffix = original.replace(/^\d+(?:[.,\s]\d{3})*\s+/u, '');
            if (suffix === original) return undefined;
            for (const [type, pattern] of Object.entries(labels)) {
                const match = pattern.exec(suffix.replace(/\s+/gu, ' '));
                if (match) return { type, label: match[1], countText: original.slice(0, -match[1].length).trim() };
            }
        }) : [];
    }

    function mountMissionSupplyReadouts(title) {
        const supplySelector = ':is([id^="mission_water_holder_"], [id^="mission_foam_holder_"], [id^="mission_pump_holder_"])';
        const panel = document.createElement('div');
        panel.className = 'lssw-supply-readouts';
        const { details, summary } = createDisclosure('lssw-needs-section lssw-supplies');
        summary.textContent = title;
        details.append(panel);
        const mounted = new Map();
        let hiddenSource;
        let lastValues;
        const restore = () => {
            hiddenSource?.classList.remove('lssw-mission-needs-source');
            hiddenSource = undefined;
            for (const { block, marker, nativeCaption } of mounted.values()) {
                const current = block.querySelector(`:scope > ${supplySelector}`);
                marker.replaceWith(...[nativeCaption, current].filter(Boolean));
            }
            mounted.clear();
            panel.replaceChildren();
            details.remove();
        };
        function sync(notice, order) {
            const source = notice?.querySelector(':scope > [data-requirement-type="other"]');
            const supplies = parseSupplyNeeds(source);
            const valid = supplies.length && supplies.every(Boolean) &&
                new Set(supplies.map(({ type }) => type)).size === supplies.length;
            const candidates = valid ? supplies.map(({ type, label, countText }) => {
                const prefix = `[id^="mission_${type}_holder_"]`;
                const holder = [...notice.parentElement.querySelectorAll(`:scope > ${prefix}`)]
                    .find(element => !element.hidden) ?? mounted.get(type)?.block.querySelector(`:scope > ${prefix}`);
                return { type, label, countText, holder };
            }) : [];
            const desired = order(candidates, ({ label }) => label, entry => {
                const text = entry.holder?.querySelector('.progress-bar-missing')?.textContent;
                const quantity = text?.match(/\d+(?:[.,\s]\d{3})*/u)?.[0];
                return quantity ? readCount(quantity) : nativeNeedAmount(entry);
            });
            const readouts = desired.filter(({ holder }) => holder);
            const values = JSON.stringify(desired.map(({ type, label, countText, holder }) => [type, label, countText, Boolean(holder)]));
            if (source && hiddenSource === source && details.parentElement === notice && readouts.length === mounted.size &&
                values === lastValues && readouts.every(({ type, label, holder }) => {
                    const entry = mounted.get(type);
                    return entry && entry.holder === holder && entry.label === label;
                })) return desired.length;

            restore();
            if (!desired.length) return 0;
            for (const { type, label, countText, holder } of desired) {
                if (!holder) {
                    const amounts = createNativeNeedsList();
                    amounts.update([{ label, countText }]);
                    panel.append(amounts.list);
                    continue;
                }
                const marker = document.createComment('lssw');
                const block = document.createElement('div');
                const caption = document.createElement('strong');
                // The game writes the total as bare text before the bar ("SVM benodigd: 500 L."); it moves along.
                const before = holder.previousSibling;
                const nativeCaption = before?.nodeType === Node.TEXT_NODE &&
                    before.data.toLocaleLowerCase().includes(label.toLocaleLowerCase()) ? before : undefined;
                if (nativeCaption) caption.append(nativeCaption);
                else caption.textContent = label;
                holder.before(marker);
                block.append(caption, holder);
                panel.append(block);
                mounted.set(type, { holder, label, block, marker, nativeCaption });
            }
            lastValues = values;
            source.after(details);
            source.classList.add('lssw-mission-needs-source');
            hiddenSource = source;
            return desired.length;
        }
        return { sync, restore, supplySelector };
    }

    function nativeNeedAmount(entry) {
        if (Number.isFinite(entry.remaining ?? entry.amount)) return entry.remaining ?? entry.amount;
        const quantity = /^\d+(?:[.,\s]\d{3})*/u.exec(entry.countText ?? '')?.[0];
        return quantity ? Number(quantity.replace(/[.,\s]/gu, '')) : 0;
    }

    // Every mission card has a progress bar without name or value and a state picture without text, hundreds of each
    // in a busy alliance. Cards come and go and their bars move all the time, so changes are gathered per frame.
    function mountMissionCardNames(root) {
        const barSelector = '.progress-bar[id^="mission_bar_"][role="progressbar"]';
        const iconSelector = 'img.mission_vehicle_state';
        const both = `${barSelector}, ${iconSelector}`;
        const written = ['alt', 'aria-label', 'aria-valuenow'];
        // Each element's attributes the layout wrote, with the value it wrote.
        const owned = new Map();
        const pending = new Set(root.querySelectorAll(both));
        let frame;
        let removed = false;
        const set = (element, attribute, value) => {
            const mine = owned.get(element);
            if (value === undefined) {
                if (!mine?.has(attribute)) return;
                mine.delete(attribute);
                if (!mine.size) owned.delete(element);
                element.removeAttribute(attribute);
                return;
            }
            if (!mine?.has(attribute) && element.hasAttribute(attribute)) return;
            if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
            if (mine) mine.set(attribute, value);
            else owned.set(element, new Map([[attribute, value]]));
        };
        // Removes what the layout wrote and still stands; a card that comes back is named again from its state then.
        const strip = element => {
            for (const [attribute, value] of owned.get(element) ?? []) {
                if (element.getAttribute(attribute) === value) element.removeAttribute(attribute);
            }
            owned.delete(element);
        };
        const describe = (element, code) => {
            if (element.matches(barSelector)) {
                set(element, 'aria-label', missionProgressName(code));
                // The game declares a 0 to 100 range itself; a value of its own wins.
                const native = element.hasAttribute('aria-valuenow') && !owned.get(element)?.has('aria-valuenow');
                const scale = (element.getAttribute('aria-valuemin') ?? '0') === '0' && (element.getAttribute('aria-valuemax') ?? '100') === '100';
                const done = !native && scale ? missionProgressDone(element) : undefined;
                set(element, 'aria-valuenow', done === undefined ? undefined : String(done));
                set(element, 'alt', undefined);
            } else if (element.matches(iconSelector)) {
                set(element, 'alt', missionStateName(element.getAttribute('src'), code));
                set(element, 'aria-label', undefined);
                set(element, 'aria-valuenow', undefined);
            } else {
                for (const attribute of written) set(element, attribute, undefined);
            }
        };
        const handle = records => {
            for (const { type, target, attributeName, addedNodes, removedNodes } of records) {
                if (target === document.documentElement && attributeName === 'lang') {
                    // The game language changed: every name is said again.
                    for (const element of root.querySelectorAll(both)) pending.add(element);
                    for (const element of owned.keys()) pending.add(element);
                } else if (type === 'childList') {
                    if (removedNodes.length && owned.size) removed = true;
                    for (const node of addedNodes) {
                        if (node.nodeType !== Node.ELEMENT_NODE) continue;
                        if (node.matches(both)) pending.add(node);
                        for (const element of node.querySelectorAll(both)) pending.add(element);
                    }
                } else {
                    // Someone else wrote one of the layout's attributes: from now on it is theirs.
                    if (written.includes(attributeName)) {
                        const mine = owned.get(target);
                        mine?.delete(attributeName);
                        if (mine && !mine.size) owned.delete(target);
                    }
                    if (target.matches(both) || owned.has(target)) pending.add(target);
                }
            }
        };
        const observe = () => {
            observer.observe(root, {
                subtree: true, childList: true, attributes: true,
                attributeFilter: ['id', 'class', 'style', 'src', 'role', 'aria-valuemin', 'aria-valuemax', ...written],
            });
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
        };
        const flush = () => {
            frame = undefined;
            handle(observer.takeRecords());
            observer.disconnect();
            const { code } = missionResourceLabels();
            for (const element of pending) if (element.isConnected) describe(element, code);
            pending.clear();
            removed = false;
            for (const element of [...owned.keys()]) if (!element.isConnected) strip(element);
            observe();
        };
        const observer = new MutationObserver(records => {
            handle(records);
            if (pending.size || removed) frame ??= requestAnimationFrame(flush);
        });
        flush();
        return () => {
            handle(observer.takeRecords());
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            frame = undefined;
            for (const element of [...owned.keys()]) strip(element);
            pending.clear();
        };
    }

    function mountOverviewNeeds(root) {
        const { code, labels } = missionResourceLabels();
        const [patientsTitle, treating, needs] = missionPatientLabels(code);
        const needsTitle = ({ de: 'Offener Bedarf', nl: 'Openstaande behoeften' })[code] ?? 'Outstanding requirements';
        const cardSelector = '.missionSideBarEntry';
        const nativeNeeds = '[id^="mission_missing_"]:not([id^="mission_missing_short_"])';
        const nativePatients = '[id^="mission_patients_"]';
        const own = '.lssw-card-needs, .lssw-card-patients';
        const sections = new WeakMap();
        const visible = new Set();
        const dirty = new WeakMap();
        const pending = new Set();
        const needsChanged = 1;
        const patientsChanged = 2;
        const allChanged = needsChanged | patientsChanged;
        let frame;
        function refreshNeeds(card) {
            const notice = card.querySelector(nativeNeeds);
            if (!notice) return;
            let view = sections.get(notice);
            for (const [index, type] of ['vehicles', 'personnel', 'other'].entries()) {
                const source = notice.querySelector(`:scope > [data-requirement-type="${type}"]`);
                const interactive = source?.querySelector('a, button, input, select, textarea, [onclick], [role], [tabindex], [contenteditable]');
                const supplies = source && !interactive && type === 'other' ? parseSupplyNeeds(source) : [];
                const entries = !source || interactive ? [] : supplies.length && supplies.every(Boolean)
                    ? supplies : parseNativeNeeds(source);
                const usable = entries.length && entries.every(entry => entry && !/[:：]/u.test(entry.label));
                source?.classList.toggle('lssw-card-native-need', Boolean(usable));
                if (!usable) {
                    if (view) {
                        view.entries[index] = undefined;
                        view.groups[index].remove();
                    }
                    continue;
                }
                if (!view) {
                    const { details, summary } = createDisclosure('lssw-card-needs', false);
                    summary.textContent = needsTitle;
                    const lists = labels.slice(0, 3).map(() => createNativeNeedsList());
                    const groups = lists.map(({ list }, index) => {
                        const group = document.createElement('div');
                        const title = document.createElement('strong');
                        title.textContent = labels[index];
                        group.append(title, list);
                        return group;
                    });
                    view = { details, lists, groups, entries: [] };
                    details.addEventListener('toggle', () => {
                        if (details.open) view.entries.forEach((entries, index) => {
                            if (entries) view.lists[index].update(entries);
                        });
                    });
                    sections.set(notice, view);
                }
                view.entries[index] = entries;
                if (view.details.open) view.lists[index].update(entries);
                const group = view.groups[index];
                if (!view.details.contains(group)) {
                    const next = view.groups.slice(index + 1).find(item => view.details.contains(item));
                    view.details.insertBefore(group, next ?? null);
                }
            }
            if (view?.details.childElementCount > 1) {
                if (!notice.contains(view.details)) notice.prepend(view.details);
            } else view?.details.remove();
        }
        function refreshPatients(card) {
            const holder = card.querySelector(nativePatients);
            if (!holder) return;
            const patients = [...holder.querySelectorAll(':scope > [id^="patient_"]:has(.patient_progress)')];
            let button = holder.querySelector(':scope > .lssw-card-patients');
            if (!patients.length) {
                button?.remove();
                return;
            }
            if (!button) {
                button = document.createElement('button');
                button.type = 'button';
                button.className = 'lssw-card-patients lssw-disclosure';
                button.setAttribute('aria-expanded', 'false');
                button.addEventListener('click', () =>
                    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') === 'false')));
                holder.prepend(button);
            }
            const active = patients.filter(patient => patient.querySelector('.progress-striped-inner-active')).length;
            const outstanding = patients.filter(patient => patient.querySelector('.alert.alert-danger')).length;
            const next = `${patientsTitle} · ${patients.length} · ${active} ${treating}` +
                (outstanding ? ` · ${outstanding} ${needs}` : '');
            if (button.textContent !== next) button.textContent = next;
        }
        function flush() {
            frame = undefined;
            // Keep large batches from taking an entire frame while the player scrolls.
            const deadline = performance.now() + 4;
            for (const card of pending) {
                pending.delete(card);
                if (!visible.has(card) || !root.contains(card)) continue;
                const changed = dirty.get(card);
                dirty.delete(card);
                if (changed & needsChanged) refreshNeeds(card);
                if (changed & patientsChanged) refreshPatients(card);
                if (performance.now() >= deadline) break;
            }
            if (pending.size) frame = requestAnimationFrame(flush);
        }
        function schedule(card, changed = 0) {
            if (changed) dirty.set(card, (dirty.get(card) ?? 0) | changed);
            if (!visible.has(card) || !dirty.has(card)) return;
            pending.add(card);
            frame ??= requestAnimationFrame(flush);
        }
        const intersection = new IntersectionObserver(records => {
            for (const { target, isIntersecting } of records) {
                if (isIntersecting && root.contains(target)) {
                    visible.add(target);
                    schedule(target);
                } else {
                    visible.delete(target);
                    pending.delete(target);
                }
            }
        }, { rootMargin: '100px 0px' });
        const track = (element, action) => {
            if (!(element instanceof Element)) return;
            if (element.matches(cardSelector)) action(element);
            if (element.firstElementChild) element.querySelectorAll(cardSelector).forEach(action);
        };
        function observe(card) {
            intersection.observe(card);
            schedule(card, allChanged);
        }
        function unobserve(card) {
            if (root.contains(card)) return;
            intersection.unobserve(card);
            visible.delete(card);
            pending.delete(card);
            dirty.delete(card);
        }
        const contains = (element, selector) => element.matches(selector) ||
            Boolean(element.firstElementChild && element.querySelector(selector));
        const patientState = classes => {
            const names = classes?.split(/\s+/u) ?? [];
            return (names.includes('patient_progress') ? 1 : 0) |
                (names.includes('progress-striped-inner-active') ? 2 : 0) |
                (names.includes('alert') && names.includes('alert-danger') ? 4 : 0);
        };
        track(root, observe);
        const changes = new MutationObserver(records => {
            for (const { type, target, addedNodes, removedNodes, attributeName, oldValue } of records) {
                const element = target instanceof Element ? target : target.parentElement;
                if (!element || element.closest(own)) continue;
                const card = element.closest(cardSelector);
                if (!card) {
                    if (type !== 'childList') continue;
                    for (const node of addedNodes) track(node, observe);
                    for (const node of removedNodes) track(node, unobserve);
                    continue;
                }
                if (type === 'attributes') {
                    if (attributeName === 'data-requirement-type' && element.closest(nativeNeeds)) schedule(card, needsChanged);
                    if (attributeName === 'class' && element.closest(nativePatients) &&
                        patientState(oldValue) !== patientState(element.getAttribute('class'))) schedule(card, patientsChanged);
                    continue;
                }
                const inNeeds = element.closest(nativeNeeds);
                if (type === 'characterData') {
                    if (inNeeds) schedule(card, needsChanged);
                    continue;
                }
                const modified = [...addedNodes, ...removedNodes];
                const nodes = modified.filter(node => node instanceof Element && !node.matches(own));
                if (inNeeds && (nodes.length || modified.some(node => node.nodeType === Node.TEXT_NODE))) schedule(card, needsChanged);
                if (!nodes.length) continue;
                if (element.closest(nativePatients)) schedule(card, patientsChanged);
                for (const node of nodes) {
                    if (contains(node, nativeNeeds)) schedule(card, needsChanged);
                    if (contains(node, nativePatients)) schedule(card, patientsChanged);
                }
            }
        });
        changes.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true,
            attributeFilter: ['class', 'data-requirement-type'] });
        return () => {
            changes.disconnect();
            intersection.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const element of root.querySelectorAll(own)) element.remove();
            for (const element of root.querySelectorAll('.lssw-card-native-need')) element.classList.remove('lssw-card-native-need');
        };
    }

    function createNativeNeedsList(list = document.createElement('dl')) {
        list.className = 'lssw-native-needs';
        let previous;
        return {
            list,
            update(entries) {
                const signature = JSON.stringify(entries.map(({ label, countText, covered }) => [label, countText, covered]));
                if (previous === signature) return;
                previous = signature;
                list.replaceChildren(...entries.map(({ label, countText, covered }) => {
                    const row = document.createElement('div');
                    const name = document.createElement('dt');
                    const count = document.createElement('dd');
                    name.textContent = label;
                    count.textContent = countText;
                    count.toggleAttribute('data-covered', covered === true);
                    row.append(name, count);
                    return row;
                }));
            },
        };
    }

    function readCount(value) {
        return Number(value.replace(/[.,\s]/gu, ''));
    }
    function nativeNeedsHeading(source) {
        const heading = source.firstElementChild;
        if (!heading?.matches('b, strong')) return;
        const label = heading.textContent.trim();
        const text = source.textContent.trim();
        if (!label || !text.startsWith(label) || /\p{Nd}/u.test(label)) return;
        const rest = text.slice(label.length).trim().replace(/^[:：]\s*/u, '');
        // A standalone label and count can itself be a bold-faced requirement.
        if (/^\d+[\d.,\s]*[x×]?\s*\p{L}/iu.test(rest) ||
            (/[:：]$/u.test(label) && /^\p{L}/u.test(rest))) return heading;
    }
    function parseNativeNeeds(source) {
        const count = String.raw`\d+(?:[.,\u00a0\u202f ]\d{3})*`;
        const requirementPattern = new RegExp(
            String.raw`^(?:(${count})(?:\s*[x×]\s*|\s+)(\p{L}.*)|(\p{L}.*?)\s*[:：]\s*(${count}))$`,
            'iu',
        );
        const copy = source.cloneNode(true);
        nativeNeedsHeading(copy)?.remove();
        for (const lineBreak of copy.querySelectorAll('br')) lineBreak.replaceWith('\n');
        const text = copy.textContent.replace(/^\s*[:：]\s*/u, '').replace(/[^\S\n]+/gu, ' ');
        const entries = text.split(/[;\n]|(?<!\d)\.|\.(?!\d)/u).flatMap(line => {
            const entries = [];
            let entry = '';
            // Commas can be part of a single requirement label.
            for (const fragment of line.split(/,(?!\d{3}(?:\D|$))/u).map(part => part.trim()).filter(Boolean)) {
                const match = requirementPattern.exec(fragment);
                // A count after a list of alternatives can belong to the whole list.
                const ambiguousAlternative = entry.includes(',') && /\boder\b/iu.test(match?.[3] ?? '');
                if (entry && (match?.[1] || (match?.[4] && requirementPattern.test(entry) && !ambiguousAlternative))) {
                    entries.push(entry);
                    entry = fragment;
                } else {
                    entry = entry ? `${entry}, ${fragment}` : fragment;
                }
            }
            if (entry) entries.push(entry);
            return entries;
        });
        return entries.map(entry => {
            const match = requirementPattern.exec(entry);
            if (!match) return;
            const [, leadingCount, leadingLabel, trailingLabel, trailingCount] = match;
            const countText = leadingCount ?? trailingCount;
            const amount = readCount(countText);
            if (Number.isSafeInteger(amount)) return { label: leadingLabel ?? trailingLabel, amount, countText };
        });
    }

