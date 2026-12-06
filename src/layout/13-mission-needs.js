    function mountMissionVehicleNeeds(planned) {
        // Vehicle type IDs and eligibility differ by edition. Keep each mapping origin-specific.
        // Reference: LSSM v4 extendedCallWindow/i18n, vehiclesByRequirement.
        const fireEngines = [0, 1, 6, 7, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
            30, 37, 87, 88, 89, 90, 107, 119, 121, 163, 166, 167, 187, 188, 189];
        const germanRescueLabels = ['Rüstwagen', 'Rüstwagen oder HLF'];
        const typesByLabel = new Map();
        const normalize = label => label.trim().replace(/\s+/gu, ' ').toLowerCase();
        const germanTypes = [
            [['Löschfahrzeug', 'Löschfahrzeuge', 'Löschfahrzeug (LF)', 'Löschfahrzeuge (LF)'], fireEngines],
            [['Löschfahrzeug oder Rüstwagen'], [...fireEngines, 4, 47, 162]],
            [germanRescueLabels, [4, 30, 39, 47, 90, 162, 163]],
            [['Drehleiter', 'Drehleitern', 'Drehleiter (DLK 23)', 'Drehleitern (DLK 23)'], [2, 85]],
            [['ELW 1'], [3, 34, 78, 128, 129]],
            [['ELW 2'], [34, 78, 129]],
            [['ELW 1 (SEG)'], [59]],
            [['GW-Atemschutz'], [5, 48]],
            [['GW-Gefahrgut'], [27, 77]],
            [['GW-Messtechnik'], [12]],
            [['GW-Öl'], [10, 49]],
            [['Außenlastbehälter', 'Außenlastbehälter (allgemein)'], [96]],
            [['Schlauchwagen (GW-L2 Wasser oder SW)', 'Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)'],
                [11, 13, 14, 15, 16, 62, 101, 102, 143, 190, 191, 192]],
            [['RTW', 'Rettungswagen'], [28, 74, 97]],
            [['RTW oder KTW oder KTW-B'], [28, 38, 58, 74, 97]],
            [['FuStW', 'Funkstreifenwagen'], [32, 103]],
            [['FuStW (AP)'], [184]],
            [['Funkstreifenwagen (Dienstgruppenleitung)'], [103]],
            [['Funkstreifenwagen oder Polizeimotorrad', 'Funkstreifenwagen oder Polizeimotorräder'], [32, 95, 103]],
            [['Funkstreifenwagen oder Zivilstreifenwagen'], [32, 98, 103]],
        ];
        const dutchFireEngines = [0, 1, 6, 7, 8, 9, 12, 14, 15, 17, 50, 62, 90, 93, 133, 139, 142];
        const dutchRescueVehicles = [4, 51, 62];
        const dutchSurfaceRescue = ['Waterongevallenvoertuig / Oppervlaktereddingsteam', 'Waterongevallenvoertuigen / Oppervlaktereddingsteams'];
        const dutchFireOfficer = ['Officier van Dienst - Brandweer', 'Officieren van Dienst - Brandweer', 'OvD-B', "OvD-B's"];
        const usBattalionChief = ['Battalion chief unit', 'Battalion chief units'];
        const usPlatformTruck = ['Platform truck', 'Platform trucks'];
        const usHeavyRescue = ['Heavy Rescue Vehicle', 'Heavy Rescue Vehicles'];
        const usWaterTanker = ['Water Tanker', 'Water Tankers'];
        const editionTypes = {
            'www.leitstellenspiel.de': germanTypes,
            'www.meldkamerspel.com': [
                [['Tankautospuit', 'Tankautospuiten'], dutchFireEngines],
                [['Tankautospuit (Terreinvaardig)', 'Tankautospuiten (Terreinvaardig)'], [6, 7, 8, 12, 14, 15]],
                [['Hulpverleningsvoertuig', 'Hulpverleningsvoertuigen'], dutchRescueVehicles],
                [['Tankautospuit of hulpverleningsvoertuig', 'Tankautospuiten of hulpverleningsvoertuigen'],
                    [...dutchFireEngines, ...dutchRescueVehicles]],
                [['Redvoertuig', 'Redvoertuigen'], [2, 18]],
                [dutchFireOfficer, [3, 19]],
                [['Hoofd Officier van Dienst', 'Hoofd Officieren van Dienst', 'HOvD', "HOvD's"], [19]],
                [['AB'], [5, 27]],
                [['Slangenwagen, watertankwagen of gelijkwaardige haakarmbak'], [10, 29, 34, 45, 61, 68]],
                [['Commandowagen', 'Commandowagens'], [31, 32]],
                [['Verkenningseenheid', 'Verkenningseenheden'], [11]],
                [['Adviseur Gevaarlijke Stoffen', 'Adviseurs Gevaarlijke Stoffen'], [24]],
                [dutchSurfaceRescue, [33, 49, 50]],
                [['WOA', 'WOA of BA-RB'], [36, 67]],
                [['Crashtender', 'Crashtenders'], [41, 42, 43]],
                [['Schuimblusvoertuig', 'Schuimblusvoertuigen'], [41, 42, 43, 68, 69, 70]],
                [['Pompvoertuig', 'Pompvoertuigen'], [71, 72]],
                [['Noodhulpeenheid', 'Noodhulpeenheden'], [22, 25, 46, 47, 48, 59, 60, 75, 110, 111, 112]],
                [['Officier van Dienst - Politie', 'Officieren van Dienst - Politie'], [35]],
                [['Politiehelikopter', 'Politiehelikopters'], [28]],
                [['Hondengeleider', 'Hondengeleiders'], [47, 48]],
                [['ME Commandovoertuig', 'ME Commandovoertuigen'], [39]],
                [['ME Flexbus', 'ME Flexbussen'], [40]],
                [['DB-AV', 'DB Arrestantenvervoer', 'Dienstbus Arrestantenvervoer', 'Dienstbussen Arrestantenvervoer'], [58]],
                [['Ambulance', 'Ambulances'], [16, 52, 57, 63]],
                [['Verzorgingseenheid', 'Verzorgingseenheden'], [120, 121]],
                [['Natuurbrandbestrijding Vrachtwagen of Haakarmbak', 'Natuurbrandbestrijding Vrachtwagens of Haakarmbakken'], [88, 89]],
                [['DB-PC-LOG'], [124]],
                [['DB-TDV'], [129]],
                [['Voorlichter', 'Voorlichters'], [56]],
                // RC-BU-BRB has no known type id yet, so this row is listed without a count check.
                [['DB-BRB, RC-BU-BRB of BMH-BRB'], null],
            ],
            'www.missionchief.co.uk': [
                [['Fire engine', 'Fire engines'], [0, 1, 16, 17, 26, 37, 38, 47]],
                [['Fire Officer', 'Fire Officers'], [3, 15, 44, 77]],
                [['ICCU or Ambulance Control Unit', 'ICCU or Ambulance Control Units'], [15, 31, 44, 77]],
            ],
            'www.missionchief.com': [
                [['Firetruck', 'Firetrucks'], [0, 1, 13, 18, 30, 33, 48]],
                [usPlatformTruck, [2, 13, 100]],
                [['Firetruck or Platform Truck', 'Firetruck or Platform Trucks'], [0, 1, 13, 18, 30, 33, 48, 2, 100]],
                [usHeavyRescue, [4, 8, 18, 21, 28, 61, 67, 96, 97]],
                [usWaterTanker, [7, 33, 64, 65, 77, 78]],
                [usBattalionChief, [3, 12]],
                [['Mobile Command Vehicle', 'Mobile Command Vehicles'], [12]],
            ],
            'www.missionchief-australia.com': [
                [['Fire engine', 'Fire engines'], [0, 1, 12, 13, 19, 30, 55, 56, 59]],
                [['Support Vehicle', 'Support Vehicles'], [3, 11, 41]],
                [['MCV or SES Mobile Command'], [11, 41]],
            ],
            'www.operateur112.fr': [
                [['Chef de groupe ou VLHR', 'Chefs de groupe ou VLHR'], [3, 24]],
                [['véhicule poste de commandement', 'véhicules poste de commandement'], [11]],
            ],
            'www.operatore112.it': [
                [['Funzionario', 'Funzionari'], [2, 11]],
                [['UCL'], [11]],
            ],
            'www.centro-de-mando.es': [
                [['unidad de Mando y Comunicaciones', 'unidades de Mando y Comunicaciones'], [3, 11]],
                [['unidad de Mando', 'unidades de Mando'], [11]],
            ],
            'www.operacni-stredisko.cz': [
                [['VEA'], [3, 17]],
                [['Mobilní operační středisko', 'Mobilní operační střediska'], [17]],
            ],
            'www.operatorratunkowy.pl': [
                [['SLOp lub SLRr'], [3, 28]],
                [['samochód dowodzenia i łączności', 'samochody(-ów) dowodzenia i łączności'], [43, 11]],
            ],
            'www.hatakeskuspeli.com': [
                [['johtoauto', 'johtoautoa'], [3, 11]],
                [['johtokeskusauto', 'johtokeskusautot'], [11]],
            ],
            'www.nodsentralspillet.com': [
                [['Innsatsleder brann', 'Innsatsledere brann'], [3, 17]],
                [['Innsatsstøttebil', 'Innsatsstøttebiler'], [17]],
            ],
        };
        // Labels with a comma are trusted as one need only when listed here, with or without known types.
        const knownLabels = new Set();
        for (const [labels, types] of editionTypes[location.hostname] ?? []) {
            for (const label of labels) {
                knownLabels.add(normalize(label));
                if (types) typesByLabel.set(normalize(label), [...new Set(types)]);
            }
        }
        // Only grant a second slot when the edition documents simultaneous service.
        // https://wiki.leitstellenspiel.de/index.php?title=ELW
        // https://wiki.leitstellenspiel.de/index.php?title=Hilfeleistungsl%C3%B6schgruppenfahrzeug
        const concurrentRoles = {
            'www.leitstellenspiel.de': [
                [[34, 129], ['ELW 1']],
                [[30, 90], germanRescueLabels],
            ],
            'www.meldkamerspel.com': [
                // https://blog.meldkamerspel.com/voertuigen/#waterongevallenbestrijding
                [[50], dutchSurfaceRescue],
                // https://forum.meldkamerspel.com/index.php?thread/2407-hovd-die-de-ovd-vervangt/
                [[19], dutchFireOfficer],
            ],
            // https://board.missionchief.com/forum/index.php?thread/7419-advice/
            'www.missionchief.com': [
                [[12], usBattalionChief],
                [[13], usPlatformTruck],
                [[18], usHeavyRescue],
                [[33], usWaterTanker],
            ],
        };
        const extraRolesByType = new Map();
        for (const [types, labels] of concurrentRoles[location.hostname] ?? []) {
            const roles = new Set(labels.map(normalize));
            for (const type of types) extraRolesByType.set(type, roles);
        }
        const createRequirement = (label, amount) => {
            const key = normalize(label);
            return { label, key, amount, types: typesByLabel.get(key) };
        };
        const parseActiveRequirements = source => parseNativeNeeds(source).map(entry =>
            entry && { ...entry, ...createRequirement(entry.label, entry.amount) });
        const scheduledEntries = (planned?.vehicles ?? []).map(({ label, value }) =>
            ({ ...createRequirement(label, readCount(value)), countText: value }));
        const activeDetails = document.createElement('details');
        activeDetails.className = 'lssw-needs-section lssw-active-needs';
        activeDetails.open = true;
        const activeSummary = document.createElement('summary');
        const activeTitle = document.createElement('span');
        activeSummary.append(activeTitle);
        const openStrip = createOpenNeedsStrip(activeDetails, activeSummary);
        const active = createMissionVehicleNeedsTable(false, activeSummary, openStrip.update);
        activeTitle.textContent = active.title;
        activeDetails.append(activeSummary, active.breakdown, active.table);
        const personnel = createNativeNeedsList();
        const personnelDetails = document.createElement('details');
        personnelDetails.className = 'lssw-needs-section lssw-personnel-needs';
        personnelDetails.open = true;
        const personnelSummary = document.createElement('summary');
        const personnelNote = document.createElement('p');
        personnelNote.className = 'lssw-crew-note';
        const { code, labels: [, staffTitle, suppliesTitle] } = missionResourceLabels();
        const german = code === 'de';
        const dutch = code === 'nl';
        const locale = german ? 'de-DE' : dutch ? 'nl-NL' : 'en';
        personnelNote.textContent = german ? 'Bedarf → voraussichtlich offen. Besatzungsstärken können abweichen.'
            : dutch ? 'Benodigd → naar verwachting nog nodig. De bezetting kan afwijken.'
                : 'Required → estimated remaining. Actual crew sizes may vary.';
        personnelDetails.append(personnelSummary, personnelNote, personnel.list);
        const plannedPersonnel = planned?.personnel && createNativeNeedsList(planned.personnel.querySelector('dl'));
        const plannedSupplies = planned?.supplies && createNativeNeedsList(planned.supplies.querySelector('dl'));
        const plannedStaffEntries = (planned?.staff ?? []).map(({ label, value }) =>
            ({ label, amount: readCount(value), countText: value }));
        const plannedSupplyEntries = (planned?.resources ?? []).map(({ label, value }) => ({ label, countText: value }));
        if (plannedPersonnel) planned.personnel.insertBefore(personnelNote.cloneNode(true), plannedPersonnel.list);
        const scheduled = scheduledEntries.length ? createMissionVehicleNeedsTable(true, planned.details.querySelector('summary')) : undefined;
        if (scheduled) planned.details.append(scheduled.breakdown, scheduled.table);

        personnelSummary.textContent = staffTitle;
        const supplies = mountMissionSupplyReadouts(suppliesTitle);
        const sorting = document.createElement('label');
        sorting.className = 'lssw-need-sort';
        const selectSort = document.createElement('select');
        const sortLabels = german ? ['Bedarf sortieren', 'Spielreihenfolge', 'Alphabetisch', 'Menge absteigend']
            : dutch ? ['Behoeften sorteren', 'Spelvolgorde', 'Alfabetisch', 'Aantal aflopend']
                : ['Sort requirements', 'Game order', 'A to Z', 'Quantity descending'];
        sorting.append(sortLabels[0], selectSort);
        ['game', 'name', 'amount'].forEach((value, index) => selectSort.add(new Option(sortLabels[index + 1], value)));
        selectSort.addEventListener('change', () => queueRefresh());
        const order = (rows, label = row => row.label, amount = nativeNeedAmount) =>
            orderMissionNeeds(rows, selectSort.value, label, amount);
        let hiddenSource;
        let hiddenPersonnel;
        let vehicleOnlyNotice;
        const showOriginal = () => {
            hiddenSource?.classList.remove('lssw-mission-needs-source');
            hiddenSource = undefined;
        };
        const selectedSelector = ':is(#mission-form, #occupied) input.vehicle_checkbox:checked:enabled';
        const interactive = 'a, button, input, select, textarea, summary, [role="button"], [role="link"], [tabindex], [contenteditable], [onclick]';
        const isStatic = source => !source.matches(interactive) && !source.querySelector(interactive);
        const completeList = entries => entries.length && entries.every(requirement => requirement && !/[:：]/u.test(requirement.label));
        const relevant = `#missing_text, .mission_patient, #mission_vehicle_driving, #mission_vehicle_at_mission, #vehicle_amount, #mission-form, #occupied, ${supplies.supplySelector}`;
        const refresh = () => {
            // LSSM v4 replaces the native alert with its own UI, marked by data-raw-html.
            const nativeNotice = document.getElementById('missing_text');
            const enhanced = nativeNotice?.hasAttribute('data-raw-html');
            const notice = enhanced ? null : nativeNotice;
            const staffSource = notice?.querySelector(':scope > [data-requirement-type="personnel"]');
            if (planned?.personnel) planned.personnel.hidden = Boolean(enhanced || staffSource);
            if (planned?.supplies) planned.supplies.hidden = Boolean(enhanced || notice?.querySelector(':scope > [data-requirement-type="other"]'));
            const staffHeading = staffSource && nativeNeedsHeading(staffSource);
            const staffEntries = staffHeading ? parseActiveRequirements(staffSource) : [];
            const showPersonnel = completeList(staffEntries) && isStatic(staffSource);
            if (hiddenPersonnel && (hiddenPersonnel !== staffSource || !showPersonnel)) {
                hiddenPersonnel.classList.remove('lssw-mission-needs-source');
                hiddenPersonnel = undefined;
            }
            if (showPersonnel) {
                if (staffSource.previousElementSibling !== personnelDetails) staffSource.before(personnelDetails);
                staffSource.classList.add('lssw-mission-needs-source');
                hiddenPersonnel = staffSource;
            } else {
                personnelDetails.remove();
            }
            const supplyCount = supplies.sync(notice, order);
            if (plannedSupplies) plannedSupplies.update(order(plannedSupplyEntries));
            const source = notice?.querySelector('[data-requirement-type="vehicles"]');
            const entries = source ? parseActiveRequirements(source) : [];
            // Patients wait for the medical commander; show it with the vehicles when its type is known.
            const commander = patientCommander();
            if (commander?.types && patientsNeed(document, commander.label) &&
                !entries.some(entry => entry?.key === normalize(commander.label))) {
                entries.push({ ...createRequirement(commander.label, 1), types: commander.types, countText: '1' });
            }
            const activeEntries = entries.filter(requirement => requirement?.types);
            const partialActive = activeEntries.length < entries.length;
            const showAll = completeList(entries) && entries.every(entry => entry.types || knownLabels.has(entry.key) || !entry.label.includes(','));
            const hideSource = showAll && isStatic(source);
            const showActive = activeEntries.length || hideSource;
            if (planned?.details) planned.details.hidden = Boolean(enhanced || source);
            if (hiddenSource && (hiddenSource !== source || !hideSource)) showOriginal();

            const additionalPlannedNeeds = [planned?.personnel, planned?.supplies].some(section => section && !section.hidden);
            const onlyVehicles = hideSource && !partialActive && !additionalPlannedNeeds && [...notice.childNodes].every(node => {
                if (node instanceof Element) return node === source || node === activeDetails;
                return node.nodeType === Node.COMMENT_NODE || !node.textContent.trim();
            }) ? notice : undefined;
            if (onlyVehicles !== vehicleOnlyNotice) {
                vehicleOnlyNotice?.classList.remove('lssw-vehicle-only');
                onlyVehicles?.classList.add('lssw-vehicle-only');
                vehicleOnlyNotice = onlyVehicles;
            }
            if (!showActive) activeDetails.remove();
            openStrip.toggle(Boolean(showActive));
            const sortableNotice = Math.max(showActive ? entries.length : 0, showPersonnel ? staffEntries.length : 0, supplyCount) > 1;
            const sortablePlan = Math.max(planned?.details?.hidden ? 0 : scheduledEntries.length,
                planned?.personnel?.hidden ? 0 : plannedStaffEntries.length, planned?.supplies?.hidden ? 0 : plannedSupplyEntries.length) > 1;
            const sortHost = sortableNotice ? notice : sortablePlan
                ? [planned?.details, planned?.personnel, planned?.supplies].find(section => section && !section.hidden) : undefined;
            if (sortHost) {
                if (sortHost.previousElementSibling !== sorting) sortHost.before(sorting);
            } else {
                sorting.remove();
            }
            if (!showActive && !scheduled && !showPersonnel && !plannedPersonnel) return;

            const crewColumns = new Map();
            const readCrewSize = row => {
                const table = row?.closest('table');
                if (!table) return;
                if (!crewColumns.has(table)) {
                    const index = [...table.tHead?.rows[0]?.cells ?? []].findIndex(cell =>
                        /^(?:personal|besatzung|personeel|bezetting|crew|personnel)$/iu.test(cell.textContent.trim()));
                    crewColumns.set(table, index);
                }
                const cell = row.cells[crewColumns.get(table)];
                const size = cell?.getAttribute('sortvalue') ?? cell?.textContent.trim();
                if (/^\d{1,2}$/u.test(size ?? '')) return Number(size);
            };

            const readVehicles = (elements, status, seen) => Array.from(elements).flatMap(element => {
                const row = element.closest('tr');
                const type = element.getAttribute('vehicle_type_id') ?? row?.getAttribute('vehicle_type_id') ??
                    row?.querySelector('[vehicle_type_id]')?.getAttribute('vehicle_type_id') ?? '';
                if (!/^\d+$/u.test(type)) return [];
                const link = row?.querySelector(`a[href^="/vehicles/"], a[href^="${location.origin}/vehicles/"]`);
                const value = element.matches('input') ? element.value : row?.getAttribute('vehicle_id');
                const id = /^\d+$/u.test(value ?? '') ? value : link?.getAttribute('href').match(/\/vehicles\/(\d+)(?:[/?#]|$)/u)?.[1];
                if (id && seen.has(id)) return [];
                if (id) seen.add(id);
                return [{ type: Number(type), status, crew: readCrewSize(row) }];
            });
            const seen = new Set();
            const arrived = readVehicles(document.querySelectorAll('#mission_vehicle_at_mission tbody tr'), 'arrived', seen);
            const driving = readVehicles(document.querySelectorAll('#mission_vehicle_driving tbody tr'), 'driving', seen);
            const selected = readVehicles(document.querySelectorAll(selectedSelector), 'selected', seen);
            if (showPersonnel) {
                const projected = crewNeedRows(staffEntries, [...driving, ...selected], locale);
                personnel.update(order(projected));
                personnelNote.hidden = !projected.some(entry => entry.remaining !== undefined);
            }
            if (plannedPersonnel && !planned.personnel.hidden) {
                const projected = crewNeedRows(plannedStaffEntries, [...arrived, ...driving, ...selected], locale);
                plannedPersonnel.update(order(projected));
                planned.personnel.querySelector('.lssw-crew-note').hidden = !projected.some(entry => entry.remaining !== undefined);
            }
            if (scheduled && !source) scheduled.update(scheduledEntries, [...arrived, ...driving, ...selected],
                false, extraRolesByType, order);
            if (showActive) {
                active.update(showAll ? entries : activeEntries, [...driving, ...selected], partialActive && !hideSource, extraRolesByType, order);
                if (source.previousElementSibling !== activeDetails) source.before(activeDetails);
                if (hideSource && !hiddenSource) {
                    source.classList.add('lssw-mission-needs-source');
                    hiddenSource = source;
                }
            }
        };

        let frame;
        const queueRefresh = () => {
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                refresh();
            });
        };
        const observer = new MutationObserver(records => {
            if (records.some(({ target, addedNodes, removedNodes }) => {
                const element = /** @type {Element | null} */ (target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement);
                return (element?.closest(relevant) && (!element.closest('.lssw-needs-section') ||
                    element.closest(supplies.supplySelector))) ||
                    [...addedNodes, ...removedNodes].some(node => node.nodeType === Node.ELEMENT_NODE &&
                        (/** @type {Element} */ (node).matches(relevant) || /** @type {Element} */ (node).querySelector(relevant)));
            })) queueRefresh();
        });
        observer.observe(documentBody, { childList: true, subtree: true, characterData: true, attributes: true,
            attributeFilter: ['checked', 'disabled', 'vehicle_type_id', 'value', 'data-requirement-type', 'vehicle_id', 'sortvalue',
                'href', 'role', 'tabindex', 'contenteditable', 'onclick', 'data-raw-html'] });
        const onSelection = event => {
            if (event.target.closest('input.vehicle_checkbox, #mission-aao-group, #mission-form')) queueRefresh();
        };
        for (const type of ['change', 'click']) documentBody.addEventListener(type, onSelection, true);
        refresh();

        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const type of ['change', 'click']) documentBody.removeEventListener(type, onSelection, true);
            showOriginal();
            openStrip.destroy();
            vehicleOnlyNotice?.classList.remove('lssw-vehicle-only');
            supplies.restore();
            sorting.remove();
            hiddenPersonnel?.classList.remove('lssw-mission-needs-source');
            personnelDetails.remove();
            activeDetails.remove();
        };
    }

    // While the player scrolls the vehicle list, a compact copy of the open vehicle needs stays at the top of the
    // list. It appears only once the needs table has left the view and the list has reached the top, so it covers
    // only rows that have scrolled away. It overlays instead of shifting the list and is not a live region: the
    // table's own status already announces changes.
    function createOpenNeedsStrip(details, summary) {
        const { code } = missionResourceLabels();
        const [title, done, back, unknownMark] = {
            de: ['Noch offen', 'Alle Fahrzeuge abgedeckt', 'Zum Bedarf', '?'],
            nl: ['Nog nodig', 'Alle voertuigen gedekt', 'Naar behoeften', '?'],
        }[code] ?? ['Still needed', 'All vehicles covered', 'To requirements', '?'];
        const anchor = document.createElement('div');
        anchor.className = 'lssw-open-anchor';
        const strip = document.createElement('div');
        strip.className = 'lssw-open-strip';
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', title);
        strip.hidden = true;
        const heading = document.createElement('strong');
        heading.textContent = title;
        const list = document.createElement('ul');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = back;
        button.addEventListener('click', () => {
            details.open = true;
            summary.focus({ preventScroll: true });
            details.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
        strip.append(heading, list, button);
        anchor.append(strip);
        let column;
        let enabled = false;
        let passed = false;
        let hasItems = false;
        const stuck = () => anchor.isConnected &&
            anchor.getBoundingClientRect().top <= (parseFloat(getComputedStyle(anchor).top) || 0) + 1;
        const render = () => {
            const show = enabled && passed && hasItems && stuck();
            if (strip.hidden === !show) return;
            // Focus inside the strip moves back to the summary instead of disappearing with it.
            if (!show && strip.contains(document.activeElement)) summary.focus({ preventScroll: true });
            strip.hidden = !show;
            column?.style.setProperty('--lssw-open-strip-height', show ? `${strip.offsetHeight}px` : '0px');
        };
        const observer = new IntersectionObserver(([entry]) => {
            passed = !entry.isIntersecting && entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0) + 1;
            render();
        });
        let scrollFrame;
        const onScroll = () => {
            if (scrollFrame !== undefined || !passed) return;
            scrollFrame = requestAnimationFrame(() => {
                scrollFrame = undefined;
                render();
            });
        };
        return {
            toggle(on) {
                const next = on && document.getElementById('col_right');
                // A standalone mission page scrolls the document, but the game's container keeps overflow: auto,
                // which would hold the sticky strip in place. In a frame that container is the scroller itself.
                document.documentElement.classList.toggle('lssw-page-scroll', Boolean(next) && !inFrame);
                const list = next && next.querySelector('#mission-form');
                if (next && column !== next) {
                    column = next;
                    if (list) list.before(anchor);
                    else column.prepend(anchor);
                    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
                } else if (!next) {
                    window.removeEventListener('scroll', onScroll, { capture: true });
                    anchor.remove();
                    column?.style.removeProperty('--lssw-open-strip-height');
                    column = undefined;
                }
                enabled = Boolean(next);
                if (enabled) observer.observe(details);
                else observer.disconnect();
                render();
            },
            update(values) {
                const open = values.filter(row => row.open === null || row.open > 0);
                hasItems = values.length > 0;
                strip.toggleAttribute('data-done', !open.length);
                list.replaceChildren(...(open.length ? open : [{ label: done }]).map(row => {
                    const item = document.createElement('li');
                    if ('open' in row) {
                        const count = document.createElement('b');
                        count.textContent = row.open === null ? unknownMark : String(row.open);
                        item.append(count, ' ', row.label);
                    } else {
                        item.textContent = row.label;
                    }
                    return item;
                }));
                if (!strip.hidden) column?.style.setProperty('--lssw-open-strip-height', `${strip.offsetHeight}px`);
                render();
            },
            destroy() {
                observer.disconnect();
                window.removeEventListener('scroll', onScroll, { capture: true });
                if (scrollFrame !== undefined) cancelAnimationFrame(scrollFrame);
                document.documentElement.classList.remove('lssw-page-scroll');
                anchor.remove();
                column?.style.removeProperty('--lssw-open-strip-height');
            },
        };
    }

    function createMissionVehicleNeedsTable(scheduled, summary, onValues) {
        const { code, labels: [title] } = missionResourceLabels();
        const german = code === 'de';
        const dutch = code === 'nl';
        const status = document.createElement('span');
        status.className = 'lssw-summary-badge';
        status.setAttribute('role', 'status');
        summary.append(' ', status);
        const table = document.createElement('table');
        table.className = 'lssw-mission-needs';
        table.id = scheduled ? 'lssw-planned-vehicles' : 'lssw-active-vehicles';
        table.setAttribute('aria-label', title);
        const breakdown = document.createElement('button');
        breakdown.className = 'lssw-vehicle-breakdown';
        breakdown.type = 'button';
        breakdown.textContent = german ? 'Anfahrt und Auswahl' : dutch ? 'Aanrijdend en geselecteerd' : 'En route and selected';
        breakdown.setAttribute('aria-controls', table.id);
        breakdown.setAttribute('aria-expanded', 'false');
        breakdown.addEventListener('click', () => {
            breakdown.setAttribute('aria-expanded', String(table.toggleAttribute('data-breakdown')));
        });
        const explanation = table.createCaption();
        // Rows become grid items so wide windows can show two or three requirements side by side.
        // Explicit roles keep the table semantics that CSS display changes would otherwise drop.
        table.setAttribute('role', 'table');
        const head = table.createTHead();
        head.setAttribute('role', 'rowgroup');
        const header = head.insertRow();
        header.setAttribute('role', 'row');
        const captions = german ? ['Fahrzeugtyp', 'Bedarf', 'Anfahrt', 'Ausgewählt', 'Offen']
            : dutch ? ['Voertuigtype', 'Benodigd', 'Aanrijdend', 'Geselecteerd', 'Nog nodig']
                : ['Vehicle type', 'Required', 'En route', 'Selected', 'Still needed'];
        for (const caption of captions) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.setAttribute('role', 'columnheader');
            cell.textContent = caption;
            header.append(cell);
        }
        // Visual repeats of the header above the second and third column of requirements.
        for (let copy = 0; copy < 2; copy++) {
            const repeat = /** @type {HTMLTableRowElement} */ (header.cloneNode(true));
            repeat.className = 'lssw-need-head-copy';
            repeat.setAttribute('aria-hidden', 'true');
            head.append(repeat);
        }
        const body = table.createTBody();
        body.setAttribute('role', 'rowgroup');
        let previous;
        return { table, breakdown, title, update(requirements, vehicles, partial, extraRolesByType, order) {
            const rows = requirements.map(requirement => ({ ...requirement, assigned: [] }));
            const matchingOrder = rows.filter(row => row.types && Number.isSafeInteger(row.amount))
                .sort((a, b) => a.types.length - b.types.length);
            // Each role can fill one slot. Reassign flexible matches when they block another vehicle.
            // Process vehicles in status order so later selections never displace an assigned vehicle.
            const assign = (vehicle, extraRole, visited) => {
                const extraRoles = extraRolesByType.get(vehicle.type);
                for (const row of matchingOrder) {
                    if (visited.has(row) || !row.types.includes(vehicle.type) || extraRole !== Boolean(extraRoles?.has(row.key))) continue;
                    visited.add(row);
                    const assignment = { vehicle, extraRole };
                    if (row.assigned.length < row.amount) {
                        row.assigned.push(assignment);
                        return true;
                    }
                    const slot = row.assigned.findIndex(occupant => assign(occupant.vehicle, occupant.extraRole, visited));
                    if (slot < 0) continue;
                    row.assigned[slot] = assignment;
                    return true;
                }
                return false;
            };
            for (const vehicle of vehicles) {
                assign(vehicle, false, new Set());
                if (extraRolesByType.has(vehicle.type)) assign(vehicle, true, new Set());
            }

            const values = order(rows.map(({ label, amount, countText, types, assigned }) => {
                if (!types || !Number.isSafeInteger(amount)) return { label, open: null, amounts: [countText, '–', '–'] };
                const counts = { arrived: 0, driving: 0, selected: 0 };
                for (const { vehicle } of assigned) counts[vehicle.status]++;
                return { label, open: amount - assigned.length, amounts: [amount, counts.driving, counts.selected] };
            }), row => row.label, row => row.open ?? (Number(row.amounts[0]) || 0));
            breakdown.hidden = !matchingOrder.length;
            const locale = german ? 'de-DE' : dutch ? 'nl-NL' : 'en-GB';
            const signature = JSON.stringify([values, partial]);
            if (signature === previous) return;
            previous = signature;
            onValues?.(values, partial);
            const open = values.reduce((total, row) => total + (row.open ?? 0), 0);
            const unknown = values.filter(row => row.open === null).length;
            const isPartial = partial || unknown > 0 || !Number.isSafeInteger(open);
            const openText = `${Number.isSafeInteger(open) ? open.toLocaleString(locale) : '?'} ${german ? 'offen' : dutch ? 'nog nodig' : 'still needed'}`;
            // A row without a count check keeps the verified total visible and names how many rows are unchecked.
            const statusText = partial || !Number.isSafeInteger(open)
                ? (german ? 'Teilvorschau' : dutch ? 'Deeloverzicht' : 'Partial preview')
                : unknown ? `${openText} · ${unknown.toLocaleString(locale)} ${german ? 'ungeprüft' : dutch ? 'onbekend' : 'unchecked'}`
                    : openText;
            if (status.textContent !== statusText) status.textContent = statusText;
            status.dataset.open = String(isPartial || open > 0);
            const preview = german ? 'Vorschau mit ausgewählten Fahrzeugen.'
                : dutch ? 'Prognose inclusief geselecteerde voertuigen.' : 'Preview including selected vehicles.';
            const arrived = german ? 'Fahrzeuge vor Ort sind eingerechnet.'
                : dutch ? 'Voertuigen ter plaatse zijn meegerekend.' : 'Vehicles on scene are included.';
            const more = german ? 'Weitere Anforderungen stehen im Spieltext.'
                : dutch ? 'Andere vereisten staan in de speltekst.' : 'See the game notice for other requirements.';
            explanation.textContent = [preview, scheduled && arrived, partial && more].filter(Boolean).join(' ');
            // Two rows per column at least, up to three columns.
            table.dataset.columns = String(Math.min(3, Math.max(1, Math.ceil(values.length / 2))));
            body.replaceChildren(...values.map(({ label, open, amounts }) => {
                const row = document.createElement('tr');
                row.setAttribute('role', 'row');
                row.toggleAttribute('data-open', open > 0);
                row.toggleAttribute('data-unverified', open === null);
                const name = document.createElement('th');
                name.scope = 'row';
                name.setAttribute('role', 'rowheader');
                name.textContent = label;
                row.append(name);
                for (const amount of [...amounts, open ?? '–']) {
                    const cell = row.insertCell();
                    cell.setAttribute('role', 'cell');
                    cell.textContent = amount;
                }
                return row;
            }));
        } };
    }

    function mountScheduledMissionSummary(showFacts, showNeeds, columns) {
        const title = document.querySelector('.mission_header_info > #mission_general_info > #missionH1');
        if (!title) return;
        const generalInfo = title.parentElement;
        const countdown = document.querySelector('#col_left span[id^="mission_countdown_start_in"]');
        const startLabel = countdown?.previousSibling;
        const startEnd = countdown?.nextSibling;
        const start = startLabel?.nodeType === Node.TEXT_NODE &&
            /^([^:\uFF1A\r\n]+)[:\uFF1A]$/u.exec(startLabel.textContent.trim());
        if (!start || startEnd?.nodeName !== 'BR') return;

        /** @type {Array<{ label: string, value: string | Element, nodes: Node[] }>} */
        const facts = [{ label: start[1].trim(), value: countdown, nodes: [startLabel, countdown, startEnd] }];
        const groups = { vehicles: [], personnel: [], supplies: [] };
        const { code: lang, labels: [vehiclesTitle, personnelTitle, suppliesTitle, startTitle] } = missionResourceLabels();
        const factLabel = /^(?:dauer|verdienst|duration|reward|duur|verdiensten?|opbrengst)$/iu;
        const resourceLabel = /\b(?:wasser|schaummittel|sonderlöschmittel|pumpenleistung|water|foam|pumping process|schuim|svm|pomp\s*capaciteit)\b/iu;
        const personnelLabel = /\b(?:personal|einsatzkräfte|feuerwehrleute|polizisten|atemschutzgeräteträger|personnel|firefighters|police officers|staff|personeel|brandweerlieden|manschappen|handcrew|verzorger)\b/iu;
        let node = startEnd.nextSibling;
        while (node) {
            // Das native Countdown-Skript bleibt an seiner Position.
            if (node.nodeName === 'SCRIPT' || (node.nodeType === Node.TEXT_NODE && !node.textContent.trim())) {
                node = node.nextSibling;
                continue;
            }
            const end = node.nextSibling;
            if (node.nodeType !== Node.TEXT_NODE || end?.nodeName !== 'BR') break;
            const line = /^([^:\uFF1A\r\n]+)[:\uFF1A]([^\r\n]+)$/u.exec(node.textContent.trim());
            if (!line) break;
            const label = line[1].trim();
            const value = line[2].trim();
            if (factLabel.test(label) || (!['de', 'nl', 'en'].includes(lang) && facts.length < 3 && /\p{Nd}/u.test(value))) {
                if (!value) break;
                facts.push({ label, value, nodes: [node, end] });
            } else {
                const name = label.replace(/^(?:Benötigte[rsn]?|Required|Benodigde)\s+(?=\S)/iu, '');
                const group = resourceLabel.test(name) ? 'supplies' : personnelLabel.test(name) ? 'personnel' : 'vehicles';
                const quantity = '^\\d+(?:[.,\\p{Zs}]\\d{3})*';
                const valid = new RegExp(group === 'supplies'
                    ? `${quantity}(?:\\s*(?:l(?:\\.|iters?|itres?)?|gal\\.?|l/min|gal/min))?$`
                    : `${quantity}$`, 'iu').test(value);
                if (!valid) break;
                groups[group].push({ label: name, value, nodes: [node, end] });
            }
            node = end.nextSibling;
        }
        const restoreRows = [];
        const detach = nodes => {
            const marker = document.createComment('');
            const [first, ...rest] = nodes;
            first.replaceWith(marker);
            rest.forEach(item => item.remove());
            restoreRows.push(() => marker.replaceWith(...nodes));
        };
        const createList = (className, rows) => {
            const list = document.createElement('dl');
            list.className = className;
            for (const { label, value, nodes } of rows) {
                detach(nodes);

                const row = document.createElement('div');
                const term = document.createElement('dt');
                const description = document.createElement('dd');
                term.textContent = label;
                description.append(value);
                row.append(term, description);
                list.append(row);
            }
            return list;
        };
        let factList;
        let countdownWatch;
        if (showFacts) {
            factList = createList('lssw-scheduled-facts', facts);
            generalInfo.after(factList);
            const addStartTime = () => {
                const text = countdown.textContent.trim();
                if (!/^(?:\d+|\d+:\d{2}(?::\d{2})?)$/u.test(text)) return;
                const seconds = text.split(':').reduce((total, part) => total * 60 + Number(part), 0);
                if (seconds <= 0 || seconds > 7 * 86400) return;
                const now = new Date();
                const startAt = new Date(now.getTime() + seconds * 1000);
                const row = document.createElement('div');
                const label = document.createElement('dt');
                const value = document.createElement('dd');
                const time = document.createElement('time');
                label.textContent = startTitle;
                time.dateTime = startAt.toISOString();
                const sameDay = startAt.toDateString() === now.toDateString();
                time.textContent = new Intl.DateTimeFormat(/^[a-z]{2,3}$/u.test(lang) ? lang : gameTextLanguage(), {
                    ...(sameDay ? {} : { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit',
                }).format(startAt);
                value.append(time);
                row.append(label, value);
                factList.firstElementChild.after(row);
                countdownWatch.disconnect();
            };
            countdownWatch = new MutationObserver(addStartTime);
            countdownWatch.observe(countdown, { childList: true, characterData: true, subtree: true });
            addStartTime();
        }
        const section = (rows, caption, classes, listClass) => {
            if (!showNeeds || !rows.length) return undefined;
            const details = document.createElement('details');
            details.className = `lssw-needs-section ${classes}`;
            details.open = true;
            const toggle = document.createElement('summary');
            toggle.textContent = caption;
            details.append(toggle);
            if (listClass) details.append(createList(listClass, rows));
            else for (const { nodes } of rows) detach(nodes);
            (columns ?? countdown.closest('#col_left')).before(details);
            return details;
        };
        const details = section(groups.vehicles, vehiclesTitle, 'lssw-active-needs lssw-scheduled-mission');
        const personnel = section(groups.personnel, personnelTitle, 'lssw-personnel-needs', 'lssw-native-needs');
        const supplies = section(groups.supplies, suppliesTitle, 'lssw-supplies', 'lssw-native-needs');

        return {
            details,
            personnel,
            supplies,
            vehicles: details ? groups.vehicles : [],
            staff: personnel ? groups.personnel : [],
            resources: supplies ? groups.supplies : [],
            restore() {
                countdownWatch?.disconnect();
                restoreRows.forEach(restore => restore());
                factList?.remove();
                details?.remove();
                personnel?.remove();
                supplies?.remove();
            },
        };
    }
