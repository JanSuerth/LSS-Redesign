    // SimModus mission window (issue #131), built after the approved mockup (design/sim-mode/mockup.html). It runs
    // instead of the restyled window, never next to it. The game's own window stays in the page, hidden, with its
    // forms, inputs, hotkey handlers and live counters. The SimModus window draws its own top bar, mission column and
    // tabs from the game's markup and hands every game action to the game's own control: one deliberate press, one
    // native click (issue #85). Leaving the mode removes the window and shows the game's window again, untouched.
    // styleMissionWindow() runs before the translations part, so these parts use function declarations and their own
    // texts, never `strings`. Like every addition inside the game's windows, the texts follow the game's language.
    function simMissionTexts() {
        const english = {
            region: 'Sim mode mission window',
            standard: 'Standard window',
            standardTitle: 'Back to the standard mission window',
            previous: 'Previous', next: 'Next', remaining: count => `${count} more`, share: 'Share', shared: 'Shared', finish: 'Finish now', coins: 'Coins',
            finishTitle: 'Only own and event missions. The game asks before it spends coins.',
            finishNo: 'Not possible for alliance missions',
            progress: percent => `Progress ${percent} %`, timeLeft: 'Time left', start: 'Start', startsIn: 'in', duration: 'Duration', created: 'Created',
            profile: 'Open profile',
            state: { r: 'Unattended', y: 'In progress', g: 'Requirements met', b: 'Planned' },
            number: 'Mission number',
            mission: 'Mission', help: 'Help for this mission', expansion: 'Expansion',
            location: 'Location', alliance: 'Alliance', sharedValue: 'shared', notShared: 'not shared', patients: 'Patients',
            origin: 'Origin at station', openStation: 'Open station',
            credits: 'Ø Credits', creditsTitle: 'Average credits of this mission type', creditsEvent: factor => `Credits event: ${factor}`,
            missionType: 'Mission type', loadingType: 'Loading the mission type data …', possiblePatients: 'Possible patients', upTo: count => `up to ${count}`,
            transport: 'Transport', chances: 'Possibly needed', expansions: 'Can expand to', followups: 'Follow-up missions', typeMore: 'More about the mission type',
            needs: 'Requirements', missing: 'missing', needed: 'needed', byStart: 'on scene by the start', beforeStart: 'before start', afterStart: 'after start', pending: 'en route', met: 'met', allMet: 'All requirements met',
            needsVehicles: 'Vehicles', needsPersonnel: 'Personnel', needsOther: 'Other',
            response: 'Response', responseHint: 'applies to the next dispatch', siren: 'Lights and siren', noSiren: 'No lights or siren',
            toPatients: 'Open Patients tab', total: 'total', inTreatment: 'in treatment', openNeeds: 'with open needs',
            care: 'Care', careInfo: 'The game sets these needs from the affected people and the responders on scene.',
            scene: 'Situation on scene', sceneHint: 'on scene + en route', personnel: 'Personnel', water: 'Water', foam: 'Foam', pump: 'Pumping',
            column: 'Mission data', expand: 'Open the column',
            tabs: 'Mission sections',
            units: 'Assigned', vehicles: 'Vehicles', actions: 'Actions', log: 'Log',
            speakCount: count => `${count}× 5`,
            selected: 'Selected', after: 'still missing then', nothingMissing: 'nothing', suggest: 'Suggest',
            suggestTitle: 'Selects the nearest free vehicles for the open requirements. Does not dispatch.',
            clear: 'Clear selection', dispatch: 'Dispatch', dispatchNext: 'Dispatch and next', dispatchShare: 'Dispatch and share with the alliance',
            suggestionTag: 'Suggestion', forNeed: label => `for ${label}`, notLoaded: 'not among the loaded vehicles', loadMore: 'Load more',
            rules: 'ARR', matching: 'Matching', all: 'All', filterRules: 'Filter ARR …', more: count => `${count} more`, less: 'Show less',
            collapse: 'Hide ARR', expandRules: 'Show ARR', loadingRules: 'loading …', noMatchingRules: 'No ARR fits the free vehicles right now.', noRulesFound: 'No ARR found.',
            available: 'Available', fits: 'Matches requirements', fitsMark: '✓ matches · ', search: 'Search vehicle or station',
            vehicle: 'Vehicle', station: 'Station', travel: 'Response', add: name => `Select ${name}`, remove: name => `Deselect ${name}`,
            limited: 'Vehicle list limited', freeVehicles: 'free vehicles loaded', loaded: count => `${count} vehicles loaded, the game holds back more`,
            loadMoreVehicles: 'Load more vehicles', noVehicles: 'No free vehicle matches.',
            assigned: 'Assigned', enRoute: 'en route', onScene: 'on scene', personnelCount: 'personnel', recallAll: 'Recall all own units',
            crew: 'Crew', crewOf: (crew, max) => `Crew ${crew} of a standard maximum of ${max}`, progressCol: 'Progress', arrives: 'Arrives', speak: 'Handle transport request', recall: name => `Recall ${name}`,
            owner: 'Owner', planned: time => `Planned mission: every vehicle must be on scene by ${time}, or the mission fails without credits.`,
            noUnits: 'No vehicle assigned yet.',
            patientsTitle: 'Patients & affected people', patientsGroup: count => `Patients · ${count} · injured or ill, need EMS`,
            affectedGroup: count => `Affected · ${count} · unhurt, need care and catering`,
            name: 'Name', treatment: 'Treatment', weNeed: 'We need', running: 'running', stopped: 'stopped', waiting: 'waiting', cared: '✓ cared for',
            grouped: 'Grouped by need', single: 'Single', waitsFor: 'waiting for', moreInGroup: count => `… ${count} more in this group`,
            affected: 'affected', responders: 'responders on scene', toCare: 'to care for', searchPatient: 'Search patient …',
            allActions: 'All', open: 'Open', speakRequests: 'Transport requests', speakRequest: 'Transport request', recallGroup: 'Recall', vehicleGroup: 'Vehicles', allianceGroup: 'Alliance', missionGroup: 'Mission',
            searchActions: 'Search actions …', mustDo: 'must be done', oneAction: 'one game action per press', forDispatch: 'settings for this dispatch',
            since: 'waiting', availableState: 'available', done: 'done', paid: 'costs coins', perVehicle: 'per vehicle',
            maxDistance: 'Maximum distance', change: 'Change', onlyAvailable: 'Available only', showDone: 'Show done', distanceHint: 'The vehicle list reloads with this limit.',
            loadMoreHint: 'The vehicle list is limited', openHelp: 'Open help', helpHint: 'Requirements, credits, expansions',
            finishHint: 'Own and event missions only · the game asks in the browser', shareHint: 'Share with the alliance',
            noteClose: 'Close message',
            sharedHint: 'Shared with the alliance', standardHint: 'Shows the game\'s mission window with the standard layout',
            reload: 'Mission updated', reloadButton: 'Reload', noActions: 'No action matches.',
            write: 'Write a reply …', allianceChat: 'Post in alliance chat', templates: 'Templates', reply: 'Reply',
            replyTo: name => `Reply to ${name} with a mention`, send: 'Send: mission only', sendAlliance: 'Send: mission + alliance chat',
            sendKey: 'Ctrl+Enter', you: 'You', noReplies: 'No replies yet.', notSharedLog: 'Replies are possible once the mission is shared.',
            templatesHint: 'Variables are filled in when inserting', editTemplates: 'Edit templates', doneEditing: 'Done',
            templateName: 'Name', templateText: 'Text with {mission}, {address}, {missing} …', saveTemplate: 'Save',
            deleteTemplate: name => `Delete template “${name}”`, noTemplates: 'No templates yet.',
            variables: 'Variables', variableList: '{mission} {address} {progress} {missing} {remaining} {arrival} {patients} {my_vehicles}',
            defaultTemplates: [
                { name: 'Status', text: '{mission} at {address}: {progress} done, still missing {missing}.' },
                { name: 'On my way', text: '{my_vehicles} en route, arriving in {arrival}.' },
            ],
        };
        const german = {
            region: 'SimModus-Einsatzfenster',
            standard: 'Standardfenster',
            standardTitle: 'Zurück zum Standard-Einsatzfenster',
            previous: 'Vorheriger', next: 'Nächster', remaining: count => `noch ${count}`, share: 'Freigeben', shared: 'Freigegeben', finish: 'Abschließen', coins: 'Coins',
            finishTitle: 'Nur eigene und Event-Einsätze. Das Spiel fragt, bevor es Coins ausgibt.',
            finishNo: 'Bei Verbandseinsätzen nicht möglich',
            progress: percent => `Fortschritt ${percent} %`, timeLeft: 'Restzeit', start: 'Beginn', startsIn: 'in', duration: 'Dauer', created: 'Eingegangen',
            profile: 'Profil öffnen',
            state: { r: 'Unbearbeitet', y: 'In Bearbeitung', g: 'Bedarf erfüllt', b: 'Geplant' },
            number: 'Einsatznummer',
            mission: 'Einsatz', help: 'Hilfe zu diesem Einsatz', expansion: 'Erweiterung',
            location: 'Einsatzort', alliance: 'Verband', sharedValue: 'freigegeben', notShared: 'nicht freigegeben', patients: 'Patienten',
            origin: 'Entstanden bei Wache', openStation: 'Wache öffnen',
            credits: 'Ø Credits', creditsTitle: 'Credits im Durchschnitt für diesen Einsatztyp', creditsEvent: factor => `Credits-Aktion: ${factor}`,
            missionType: 'Einsatztyp', loadingType: 'Einsatztyp-Daten werden geladen …', possiblePatients: 'Mögliche Patienten', upTo: count => `bis ${count}`,
            transport: 'Transport', chances: 'Eventuell benötigt', expansions: 'Ausbreitung', followups: 'Folgeeinsätze', typeMore: 'Mehr zum Einsatztyp',
            needs: 'Bedarf', missing: 'fehlt', needed: 'benötigt', byStart: 'bis Beginn vor Ort', beforeStart: 'vor Beginn', afterStart: 'nach Beginn', pending: 'anfahrend', met: 'erfüllt', allMet: 'Alle Anforderungen erfüllt',
            needsVehicles: 'Fahrzeuge', needsPersonnel: 'Personal', needsOther: 'Sonstiges',
            response: 'Anfahrt', responseHint: 'gilt für die nächste Alarmierung', siren: 'Mit Sondersignal', noSiren: 'Ohne Sondersignal',
            toPatients: 'Zum Tab Patienten', total: 'gesamt', inTreatment: 'in Behandlung', openNeeds: 'mit offenem Bedarf',
            care: 'Betreuung', careInfo: 'Das Spiel bestimmt diesen Bedarf aus Betroffenen und Einsatzkräften vor Ort.',
            scene: 'Lage vor Ort', sceneHint: 'vor Ort + anfahrend', personnel: 'Personal', water: 'Wasser', foam: 'Schaum', pump: 'Pumpen',
            column: 'Einsatzdaten', expand: 'Spalte ausklappen',
            tabs: 'Einsatzbereiche',
            units: 'Im Einsatz', vehicles: 'Fahrzeuge', actions: 'Maßnahmen', log: 'Dokumentation',
            speakCount: count => `${count}× 5`,
            selected: 'Vorgemerkt', after: 'danach fehlt', nothingMissing: 'nichts', suggest: 'Vorschlag',
            suggestTitle: 'Wählt die nächsten freien Fahrzeuge für den offenen Bedarf aus. Alarmiert nicht.',
            clear: 'Auswahl leeren', dispatch: 'Alarmieren', dispatchNext: 'Alarmieren und weiter', dispatchShare: 'Alarmieren und im Verband freigeben',
            suggestionTag: 'Vorschlag', forNeed: label => `für ${label}`, notLoaded: 'nicht unter den geladenen Fahrzeugen', loadMore: 'Mehr laden',
            rules: 'AAO', matching: 'Passend', all: 'Alle', filterRules: 'AAO filtern …', more: count => `${count} weitere`, less: 'Weniger zeigen',
            collapse: 'AAO ausblenden', expandRules: 'AAO einblenden', loadingRules: 'wird geladen …', noMatchingRules: 'Gerade passt keine AAO zu den freien Fahrzeugen.', noRulesFound: 'Keine AAO gefunden.',
            available: 'Verfügbar', fits: 'Passt zum Bedarf', fitsMark: '✓ passt · ', search: 'Fahrzeug oder Wache suchen',
            vehicle: 'Fahrzeug', station: 'Wache', travel: 'Anfahrt', add: name => `${name} vormerken`, remove: name => `${name} nicht mehr vormerken`,
            limited: 'Fahrzeuganzeige begrenzt', freeVehicles: 'freie Fahrzeuge geladen', loaded: count => `${count} Fahrzeuge geladen, das Spiel hält weitere zurück`,
            loadMoreVehicles: 'Mehr Fahrzeuge laden', noVehicles: 'Kein freies Fahrzeug passt.',
            assigned: 'Im Einsatz', enRoute: 'anfahrend', onScene: 'vor Ort', personnelCount: 'Kräfte', recallAll: 'Alle eigenen rückalarmieren',
            crew: 'Besatzung', crewOf: (crew, max) => `Besatzung ${crew} von regulär max. ${max}`, progressCol: 'Verlauf', arrives: 'Ankunft', speak: 'Sprechwunsch bearbeiten', recall: name => `${name} rückalarmieren`,
            owner: 'Besitzer', planned: time => `Geplanter Einsatz: Alle Fahrzeuge müssen bis ${time} vor Ort sein, sonst scheitert er ohne Credits.`,
            noUnits: 'Noch kein Fahrzeug im Einsatz.',
            patientsTitle: 'Patienten & Betroffene', patientsGroup: count => `Patienten · ${count} · verletzt oder krank, brauchen Rettungsdienst`,
            affectedGroup: count => `Betroffene · ${count} · unverletzt, brauchen Betreuung und Verpflegung`,
            name: 'Name', treatment: 'Behandlung', weNeed: 'Wir benötigen', running: 'läuft', stopped: 'gestoppt', waiting: 'wartet', cared: '✓ versorgt',
            grouped: 'Gruppiert nach Bedarf', single: 'Einzeln', waitsFor: 'wartet auf', moreInGroup: count => `… ${count} weitere in dieser Gruppe`,
            affected: 'Betroffene', responders: 'Einsatzkräfte vor Ort', toCare: 'zu versorgen', searchPatient: 'Patient suchen …',
            allActions: 'Alle', open: 'Offen', speakRequests: 'Sprechwünsche', speakRequest: 'Sprechwunsch', recallGroup: 'Rückalarm', vehicleGroup: 'Fahrzeuge', allianceGroup: 'Verband', missionGroup: 'Einsatz',
            searchActions: 'Maßnahme suchen …', mustDo: 'muss erledigt werden', oneAction: 'je Klick genau eine Spielaktion', forDispatch: 'Einstellungen für diese Alarmierung',
            since: 'wartet', availableState: 'verfügbar', done: 'erledigt', paid: 'kostenpflichtig', perVehicle: 'pro Fahrzeug',
            maxDistance: 'Maximale Entfernung', change: 'Ändern', onlyAvailable: 'Nur verfügbare', showDone: 'Erledigte zeigen', distanceHint: 'Die Fahrzeugliste lädt mit dieser Grenze neu.',
            loadMoreHint: 'Fahrzeuganzeige ist begrenzt', openHelp: 'Hilfe öffnen', helpHint: 'Anforderungen, Credits, Erweiterungen',
            finishHint: 'Nur eigene und Event-Einsätze · Spiel fragt im Browser nach', shareHint: 'Im Verband freigeben',
            noteClose: 'Meldung schließen',
            sharedHint: 'Im Verband freigegeben', standardHint: 'Zeigt das Einsatzfenster des Spiels im Standard-Layout',
            reload: 'Einsatz aktualisiert', reloadButton: 'Neu laden', noActions: 'Keine Maßnahme passt.',
            write: 'Rückmeldung schreiben …', allianceChat: 'Im Verbandschat posten', templates: 'Vorlagen', reply: 'Antworten',
            replyTo: name => `${name} mit @Erwähnung antworten`, send: 'Senden: nur Einsatz', sendAlliance: 'Senden: Einsatz + Verbandschat',
            sendKey: 'Strg+Enter', you: 'Du', noReplies: 'Noch keine Rückmeldungen.', notSharedLog: 'Rückmeldungen gibt es, sobald der Einsatz freigegeben ist.',
            templatesHint: 'Variablen werden beim Einfügen ersetzt', editTemplates: 'Vorlagen bearbeiten', doneEditing: 'Fertig',
            templateName: 'Name', templateText: 'Text mit {einsatz}, {ort}, {fehlt} …', saveTemplate: 'Speichern',
            deleteTemplate: name => `Vorlage „${name}“ löschen`, noTemplates: 'Noch keine Vorlagen.',
            variables: 'Variablen', variableList: '{einsatz} {ort} {fortschritt} {fehlt} {restzeit} {ankunft} {patienten} {meine_fahrzeuge}',
            defaultTemplates: [
                { name: 'Lagemeldung', text: '{einsatz} in {ort}: {fortschritt} erledigt, es fehlen noch {fehlt}.' },
                { name: 'Bin unterwegs', text: '{meine_fahrzeuge} auf Anfahrt, Ankunft in {ankunft}.' },
            ],
        };
        const dutch = {
            region: 'SimModus-inzetvenster',
            standard: 'Standaardvenster',
            standardTitle: 'Terug naar het standaard inzetvenster',
            previous: 'Vorige', next: 'Volgende', remaining: count => `nog ${count}`, share: 'Vrijgeven', shared: 'Vrijgegeven', finish: 'Direct afronden', coins: 'Coins',
            finishTitle: 'Alleen eigen en evenementinzetten. Het spel vraagt het eerst voordat het coins uitgeeft.',
            finishNo: 'Niet mogelijk bij teaminzetten',
            progress: percent => `Voortgang ${percent} %`, timeLeft: 'Resterende tijd', start: 'Begin', startsIn: 'over', duration: 'Duur', created: 'Begonnen',
            profile: 'Profiel openen',
            state: { r: 'Onbehandeld', y: 'In behandeling', g: 'Benodigdheden gedekt', b: 'Gepland' },
            number: 'Inzetnummer',
            mission: 'Inzet', help: 'Hulp bij deze inzet', expansion: 'Uitbreiding',
            location: 'Locatie', alliance: 'Team', sharedValue: 'gedeeld', notShared: 'niet gedeeld', patients: 'Patiënten',
            origin: 'Ontstaan bij post', openStation: 'Post openen',
            credits: 'Ø Credits', creditsTitle: 'Gemiddeld aantal credits voor dit inzettype', creditsEvent: factor => `Creditsactie: ${factor}`,
            missionType: 'Inzettype', loadingType: 'Gegevens van het inzettype worden geladen …', possiblePatients: 'Mogelijke patiënten', upTo: count => `tot ${count}`,
            transport: 'Transport', chances: 'Mogelijk benodigd', expansions: 'Uitbreiding', followups: 'Vervolginzetten', typeMore: 'Meer over het inzettype',
            needs: 'Benodigdheden', missing: 'ontbreekt', needed: 'nodig', byStart: 'ter plaatse voor begin', beforeStart: 'voor begin', afterStart: 'na begin', pending: 'onderweg', met: 'gedekt', allMet: 'Aan alle voorwaarden voldaan',
            needsVehicles: 'Voertuigen', needsPersonnel: 'Personeel', needsOther: 'Overig',
            response: 'Aanrijden', responseHint: 'geldt voor de volgende alarmering', siren: 'Prio 1', noSiren: 'Prio 2',
            toPatients: 'Naar tabblad Patiënten', total: 'totaal', inTreatment: 'in behandeling', openNeeds: 'met openstaande behoefte',
            care: 'Verzorging', careInfo: 'Het spel bepaalt deze behoefte uit de getroffenen en de hulpverleners ter plaatse.',
            scene: 'Situatie ter plaatse', sceneHint: 'ter plaatse + onderweg', personnel: 'Personeel', water: 'Water', foam: 'Schuim', pump: 'Pompen',
            column: 'Inzetgegevens', expand: 'Kolom uitklappen',
            tabs: 'Onderdelen van de inzet',
            units: 'Ingezet', vehicles: 'Voertuigen', actions: 'Maatregelen', log: 'Documentatie',
            speakCount: count => `${count}× 5`,
            selected: 'Geselecteerd', after: 'daarna ontbreekt nog', nothingMissing: 'niets', suggest: 'Voorstel',
            suggestTitle: 'Selecteert de dichtstbijzijnde vrije voertuigen voor wat nog nodig is. Alarmeert niet.',
            clear: 'Selectie wissen', dispatch: 'Alarmeren', dispatchNext: 'Alarmeren en volgende', dispatchShare: 'Alarmeren en met het team delen',
            suggestionTag: 'Voorstel', forNeed: label => `voor ${label}`, notLoaded: 'niet bij de geladen voertuigen', loadMore: 'Meer laden',
            rules: 'Uitrukvoorstel', matching: 'Passend', all: 'Alle', filterRules: 'Uitrukvoorstellen filteren …', more: count => `${count} meer`, less: 'Minder tonen',
            collapse: 'Uitrukvoorstellen verbergen', expandRules: 'Uitrukvoorstellen tonen', loadingRules: 'wordt geladen …', noMatchingRules: 'Er past nu geen uitrukvoorstel bij de vrije voertuigen.', noRulesFound: 'Geen uitrukvoorstel gevonden.',
            available: 'Beschikbaar', fits: 'Past bij benodigdheden', fitsMark: '✓ past · ', search: 'Voertuig of post zoeken',
            vehicle: 'Voertuig', station: 'Post', travel: 'Aanrijden', add: name => `${name} selecteren`, remove: name => `${name} deselecteren`,
            limited: 'Voertuigweergave beperkt', freeVehicles: 'vrije voertuigen geladen', loaded: count => `${count} voertuigen geladen, het spel houdt er meer achter`,
            loadMoreVehicles: 'Meer voertuigen laden', noVehicles: 'Geen vrij voertuig past.',
            assigned: 'Ingezet', enRoute: 'onderweg', onScene: 'ter plaatse', personnelCount: 'hulpverleners', recallAll: 'Alle eigen eenheden terugalarmeren',
            crew: 'Bemanning', crewOf: (crew, max) => `Bemanning ${crew} van standaard max. ${max}`, progressCol: 'Verloop', arrives: 'Aankomst', speak: 'Spraakaanvraag afhandelen', recall: name => `${name} terugalarmeren`,
            owner: 'Eigenaar', planned: time => `Geplande inzet: alle voertuigen moeten om ${time} ter plaatse zijn, anders mislukt de inzet zonder credits.`,
            noUnits: 'Nog geen voertuig ingezet.',
            patientsTitle: 'Patiënten & getroffenen', patientsGroup: count => `Patiënten · ${count} · gewond of ziek, hebben ambulancezorg nodig`,
            affectedGroup: count => `Getroffenen · ${count} · ongedeerd, hebben verzorging nodig`,
            name: 'Naam', treatment: 'Behandeling', weNeed: 'Wij hebben nodig', running: 'loopt', stopped: 'gestopt', waiting: 'wacht', cared: '✓ verzorgd',
            grouped: 'Gegroepeerd op behoefte', single: 'Afzonderlijk', waitsFor: 'wacht op', moreInGroup: count => `… nog ${count} in deze groep`,
            affected: 'getroffenen', responders: 'hulpverleners ter plaatse', toCare: 'te verzorgen', searchPatient: 'Patiënt zoeken …',
            allActions: 'Alle', open: 'Open', speakRequests: 'Spraakaanvragen', speakRequest: 'Spraakaanvraag', recallGroup: 'Terugalarmeren', vehicleGroup: 'Voertuigen', allianceGroup: 'Team', missionGroup: 'Inzet',
            searchActions: 'Maatregel zoeken …', mustDo: 'moet worden afgehandeld', oneAction: 'per klik precies één spelactie', forDispatch: 'instellingen voor deze alarmering',
            since: 'wacht', availableState: 'beschikbaar', done: 'afgehandeld', paid: 'kost coins', perVehicle: 'per voertuig',
            maxDistance: 'Maximale afstand', change: 'Wijzigen', onlyAvailable: 'Alleen beschikbaar', showDone: 'Afgeronde tonen', distanceHint: 'De voertuiglijst laadt opnieuw met deze grens.',
            loadMoreHint: 'Voertuigweergave is beperkt', openHelp: 'Hulp openen', helpHint: 'Benodigdheden, credits, uitbreidingen',
            finishHint: 'Alleen eigen en evenementinzetten · het spel vraagt het in de browser', shareHint: 'Met het team delen',
            noteClose: 'Melding sluiten',
            sharedHint: 'Met het team gedeeld', standardHint: 'Toont het inzetvenster van het spel in de standaardweergave',
            reload: 'Inzet bijgewerkt', reloadButton: 'Opnieuw laden', noActions: 'Geen maatregel past.',
            write: 'Terugmelding schrijven …', allianceChat: 'In teamchat plaatsen', templates: 'Sjablonen', reply: 'Beantwoorden',
            replyTo: name => `${name} beantwoorden met een vermelding`, send: 'Verzenden: alleen inzet', sendAlliance: 'Verzenden: inzet + teamchat',
            sendKey: 'Ctrl+Enter', you: 'Jij', noReplies: 'Nog geen terugmeldingen.', notSharedLog: 'Terugmeldingen zijn mogelijk zodra de inzet gedeeld is.',
            templatesHint: 'Variabelen worden bij het invoegen ingevuld', editTemplates: 'Sjablonen bewerken', doneEditing: 'Klaar',
            templateName: 'Naam', templateText: 'Tekst met {inzet}, {locatie}, {ontbreekt} …', saveTemplate: 'Opslaan',
            deleteTemplate: name => `Sjabloon „${name}” verwijderen`, noTemplates: 'Nog geen sjablonen.',
            variables: 'Variabelen', variableList: '{inzet} {locatie} {voortgang} {ontbreekt} {resterend} {aankomst} {patienten} {mijn_voertuigen}',
            defaultTemplates: [
                { name: 'Situatie', text: '{inzet} op {locatie}: {voortgang} gedaan, er ontbreekt nog {ontbreekt}.' },
                { name: 'Onderweg', text: '{mijn_voertuigen} onderweg, aankomst over {aankomst}.' },
            ],
        };
        return { de: german, nl: dutch }[gameTextLanguage()] ?? english;
    }

    /** Styles of the SimModus window, added once with the mission styles and scoped to body.lssw-sim. */
    function simMissionStyles() {
        return missionDesignStyles() + simWindowStyles();
    }

    /**
     * Creates an element with a class and children. Strings become text.
     * @param {string} tag
     * @param {string} [className]
     * @param {...(Node | string | false | null | undefined)} children
     */
    function simElement(tag, className, ...children) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        for (const child of children) if (child) node.append(child);
        if (tag === 'button') /** @type {HTMLButtonElement} */ (node).type = 'button';
        return node;
    }

    /** Replaces the text of a node only when it changed, so screen readers and observers stay calm. */
    function simSetText(node, text) {
        if (node.textContent !== text) node.textContent = text;
    }

    /**
     * Keeps a parent's children in step with a list: one element per key, created once, updated on every call and
     * moved into the list's order. Focus and hover stay on the same element while the game ticks.
     * @template [T=any]
     * @param {Element} parent
     * @param {T[]} items
     * @param {(item: T) => string} keyOf
     * @param {(item: T) => Element} create
     * @param {(node: any, item: T) => void} update
     */
    function simSync(parent, items, keyOf, create, update) {
        // Mission pages stop before statements of later parts run, so the store starts here.
        simSync.nodes ??= new WeakMap();
        const store = simSync.nodes.get(parent) ?? new Map();
        simSync.nodes.set(parent, store);
        const keep = new Set();
        let previous = null;
        for (const item of items) {
            const key = keyOf(item);
            keep.add(key);
            let node = store.get(key);
            if (!node) {
                node = create(item);
                store.set(key, node);
            }
            update(node, item);
            const expected = previous ? previous.nextSibling : parent.firstChild;
            if (expected !== node) {
                if (previous) previous.after(node);
                else parent.prepend(node);
            }
            previous = node;
        }
        for (const [key, node] of store) {
            if (!keep.has(key)) {
                node.remove();
                store.delete(key);
            }
        }
    }
    /** @type {WeakMap<Element, Map<string, Element>> | undefined} */
    simSync.nodes = undefined;

    /**
     * Mounts the SimModus window and returns its teardown.
     * @param {() => void} leave switches the player back to the standard window
     */
    function mountSimMission(leave) {
        const texts = simMissionTexts();
        const container = document.getElementById('iframe-inside-container') ?? documentBody;
        const h = simElement;
        const cleanup = [];
        const shell = h('section');
        shell.id = 'lssw-sim';
        shell.lang = gameTextLanguage();
        shell.setAttribute('aria-label', texts.region);
        shell.style.setProperty('--sm-fit-label', JSON.stringify(texts.fitsMark));

        let model = readSimModel();
        // One deliberate press, one click on the game's own control. Presses from scripts are ignored.
        const act = (find, before) => event => {
            if (!event.isTrusted) return;
            const node = find();
            if (!(node instanceof HTMLElement) || node.matches(':disabled, .disabled, [aria-disabled="true"]')) return;
            before?.();
            node.click();
            schedule();
        };
        const session = {
            get(key, fallback) {
                try { return sessionStorage.getItem(`lssw-sim-${key}`) ?? fallback; } catch { return fallback; }
            },
            set(key, value) {
                try { sessionStorage.setItem(`lssw-sim-${key}`, value); } catch {}
            },
        };
        const context = {
            texts, h, act, session, shell, cleanup,
            icon: simIcon,
            model: () => model,
            select: (key, focus) => select(key, focus),
            refresh: () => schedule(),
            leave: () => {
                const title = document.getElementById('missionH1');
                leave();
                // The SimModus window is gone now. Keep the keyboard in the mission instead of at the page start.
                if (title && !title.hasAttribute('tabindex')) {
                    title.tabIndex = -1;
                    title.addEventListener('blur', () => title.removeAttribute('tabindex'), { once: true });
                }
                title?.focus({ preventScroll: true });
            },
            picks: new Set(),
            suggested: false,
        };

        const top = simTopBar(context);
        const notes = simGameNotes(container);
        const left = simMissionColumn(context);
        const right = h('div', 'sm-right');
        const tabList = h('div', 'sm-tabs');
        tabList.setAttribute('role', 'tablist');
        tabList.setAttribute('aria-label', texts.tabs);
        right.append(tabList);
        const body = h('div', 'sm-bd', left.node, right);
        shell.append(top.node, body);

        const views = [
            ['units', 'truck', texts.units, simAssignedView(context)],
            ['vehicles', 'binoculars', texts.vehicles, simVehiclesView(context)],
            ['patients', 'users', texts.patients, simPatientsView(context)],
            ['actions', 'list-checks', texts.actions, simActionsView(context)],
            ['log', 'notebook', texts.log, simLogView(context)],
        ];
        const tabs = new Map();
        for (const [key, iconName, label, view] of views) {
            const tab = h('button', 'sm-tab', simIcon(iconName), h('span', 'sm-lb', label));
            tab.id = `lssw-sim-tab-${key}`;
            tab.dataset.tab = key;
            tab.title = label;
            tab.setAttribute('role', 'tab');
            const counts = [h('span', 'sm-cnt'), h('span', 'sm-cnt')];
            tab.append(...counts);
            const panel = h('div', 'sm-pane');
            panel.id = `lssw-sim-panel-${key}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            panel.append(...view.nodes);
            tab.setAttribute('aria-controls', panel.id);
            tabList.append(tab);
            right.append(panel);
            tabs.set(key, { tab, panel, view, counts, label });
        }

        const select = (key, focus) => {
            const chosen = tabs.get(key) && !tabs.get(key).tab.hidden ? key : 'vehicles';
            for (const [name, { tab, panel }] of tabs) {
                const active = name === chosen;
                tab.setAttribute('aria-selected', String(active));
                tab.tabIndex = active ? 0 : -1;
                panel.hidden = !active;
            }
            session.set('tab', chosen);
            if (focus) tabs.get(chosen).tab.focus();
        };
        tabList.addEventListener('click', event => {
            const tab = event.target instanceof Element ? event.target.closest('.sm-tab') : null;
            if (tab instanceof HTMLElement) select(tab.dataset.tab, true);
        });
        tabList.addEventListener('keydown', event => {
            const list = [...tabs.values()].filter(({ tab }) => !tab.hidden);
            const index = list.findIndex(({ tab }) => tab === document.activeElement);
            const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 }[event.key];
            if (index < 0 || next === undefined) return;
            event.preventDefault();
            select(list[(next + list.length) % list.length].tab.dataset.tab, true);
        });

        const refresh = () => {
            model = readSimModel();
            shell.dataset.tone = model.state;
            top.update(model);
            const note = notes.read();
            if (note) top.note(note);
            if (/** @type {HTMLElement | null} */ (tabList.querySelector('[aria-selected="true"]'))?.hidden) select('vehicles');
            left.update(model);
            for (const { tab, view, counts, label } of tabs.values()) {
                view.update(model);
                const badges = view.counts(model);
                counts.forEach((count, index) => {
                    const badge = badges[index];
                    simSetText(count, badge?.text ?? '');
                    count.className = `sm-cnt${badge?.tone ? ` sm-${badge.tone}` : ''}`;
                    if (badge?.label) count.title = badge.label;
                    else count.removeAttribute('title');
                });
                tab.hidden = view.hidden?.(model) ?? false;
                const alarm = view.alarm?.(model) ?? false;
                tab.toggleAttribute('data-alarm', alarm && tab.getAttribute('aria-selected') !== 'true');
            }
        };
        let queued = false;
        function schedule() {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                if (shell.isConnected) refresh();
            });
        }
        // One observer for the game's whole window: its counters, tables, notices and forms. Changes inside the
        // SimModus window itself do not count.
        const watcher = new MutationObserver(records => {
            if (records.some(record => !shell.contains(record.target))) schedule();
        });
        watcher.observe(container, { childList: true, subtree: true, characterData: true, attributes: true,
            attributeFilter: ['class', 'style', 'src', 'value', 'disabled', 'data-original-title', 'title'] });
        const bottom = document.getElementById('iframe-bottom-content');
        if (bottom) watcher.observe(bottom, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'disabled'] });
        // A checkbox's ticked state is a property, not an attribute.
        const onChange = () => schedule();
        document.addEventListener('change', onChange, true);

        if (container === documentBody) container.prepend(shell);
        else container.append(shell);
        refresh();
        select(session.get('tab', 'vehicles'));

        return () => {
            watcher.disconnect();
            document.removeEventListener('change', onChange, true);
            for (const undo of cleanup.reverse()) undo();
            shell.remove();
        };
    }

    /** The top bar: mission navigation, share and finish, progress, creation, state and number. */
    function simTopBar({ texts, h, act, icon, leave }) {
        const node = h('div', 'sm-top');
        const tb = (iconName, label, find, extra) => {
            const button = h('button', 'sm-tb', iconName && icon(iconName), h('span', 'sm-lb', label), extra);
            button.title = label;
            button.addEventListener('click', act(find));
            return button;
        };
        // The game shows how many missions lie before and after this one in its navigation buttons.
        const previousCount = h('span', 'sm-cnt');
        const nextCount = h('span', 'sm-cnt');
        const previous = tb('caret-left', texts.previous, () => document.getElementById('mission_previous_mission_btn'), previousCount);
        const next = h('button', 'sm-tb sm-split', h('span', 'sm-lb', texts.next), nextCount, icon('caret-right'));
        next.title = texts.next;
        next.addEventListener('click', act(() => document.getElementById('mission_next_mission_btn')));
        const share = tb('share-network', texts.share, () => readSimModel().controls.share);
        const coin = h('span', 'sm-coin', icon('coins-fill'), texts.coins);
        const finish = tb('flag-checkered', texts.finish, () => document.getElementById('mission_finish_now_btn'), coin);
        const keys = simGameKeys();
        simKeyHint(previous, keys.previous);
        simKeyHint(next, keys.next);

        const progressMeta = h('div', 'sm-meta sm-pw');
        const bar = h('div', 'sm-prog');
        const fill = h('i');
        const pct = h('b', 'sm-pct');
        bar.append(fill, pct);
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', '100');
        const rest = h('b', 'sm-mono');
        const restBox = h('span', 'sm-rz', h('span', 'sm-lb', `${texts.timeLeft} `), rest);
        restBox.title = texts.timeLeft;
        progressMeta.append(bar, restBox);
        const planMeta = h('div', 'sm-meta sm-plan-meta');
        const planStart = h('b');
        const planIn = h('b');
        planIn.style.color = 'var(--sm-info-t)';
        const planDuration = h('b');
        const planDurationBox = h('span', '', `${texts.duration} `, planDuration);
        planMeta.append(h('span', '', `${texts.start} `, planStart), h('span', '', `${texts.startsIn} `, planIn), planDurationBox);

        const createdMeta = h('div', 'sm-meta');
        const created = h('span', 'sm-gen', icon('plus-circle'));
        const createdTime = h('span');
        const creator = h('a', 'sm-ulink');
        creator.title = texts.profile;
        created.append(createdTime, creator);
        createdMeta.append(created);
        const state = h('div', 'sm-state');
        state.setAttribute('role', 'status');
        const stateIcon = h('span');
        const stateText = h('span');
        state.append(stateIcon, stateText);
        const number = h('div', 'sm-mid');
        number.title = texts.number;
        const standard = h('button', 'sm-std', icon('app-window'));
        standard.title = texts.standardTitle;
        standard.setAttribute('aria-label', texts.standardTitle);
        standard.addEventListener('click', leave);
        // The game's message after a dispatch, for a moment in a strip under the top bar (see simGameNotes). The box stays in
        // the page while empty, so screen readers know its live region before the message arrives.
        const note = h('div', 'sm-note');
        const noteMessage = h('span', 'sm-note-m');
        noteMessage.setAttribute('aria-atomic', 'true');
        noteMessage.setAttribute('aria-live', 'polite');
        const noteText = h('span', 'sm-note-t');
        const noteClose = h('button', 'sm-note-x', icon('x'));
        noteClose.title = texts.noteClose;
        noteClose.setAttribute('aria-label', texts.noteClose);
        noteClose.hidden = true;
        note.append(noteMessage, noteClose);
        let noteTimer = 0;
        let noteLeft = 0;
        let noteStarted = 0;
        const clearNote = () => {
            clearTimeout(noteTimer);
            noteLeft = 0;
            const focused = note.contains(document.activeElement);
            note.removeAttribute('data-tone');
            note.removeAttribute('data-run');
            noteMessage.replaceChildren();
            noteClose.hidden = true;
            // Keep the keyboard in the window when the closed message held it.
            if (focused) /** @type {HTMLElement | null} */ (node.closest('#lssw-sim')?.querySelector('[role="tab"][aria-selected="true"]') ?? null)?.focus();
        };
        const runNote = () => {
            if (!noteLeft) return;
            noteStarted = Date.now();
            noteTimer = window.setTimeout(clearNote, noteLeft);
        };
        const holdNote = () => {
            if (!noteLeft || !noteTimer) return;
            clearTimeout(noteTimer);
            noteTimer = 0;
            noteLeft = Math.max(500, noteLeft - (Date.now() - noteStarted));
        };
        noteClose.addEventListener('click', clearNote);
        note.addEventListener('pointerenter', holdNote);
        note.addEventListener('focusin', holdNote);
        note.addEventListener('pointerleave', () => { if (!note.contains(document.activeElement)) runNote(); });
        note.addEventListener('focusout', event => { if (!note.contains(/** @type {Node | null} */ (event.relatedTarget)) && !note.matches(':hover')) runNote(); });
        node.append(previous, next, share, finish, note, progressMeta, planMeta, createdMeta, state, number, standard);

        let lastState = '';
        return {
            node,
            /** @param {{ tone: 'g' | 'r' | 'b', text: string }} message */
            note({ tone, text }) {
                clearNote();
                // Errors interrupt; confirmations wait for a pause.
                noteMessage.setAttribute('aria-live', tone === 'r' ? 'assertive' : 'polite');
                note.dataset.tone = tone;
                noteClose.hidden = false;
                noteText.textContent = text;
                noteMessage.replaceChildren(icon({ g: 'check-circle', r: 'warning-circle' }[tone] ?? 'info'), noteText);
                // A confirmation leaves after five seconds; an error stays until closed or the next mission.
                if (tone !== 'r') {
                    noteLeft = 5000;
                    note.dataset.run = '';
                    if (!note.matches(':hover') && !note.contains(document.activeElement)) runNote();
                }
            },
            update(model) {
                const { controls } = model;
                previous.hidden = !controls.previous;
                next.hidden = !controls.next;
                for (const [button, count, label, key, native] of [[previous, previousCount, texts.previous, keys.previous, controls.previous],
                    [next, nextCount, texts.next, keys.next, controls.next]]) {
                    const value = simText(native).match(/\d+/u)?.[0] ?? '';
                    simSetText(count, value);
                    // At 0 the game greys its button out and links nowhere.
                    button.disabled = value === '0' && native?.getAttribute('href') === '#';
                    button.title = value ? `${label} · ${texts.remaining(value)}` : label;
                    simKeyHint(button, key);
                }
                const shareable = Boolean(controls.share) && !model.shared;
                share.hidden = !controls.share && !model.shared;
                share.disabled = !shareable;
                const shareLabel = model.shared ? texts.shared : texts.share;
                simSetText(share.querySelector('.sm-lb'), shareLabel);
                share.title = shareLabel;
                if (shareable) simKeyHint(share, keys.share);
                else share.removeAttribute('aria-keyshortcuts');
                finish.disabled = !controls.finish;
                finish.title = controls.finish ? `${texts.finish} · ${controls.finish.getAttribute('title') || texts.finishTitle}` : texts.finishNo;

                progressMeta.hidden = model.planned && model.state === 'b';
                planMeta.hidden = !progressMeta.hidden;
                const percent = model.percent ?? 0;
                fill.style.width = `${percent}%`;
                simSetText(pct, `${percent} %`);
                bar.setAttribute('aria-valuenow', String(percent));
                bar.setAttribute('aria-label', texts.progress(percent));
                progressMeta.title = texts.progress(percent);
                progressMeta.dataset.tone = model.state;
                simSetText(rest, model.countdown);
                restBox.hidden = !model.countdown;
                simSetText(planStart, simStartClock(model));
                simSetText(planIn, model.start);
                const duration = model.facts.find(fact => /dauer|duration|duur/iu.test(fact.label))?.value ?? '';
                simSetText(planDuration, duration);
                planDurationBox.hidden = !duration;

                // Compact like the mockup: the time alone today, otherwise the game's date without its clock word.
                const clock = /(\d{1,2}:\d{2})(?!.*\d{1,2}:\d{2})/u.exec(model.created)?.[1];
                const day = Number(/^\D*(\d{1,2})\b/u.exec(model.created)?.[1]);
                const today = !day || day === new Date().getDate();
                simSetText(createdTime, clock && today ? clock : model.created.replace(/\s*(?:Uhr|u\.?)\s*$/u, ''));
                created.title = [model.createdLabel || texts.created, model.created].filter(Boolean).join(': ');
                creator.hidden = !model.creator;
                if (model.creator) {
                    creator.href = model.creator.getAttribute('href') ?? '#';
                    simSetText(creator, simText(model.creator));
                }
                state.dataset.tone = model.state;
                simSetText(stateText, texts.state[model.state] ?? '');
                if (lastState !== model.state) {
                    stateIcon.replaceChildren(icon({ r: 'warning-circle', y: 'clock', g: 'check-circle', b: 'calendar-check' }[model.state] ?? 'clock'));
                    lastState = model.state;
                }
                state.title = missionStateName(`_${{ r: 'rot', y: 'gelb', g: 'gruen' }[model.state] ?? ''}.png`, gameTextLanguage()) || texts.state[model.state] || '';
                simSetText(number, model.number ? `#${model.number}` : '');
            },
        };
    }

    /**
     * The game's answer to a dispatch (issue #131). After "Dispatch and next" the game loads the next mission and
     * reports the result there, in a message slot the SimModus window hides (live: "<vehicle> wurde erfolgreich
     * informiert." in #infoBox). The same slot answers other actions, such as a handled request to speak. Each new
     * message shows once in the top bar; the window never claims a dispatch itself.
     * @param {Element} container the game's window
     */
    function simGameNotes(container) {
        const seen = new WeakSet();
        return {
            read() {
                const fresh = [...container.querySelectorAll(':is(#flash_insert_point, #infoBox) .alert')].filter(node => !seen.has(node));
                for (const node of fresh) seen.add(node);
                const alert = fresh.at(-1);
                if (!alert) return null;
                const copy = /** @type {Element} */ (alert.cloneNode(true));
                for (const extra of copy.querySelectorAll('button, .close, script, style')) extra.remove();
                const text = simText(copy);
                if (!text) return null;
                const names = alert.classList;
                const tone = /** @type {'g' | 'r' | 'b'} */ (names.contains('alert-success') ? 'g' : names.contains('alert-danger') || names.contains('alert-warning') ? 'r' : 'b');
                return { tone, text };
            },
        };
    }
