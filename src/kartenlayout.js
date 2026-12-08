function lssRedesignStart(installerVersion, updates, platform) {
    'use strict';

    const releaseVersion = '1.10.1';
    const {
        getValue = (key, fallback) => GM_getValue(key, fallback),
        setValue = (key, value) => GM_setValue(key, value),
        addValueChangeListener = (key, listener) => GM_addValueChangeListener(key, listener),
        addStyle = css => GM_addStyle(css),
        // With an id, Tampermonkey updates the existing entry in place.
        registerMenuCommand = (label, action, mode, id) => (id === undefined
            ? GM_registerMenuCommand(label, action) : GM_registerMenuCommand(label, action, { id })),
        getMap = () => unsafeWindow.map,
        featureSettings = true,
        languageSetting = true,
        firstResponderSettings = platform == null,
        missionLayoutSetting = platform == null,
    } = platform ?? {};
    // Layout-Referenzen: LSSM v3 Layout 01 und Redesign 01 (LSS-Manager/lss-manager-v3).
    // Richtlinie: https://forum.leitstellenspiel.de/index.php?thread/30427-skript-vs-bot-was-ist-erlaubt-was-nicht/
    // Spielaktionen erfolgen nur nach einem bewussten Klick oder Tastendruck.
    const documentBody = document.body;
    const modeKey = 'ansichtsmodus';
    const widthKey = 'seitenleistenbreite';
    const missionStyleKey = 'einsatzfensterOptik';
    const missionFactsKey = 'einsatzEckdaten';
    const missionNeedsKey = 'einsatzFahrzeugbedarf';
    const missionCardsKey = 'einsatzkartenOptik';
    const firstResponderTypesKey = 'firstResponderVehicleTypes';
    const firstResponderModeKey = 'firstResponderMode';
    const firstResponderHotkeyKey = 'firstResponderHotkey';
    const gameButtonsKey = 'spielbuttonsOptik';
    // Which mission window the player sees (issue #131): the restyled game window or the SimModus window. Installers
    // that cannot store the choice always get the standard window.
    const missionLayoutKey = 'einsatzfensterModus';
    const missionLayouts = ['standard', 'sim'];
    // Reply templates of the SimModus window, per game address.
    const simTemplatesKey = 'einsatzVorlagen';
    const settingKey = name => `${location.origin}:${name}`;
    const getSetting = (name, fallback) => getValue(settingKey(name), getValue(name, fallback));
    const setSetting = (name, value) => setValue(settingKey(name), value);
    const missionLayout = () => {
        const saved = missionLayoutSetting ? getSetting(missionLayoutKey, 'standard') : 'standard';
        return missionLayouts.includes(saved) ? saved : 'standard';
    };
    const featureEnabled = key => key === missionStyleKey ? getSetting(key, true) !== false
        : !featureSettings || getValue(settingKey(key), true) !== false;
    // Our own interface (sidebar tabs, view menu, changelog) follows the player's choice for this game address,
    // otherwise the game's language. Additions inside the game's lists and windows always follow the game, so
    // they match the text around them and the names of its controls. Other editions fall back to the browser.
    // Police hostnames are the same game, account and vehicles as their main hostname (issue #16), so edition data
    // is looked up by the main hostname. Preferences stay per origin.
    const editionHost = location.hostname
        .replace(/^(?:polizei|police|policie|politi|politie|politiet|poliisi|polizia|policja|policia|polis)\./u, 'www.');
    const uiLanguages = ['de', 'en', 'nl'];
    const preferredLanguages = (navigator.languages.length ? navigator.languages : [navigator.language])
        .map(tag => tag.split('-')[0].toLowerCase());
    const browserLanguage = preferredLanguages.find(code => uiLanguages.includes(code)) ?? 'en';
    const gameTextLanguage = () => {
        const code = document.documentElement.lang.toLowerCase().split(/[-_]/u)[0];
        return uiLanguages.includes(code) ? code : browserLanguage;
    };
    const languageKey = 'oberflaechenSprache';
    const languageChoice = () => {
        const saved = languageSetting ? getValue(settingKey(languageKey), 'auto') : 'auto';
        return uiLanguages.includes(saved) ? saved : 'auto';
    };
    const chosenLanguage = () => (languageChoice() === 'auto' ? gameTextLanguage() : languageChoice());
    let language = chosenLanguage();

    // Das Spiel wertet „Automatisch“ selbst aus. bigMapDark färbt nur die Fenster-Kopfzeilen.
    const nativeDark = '.dark:not(.bright)';

    // Shared palette: only the game decides the effective theme, including Automatic.
    const themeStyles = `
        body.lssw-tone, body.lssw-mission, body.lssw-sim, body.lssw-window, .lssw-settings-dock, .lssw-changelog {
            --lssw-surface: #fff;
            --lssw-soft: #f1f5f9;
            --lssw-raised: #eaf0f6;
            --lssw-control-line: #8494a7;
            --lssw-link: #245782;
            --lssw-success-surface: #e5f2eb;
            --lssw-shadow-color: #182b4414;
            --lssw-text: #202c3c;
            --lssw-muted: #526277;
            --lssw-line: #cdd7e3;
            --lssw-selected: #fff;
            --lssw-focus: #2563a6;
            --lssw-shadow: 0 2px 8px var(--lssw-shadow-color);
            --lssw-red: #b6383f;
            --lssw-yellow: #a56a16;
            --lssw-green: #287358;
            /* Soft tinted toggles: text on each surface meets 4.5:1. */
            --lssw-on-surface: #e3f3ea;
            --lssw-on-text: #1b5e40;
            --lssw-on-line: #b9dfc9;
            --lssw-off-surface: #fbe9ec;
            --lssw-off-text: #9b2c3d;
            --lssw-off-line: #f0c3cb;
            --lssw-pause-surface: #fdf0e1;
            --lssw-pause-text: #8c4d15;
            --lssw-pause-line: #efcfa6;
            --lssw-toggle-icon: brightness(0) opacity(0.85);
            /* The game's bright status colours get a dark rim on light surfaces. */
            --lssw-status-icon: drop-shadow(0 0 0.6px #000d) drop-shadow(0 0 0.6px #000d) drop-shadow(0 0 0.3px #000);
        }
        body.lssw-tone${nativeDark}, body.lssw-mission${nativeDark}, body.lssw-sim${nativeDark}, body.lssw-window${nativeDark},
        body${nativeDark} :is(.lssw-settings-dock, .lssw-changelog) {
            --lssw-surface: #242c37;
            --lssw-soft: #1c222b;
            --lssw-text: #e9edf3;
            --lssw-muted: #bec9d8;
            --lssw-line: #465365;
            --lssw-selected: #39475a;
            --lssw-focus: #93c5fd;
            --lssw-shadow-color: #0005;
            --lssw-success-surface: #294239;
            --lssw-shadow: 0 2px 8px var(--lssw-shadow-color);
            --lssw-raised: #2e3846;
            --lssw-control-line: #748196;
            --lssw-link: #c4ddff;
            --lssw-red: #f88389;
            --lssw-yellow: #f4c469;
            --lssw-green: #79cba8;
            --lssw-on-surface: #183427;
            --lssw-on-text: #8fdcb4;
            --lssw-on-line: #285a43;
            --lssw-off-surface: #3a1d24;
            --lssw-off-text: #f2a3b0;
            --lssw-off-line: #6a3441;
            --lssw-pause-surface: #3a2a17;
            --lssw-pause-text: #f4c469;
            --lssw-pause-line: #6e5126;
            --lssw-toggle-icon: opacity(0.9);
            --lssw-status-icon: none;
        }
    `;

    // Shared components. Modules create them with the helpers below and add only their placement and sizing.
    const componentStyles = `
        .lssw-button {
            min-block-size: 24px;
            padding: 2px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-link);
            font: inherit;
            font-weight: 600;
            cursor: pointer;
        }
        .lssw-button:hover { background: var(--lssw-raised); }
        .lssw-disclosure {
            cursor: pointer;
            list-style: none;
        }
        .lssw-disclosure::-webkit-details-marker { display: none; }
        .lssw-disclosure::after {
            content: "";
            flex: 0 0 8px;
            width: 8px;
            height: 8px;
            margin-inline-start: auto;
            border: solid currentColor;
            border-width: 0 2px 2px 0;
            transform: rotate(-45deg);
        }
        :is(details[open] > .lssw-disclosure, .lssw-disclosure[aria-expanded="true"])::after {
            transform: translateY(-2px) rotate(45deg);
        }
        .lssw-disclosure:has(> .lssw-summary-badge)::after { margin-inline-start: 2px; }
        :is(.lssw-button, .lssw-disclosure):focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        .lssw-summary-badge {
            margin-inline-start: auto;
            padding: 2px 7px;
            border-radius: 999px;
            background: var(--lssw-raised);
            color: var(--lssw-text);
            font: 600 11px/1.35 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
    `;
    const uiStyles = themeStyles + componentStyles;

    /**
     * A secondary action button.
     * @param {string} text
     * @param {string} [className] the module's own class for placement
     */
    function createButton(text, className) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className ? `lssw-button ${className}` : 'lssw-button';
        button.textContent = text;
        return button;
    }

    /** A count or state next to a heading. */
    function createBadge() {
        const badge = document.createElement('span');
        badge.className = 'lssw-summary-badge';
        return badge;
    }

    /**
     * A details element whose summary carries the shared chevron.
     * @param {string} className
     * @param {boolean} [open]
     */
    function createDisclosure(className, open = true) {
        const details = document.createElement('details');
        details.className = className;
        details.open = open;
        const summary = document.createElement('summary');
        summary.className = 'lssw-disclosure';
        details.append(summary);
        return { details, summary };
    }

    // Spielnavigation und Kartensteuerung verwenden ihre eigenen Button-Stile.
    const gameButton = `:is(
        body.lssw-tone.lssw-game-buttons :where(#missions_outer, #buildings_outer, #chat_outer, #radio_outer),
        body.lssw-mission.lssw-game-buttons :where(#iframe-inside-container, .mission_header_info, #col_left, #col_right, #container_navbar_alarm),
        body.lssw-window.lssw-game-buttons :where(#iframe-inside-container)
    ) .btn`;
    const filledButton = `${gameButton}:is(.btn-default, .btn-primary, .btn-success, .btn-info, .btn-warning, .btn-danger)`;
    // White text on the game's grey status label is below 4.5:1; this grey keeps it readable.
    const labelDefault = '#5b6472';
    const buttonColors = {
        primary: ['#245782', '#1b456b'],
        success: ['#236b50', '#19543e'],
        info: ['#1b6075', '#144c5d'],
        warning: ['#8c4d15', '#6e3c11'],
        danger: ['#a33346', '#832638'],
    };
    const buttonStyles = `
        ${gameButton}:not(.btn-group .btn, .btn-group-vertical .btn, .input-group .btn) {
            border-radius: 7px;
        }
        ${gameButton}.btn-default {
            --lssw-btn-bg: var(--lssw-surface);
            --lssw-btn-hover: var(--lssw-raised);
            --lssw-btn-fg: var(--lssw-text);
            --lssw-btn-line: var(--lssw-control-line);
        }
        ${Object.entries(buttonColors).map(([variant, [base, hover]]) => `
            ${gameButton}.btn-${variant} {
                --lssw-btn-bg: ${base};
                --lssw-btn-hover: ${hover};
                --lssw-btn-fg: #fff;
                --lssw-btn-line: ${hover};
            }
        `).join('')}
        ${filledButton} {
            background: var(--lssw-btn-bg);
            border-color: var(--lssw-btn-line);
            color: var(--lssw-btn-fg);
            text-shadow: none;
        }
        ${filledButton}:not(:disabled, .disabled, [aria-disabled="true"]):is(:hover, :focus-visible, :active, .active, [aria-pressed="true"], .open > .dropdown-toggle) {
            background: var(--lssw-btn-hover);
            border-color: var(--lssw-btn-line);
            color: var(--lssw-btn-fg);
        }
        ${gameButton}.btn-link { color: var(--lssw-link); }
        ${gameButton}:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: -3px;
        }
    `;
    const inFrame = window.top !== window.self;
    if (/^\/missions\/\d+\/?$/.test(location.pathname)) {
        if (inFrame) {
            try {
                if (window.top.location.origin !== location.origin) return;
            } catch {
                return;
            }
        }
        styleMissionWindow();
        return;
    }
    if (/^\/(?:(?:buildings|vehicles)\/\d+|tasks\/index|aaos|settings\/index|verband(?:\/(?:news|mitglieder|kasse|gebauede|bereitstellungsraume))?|alliance_threads|alliance_messages|schoolings)\/?$/.test(location.pathname)) {
        if (inFrame) {
            try {
                if (window.top.location.origin !== location.origin) return;
            } catch {
                return;
            }
        }
        styleGameWindow();
        return;
    }
    if (inFrame || location.pathname !== '/' || new URLSearchParams(location.search).has('mapview')) return;

    const mapOuter = document.getElementById('map_outer');
    const mapElement = document.getElementById('map');
    if (!mapOuter?.contains(mapElement)) return;

    const translations = {
        de: {
            transfer: {
                title: 'Einstellungen sichern', export: 'Exportieren', import: 'Importieren',
                hint: 'Die Datei gilt nur für {edition}.',
                exported: 'Die Einstellungen für {edition} wurden als Datei gespeichert.',
                ready: 'Einstellungen in der Datei für {edition}: {count}. „Übernehmen“ ersetzt deine aktuellen Werte.',
                apply: 'Übernehmen',
                imported: 'Einstellungen übernommen: {count}. Lade die Spielseite neu, damit alle Fenster sie verwenden.',
                skipped: 'Übersprungen, weil diese Version sie nicht kennt: {count}.',
                installer: 'Nicht gespeichert, weil der Installer zu alt ist: {count}. Aktualisiere den Installer und importiere die Datei erneut.',
                reload: 'Spielseite neu laden',
                invalid: 'Diese Datei ist keine Einstellungsdatei von LSS-Redesign.',
                newer: 'Diese Datei stammt aus einer neueren Version von LSS-Redesign. Aktualisiere LSS-Redesign und importiere sie danach erneut.',
                edition: 'Diese Datei gehört zu {edition}. Importiere sie dort.',
                empty: 'Die Datei enthält keine Einstellungen, die diese Version übernehmen kann.',
            },
            firstResponder: {
                mode: 'Alarmierungsmodus',
                alarm: 'Alarmieren',
                alarmNext: 'Alarmieren und weiter',
                hotkey: 'Tastenkürzel für FR alarmieren',
                hotkeyOff: 'Aus',
                types: 'Fahrzeugtypen auswählen',
                loading: 'Fahrzeugtypen werden geladen …',
                empty: 'Du besitzt noch keine Fahrzeuge.',
                error: 'Die Fahrzeugtypen konnten nicht geladen werden.',
                retry: 'Erneut versuchen',
                typeNumber: 'Fahrzeugtyp {id}',
                namesMissing: 'Die Namen der Fahrzeugtypen sind gerade nicht verfügbar.',
            },
            missions: 'Einsätze', buildings: 'Gebäude', chat: 'Chat', radio: 'Funk',
            unreadChat: 'Neue Chatnachrichten', unreadRadio: 'Neue Sprechwünsche',
            tabs: 'Seitenleiste', view: 'Ansicht', layout: 'Kartenlayout',
            appearance: 'Nur Optik', off: 'Originalansicht',
            width: 'Breite der Seitenleiste', narrow: 'Schmal', standard: 'Standard', wide: 'Breit',
            gameLinks: 'Spielinfos & Links', display: 'Darstellung', missionStyle: 'Einsatzfenster gestalten',
            appearanceOptions: 'Optik', missionOptions: 'Einsatzfenster',
            missionCards: 'Einsatzkarten gestalten', gameButtons: 'Spielbuttons gestalten',
            missionFacts: 'Eckdaten in den Einsatzkopf', missionNeeds: 'Fahrzeugbedarf einklappbar',
            missionLayout: 'Einsatzfenster-Ansicht', missionLayoutStandard: 'Standard', missionLayoutSim: 'SimModus',
            featureSettingsUpdate: 'Für einzelne Schalter ist ein Installer-Update nötig.',
            language: 'Sprache', languageAuto: 'Automatisch',
            changelog: 'Changelog', close: 'Schließen',
            viewSettings: 'Einstellungen', viewNews: 'Neuigkeiten', viewInfo: 'Info', viewSections: 'Bereiche der Ansicht', olderReleases: 'Frühere Versionen',
            layoutVersion: 'Layout-Version', installerVersion: 'Installer-Version',
            layoutSource: 'Layout-Quelle', bundled: 'Mitgelieferte Fassung',
            update: {
                check: 'Nach Updates suchen', available: 'Update verfügbar',
                checking: 'Update wird geprüft…', current: 'LSS-Redesign ist aktuell.',
                unavailable: 'Die Updateprüfung ist gerade fehlgeschlagen.',
                layoutUnavailable: 'Die Layout-Version konnte gerade nicht geprüft werden.',
                layoutReady: 'Layout {version} ist bereit.',
                reload: 'Spielseite mit neuem Layout laden',
                install: 'Update in Tampermonkey öffnen',
                instructions: 'Bestätige die Aktualisierung in Tampermonkey und lade danach die Spielseite neu.',
            },
            narrowScreen: 'Das Kartenlayout braucht mindestens 992 Pixel Fensterbreite.',
            windowDesign: 'Das Kartenlayout ist im Standardlayout des Spiels verfügbar.',
            legacyLayout: 'Für das Kartenlayout bitte „Layout 1“ und „Redesign 1“ in LSSM v3 deaktivieren.',
        },
        en: {
            transfer: {
                title: 'Back up settings', export: 'Export', import: 'Import',
                hint: 'The file applies to {edition} only.',
                exported: 'The settings for {edition} were saved as a file.',
                ready: 'Settings in the file for {edition}: {count}. Apply replaces your current values.',
                apply: 'Apply',
                imported: 'Settings restored: {count}. Reload the game page so every window uses them.',
                skipped: 'Skipped because this version does not recognize them: {count}.',
                installer: 'Not saved because the installer is too old: {count}. Update the installer, then import the file again.',
                reload: 'Reload the game page',
                invalid: 'This is not an LSS-Redesign settings file.',
                newer: 'This file comes from a newer version of LSS-Redesign. Update LSS-Redesign, then import it again.',
                edition: 'This file belongs to {edition}. Import it there.',
                empty: 'The file contains no settings this version can use.',
            },
            firstResponder: {
                mode: 'Dispatch mode',
                alarm: 'Dispatch',
                alarmNext: 'Dispatch and continue',
                hotkey: 'Shortcut for FR dispatch',
                hotkeyOff: 'Off',
                types: 'Choose vehicle types',
                loading: 'Loading vehicle types …',
                empty: 'You don’t own any vehicles yet.',
                error: 'Could not load vehicle types.',
                retry: 'Try again',
                typeNumber: 'Vehicle type {id}',
                namesMissing: 'Vehicle type names are not available right now.',
            },
            missions: 'Missions', buildings: 'Buildings', chat: 'Chat', radio: 'Radio',
            unreadChat: 'New chat messages', unreadRadio: 'New radio requests',
            tabs: 'Sidebar', view: 'View', layout: 'Map layout',
            appearance: 'Restyle only', off: 'Original view',
            width: 'Sidebar width', narrow: 'Narrow', standard: 'Standard', wide: 'Wide',
            gameLinks: 'Game info & links', display: 'Display mode', missionStyle: 'Restyle mission windows',
            appearanceOptions: 'Appearance', missionOptions: 'Mission windows',
            missionCards: 'Restyle mission cards', gameButtons: 'Restyle game buttons',
            missionFacts: 'Show key details in the header', missionNeeds: 'Collapsible vehicle requirements',
            missionLayout: 'Mission window view', missionLayoutStandard: 'Standard', missionLayoutSim: 'Sim mode',
            featureSettingsUpdate: 'Update the installer to use individual switches.',
            language: 'Language', languageAuto: 'Automatic',
            changelog: 'Changelog', close: 'Close',
            viewSettings: 'Settings', viewNews: "What's new", viewInfo: 'About', viewSections: 'View sections', olderReleases: 'Previous versions',
            layoutVersion: 'Layout version', installerVersion: 'Installer version',
            layoutSource: 'Layout source', bundled: 'Bundled version',
            update: {
                check: 'Check for updates', available: 'Update available',
                checking: 'Checking for an update…', current: 'LSS-Redesign is up to date.',
                unavailable: 'Could not check for updates right now.',
                layoutUnavailable: 'Could not check the layout version right now.',
                layoutReady: 'Layout {version} is ready.',
                reload: 'Reload the game with the new layout',
                install: 'Open update in Tampermonkey',
                instructions: 'Confirm the update in Tampermonkey, then reload the game page.',
            },
            narrowScreen: 'The map layout needs a window at least 992 pixels wide.',
            windowDesign: 'The map layout is available with the standard game layout.',
            legacyLayout: 'Turn off Layout 1 and Redesign 1 in LSSM v3 to use the map layout.',
        },
        nl: {
            transfer: {
                title: 'Instellingen bewaren', export: 'Exporteren', import: 'Importeren',
                hint: 'Het bestand geldt alleen voor {edition}.',
                exported: 'De instellingen voor {edition} zijn als bestand opgeslagen.',
                ready: 'Instellingen in het bestand voor {edition}: {count}. Overnemen vervangt je huidige waarden.',
                apply: 'Overnemen',
                imported: 'Overgenomen instellingen: {count}. Laad de spelpagina opnieuw zodat alle vensters ze gebruiken.',
                skipped: 'Overgeslagen omdat deze versie ze niet kent: {count}.',
                installer: 'Niet opgeslagen omdat de installer te oud is: {count}. Werk de installer bij en importeer het bestand opnieuw.',
                reload: 'Spelpagina opnieuw laden',
                invalid: 'Dit is geen instellingenbestand van LSS-Redesign.',
                newer: 'Dit bestand komt uit een nieuwere versie van LSS-Redesign. Werk LSS-Redesign bij en importeer het daarna opnieuw.',
                edition: 'Dit bestand hoort bij {edition}. Importeer het daar.',
                empty: 'Het bestand bevat geen instellingen die deze versie kan overnemen.',
            },
            firstResponder: {
                mode: 'Alarmeringsmodus',
                alarm: 'Alarmeren',
                alarmNext: 'Alarmeren en verder',
                hotkey: 'Sneltoets voor FR alarmeren',
                hotkeyOff: 'Uit',
                types: 'Voertuigtypen kiezen',
                loading: 'Voertuigtypen laden …',
                empty: 'Je bezit nog geen voertuigen.',
                error: 'De voertuigtypen konden niet worden geladen.',
                retry: 'Opnieuw proberen',
                typeNumber: 'Voertuigtype {id}',
                namesMissing: 'De namen van de voertuigtypen zijn nu niet beschikbaar.',
            },
            missions: 'Inzetten', buildings: 'Gebouwen', chat: 'Chat', radio: 'Radio',
            unreadChat: 'Nieuwe chatberichten', unreadRadio: 'Nieuwe spreekwensen',
            tabs: 'Zijbalk', view: 'Weergave', layout: 'Kaartindeling',
            appearance: 'Alleen stijl', off: 'Oorspronkelijke weergave',
            width: 'Breedte van de zijbalk', narrow: 'Smal', standard: 'Standaard', wide: 'Breed',
            gameLinks: 'Spelinfo & links', display: 'Weergavemodus', missionStyle: 'Inzetvensters opmaken',
            appearanceOptions: 'Vormgeving', missionOptions: 'Inzetvensters',
            missionCards: 'Inzetkaarten opmaken', gameButtons: 'Spelknoppen opmaken',
            missionFacts: 'Kerngegevens in de inzetkop', missionNeeds: 'Inklapbare voertuigvereisten',
            missionLayout: 'Weergave inzetvenster', missionLayoutStandard: 'Standaard', missionLayoutSim: 'SimModus',
            featureSettingsUpdate: 'Werk de installer bij voor afzonderlijke schakelaars.',
            language: 'Taal', languageAuto: 'Automatisch',
            changelog: 'Wijzigingen', close: 'Sluiten',
            viewSettings: 'Instellingen', viewNews: 'Nieuw', viewInfo: 'Info', viewSections: 'Onderdelen van weergave', olderReleases: 'Eerdere versies',
            layoutVersion: 'Lay-outversie', installerVersion: 'Installatieversie',
            layoutSource: 'Lay-outbron', bundled: 'Meegeleverde versie',
            update: {
                check: 'Controleren op updates', available: 'Update beschikbaar',
                checking: 'Controleren op een update…', current: 'LSS-Redesign is bijgewerkt.',
                unavailable: 'Controleren op updates is op dit moment mislukt.',
                layoutUnavailable: 'De lay-outversie kon niet worden gecontroleerd.',
                layoutReady: 'Lay-out {version} is beschikbaar.',
                reload: 'Spelpagina met de nieuwe lay-out laden',
                install: 'Update openen in Tampermonkey',
                instructions: 'Bevestig de update in Tampermonkey en laad de spelpagina opnieuw.',
            },
            narrowScreen: 'De kaartindeling vereist een venster van minstens 992 pixels breed.',
            windowDesign: 'De kaartindeling is beschikbaar met de standaardindeling van het spel.',
            legacyLayout: 'Schakel Layout 1 en Redesign 1 in LSSM v3 uit om de kaartindeling te gebruiken.',
        },
    };
    let strings = translations[language];

    // Mission buttons use the game's language, even when the View menu uses a different language.
    function firstResponderLabels(locale) {
        return {
            de: {
                alarm: 'FR alarmieren',
                share: 'FR alarmieren + teilen',
                shared: 'Bereits im Verband geteilt',
                unavailable: 'Dieser Einsatz kann nicht im Verband geteilt werden.',
            },
            en: {
                alarm: 'FR dispatch',
                share: 'FR dispatch + share',
                shared: 'Already shared with the alliance',
                unavailable: 'This mission cannot be shared with the alliance.',
            },
            nl: {
                alarm: 'FR alarmeren',
                share: 'FR alarmeren + delen',
                shared: 'Al gedeeld met het team',
                unavailable: 'Deze inzet kan niet met het team worden gedeeld.',
            },
        }[locale];
    }
    // Neueste Version zuerst. Die Versionsnummer bestimmt, ob der Hinweis erneut erscheint.
    const releases = [
        {
            version: releaseVersion,
            de: [
                'Behoben: Mehrfaches Drücken von First Responder (Knopf oder Hotkey), bevor die Seite umspringt, alarmiert keine weiteren Fahrzeuge mehr. Ein Druck alarmiert genau ein Fahrzeug.',
                'Geändert: First Responder nimmt jetzt wie FirstResponderReloaded auch passende Fahrzeuge, die durch einen Kategorie-Tab oder die Suche in der Fahrzeugliste ausgeblendet sind. Bisher sprang es dann zum nächsten Einsatz.',
            ],
            en: [
                'Fixed: Pressing First Responder (button or hotkey) several times before the page changes no longer dispatches extra vehicles. One press dispatches exactly one vehicle.',
                'Changed: like FirstResponderReloaded, First Responder now also picks matching vehicles hidden by a category tab or the search in the vehicle list. Before, it skipped to the next mission.',
            ],
            nl: [
                'Opgelost: Meerdere keren op First Responder drukken (knop of sneltoets) voordat de pagina wisselt, alarmeert geen extra voertuigen meer. Eén druk alarmeert precies één voertuig.',
                'Gewijzigd: net als FirstResponderReloaded kiest First Responder nu ook passende voertuigen die door een categorietab of de zoekfunctie in de voertuiglijst verborgen zijn. Voorheen ging het dan naar de volgende inzet.',
            ],
        },
        {
            version: '1.10.0',
            de: [
                'Neu: In den Einstellungen von LSS-Redesign kannst du deine Einstellungen für diese Spielversion als Datei exportieren und später wieder importieren.',
            ],
            en: [
                'New: In the LSS-Redesign settings you can export your settings for this game edition to a file and import them again later.',
            ],
            nl: [
                'Nieuw: In de instellingen van LSS-Redesign kun je je instellingen voor deze spelversie als bestand exporteren en later weer importeren.',
            ],
        },
        {
            version: '1.9.2',
            de: [
                'Behoben: First Responder zeigt in den Einstellungen jetzt alle eigenen Fahrzeugtypen. Die Namen kommen aus dem Fahrzeugkatalog von LSS-Manager.',
                'Der Tab „Ansicht“ heißt jetzt „LSSR“ und nutzt die ganze Breite der Seitenleiste.',
            ],
            en: [
                'Fixed: First Responder settings now list all your vehicle types. The names come from the LSS-Manager vehicle catalog.',
                'The View tab is now called “LSSR” and uses the full width of the sidebar.',
            ],
            nl: [
                'Opgelost: First Responder toont in de instellingen nu al je voertuigtypen. De namen komen uit de voertuigcatalogus van LSS-Manager.',
                'Het tabblad Weergave heet nu ‘LSSR’ en gebruikt de volledige breedte van de zijbalk.',
            ],
        },
        {
            version: '1.9.1',
            de: [
                'Einsatzliste: „Offener Bedarf“ steht neben dem Fortschrittsbalken, und Patientenbedarf erscheint als kompakte Hinweise in einer Zeile. So passen mehr Einsätze auf den Bildschirm.',
                'Einsatzfenster: Der Titel steht in normaler Schreibweise und etwas kleiner und passt meist in eine Zeile.',
            ],
            en: [
                'Mission list: "Outstanding requirements" sits beside the progress bar, and patient needs appear as compact tags on one line, so more missions fit on screen.',
                'Mission window: the title uses normal case at a slightly smaller size and usually fits on one line.',
            ],
            nl: [
                'Inzetlijst: „Openstaande behoeften” staat naast de voortgangsbalk en patiëntbehoeften verschijnen als compacte labels op één regel, zodat er meer inzetten op het scherm passen.',
                'Inzetvenster: de titel staat in gewone hoofd- en kleine letters, iets kleiner, en past meestal op één regel.',
            ],
        },
        {
            version: '1.9.0',
            de: [
                'Auf der Polizei-Adresse zeigt die Bedarfstabelle jetzt dieselbe vollständige Vorschau. Links im Chat und in Rückmeldungen sind im Dunkelmodus und in Erwähnungen gut lesbar.',
                'Einsatzfenster im Dunkelmodus: einheitliche Flächen, ruhigere Fahrzeugzeilen, ein dunkles Antwortfeld und gut lesbare Patientenhinweise.',
                'Ansicht ist jetzt ein eigener Tab rechts neben Einsätze, Gebäude, Chat und Funk, erkennbar am Zeichen „LR“.',
                'Der Tab hat drei Bereiche: Einstellungen, Neuigkeiten mit diesen Hinweisen und Info mit Spiellinks und Versionen.',
                'Einsatzfenster: „Auswahl aufheben“ neben den gewählten Fahrzeugen wählt alle auf einmal ab. Die Fahrzeug-Chips haben oben mehr Abstand.',
            ],
            en: [
                'On the Police address the requirements table now shows the same full preview. Links in the chat and mission replies are readable in dark mode and in mentions.',
                'Mission window in dark mode: consistent surfaces, calmer vehicle rows, a dark reply field and readable patient notices.',
                'View is now its own tab on the right of Missions, Buildings, Chat and Radio, marked "LR".',
                'The tab has three sections: Settings, What\'s new with these notes, and About with game links and versions.',
                'Mission window: "Clear selection" next to the picked vehicles unticks them all at once. The vehicle chips have more space above them.',
            ],
            nl: [
                'Op het politie-adres toont de behoeftentabel nu hetzelfde volledige overzicht. Links in de chat en in reacties zijn goed leesbaar in donkere modus en bij vermeldingen.',
                'Inzetvenster in donkere modus: consistente vlakken, rustigere voertuigrijen, een donker antwoordveld en goed leesbare patiëntmeldingen.',
                'Weergave is nu een eigen tabblad rechts naast Inzetten, Gebouwen, Chat en Radio, herkenbaar aan het teken „LR”.',
                'Het tabblad heeft drie onderdelen: Instellingen, Nieuw met deze notities en Info met spellinks en versies.',
                'Inzetvenster: „Selectie wissen” naast de gekozen voertuigen maakt ze allemaal tegelijk ongedaan. De voertuigchips hebben meer ruimte erboven.',
            ],
        },
        {
            version: '1.8.21',
            de: [
                'Neu: First Responder im Einsatzfenster. Unter Ansicht wählst du die Fahrzeugtypen. Ein Klick auf „FR alarmieren“ wählt das erste passende freie Fahrzeug und alarmiert es, auf Wunsch mit „weiter“.',
                '„FR alarmieren + teilen“ gibt den Einsatz zusätzlich im Verband frei. Ist er schon geteilt, zeigt der Knopf ein Häkchen. Bist du schon beteiligt oder passt kein Fahrzeug, geht es zum nächsten Einsatz. Ein Tastenkürzel ist optional.',
            ],
            en: [
                'New: First Responder in the mission window. Choose the vehicle types under View. "FR dispatch" picks the first matching free vehicle and dispatches it, optionally continuing to the next mission.',
                '"FR dispatch + share" also shares the mission with the alliance and shows a check mark once it is shared. If you are already involved or no vehicle matches, it moves to the next mission. A keyboard shortcut is optional.',
            ],
            nl: [
                'Nieuw: First Responder in het inzetvenster. Kies de voertuigtypen onder Weergave. „FR alarmeren” kiest het eerste passende vrije voertuig en alarmeert het, desgewenst met „volgende”.',
                '„FR alarmeren + delen” deelt de inzet ook met het team en toont een vinkje zodra hij gedeeld is. Ben je al betrokken of past geen voertuig, dan gaat het naar de volgende inzet. Een sneltoets is optioneel.',
            ],
        },
        {
            version: '1.8.20',
            de: [
                'Einsatzfenster: Die Fahrzeugliste reagiert schneller, wenn sich Fahrzeiten ändern. Das Aussehen bleibt gleich.',
            ],
            en: [
                'Mission window: the vehicle list responds faster when travel times change. It looks the same.',
            ],
            nl: [
                'Inzetvenster: de voertuiglijst reageert sneller wanneer reistijden veranderen. Het uiterlijk blijft hetzelfde.',
            ],
        },
        {
            version: '1.8.19',
            de: [
                'Einsatzfenster auf breiten Bildschirmen: Der Kopf bleibt stehen, und nur die Listen scrollen, links Fahrzeuge auf Anfahrt und vor Ort, rechts die auswählbaren Fahrzeuge.',
                'AAO sowie Bedarf und Hinweise lassen sich einklappen; die Wahl gilt für alle Einsätze. Die Box Bedarf und Hinweise ist rot, gelb oder grün wie im Spiel, und die Sortierung steht in ihrem Kopf.',
                'Die Knöpfe für die maximale Entfernung liegen hinter einem Zahnrad neben den Fahrzeuggruppen. Die Sprungleiste ist entfernt.',
            ],
            en: [
                'Mission window on wide screens: the header stays put and only the lists scroll, vehicles en route and at the mission on the left, selectable vehicles on the right.',
                'Dispatch rules and requirements and notes can be collapsed; the choice applies to every mission. The requirements box is red, yellow or green like the game, with the sorting in its header.',
                'The maximum distance buttons sit behind a gear next to the vehicle categories. The jump row is gone.',
            ],
            nl: [
                'Inzetvenster op brede schermen: de kop blijft staan en alleen de lijsten scrollen, links voertuigen onderweg en ter plaatse, rechts de selecteerbare voertuigen.',
                'Uitrukvoorstellen en behoeften en meldingen kunnen worden ingeklapt; de keuze geldt voor alle inzetten. Het vak behoeften is rood, geel of groen zoals in het spel, met de sortering in de kop.',
                'De knoppen voor de maximale afstand zitten achter een tandwiel naast de voertuiggroepen. De springbalk is verdwenen.',
            ],
        },
        {
            version: '1.8.18',
            de: [
                'Fahrzeuge auf Anfahrt und vor Ort stehen in je einer Zeile: Status als Kachel, Ankunft kurz und rechtsbündig, Wache und Besitzer ohne Umbruch.',
                'Die Sprungleiste zeigt die Lage: wie viele Fahrzeuge anfahren und wann das nächste ankommt, wie viele vor Ort sind und, falls vorhanden, Sprechwünsche.',
            ],
            en: [
                'Vehicles en route and at the mission take one line each: the status as a tile, the arrival short and right-aligned, and station and owner without breaks.',
                'The jump row shows the situation: how many vehicles are en route and when the next arrives, how many are at the mission and, if any, radio requests.',
            ],
            nl: [
                'Voertuigen onderweg en ter plaatse staan elk op één regel: de status als tegel, de aankomst kort en rechts uitgelijnd, en post en eigenaar zonder afbreking.',
                'De springbalk toont de situatie: hoeveel voertuigen onderweg zijn en wanneer de eerste aankomt, hoeveel ter plaatse zijn en, indien aanwezig, spraakaanvragen.',
            ],
        },
        {
            version: '1.8.17',
            de: [
                'Fahrzeugliste im Einsatzfenster: Der Status ist eine große Kachel in der Farbe des Spiels, und die Anfahrt steht kurz und rechtsbündig da, zum Beispiel 2:14.',
                'Ausgewählte Fahrzeuge sind in der Liste markiert und stehen als Chips in der Alarmleiste. Ein Klick auf einen Chip wählt das Fahrzeug wieder ab.',
                '„Noch offen“ steht jetzt in der Alarmleiste neben Alarmieren und verdeckt nicht mehr den Anfang der Liste.',
                'Fahrzeugfenster: Aktionen stehen in einer Reihe, die Pfeile sind eigene Knöpfe und die Einsatz-Tabs sind ruhiger.',
            ],
            en: [
                'Mission vehicle list: the status is a large tile in the game\'s colour, and the arrival time is short and right-aligned, for example 2:14.',
                'Picked vehicles are marked in the list and appear as chips in the dispatch bar. Clicking a chip deselects the vehicle.',
                '"Still needed" now sits in the dispatch bar next to the dispatch buttons instead of covering the top of the list.',
                'Vehicle window: actions form one row, the arrows are separate buttons and the mission tabs are quieter.',
            ],
            nl: [
                'Voertuiglijst in het inzetvenster: de status is een grote tegel in de kleur van het spel, en de rijtijd staat kort en rechts uitgelijnd, bijvoorbeeld 2:14.',
                'Geselecteerde voertuigen zijn gemarkeerd in de lijst en staan als chips in de alarmbalk. Een klik op een chip deselecteert het voertuig.',
                '"Nog nodig" staat nu in de alarmbalk naast Alarmeren en bedekt niet meer het begin van de lijst.',
                'Voertuigvenster: acties staan op één rij, de pijlen zijn losse knoppen en de inzettabbladen zijn rustiger.',
            ],
        },
        {
            version: '1.8.16',
            de: [
                'Im Einsatzfenster füllt der Fahrzeugbedarf die ganze Breite. Fahrzeuge erscheinen darunter nicht mehr doppelt, und eine Leiste zeigt beim Auswählen, was noch fehlt.',
                'Sprungknöpfe führen zur AAO und zur Fahrzeugliste. Hinweise, AAO-Schaltflächen und kleine Knöpfe sind besser lesbar und leichter zu treffen.',
                'Funk: Fahrzeugnamen brechen nicht mehr zeichenweise um. Einsatzkarten: Patienten stehen bündig unter dem Balken. Die Einsatzsuche ist beschriftet.',
                'Gebäudefenster: ruhige Tabs, getrennte Knöpfe und kompakte Fahrzeugzeilen. Eigene Fahrzeuggrafiken werden passend verkleinert. Das × zum Schließen ist gut sichtbar.',
            ],
            en: [
                'In the mission window the vehicle needs fill the full width, vehicles no longer appear twice below them, and a bar shows what is still needed while you choose.',
                'Jump buttons lead to the dispatch rules and the vehicle list. Notices, dispatch buttons and small buttons are easier to read and hit.',
                'Radio: vehicle names no longer break mid-word. Mission cards: patients line up under the bar. The mission search is labelled.',
                'Building window: quiet tabs, separate buttons and compact vehicle rows. Custom vehicle graphics scale to fit. The close × is easy to see.',
            ],
            nl: [
                'In het inzetvenster vullen de voertuigbehoeften de hele breedte, voertuigen staan er niet meer dubbel onder en een balk toont tijdens het kiezen wat nog nodig is.',
                'Springknoppen leiden naar de uitrukvoorstellen en de voertuiglijst. Meldingen, uitrukvoorstellen en kleine knoppen zijn beter leesbaar en makkelijker te raken.',
                'Radio: voertuignamen breken niet meer midden in het woord af. Inzetkaarten: patiënten staan netjes onder de balk. Het zoekveld voor inzetten heeft een label.',
                'Gebouwvenster: rustige tabbladen, losse knoppen en compacte voertuigregels. Eigen voertuigafbeeldingen worden passend verkleind. Het sluitkruisje is goed zichtbaar.',
            ],
        },
        {
            version: '1.8.15',
            de: [
                'Gebäude-, Fahrzeug- und Aufgabenfenster haben aufgeräumte Bedienelemente. Aufgaben zeigen ihren Fortschritt neben einem schmalen Balken.',
                'Im Ansicht-Menü wählst du die Sprache der Oberfläche pro Spieladresse. Standard ist die Sprache des Spiels.',
                'Im Einsatzfenster steht jedes Fahrzeug in einer Zeile, Links sind gut lesbar und AAO-Namen haben mehr Platz. Funksprüche stehen in festen Spalten.',
                'Bedienelemente, Symbole und Fortschrittsbalken sind für Screenreader und Tastatur benannt.',
            ],
            en: [
                'Building, vehicle and task windows have tidier controls. Tasks show their progress beside a slim bar.',
                'Choose the interface language per game address in the View menu. By default it follows the game.',
                'In the mission window each vehicle stays on one row, links are readable and dispatch-rule names get more room. Radio messages line up in fixed columns.',
                'Controls, icons and progress bars are named for screen readers and keyboard use.',
            ],
            nl: [
                'Gebouw-, voertuig- en taakvensters hebben overzichtelijkere knoppen. Taken tonen hun voortgang naast een smalle balk.',
                'Kies in het menu Weergave de taal van de interface per spelwebsite. Standaard volgt die het spel.',
                'In het inzetvenster staat elk voertuig op één regel, links zijn goed leesbaar en uitrukvoorstellen krijgen meer ruimte. Meldingen staan in vaste kolommen.',
                'Knoppen, pictogrammen en voortgangsbalken hebben een naam voor schermlezers en toetsenbord.',
            ],
        },
        {
            version: '1.8.14',
            de: [
                'Die Einsatzliste bündelt Filter, Spielgeschwindigkeit und Verbandsaktionen. Suche und Sortierung stehen direkt darunter.',
                'Einsatzzähler, Anfahrtszeiten, AAO-Schaltflächen und Gebäudenamen bleiben bei wenig Platz lesbar.',
                'Die Patientenleiste zeigt laufende Behandlungen und offene Anforderungen neben dem Schalter des Spiels. Die Fahrzeugbedarfstabelle nutzt bei Platz mehrere Spalten.',
            ],
            en: [
                'The mission list groups filters, game speed and alliance actions, with search and sorting directly below.',
                'Mission counts, arrival times, dispatch buttons and building names stay readable in tight spaces.',
                'The patient bar shows active treatment and outstanding needs next to the game’s toggle. The vehicle needs table uses several columns when space allows.',
            ],
            nl: [
                'De inzetlijst groepeert filters, spelsnelheid en teamacties. Zoeken en sorteren staan er direct onder.',
                'Inzettellers, aanrijtijden, uitrukvoorstellen en gebouwnamen blijven leesbaar bij weinig ruimte.',
                'De patiëntenbalk toont lopende behandelingen en openstaande behoeften naast de knop van het spel. De tabel met voertuigbehoeften gebruikt meerdere kolommen als er ruimte is.',
            ],
        },
        {
            version: '1.8.13',
            de: ['Die Filterleiste zeigt auch geschlossen, wie viele der erweiterten Einsatzfilter aktiv sind.'],
            en: ['The filter bar shows how many advanced mission filters are active, even when closed.'],
            nl: ['De filterbalk toont hoeveel uitgebreide inzetfilters actief zijn, ook als het paneel gesloten is.'],
        },
        {
            version: '1.8.12',
            de: [
                'Pfeile zeigen, welche Bedarfs- und Patientenleisten du aufklappen kannst.',
                'Die Einsatzliste baut Bedarfszeilen beim Aufklappen auf und berechnet sie nur bei relevanten Spieländerungen neu.',
            ],
            en: [
                'Chevrons identify expandable requirements and patient summaries.',
                'The mission list builds requirement rows when opened and refreshes them only when the relevant game data changes.',
            ],
            nl: [
                'Pijltjes geven aan welke overzichten van behoeften en patiënten je kunt uitklappen.',
                'De inzetlijst bouwt behoefteregels bij het uitklappen op en werkt ze alleen bij als de bijbehorende spelgegevens veranderen.',
            ],
        },
        {
            version: '1.8.11',
            de: [
                'Der Personalbedarf berücksichtigt geeignete anfahrende und angehakte Fahrzeuge. Ohne genaue Besatzungsstärke zeigt die Vorschau eine Spanne.',
                'Fahrzeuge, Personal und weitere Ressourcen lassen sich nach Name oder offener Menge sortieren.',
                'Einsatzkarten fassen Bedarf und Patienten kompakt zusammen. Eigene, geteilte und geplante Einsätze verwenden im Einsatzfenster dieselben Bedarfsabschnitte.',
            ],
            en: [
                'The personnel preview accounts for eligible units en route and checked vehicles. It shows a range when the exact crew size is unavailable.',
                'Sort vehicles, personnel and other resources by name or outstanding quantity.',
                'Mission cards summarize requirements and patients. Own, shared and scheduled missions use the same requirements sections in the mission window.',
            ],
            nl: [
                'De personeelsschatting houdt rekening met geschikte aanrijdende en aangevinkte voertuigen. Bij onbekende bezetting toont de schatting een bereik.',
                'Sorteer voertuigen, personeel en overige middelen op naam of openstaand aantal.',
                'Inzetkaarten vatten behoeften en patiënten samen. Eigen, gedeelde en geplande inzetten gebruiken dezelfde behoeftesecties in het inzetvenster.',
            ],
        },
        {
            version: '1.8.10',
            de: [
                'Eine kompakte Leiste zeigt Patienten vor Ort, laufende Behandlungen und offenen Bedarf.',
                'Die Reiter Chat und Funk markieren neue Nachrichten und Sprechwünsche.',
                'Fahrzeuge, Personal und weitere Ressourcen stehen in eigenen Abschnitten. Die Vorschau berücksichtigt anfahrende und angehakte Fahrzeuge sowie dokumentierte Doppelfunktionen der Spielausgabe.',
            ],
            en: [
                'A compact bar shows patients on scene, active treatment and outstanding needs.',
                'The Chat and Radio tabs mark new messages and radio requests.',
                'Vehicles, personnel and other resources have separate sections. The preview accounts for units en route, checked vehicles and documented dual roles for each supported edition.',
            ],
            nl: [
                'Een compacte balk toont patiënten ter plaatse, lopende behandelingen en openstaande behoeften.',
                'De tabbladen Chat en Radio markeren nieuwe berichten en spreekwensen.',
                'Voertuigen, personeel en overige middelen hebben eigen secties. Het overzicht houdt rekening met aanrijdende en aangevinkte voertuigen en gedocumenteerde dubbele functies per spelversie.',
            ],
        },
        {
            version: '1.8.9',
            de: ['Das Einsatzfenster und seine Spalten verwenden wieder die Maße des Spiels.', 'Der Fahrzeugbedarf übernimmt die Fahrzeugnamen und Mengen aus dem laufenden Einsatz.', 'Beim Wechsel der Übersichtsbreite bleibt der Tastaturfokus auf dem Spiel-Bedienelement.'],
            en: ['The mission window and its columns use the game’s original dimensions.', 'Vehicle requirements use names and quantities from the live mission.', 'Keyboard focus stays on native game controls when the overview changes width.'],
            nl: ['Het inzetvenster en de kolommen gebruiken weer de afmetingen van het spel.', 'De voertuigvereisten gebruiken de namen en aantallen uit de actuele inzet.', 'Bij een andere breedte van het overzicht blijft de toetsenbordfocus op het oorspronkelijke bedieningselement.'],
        },
        {
            version: '1.8.8',
            de: ['Die Fahrzeugliste nutzt bei schmalen Einsatzfenstern die volle Breite. Verbandsaktionen stehen oben in der Einsatzliste.', 'Suche und Sortierung bleiben bei geschlossenen Filtern erreichbar. Die Filterleiste zeigt die aktiven Filter.', 'Der Fahrzeugbedarf zeigt offene Fahrzeuge oder eine Teilvorschau. Die Ansichtseinstellungen sind übersichtlicher gruppiert.'],
            en: ['The vehicle list uses the full width in narrower mission windows. Alliance actions are at the top of the mission list.', 'Mission search and sorting stay visible when filters are closed. The filter bar counts active filters.', 'The vehicle requirements summary shows what is open or indicates a partial preview. View settings are now grouped more clearly.'],
            nl: ['De voertuigenlijst gebruikt de volledige breedte in smallere inzetvensters. Alliantieacties staan boven de inzetlijst.', 'Zoeken en sorteren blijven beschikbaar als filters gesloten zijn. De filterbalk toont het aantal actieve filters.', 'De samenvatting toont hoeveel voertuigen nog nodig zijn of geeft een gedeeltelijk overzicht aan. Weergave-instellingen zijn duidelijker gegroepeerd.'],
        },
        {
            version: '1.8.7',
            de: [
                'Beim Verkleinern des Browsers bleiben das Einsatzfenster, der Schließen-Knopf und die Alarmleiste erreichbar.',
                'Ab 900 Pixeln Innenbreite stehen AAO und Fahrzeugliste nebeneinander. Sprungschaltflächen führen auch per Tastatur zu beiden Bereichen.',
                'Die Fahrzeugliste ist bis zu 480 Pixel breit und bricht lange Fahrzeug- und Wachennamen um.',
                'Der laufende Start-Countdown fällt bei geplanten Einsätzen im Einsatzkopf stärker auf.',
                'Im deutschen Leitstellenspiel zeigt der Fahrzeugbedarf, welche häufigen Anforderungen bereits abgedeckt und welche noch offen sind.',
                'Kartenfilter, Einsatzsuche und Sortierung haben zugängliche Namen. Ein gestrichelter Rand kennzeichnet ausgeschlossene Einsatzfilter zusätzlich zur Farbe.',
            ],
            en: [
                'The mission window, close button and dispatch bar stay in view when you make the browser smaller.',
                'Dispatch rules and the vehicle list sit side by side from 900 pixels of mission width. Jump buttons take you to either section by keyboard or mouse.',
                'The vehicle list uses up to 480 pixels and wraps long vehicle and station names.',
                'The scheduled mission header highlights the live countdown to the start.',
                'In the German edition, vehicle requirements show which common needs are covered and which are still open.',
                'Map filters, mission search and sorting have accessible names. A dashed edge marks excluded mission filters in addition to color.',
            ],
            nl: [
                'Het inzetvenster, de sluitknop en de alarmeringsbalk blijven bereikbaar als je het browservenster verkleint.',
                'Vanaf 900 pixels binnenbreedte staan de uitrukvoorstellen en de voertuigenlijst naast elkaar. Met snelknoppen ga je ook via het toetsenbord naar beide onderdelen.',
                'De voertuigenlijst is maximaal 480 pixels breed. Lange voertuig- en postnamen lopen door op de volgende regel.',
                'Bij geplande inzetten valt de lopende afteltimer tot de start beter op in de inzetkop.',
                'In de Duitse spelversie zie je welke veelvoorkomende voertuigvereisten zijn gedekt en welke nog openstaan.',
                'Kaartfilters, de zoekfunctie en de sortering hebben toegankelijke namen. Een gestreepte rand markeert uitgeschakelde inzetfilters ook zonder kleur.',
            ],
        },
        {
            version: '1.8.6',
            de: ['Die Einsatzfilter bleiben kompakt und behalten unabhängig vom Zählerstand gleich breite Buttons.', 'Einheitliche Farben für Übersicht und Einsatzfenster folgen dem Hell-, Dunkel- oder Automatikmodus des Spiels.', 'Ansichtsmodus und Seitenleistenbreite werden zwischen offenen Übersichten derselben Spieladresse synchronisiert.'],
            en: ['Mission filters stay compact with equal button widths independent of their counters.', 'Consistent overview and mission colors follow the game’s Light, Dark or Automatic theme.', 'Display mode and sidebar width stay synchronized between open overviews on the same game site.'],
            nl: ['Inzetfilters blijven compact met even brede knoppen, onafhankelijk van de tellerstand.', 'Gelijke kleuren voor overzicht en inzetvensters volgen het lichte, donkere of automatische spelthema.', 'Weergavemodus en zijbalkbreedte blijven gelijk tussen geopende overzichten op hetzelfde speladres.'],
        },
        {
            version: '1.8.5',
            de: [
                'Die Statusleiste steht bei vorgeplanten Einsätzen auf einer Höhe mit Countdown, Dauer und Credits.',
                'Unter Ansicht kannst du Einsatzkarten, Spielbuttons, Eckdaten, Fahrzeugbedarf und Spalten einzeln umschalten.',
            ],
            en: [
                'The status bar lines up with the countdown, duration and reward in scheduled missions.',
                'View lets you toggle mission cards, game buttons, key details, vehicle requirements and columns individually.',
            ],
            nl: [
                'De statusbalk staat op dezelfde hoogte als de afteltimer, duur en beloning van geplande inzetten.',
                'Via Weergave kun je inzetkaarten, spelknoppen, kerngegevens, voertuigvereisten en kolommen apart schakelen.',
            ],
        },
        {
            version: '1.8.4',
            de: [
                'Countdown, Dauer und Verdienst stehen im Einsatzkopf beim Einsatznamen.',
                'Die Übersicht erkennt das gemeinsame Format vorgeplanter Einsätze auch auf anderen Spielversionen.',
            ],
            en: [
                'The countdown, duration and reward appear in the mission header beside the title.',
                'Scheduled mission details are recognized in other game versions that use the same format.',
            ],
            nl: [
                'De afteltimer, duur en beloning staan bij de titel in de inzetkop.',
                'De gegevens van geplande inzetten worden ook herkend in andere spelversies met hetzelfde formaat.',
            ],
        },
        {
            version: '1.8.3',
            de: [
                'Vorgeplante Einsätze im deutschen Leitstellenspiel zeigen Countdown, Dauer und Verdienst direkt unter dem Einsatzkopf.',
                'Der Fahrzeugbedarf lässt sich aufklappen. Lange Fahrzeugnamen können umbrechen.',
            ],
            en: [
                'Scheduled missions in German Leitstellenspiel show the countdown, duration and reward just below the header.',
                'Open the vehicle requirements to see counts and full vehicle names.',
            ],
            nl: [
                'Geplande inzetten in het Duitse Leitstellenspiel tonen de afteltimer, duur en beloning direct onder de kop.',
                'Klap de voertuigvereisten uit om de aantallen en volledige voertuignamen te zien.',
            ],
        },
        {
            version: '1.8.2',
            de: [
                'Unter Ansicht kannst du Layout-Updates direkt prüfen und die Spielseite mit der neuen Version laden.',
                'Das Ansichtsmenü zeigt, ob das Layout von GitHub Pages stammt oder aus dem Installer geladen wurde.',
            ],
            en: [
                'In View you can check for layout updates and reload the game with the new version.',
                'The View menu shows where the layout came from.',
            ],
            nl: [
                'Via Weergave kun je lay-outupdates zoeken en de spelpagina met de nieuwe versie laden.',
                'Weergave toont waar de lay-out vandaan komt.',
            ],
        },
        {
            version: '1.8.1',
            de: [
                'Infohinweise und Fahrzeugdetails sind im Dunkelmodus kontrastreicher.',
                'AAO und Fahrzeugliste stehen ab 1.080 Pixeln Fensterbreite nebeneinander.',
            ],
            en: [
                'Info notices and vehicle details have higher contrast in dark mode.',
                'Dispatch rules and the vehicle list sit side by side from a window width of 1,080 pixels.',
            ],
            nl: [
                'Infomeldingen en voertuigdetails hebben meer contrast in de donkere modus.',
                'Uitrukvoorstellen en de voertuiglijst staan naast elkaar vanaf 1.080 pixels vensterbreedte.',
            ],
        },
        {
            version: '1.8.0',
            de: ['Neue Layout-Versionen werden nach einer Signaturprüfung von GitHub Pages geladen.'],
            en: ['New layout versions load from GitHub Pages after signature verification.'],
            nl: ['Nieuwe lay-outversies worden na controle van de handtekening geladen via GitHub Pages.'],
        },
        {
            version: '1.7.4',
            de: ['Die Spielübersicht meldet verfügbare Updates und bietet einen direkten Installationslink.'],
            en: ['The game overview reports available updates and offers a direct installation link.'],
            nl: ['Het speloverzicht meldt beschikbare updates en biedt een directe installatielink.'],
        },
        {
            version: '1.7.3',
            de: [
                'Einsatzkarten und ihre Buttons haben mehr Innenabstand.',
                'Die Layout-Version und die Installer-Version erscheinen getrennt unter Ansicht.',
            ],
            en: [
                'Mission cards and their buttons have more padding.',
                'View lists the layout version and installer version separately.',
            ],
            nl: [
                'Inzetkaarten en hun knoppen hebben meer binnenruimte.',
                'Weergave toont de lay-out- en installatieversie apart.',
            ],
        },
        {
            version: '1.7.2',
            de: ['Das Ansichtsmenü zeigt die Layout- und Installer-Version getrennt an.'],
            en: ['The View menu shows the layout and installer versions separately.'],
            nl: ['Het menu Weergave toont de lay-out- en installatieversie apart.'],
        },
        {
            version: '1.7.1',
            de: [
                'Das Layout folgt Hell, Dunkel und Automatisch aus den Spieleinstellungen.',
                'Ein Farbwechsel berechnet das Kartenlayout nicht mehr neu.',
            ],
            en: [
                'The layout follows Light, Dark and Automatic in the game settings.',
                'Theme changes no longer recalculate the map layout.',
            ],
            nl: [
                'De lay-out volgt Licht, Donker en Automatisch in de spelinstellingen.',
                'Een themawisseling berekent de kaartindeling niet meer opnieuw.',
            ],
        },
        {
            version: '1.7.0',
            de: ['Das Ansichtsmenü zeigt die geladene Layout-Version.'],
            en: ['The View menu shows the layout version currently running.'],
            nl: ['Het menu Weergave toont de actieve lay-outversie.'],
        },
        {
            version: '1.6.0',
            de: [
                'Beim ersten Öffnen der Spielübersicht nach dem Update erscheint dieses Changelog.',
                'Über das Ansichtsmenü kannst du es jederzeit wieder öffnen.',
            ],
            en: [
                'The changelog appears the first time you open the game overview after an update.',
                'You can reopen it from the View menu at any time.',
            ],
            nl: [
                'Bij de eerste keer openen van het speloverzicht na een update verschijnen deze wijzigingen.',
                'Je kunt ze altijd opnieuw bekijken via het menu Weergave.',
            ],
        },
        {
            version: '1.5.0',
            de: [
                'Ansichtsmodus, Seitenleistenbreite und Einsatzfenster-Optik werden je Spieladresse gespeichert.',
                'Überarbeitete Buttons, breitere Fahrzeuglisten und besser lesbare Einsatzkarten im Dunkelmodus.',
            ],
            en: [
                'Display mode, sidebar width and mission-window styling are saved separately for each game site.',
                'Updated buttons, wider vehicle lists and more readable mission cards in dark mode.',
            ],
            nl: [
                'Weergavemodus, zijbalkbreedte en de opmaak van inzetvensters worden per speladres opgeslagen.',
                'Vernieuwde knoppen, bredere voertuiglijsten en beter leesbare inzetten in de donkere modus.',
            ],
        },
    ];
    const panelDefinitions = [
        ['missions', 'missions-panel-body', 'list-alt'],
        ['buildings', 'building_panel_body', 'home'],
        ['chat', 'chat_panel_body', 'comment'],
        ['radio', 'radio_panel_body', 'signal'],
    ];
    const panels = panelDefinitions.map(([id, scrollId, icon]) => ({
        id, scrollId, icon, node: document.getElementById(`${id}_outer`),
    })).filter(({ node }) => documentBody.contains(node));
    if (panels[0]?.id !== 'missions' || panels.length < 2) return;

    // Section names in the radio list: requests to speak first, then other messages. Like the mission head labels,
    // they follow the game's language and fall back to the player's language.
    const radioLabelSets = { de: ['Sprechwünsche', 'Meldungen'], en: ['Requests to speak', 'Messages'], nl: ['Spraakaanvragen', 'Meldingen'] };
    const radioLabels = radioLabelSets[document.documentElement.lang.toLowerCase().split(/[-_]/)[0]] ?? radioLabelSets[language];

    // Emoji symbols by the game's control ids; "new" and "started" keep the game's own symbols.
    const missionEmoji = {
        mission_select_emergency: '🚨',
        mission_select_krankentransporte: '🚑',
        mission_select_alliance: '🤝',
        mission_select_alliance_event: '🎉',
        mission_select_sicherheitswache: '🕓',
        mission_select_unattended: '🔺',
        mission_select_attended: '🟡',
        mission_select_finishing: '🟢',
    };

    addStyle(`
        ${buttonStyles}
        ${uiStyles}
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel {
            border-radius: 8px;
            box-shadow: none;
        }
        body.lssw-tone.lssw-mission-cards #missions-panel-body .missionSideBarEntry > .panel {
            margin-bottom: 8px;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel > .panel-heading {
            padding: 7px 10px !important;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel > .panel-body {
            padding: 6px 10px !important;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry .map_position_mover {
            overflow-wrap: anywhere;
        }
        /* Building names use the free row width before wrapping; the Details button stays at the end. */
        body.lssw-tone #buildings_outer .building_list_caption > .flex,
        body.lssw-tone #buildings_outer .building_list_caption > .flex > .map_position_mover {
            flex: 1 1 auto;
            min-width: 0;
        }
        body.lssw-tone #buildings_outer .building_list_caption > .btn { flex: 0 0 auto; }
        body.lssw-tone #buildings_outer .building_list_vehicles {
            margin: 0 0 6px;
            padding-inline-start: 30px;
            color: var(--lssw-muted);
            font-size: 12px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn {
            min-height: 32px;
            padding: 5px 10px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn-xs {
            min-height: 28px;
            padding: 3px 8px;
        }
        body.lssw-tone.lssw-game-buttons #missions_outer .btn-lg {
            min-height: 38px;
            padding: 7px 12px;
        }
        /* Keep native filter nodes and counters intact; widths must not depend on counts. */
        /* Mission types and filters decide what the list shows, so they share one frame. */
        body.lssw-tone #missions-panel-head {
            --lssw-head-size: 32px;
            --lssw-head-gap: 5px;
            padding: 6px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 8px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
        }
        body.lssw-tone #missions-panel-main {
            display: grid;
            grid-template-columns: auto repeat(5, minmax(0, 1fr)) 22px;
            gap: var(--lssw-head-gap);
            align-items: stretch;
        }
        body.lssw-tone #missions-panel-main > .dropdown { grid-column: auto; display: flex; }
        /* The game's speed control is a label; give it the size, type and contrast of the buttons beside it. */
        body.lssw-tone #missions-panel-main .label-speedbutton:not([style*="none"]) {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-sizing: border-box;
            min-width: var(--lssw-head-size);
            min-height: var(--lssw-head-size);
            padding: 2px 7px;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1.3 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            text-decoration: none;
        }
        body.lssw-tone #missions-panel-main .label-speedbutton.label-warning {
            border-color: var(--lssw-pause-line);
            background: var(--lssw-pause-surface);
            color: var(--lssw-pause-text);
        }
        body.lssw-tone #missions-panel-main .label-speedbutton.label-danger {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
        }
        body.lssw-tone #missions-panel-main .label-speedbutton:is(:hover, :focus-visible, [aria-expanded="true"]) { border-color: currentColor; }
        body.lssw-tone #missions-panel-main .label-speedbutton > .glyphicon { top: 0; font-size: 10px; }
        /* Square symbol: pause, slower than 1x (outlined), 1x, faster than 1x. The text stays for assistive technology. */
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed]:not([style*="none"]) {
            width: var(--lssw-head-side, var(--lssw-head-size));
            height: var(--lssw-head-side, var(--lssw-head-size));
            align-self: flex-start;
            gap: 0;
            margin: 0;
            padding: 0;
            font-size: 0;
        }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed] > .glyphicon { display: none; }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed]::before {
            content: "";
            width: 16px;
            height: 16px;
            background: currentColor;
            mask: center / contain no-repeat var(--lssw-speed-icon);
        }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed="pause"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Crect x='2' y='1.5' width='3' height='9'/%3E%3Crect x='7' y='1.5' width='3' height='9'/%3E%3C/svg%3E");
        }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed="slow"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 1.5v9l8-4.5z' fill='none' stroke='%23fff' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E");
        }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed="normal"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M2.5 1.5v9l8-4.5z'/%3E%3C/svg%3E");
        }
        body.lssw-tone #missions-panel-main .label-speedbutton[data-lssw-speed="fast"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M.5 2v8L6 6zM6 2v8l5.5-4z'/%3E%3C/svg%3E");
        }
        /* With our filter row in place, types and filters form one 2 × 5 grid: speed on the left and the
           alliance actions on the right are squares as tall as both rows. */
        body.lssw-tone #missions-panel-main:has(~ .lssw-filter-toggle) { display: contents; }
        body.lssw-tone #missions-panel-main:has(~ .lssw-filter-toggle) > .dropdown { grid-column: 1; grid-row: 1 / span 2; align-self: center; }
        body.lssw-tone #missions-panel-main:has(~ .lssw-filter-toggle) > .mission_selection { grid-row: 1; }
        body.lssw-tone .lssw-mission-search {
            display: flex;
            align-items: center;
            gap: 5px;
            margin-block: 5px;
        }
        body.lssw-tone .lssw-mission-search > #search_input_field_missions { flex: 1 1 auto; min-width: 0; }
        body.lssw-tone #missions_outer .lssw-mission-search > .mission-sorting { flex: 0 1 42%; min-width: 0; width: auto; }
        .lssw-mission-menu { position: relative; flex: none; display: flex; }
        .lssw-mission-menu:not(:has(> .alliance_events_buttons:not([hidden]):not([style*="none"]))) { display: none; }
        body.lssw-tone .lssw-mission-menu-toggle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: var(--lssw-head-side, var(--lssw-head-size));
            min-height: var(--lssw-head-side, var(--lssw-head-size));
            padding: 0;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
            font: 400 20px/1 system-ui, sans-serif;
            cursor: pointer;
        }
        body.lssw-tone .lssw-mission-menu-toggle:hover,
        body.lssw-tone .lssw-mission-menu-toggle[aria-expanded="true"] { background: var(--lssw-soft); }
        body.lssw-tone .lssw-mission-menu-toggle:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: 1px; }
        body.lssw-tone .lssw-mission-menu:not([data-open]) > .alliance_events_buttons { display: none !important; }
        body.lssw-tone .lssw-mission-menu > .alliance_events_buttons:not([hidden]) {
            position: absolute;
            inset-block-start: calc(100% + 4px);
            inset-inline-end: 0;
            z-index: 20;
            display: flex;
            flex-direction: column;
            gap: 4px;
            width: max-content;
            max-width: min(280px, 80vw);
            padding: 5px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 8px;
            background: var(--lssw-surface);
            box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
        }
        body.lssw-tone .lssw-mission-menu > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 6px;
            text-align: start;
            white-space: normal;
        }
        /* The filter buttons and their collapse toggle share the row below the mission types. */
        body.lssw-tone #missions-panel-head:has(> .lssw-filter-toggle) {
            /* Speed and alliance actions are squares centred beside both rows, a little smaller than the rows. */
            --lssw-head-side: 48px;
            display: grid;
            grid-template-columns: var(--lssw-head-side) repeat(var(--lssw-head-types, 5), minmax(0, 1fr)) auto;
            column-gap: var(--lssw-head-gap);
            align-items: start;
        }
        body.lssw-tone #missions-panel-head:has(> .lssw-filter-toggle) > * { grid-column: 1 / -1; }
        body.lssw-tone #missions-panel-head:has(> .lssw-filter-toggle) > #mission-filters-block { grid-column: 2 / -2; grid-row: 2; }
        body.lssw-tone #missions-panel-head:has(> .lssw-filter-toggle) > .lssw-mission-menu { grid-column: -2; grid-row: 1 / span 2; align-self: center; }
        /* The filters stay visible in this grid; the game's collapse toggle and its stored choice are left alone. */
        body.lssw-tone #missions_outer #missions-panel-head > .lssw-filter-toggle { display: none; }
        body.lssw-tone #missions-panel-head:has(> .lssw-filter-toggle) .mission-filters { display: flex !important; }
        .lssw-filter-toggle > :is(span:not([class]), .lssw-summary-badge) { display: none; }
        body.lssw-tone #missions-panel-head > .alliance_events_buttons:not([hidden]) {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-block: 5px;
        }
        body.lssw-tone #missions-panel-head > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 7px;
            white-space: normal;
            overflow-wrap: anywhere;
        }
        body.lssw-tone #missions-panel-head .mission-filters-top { margin-top: var(--lssw-head-gap); }
        body.lssw-tone #missions-panel-head .mission-filters {
            display: flex;
            flex-flow: row wrap;
            align-items: center;
            gap: 4px;
            min-width: 0;
        }
        body.lssw-tone #missions-panel-head .mission-filters-row {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            flex: 1 1 210px;
            gap: var(--lssw-head-gap);
            margin: 0;
        }
        body.lssw-tone #missions-panel-head :is(.mission-state-filters, .mission-participation-filters) {
            display: grid;
            grid-column: span 3;
            grid-template-columns: subgrid;
            gap: var(--lssw-head-gap);
            min-width: 0;
            margin: 0;
        }
        body.lssw-tone #missions-panel-head .mission-participation-filters {
            grid-column: span 2;
        }
        body.lssw-tone #missions_outer #missions-panel-head :is(.mission_selection, .filters-display-control:where(:not(.lssw-filter-toggle))) {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            min-width: 0;
            min-height: var(--lssw-head-size);
            margin: 0;
            padding: 2px 3px;
            font-size: 12px;
            border-radius: 6px;
            font-variant-numeric: tabular-nums;
            line-height: 1.3;
            /* Counts such as 361/361 stay whole; the icon and the count stack when space runs out. */
            flex-wrap: wrap;
            white-space: nowrap;
        }
        body.lssw-tone #missions-panel-head .mission_selection { position: relative; overflow: hidden; }
        body.lssw-tone #missions-panel-main .lssw-count-unattended { display: none; }
        @media (prefers-reduced-motion: no-preference) {
            body.lssw-tone #missions_outer #missions-panel-main > .mission_selection.lssw-count-changed {
                animation: lssw-count-flash 900ms ease-out;
            }
            body.lssw-tone #missions-panel-main > .mission_selection.lssw-count-changed[data-lssw-delta]::after {
                content: attr(data-lssw-delta);
                position: absolute;
                inset-inline-end: 5px;
                top: 50%;
                font-size: 10px;
                font-weight: 700;
                opacity: 0;
                pointer-events: none;
                animation: lssw-count-delta 1200ms ease-out;
            }
        }
        @keyframes lssw-count-flash { from { background-color: color-mix(in srgb, currentColor 28%, var(--lssw-surface)); } }
        @keyframes lssw-count-delta {
            from { opacity: 0; transform: translateY(-50%); }
            20% { opacity: 1; }
            to { opacity: 0; transform: translateY(-150%); }
        }
        body.lssw-tone #missions-panel-head .mission_selection > :is(.icon, .glyphicon) {
            flex: 0 0 auto;
        }
        /* Soft tinted toggles. Excluded ones are struck through, so the state does not rely on color. */
        body.lssw-tone #missions_outer #missions-panel-head .mission_selection.btn-success {
            border: 1px solid var(--lssw-on-line);
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            text-decoration: none;
        }
        body.lssw-tone #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            border: 1px solid var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
            text-decoration: none;
        }
        /* Excluded toggles are struck through corner to corner, so the state does not rely on color. */
        body.lssw-tone #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            background-image: linear-gradient(to top right, transparent calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% + 0.75px), transparent calc(50% + 0.75px));
        }
        /* Emoji symbols for the mission types and the first three state filters; "new" and "started" keep the
           game's symbols. The game's icon stays in the markup, and the emoji has no text alternative of its own. */
        body.lssw-tone #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')}) > :is(img.icon, .icon) { display: none; }
        body.lssw-tone #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')})::before {
            font: 13px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
            text-decoration: none;
        }
        ${Object.entries(missionEmoji).map(([id, emoji]) => `body.lssw-tone #missions-panel-head #${id}::before { content: "${emoji}" / ""; }`).join('\n        ')}
        body.lssw-tone #missions_outer #missions-panel-head .mission_selection:is(.btn-success, .btn-danger):is(:hover, :focus-visible) {
            border-color: currentColor;
        }
        body.lssw-tone #missions-panel-head .mission_selection > img.icon { width: 13px; height: 13px; filter: var(--lssw-toggle-icon); }
        /* Building type filters: separate tinted toggles like the mission filters; hidden types are struck through. */
        body.lssw-tone #buildings_outer #btn-group-building-select { gap: 4px; margin-block-end: 7px; }
        /* The panel's "new building" and "new point of interest" buttons are 22 px; two more reach the target size. */
        body.lssw-tone #buildings_outer #building-list-header-buttons {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 4px;
        }
        body.lssw-tone #buildings_outer #building-list-header-buttons > .btn-xs {
            float: none;
            margin: 0;
            padding-block: 2px;
            border-radius: 6px;
        }
        /* The station search fills the heading's second row at the height of the mission search. */
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input {
            float: none !important;
            flex: 1 1 auto;
            min-width: 0;
            min-height: 30px;
            margin-block-start: 4px;
            padding: 4px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
        }
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input::placeholder { color: var(--lssw-muted); }
        body.lssw-tone #buildings_outer #building-list-header-search > .search-station-input:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        /* The chat's history and sound buttons are 22 px as well. */
        body.lssw-tone #chat_outer #chat_panel_heading .btn-group > .btn-xs { padding-block: 2px; }
        /* Mention and whisper icons beside each name: 16 px pictures in 24 px buttons with the shared ring. They reach
           2 px past the 20 px line, and messages sit 4 px apart, so buttons of neighbouring messages never overlap and
           a wrapped line stays with its message. */
        body.lssw-tone #chat_outer #mission_chat_messages > li + li {
            margin-block-start: 4px;
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img.alliance_chat_copy_username, a.alliance_chat_private_username)[role="button"] {
            box-sizing: border-box;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            inline-size: 24px;
            block-size: 24px;
            margin-block: -2px;
            padding: 4px;
            border-radius: 6px;
            vertical-align: top;
            cursor: pointer;
        }
        body.lssw-tone #chat_outer #mission_chat_messages a.alliance_chat_private_username[role="button"] > img {
            inline-size: 16px;
            block-size: 16px;
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img, a)[role="button"]:hover {
            background: var(--lssw-raised);
        }
        body.lssw-tone #chat_outer #mission_chat_messages :is(img, a)[role="button"]:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: 0;
        }
        /* Names and links in chat messages (issue #26). The game keeps Bootstrap's link blue, which is dark grey-blue
           on the dark surface, and blue on the red of a message that mentions the player. Ordinary messages use the
           link token; a mention keeps the game's white text, underlined so the link stays recognisable. */
        body.lssw-tone #chat_outer #mission_chat_messages > li a:not([role="button"]) { color: var(--lssw-link); }
        body.lssw-tone #chat_outer #mission_chat_messages > li.chatToSelf a:not([role="button"]) { color: #fff; }
        body.lssw-tone #chat_outer #mission_chat_messages > li.chatToSelf .chat-message-text a { text-decoration: underline; }
        /* The game's 7 px gap under every item and its 22 px "show all" link; the row gap replaces the margin. */
        body.lssw-tone #buildings_outer #btn-group-building-select > .btn:not(.building_selection) {
            display: inline-flex;
            align-self: center;
            align-items: center;
            min-height: 24px;
            margin-block: 0;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:is(.btn-success, .btn-danger) {
            display: inline-flex;
            align-self: center;
            align-items: center;
            min-height: 24px;
            margin: 0;
            padding: 2px 8px;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1.3 system-ui, sans-serif;
            text-decoration: none;
        }
        /* Hidden types are struck through corner to corner, like excluded mission filters. */
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection.btn-danger:not(.btn-success) {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            background-image: linear-gradient(to top right, transparent calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% + 0.75px), transparent calc(50% + 0.75px));
            color: var(--lssw-off-text);
            text-decoration: none;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:is(.btn-success, .btn-danger):not(.btn-success.btn-danger):is(:hover, :focus-visible) {
            border-color: currentColor;
        }
        body.lssw-tone #buildings_outer #btn-group-building-select > .building_selection:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: 1px;
        }
        /* Same type as the tabs: semibold numbers, compact icons, a little air between them. */
        body.lssw-tone #missions_outer #missions-panel-head .mission_selection { gap: 5px; font-weight: 600; line-height: 1; }
        body.lssw-tone #missions-panel-head .mission_selection > .icon:not(img) { margin: 0; }
        body.lssw-tone #missions-panel-head .mission_selection > .icon > svg { filter: var(--lssw-status-icon); }
        body.lssw-tone #missions-panel-head .counter {
            min-width: 0;
            font-weight: 600;
        }
        body.lssw-tone :is(#missions-panel-head, .lssw-mission-search) .mission-sorting { flex: 1 1 120px; width: auto; min-width: 0; }
        body.lssw-tone :is(#missions-panel-head, .lssw-mission-search) :is(#missions-sortable-select, #search_input_field_missions) {
            box-sizing: border-box;
            width: 100%;
            height: 24px;
            min-height: 24px;
            padding-block: 2px;
            font-size: 12px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background-color: var(--lssw-soft);
            color: var(--lssw-text);
        }
        body.lssw-tone #missions-panel-head #search_input_field_missions { margin: 4px 0 0; }
        body.lssw-tone #missions_outer .lssw-mission-search :is(#search_input_field_missions, #missions-sortable-select) {
            height: 32px;
            margin: 0;
            border-radius: 6px;
            background: var(--lssw-surface);
        }
        body.lssw-tone :is(#missions-panel-head, .lssw-mission-search) :focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }

        /* Radio messages: shared columns (status, locate, vehicle, status text, mission) so every row reads the same.
           Rows use the list's columns (subgrid), so a longer mission label in another language widens all rows alike.
           The game's markup stays; the status text is its own text node and fills the first free cell, so every
           element sits in row 1 and an empty ::before holds the locate column when a message has no locate icon.
           Section names are drawn here and hidden from assistive technology; the lists carry them as aria-label. */
        body.lssw-tone #radio_panel_body :is(#radio_messages, #radio_messages_important) {
            display: grid;
            /* Both lists share fixed status and action widths so their columns line up. The name keeps room for a
               callsign; longer status texts and station buttons wrap instead. */
            grid-template-columns: 22px 16px minmax(min(7em, 100%), 1fr) minmax(0, 8.5em) minmax(0, 8em);
            column-gap: 8px;
            margin: 0;
            padding: 0;
            list-style: none;
        }
        body.lssw-tone #radio_panel_body #radio_messages_important:not(:has(> li:not([style*="none"]))) { display: none; }
        body.lssw-tone #radio_panel_body :is(#radio_messages, #radio_messages_important):has(> li:not([style*="none"]))::before {
            grid-column: 1 / -1;
            padding: 6px 4px 2px;
            color: var(--lssw-muted);
            font: 700 11px/1.2 system-ui, sans-serif;
            letter-spacing: 0.04em;
            text-transform: uppercase;
        }
        body.lssw-tone #radio_messages_important::before { content: "${radioLabels[0]}" / ""; color: var(--lssw-off-text) !important; }
        body.lssw-tone #radio_messages_important:has(> li:not([style*="none"])) ~ #radio_messages::before { content: "${radioLabels[1]}" / ""; }
        body.lssw-tone #radio_panel_body li.radio_message:not([style*="none"]) {
            display: grid;
            grid-column: 1 / -1;
            grid-template-columns: subgrid;
            align-items: center;
            padding: 5px 4px;
            border-bottom: 1px solid var(--lssw-line);
            border-radius: 6px;
            color: var(--lssw-muted);
            font: 12px/1.3 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_body li.radio_message:not([style*="none"])::before { content: ""; grid-area: 1 / 2; }
        body.lssw-tone #radio_panel_body li.radio_message > :is(.building_list_fms, img.vehicle_search, a) { grid-row: 1; }
        body.lssw-tone #radio_messages_important > li {
            border-bottom-color: transparent;
            background: var(--lssw-off-surface);
        }
        body.lssw-tone #radio_panel_body li.radio_message > .building_list_fms {
            grid-column: 1;
            display: grid;
            place-items: center;
            width: 22px;
            height: 22px;
            margin: 0;
            padding: 0;
            border-radius: 5px;
            font: 700 12px/1 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_body li.radio_message > img.vehicle_search { grid-column: 2; width: 16px; height: 16px; margin: 0; }
        body.lssw-tone #radio_panel_body li.radio_message > a:first-of-type {
            grid-column: 3;
            justify-self: start;
            max-width: 100%;
            margin: 0 !important;
            padding: 0;
            border: 0;
            background: none;
            color: var(--lssw-text);
            font: 600 13px/1.3 system-ui, sans-serif;
            text-align: start;
            text-decoration: none;
            /* Long names wrap instead of hiding their distinguishing end. */
            white-space: normal;
            overflow-wrap: anywhere;
        }
        body.lssw-tone #radio_panel_body li.radio_message > a:first-of-type:is(:hover, :focus-visible) { text-decoration: underline; }
        body.lssw-tone #radio_panel_body li.radio_message > a ~ a {
            grid-column: 5;
            justify-self: end;
            margin: 0 !important;
            padding: 5px 9px;
            border-radius: 6px;
            max-width: 100%;
            font: 600 12px/1.2 system-ui, sans-serif;
            text-align: end;
            text-decoration: none;
            white-space: normal;
        }
        body.lssw-tone #radio_panel_heading .btn_alliance_radio {
            margin-inline-start: 8px;
            padding: 5px 9px;
            text-decoration: none;
            border: 1px solid var(--lssw-on-line);
            border-radius: 6px;
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            font: 600 12px/1 system-ui, sans-serif;
        }
        body.lssw-tone #radio_panel_heading .btn_alliance_radio.btn-danger {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
        }

        /* The window's close button: the game's black at 20% opacity is below 3:1. */
        body.lssw-tone #lightbox_close {
            display: grid;
            place-items: center;
            inline-size: 32px;
            block-size: 32px;
            border-radius: 7px;
            color: var(--lssw-muted);
            font-size: 26px;
            line-height: 1;
            opacity: 1;
            text-shadow: none;
        }
        body.lssw-tone #lightbox_close:hover { background: var(--lssw-raised); color: var(--lssw-text); }
        body.lssw-tone #lightbox_close:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_red { border-left: 4px solid var(--lssw-red) !important; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_yellow { border-left: 4px solid var(--lssw-yellow) !important; }
        body.lssw-tone.lssw-mission-cards #missions_outer .mission_panel_green { border-left: 4px solid var(--lssw-green) !important; }

        body.lssw-tone.lssw-mission-cards #missions_outer {
            background-color: var(--lssw-soft);
            color: var(--lssw-text);
        }
        .lssw-mission-cards #missions_outer .lssw-card-native-need[data-requirement-type],
        .lssw-mission-cards #missions_outer .lssw-card-patients[aria-expanded="false"] ~ :is([id^="patient_"]:has(.patient_progress), [id^="mission_patient_summary_"]) {
            display: none !important;
        }
        .lssw-card-needs > summary, .lssw-card-patients {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 5px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-soft);
            color: var(--lssw-text);
            font-weight: 600;
            text-align: start;
        }
        /* The game's patient row and its columns carry Bootstrap gutters; without them the button, the summary and
           the patients keep to the column of the progress bar and the needs. */
        .lssw-mission-cards #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) {
            margin-inline: 0;
        }
        .lssw-mission-cards #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) > [class*="col-"] {
            padding-inline: 0;
        }
        .lssw-card-patients { width: 100%; }
        .lssw-mission-cards #missions_outer [id^="mission_patient_summary_"] {
            float: none;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 2px 6px;
            width: auto;
            margin-block-start: 4px;
            padding: 5px 8px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-muted);
            font-size: 12px;
            line-height: 1.3;
        }
        .lssw-mission-cards #missions_outer [id^="mission_patient_summary_"] > strong {
            color: var(--lssw-text);
            font-size: 13px;
        }
        .lssw-mission-cards #missions_outer [id^="mission_patient_summary_"] > img {
            flex: none;
            width: 18px;
            height: 18px;
        }
        /* Each patient need ("1x Wir benötigen: NEF") is a compact pill in the summary's wrapping row instead of a
           full-width block, so several needs share a line (issue #21). */
        .lssw-mission-cards #missions_outer [id^="mission_patient_summary_"] > .alert {
            flex: none;
            max-width: 100%;
            margin: 2px 0 0;
            padding: 1px 6px;
            border-radius: 5px;
            overflow-wrap: anywhere;
        }
        /* The collapsed "open needs" disclosure sits beside the progress bar rather than below it (issue #21). It
           takes the full width again when opened, and stays below when the game shows needs we do not group. */
        .lssw-mission-cards #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            column-gap: 8px;
        }
        .lssw-mission-cards #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) > * {
            flex: 1 1 100%;
            min-width: 0;
        }
        .lssw-mission-cards #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress:has(+ [id^="mission_missing_"] > .lssw-card-needs:not([open])) {
            flex: 1 1 120px;
            margin-block: 0;
        }
        .lssw-mission-cards #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress + [id^="mission_missing_"]:has(> .lssw-card-needs:not([open])):not(:has(> [data-requirement-type]:not(.lssw-card-native-need))) {
            flex: 0 1 auto;
            margin: 0;
            padding: 0;
            border: 0;
            background: transparent;
        }
        :is(.lssw-card-needs > summary, .lssw-card-patients):hover { background: var(--lssw-raised); }
        :is(.lssw-card-needs > summary, .lssw-card-patients)::after { margin-inline-end: 3px; }
        .lssw-card-needs > div { margin-block-start: 6px; }
        .lssw-card-needs .lssw-native-needs { margin: 2px 0 0; }
        .lssw-card-needs .lssw-native-needs > div {
            display: grid;
            grid-template-columns: minmax(0, 1fr) max-content;
            gap: 8px;
            align-items: baseline;
            padding: 3px 6px;
            border-block-start: 1px solid var(--lssw-line);
        }
        .lssw-card-needs dt { font-weight: 500; overflow-wrap: anywhere; }
        .lssw-card-needs dd { margin: 0; font-variant-numeric: tabular-nums; }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) {
            --lssw-mission-heading: var(--lssw-raised);
            background: var(--lssw-surface);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel-success {
            --lssw-mission-heading: var(--lssw-success-surface);
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) > .panel-heading {
            background: var(--lssw-mission-heading);
            border-color: var(--lssw-line);
            color: inherit;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry > .panel:not(.panel-primary, .panel-info, .panel-warning, .panel-danger) > .panel-body {
            background: transparent;
            color: inherit;
        }
        body.lssw-tone.lssw-mission-cards #missions_outer .missionSideBarEntry .map_position_mover {
            color: var(--lssw-link);
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .missionSideBarEntry .alert-danger {
            background: #4a2932;
            border-color: #89515e;
            color: #ffe2e7;
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .mission_progress {
            background: #171d25;
        }
        body.lssw-tone.lssw-mission-cards${nativeDark} #missions_outer .missionSideBarEntryScrollInvisible {
            background-color: transparent;
        }

        .lssw-workspace {
            --lssw-sidebar-width: clamp(350px, 36%, 550px);
            position: relative;
            display: grid;
            grid-template-columns: minmax(0, 1fr) var(--lssw-sidebar-width);
            gap: 12px;
            block-size: max(280px, calc(100dvh - var(--lssw-top, 75px) - 16px));
            margin: 0 0 16px;
            clear: both;
        }
        .lssw-workspace[data-width="narrow"] { --lssw-sidebar-width: clamp(340px, 31%, 480px); }
        .lssw-workspace[data-width="wide"] { --lssw-sidebar-width: clamp(400px, 44%, 660px); }
        .row > .lssw-workspace { margin-inline: 15px; }
        .lssw-workspace.lssw-map-away {
            grid-template-columns: minmax(0, 1fr);
            gap: 0;
        }
        .lssw-workspace.lssw-map-away > .lssw-map-slot { display: none; }
        .lssw-map-slot, .lssw-sidebar {
            min-inline-size: 0;
            min-block-size: 0;
            border: 1px solid var(--lssw-line);
            border-radius: 12px;
            background: var(--lssw-surface);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-map-slot { padding: 3px; }
        .lssw-workspace #map_outer,
        .lssw-workspace .lssw-outer {
            position: relative;
            inset: auto;
            float: none;
            inline-size: 100% !important;
            block-size: 100% !important;
            min-inline-size: 0;
            min-block-size: 0;
            padding: 0;
            margin: 0;
        }
        .lssw-workspace .lssw-map-fill, .lssw-workspace #map {
            inline-size: 100% !important;
            block-size: 100% !important;
            margin: 0;
        }
        .lssw-workspace #map { border-radius: 8px; }
        .lssw-sidebar {
            display: flex;
            flex-direction: column;
            color: var(--lssw-text);
            font-family: system-ui, sans-serif;
        }
        .lssw-toolbar {
            display: flex;
            align-items: flex-start;
            gap: 6px;
            padding: 7px;
            border-bottom: 1px solid var(--lssw-line);
            border-radius: 11px 11px 0 0;
        }
        .lssw-tabs {
            display: flex;
            flex: 1;
            flex-wrap: wrap;
            gap: 3px;
            min-inline-size: 0;
            padding: 2px;
            border: 1px solid var(--lssw-line);
            border-radius: 9px;
            background: var(--lssw-soft);
        }
        .lssw-tab, .lssw-view summary, .lssw-view button {
            border: 1px solid transparent;
            border-radius: 7px;
            background: transparent;
            color: var(--lssw-muted);
            cursor: pointer;
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-tab {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 7px 6px;
        }
        /* Chat and Radio keep room for their unread dot, so it sits beside the label without touching it and the
           tabs do not move when a message arrives (issue #21). */
        :is(#lssw-tab-chat, #lssw-tab-radio).lssw-tab { padding-inline-end: 16px; }
        .lssw-tab[data-unread]::after {
            position: absolute;
            inset-block-start: calc(50% - 4px);
            inset-inline-end: 4px;
            inline-size: 8px;
            block-size: 8px;
            border-radius: 50%;
            background: var(--lssw-red);
            outline: 1px solid Canvas;
            content: '';
        }
        .lssw-tab:hover { color: var(--lssw-text); }
        #lssw-tab-view { margin-inline-start: auto; }
        .lssw-toolbar { container-type: inline-size; }
        @container (max-width: 400px) {
            /* Tighter tabs keep the row on one line in a narrow sidebar; Chat and Radio keep their dot room. */
            .lssw-tab { padding-inline: 4px; }
        }
        .lssw-brand-mark {
            padding: 1px 4px;
            border-radius: 4px;
            background: var(--lssw-focus);
            color: var(--lssw-surface);
            font: 700 10px/1.3 system-ui, sans-serif;
            letter-spacing: 0.04em;
            text-decoration: none;
        }
        .lssw-tab[aria-selected="true"] {
            text-decoration: underline 2px;
            text-underline-offset: 3px;
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-toolbar :focus-visible, .lssw-pane:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        .lssw-view { position: relative; flex: none; }
        .lssw-settings-dock {
            position: fixed;
            inset-inline-end: 14px;
            inset-block-end: 14px;
            z-index: 1031;
            color: var(--lssw-text);
            font-family: system-ui, sans-serif;
        }
        .lssw-settings-dock[hidden], .lssw-game-links[hidden], .lssw-view-hint[hidden] { display: none !important; }
        @media (max-width: 767px) {
            .lssw-settings-dock { inset-block-end: 68px; }
        }
        .lssw-settings-dock .lssw-view > summary {
            background: var(--lssw-surface);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-view summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 8px;
            list-style: none;
        }
        .lssw-view summary::-webkit-details-marker { display: none; }
        .lssw-view summary::after {
            content: "";
            inline-size: 5px;
            block-size: 5px;
            border: solid currentColor;
            border-width: 0 1px 1px 0;
            transform: translateY(-1px) rotate(45deg);
        }
        .lssw-view details[open] > summary::after, .lssw-view[open] > summary::after {
            transform: translateY(1px) rotate(225deg);
        }
        .lssw-view > summary { border-color: var(--lssw-line); }
        .lssw-view summary:hover, .lssw-view details[open] > summary,
        .lssw-view[open] > summary { background: var(--lssw-soft); color: var(--lssw-text); }
        .lssw-choices { overflow-wrap: anywhere; }
        .lssw-settings-dock .lssw-choices {
            position: absolute;
            inset-inline-end: 0;
            inset-block-end: calc(100% + 5px);
            z-index: 20;
            inline-size: clamp(235px, 28vw, 320px);
            max-block-size: calc(100dvh - 120px);
            overflow-y: auto;
            overscroll-behavior-y: contain;
            padding: 5px;
            background: var(--lssw-surface);
            border: 1px solid var(--lssw-line);
            border-radius: 8px;
            box-shadow: var(--lssw-shadow);
        }
        #lssw-pane-view .lssw-view > summary { display: none; }
        .lssw-subnav { display: none; }
        #lssw-pane-view .lssw-subnav {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2px;
            margin: 2px 3px 8px;
            padding: 2px;
            border-radius: 7px;
            background: var(--lssw-soft);
        }
        #lssw-pane-view .lssw-subnav button { padding: 6px 4px; text-align: center; overflow-wrap: anywhere; }
        #lssw-pane-view .lssw-subnav button[aria-selected="true"] {
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        #lssw-pane-view .lssw-choices[data-section="settings"] > :not(#lssw-view-settings),
        #lssw-pane-view .lssw-choices[data-section="news"] > :not(#lssw-view-news),
        #lssw-pane-view .lssw-choices[data-section="info"] > :not(#lssw-view-info):not(#lssw-version-picker),
        #lssw-pane-view .lssw-choices:not([data-section="info"]) > #lssw-version-picker,
        #lssw-pane-view .lssw-changelog-open { display: none; }
        .lssw-settings-dock .lssw-view-section + .lssw-view-section:not(:empty) {
            margin-block-start: 3px;
            padding-block-start: 3px;
            border-top: 1px solid var(--lssw-line);
        }
        #lssw-pane-view .lssw-game-links, #lssw-pane-view .lssw-versions { border-top: 0; }
        #lssw-pane-view .lssw-changelog.lssw-embedded .lssw-changelog-header > button { display: none; }
        .lssw-view button { display: block; width: 100%; padding: 8px; text-align: start; }
        .lssw-view button:hover { background: var(--lssw-soft); color: var(--lssw-text); }
        .lssw-setting-group {
            min-inline-size: 0;
            margin: 4px 3px 8px;
            padding: 3px 5px 5px;
            border: 1px solid var(--lssw-line);
            border-radius: 7px;
        }
        .lssw-setting-group legend {
            width: auto;
            margin: 0 2px;
            padding-inline: 4px;
            border: 0;
            color: var(--lssw-muted);
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-width-options {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 2px;
            padding: 2px;
            border-radius: 6px;
            background: var(--lssw-soft);
        }
        .lssw-width-options button { padding: 6px 2px; text-align: center; overflow-wrap: anywhere; }
        .lssw-width-options:is(.lssw-language-options, .lssw-transfer-options) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lssw-settings-transfer > [role="status"]:empty { margin: 0; }
        .lssw-view .lssw-transfer-next { width: auto; margin: 0 8px 4px; border-color: var(--lssw-control-line); color: var(--lssw-link); }
        .lssw-transfer-next[hidden] { display: none; }
        .lssw-view button[aria-pressed="true"] {
            background: var(--lssw-selected);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
            box-shadow: var(--lssw-shadow);
        }
        .lssw-view :focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        .lssw-view-hint {
            margin: 4px 8px 6px;
            color: var(--lssw-muted);
            font-size: 12px;
        }
        .lssw-feature-toggle {
            display: flex;
            align-items: center;
            gap: 7px;
            margin: 0;
            padding: 8px;
            color: var(--lssw-text);
            cursor: pointer;
            font: 600 12px/1.3 system-ui, sans-serif;
        }
        .lssw-feature-toggle input { margin: 0; flex: 0 0 auto; accent-color: var(--lssw-focus); }
        .lssw-feature-toggle:hover { background: var(--lssw-soft); border-radius: 6px; }
        .lssw-mission-options .lssw-feature-toggle ~ .lssw-feature-toggle { padding-inline-start: 18px; }
        .lssw-feature-toggle:has(input:disabled), .lssw-setting-select:has(select:disabled) { opacity: 0.65; cursor: default; }
        .lssw-mission-options .lssw-setting-select { padding-inline-start: 18px; }
        :is(.lssw-first-responder-select, .lssw-setting-select) {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 4px;
            padding: 5px 8px;
            font-weight: 400;
            overflow-wrap: anywhere;
        }
        :is(.lssw-first-responder-select, .lssw-setting-select) > select {
            min-block-size: 24px;
            inline-size: 100%;
            min-inline-size: 0;
            box-sizing: border-box;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
            font: inherit;
        }
        .lssw-first-responder-types .lssw-feature-toggle {
            min-block-size: 24px;
            overflow-wrap: anywhere;
        }
        .lssw-first-responder-types > summary { overflow-wrap: anywhere; }
        .lssw-first-responder-types > [role="status"]:empty { margin: 0; }
        .lssw-first-responder-types > button[hidden] { display: none; }
        .lssw-game-links { margin: 3px 0 0; padding-top: 3px; border-top: 1px solid var(--lssw-line); }
        .lssw-versions {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 2px 8px;
            margin: 3px 0 0;
            padding: 6px 8px 3px;
            border-top: 1px solid var(--lssw-line);
            color: var(--lssw-muted);
            font-size: 11px;
        }
        .lssw-versions dt { font-weight: 400; }
        .lssw-versions dd { margin: 0; font-variant-numeric: tabular-nums; }
        .lssw-changelog {
            --lssw-changelog-bottom: 56px;
            position: fixed;
            z-index: 1032;
            inset-inline-end: 14px;
            inset-block-end: var(--lssw-changelog-bottom);
            display: flex;
            flex-direction: column;
            inline-size: min(390px, calc(100vw - 28px));
            max-block-size: min(420px, calc(100dvh - var(--lssw-changelog-bottom) - 14px));
            background: var(--lssw-surface);
            color: var(--lssw-text);
            border: 1px solid var(--lssw-line);
            border-radius: 12px;
            box-shadow: 0 9px 24px #0004;
            font: 14px/1.5 system-ui, sans-serif;
        }
        #lssw-pane-view .lssw-changelog {
            position: static;
            inline-size: auto;
            max-block-size: none;
            margin: 0 3px;
            box-shadow: none;
        }
        #lssw-pane-view .lssw-changelog-notes { overflow: visible; }
        .lssw-changelog[hidden] { display: none; }
        @media (max-width: 767px) {
            .lssw-changelog { --lssw-changelog-bottom: 114px; }
        }
        .lssw-changelog-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 10px;
            border-bottom: 1px solid var(--lssw-line);
        }
        .lssw-changelog-header h2 { margin: 0; color: inherit; font: 650 14px/1.3 system-ui, sans-serif; }
        :is(.lssw-changelog-header, .lssw-update-notice) button {
            min-block-size: 32px;
            padding-inline: 8px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: inherit;
        }
        :is(.lssw-changelog-header, .lssw-update-notice) button:hover { background: var(--lssw-soft); }
        .lssw-changelog :focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: -2px; }
        .lssw-changelog-notes { overflow-y: auto; overscroll-behavior-y: contain; padding: 10px; }
        .lssw-changelog-notes h3 { margin: 0 0 5px; color: inherit; font: 650 13px/1.3 system-ui, sans-serif; }
        .lssw-changelog-notes ul { padding-inline-start: 20px; margin-block: 0 10px; }
        .lssw-changelog-notes summary { cursor: pointer; color: var(--lssw-muted); }
        .lssw-changelog-notes details > section { margin-block-start: 10px; }
        .lssw-update-notice {
            margin-block-end: 10px;
            padding: 8px 10px;
            border: 1px solid var(--lssw-line);
            border-radius: 8px;
            background: var(--lssw-soft);
        }
        .lssw-update-notice p { margin: 0; }
        .lssw-update-notice button { margin-block-start: 5px; }
        .lssw-update-notice a {
            display: inline-block;
            margin-block: 4px;
            color: var(--lssw-link, var(--lssw-focus));
            text-decoration: underline;
        }
        .lssw-footer-divider { display: none; }
        .lssw-site-footer { margin: 0; padding: 7px 8px 4px; color: var(--lssw-muted); }
        .lssw-site-footer :is(.pull-left, .pull-right) {
            display: block;
            float: none !important;
            margin-bottom: 6px;
        }
        .lssw-site-footer :is(.clearfix, br) { display: none; }
        .lssw-site-footer > div:has(.social-media-links) { text-align: start !important; }
        .lssw-site-footer .social-media-links { display: flex; flex-wrap: wrap; gap: 4px; }
        .lssw-site-footer .social-media-links a {
            display: inline-grid;
            place-items: center;
            inline-size: 28px;
            block-size: 28px;
            border: 1px solid var(--lssw-line);
            border-radius: 6px;
        }
        .lssw-site-footer .social-media-links img { inline-size: 18px; }
        .lssw-site-footer a { display: inline-block; line-height: 1.65; }
        .lssw-site-footer a:hover { background: var(--lssw-soft); }
        .client-id.lssw-client-id {
            inline-size: auto;
            margin: 4px 8px;
            padding-block: 6px 2px;
            border-top: 1px solid var(--lssw-line);
            color: var(--lssw-muted);
            text-align: start;
            font: 11px/1.5 ui-monospace, monospace;
            overflow-wrap: anywhere;
        }
        .lssw-client-id::before {
            content: "Client-ID";
            display: block;
            font: 600 11px/1.5 system-ui, sans-serif;
        }
        .lssw-workspace .lssw-pane .form-control {
            border-radius: 7px;
            box-shadow: none;
        }
        .lssw-workspace .lssw-pane .form-control:focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -1px;
        }
        body.lssw-tone .lssw-sidebar { color-scheme: light; }
        body.lssw-tone${nativeDark} .lssw-sidebar { color-scheme: dark; }
        body.lssw-tone :is(#missions_outer, #buildings_outer, #chat_outer, #radio_outer) :is(.panel-default, .panel-default > .panel-body):where(:not(.missionSideBarEntry *)) {
            background-color: var(--lssw-surface);
            border-color: var(--lssw-line);
        }
        body.lssw-tone :is(#missions_outer, #buildings_outer, #chat_outer, #radio_outer) .panel-default > :is(.panel-heading, .panel-footer):where(:not(.missionSideBarEntry *)) {
            background: var(--lssw-raised);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
        }
        body.lssw-tone :is(#missions_outer, #buildings_outer, #chat_outer, #radio_outer) .form-control:not(:disabled, [readonly]) {
            background-color: var(--lssw-soft);
            border-color: var(--lssw-control-line);
            color: var(--lssw-text);
        }
        body.lssw-tone :is(#missions_outer, #buildings_outer, #chat_outer, #radio_outer) .form-control::placeholder {
            color: var(--lssw-muted);
        }
        body.lssw-tone .lssw-site-footer a { color: var(--lssw-link); }
        .lssw-pane {
            flex: 1;
            min-block-size: 0;
            min-inline-size: 0;
            overflow: auto;
            overscroll-behavior-y: contain;
            padding: 9px;
        }
        .lssw-pane[hidden] { display: none !important; }
        .lssw-flex {
            display: flex;
            flex-direction: column;
            flex: 1 1 auto;
            min-inline-size: 0;
            min-block-size: 0;
            block-size: auto !important;
            margin-bottom: 0;
        }
        .lssw-flex > :not(.lssw-flex, .lssw-scroll) { flex-shrink: 0; }
        .lssw-workspace .lssw-outer.lssw-flex { block-size: 100% !important; }
        .lssw-workspace .lssw-scroll {
            flex: 1 1 auto;
            block-size: auto !important;
            min-block-size: 0;
            max-block-size: none !important;
            margin-bottom: 0;
            padding-bottom: 8px;
            overflow-y: auto;
            overscroll-behavior-y: contain;
        }
        .lssw-workspace :is(.missions-panel-head, #building_panel_heading, #chat_panel_heading, #radio_panel_heading) {
            margin-bottom: 7px;
        }
    `);

    const desktop = matchMedia('(min-width: 992px)');
    const modes = ['layout', 'appearance', 'off'];
    const widths = ['narrow', 'standard', 'wide'];
    const legacy = '#lss-layout-01, #lssm_layout01_menu, #lss-redesign-01, .lssmv3-redesign-01';
    const storedMode = getSetting(modeKey, 'layout');
    let mode = modes.includes(storedMode) ? storedMode : 'layout';
    const storedWidth = getSetting(widthKey, 'standard');
    let sidebarWidth = widths.includes(storedWidth) ? storedWidth : 'standard';
    let active = panels[0].id;
    /** @type {any} */
    let workspace;
    let scheduled = 0;
    let lastMapSize;
    let nativeWindows;
    let legacyActive;
    const navbar = document.getElementById('col_navbar_holder');
    // Text setters of our own interface, run again when the player changes its language.
    const localized = [];
    function localize(update) {
        update();
        localized.push(update);
    }
    const settings = createSettings();

    function applyLanguage() {
        const choice = languageChoice();
        setPressed(settings.languageButtons, choice);
        const next = chosenLanguage();
        if (next === language) return;
        language = next;
        strings = translations[language];
        for (const update of localized) update();
        if (workspace) localizeTabs(workspace);
        applyMode();
    }

    function setMode(next) {
        mode = next;
        setSetting(modeKey, next);
        applyMode();
    }

    // Das Menü bleibt auch bei abgeschalteter Optik verfügbar und folgt einem Sprachwechsel.
    const menuIds = new Map();
    localize(() => {
        for (const option of modes) {
            const id = registerMenuCommand(`${strings.view} · ${strings[option]}`, () => setMode(option), option, menuIds.get(option));
            menuIds.set(option, id);
        }
    });

    function updateDimensions() {
        scheduled = 0;
        if (workspace) {
            const top = Math.max(0, Math.round(workspace.shell.getBoundingClientRect().top + scrollY));
            workspace.shell.style.setProperty('--lssw-top', `${top}px`);
            // Auch prüfen, wenn der Kartenrahmen wegen des ausgekoppelten Fensters weggeklappt ist.
            const outerHidden = mapOuter.hidden || mapOuter.style.display === 'none';
            const mapHidden = mapElement.hidden || mapElement.style.display === 'none';
            const restoreInSlot = mapOuter.contains(document.getElementById('restore_map'));
            const mapAway = outerHidden || (mapHidden && !restoreInSlot);
            workspace.shell.classList.toggle('lssw-map-away', mapAway);
        }
        const width = mapElement.clientWidth;
        const height = mapElement.clientHeight;
        if (!width || !height) {
            lastMapSize = undefined;
            return;
        }
        const size = `${width}×${height}`;
        if (size === lastMapSize) return;
        lastMapSize = size;

        // Leaflet benötigt nach einer Änderung seines Containers eine neue Größenberechnung.
        // MapKit passt sich über seinen Container an.
        const map = getMap();
        if (map?.getContainer?.() === mapElement) map.invalidateSize({ debounceMoveend: true });
    }

    function scheduleDimensions() {
        if (!scheduled) scheduled = requestAnimationFrame(updateDimensions);
    }

    const dimensions = new ResizeObserver(scheduleDimensions);
    const popout = new MutationObserver(scheduleDimensions);

    function tag(element, name, marked) {
        element.classList.add(name);
        marked.push([element, name]);
    }

    function selectPanel(id, focus = false) {
        if (!workspace?.tabs.has(id)) return;
        active = id;
        settings.view.open = id === 'view';
        if (id === 'view') settings.syncSection();
        for (const [key, { button, pane, activity }] of workspace.tabs) {
            const selected = id === key;
            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
            pane.hidden = !selected;
            if (selected) activity?.read();
            if (selected && focus) button.focus();
        }
        // The game loads the vehicle lists of visible buildings when its own window opens or the list scrolls.
        // The tab bypasses that window, so a scroll event lets the game's loader fetch the rows now in view.
        if (id === 'buildings') document.getElementById('building_panel_body')?.dispatchEvent(new Event('scroll'));
    }

    function watchTabActivity(id, panel, button) {
        const chat = id === 'chat';
        const selector = chat ? '#mission_chat_messages > li' : '#radio_messages_important > li';

        // Chat rows can be reinserted by history tools. An important radio row can be
        // replaced by a new request from the same vehicle, so track that row itself.
        const entries = () => new Set(Array.from(panel.querySelectorAll(selector), row =>
            chat && row.id ? row.id : row));
        let previous = entries();
        const unread = new Set();
        const render = () => {
            button.toggleAttribute('data-unread', unread.size > 0);
            if (unread.size) button.setAttribute('aria-description', chat ? strings.unreadChat : strings.unreadRadio);
            else button.removeAttribute('aria-description');
        };
        const observer = new MutationObserver(() => {
            const current = entries();
            if (active !== id) {
                for (const entry of current) {
                    if (!previous.has(entry)) unread.add(chat ? true : entry);
                }
                if (!chat) {
                    for (const entry of unread) {
                        if (!current.has(entry)) unread.delete(entry);
                    }
                }
                render();
            }
            previous = current;
        });
        observer.observe(panel, { childList: true, subtree: true });
        return {
            read() {
                previous = entries();
                unread.clear();
                render();
            },
            refresh: render,
            disconnect: () => observer.disconnect(),
        };
    }

    function localizeTabs({ tablist, tabs }) {
        tablist.lang = language;
        tablist.setAttribute('aria-label', strings.tabs);
        for (const [id, { name, activity }] of tabs) {
            name.data = strings[id];
            activity?.refresh();
        }
    }

    function setPressed(buttons, selected) {
        for (const [option, button] of buttons) {
            const pressed = String(option === selected);
            if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
        }
    }

    function createSettings() {
        const dock = document.createElement('div');
        dock.className = 'lssw-settings-dock';
        const view = document.createElement('details');
        view.className = 'lssw-view';
        const label = document.createElement('summary');
        localize(() => {
            // Settings carry their language in both the sidebar and the fallback dock.
            dock.lang = view.lang = language;
            label.textContent = strings.view;
        });
        const choices = document.createElement('div');
        choices.className = 'lssw-choices';
        // In the sidebar tab the view splits into sections; the dock menu keeps them as one list.
        const subnav = document.createElement('div');
        subnav.className = 'lssw-subnav';
        subnav.setAttribute('role', 'tablist');
        localize(() => { subnav.setAttribute('aria-label', strings.viewSections); });
        const sections = new Map();
        for (const [name, text] of [['settings', 'viewSettings'], ['news', 'viewNews'], ['info', 'viewInfo']]) {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.id = `lssw-view-tab-${name}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', `lssw-view-${name}`);
            localize(() => { tab.textContent = strings[text]; });
            tab.addEventListener('click', () => showSection(name));
            subnav.append(tab);
            const panel = document.createElement('div');
            panel.id = `lssw-view-${name}`;
            panel.className = 'lssw-view-section';
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            choices.append(panel);
            sections.set(name, { tab, panel });
        }
        const settingsSection = sections.get('settings').panel;
        const newsSection = sections.get('news').panel;
        const infoSection = sections.get('info').panel;
        let section = 'settings';
        function showSection(name, focus = false) {
            section = name;
            choices.dataset.section = name;
            for (const [key, { tab }] of sections) {
                const selected = key === name;
                tab.setAttribute('aria-selected', String(selected));
                tab.tabIndex = selected ? 0 : -1;
                if (selected && focus) tab.focus();
            }
            changelog?.embed(name === 'news' && workspace ? newsSection : null);
        }
        subnav.addEventListener('keydown', event => {
            const names = [...sections.keys()];
            const index = names.indexOf(section);
            const next = {
                ArrowLeft: names[(index + names.length - 1) % names.length],
                ArrowRight: names[(index + 1) % names.length],
                Home: names[0],
                End: names.at(-1),
            }[event.key];
            if (!next) return;
            event.preventDefault();
            showSection(next, true);
        });

        function addGroup(title, options, onSelect, layout = '', name = option => strings[option]) {
            const group = document.createElement('fieldset');
            group.className = 'lssw-setting-group';
            const legend = document.createElement('legend');
            localize(() => { legend.textContent = strings[title]; });
            const controls = document.createElement('div');
            if (layout) controls.className = layout;
            const buttons = new Map();
            for (const option of options) {
                const button = document.createElement('button');
                button.type = 'button';
                localize(() => { button.textContent = name(option); });
                button.addEventListener('click', () => onSelect(option));
                controls.append(button);
                buttons.set(option, button);
            }
            group.append(legend, controls);
            settingsSection.append(group);
            return buttons;
        }

        const modeButtons = addGroup('display', modes, option => {
            const fromDock = !workspace;
            setMode(option);
            if (!workspace) {
                view.open = false;
                label.focus({ preventScroll: true });
            } else if (fromDock) {
                selectPanel('view', true);
            }
        });
        const hint = document.createElement('p');
        hint.className = 'lssw-view-hint';
        hint.hidden = true;
        settingsSection.append(hint);

        const widthButtons = addGroup('width', widths, width => {
            sidebarWidth = width;
            setSetting(widthKey, width);
            if (workspace) workspace.shell.dataset.width = width;
            setPressed(widthButtons, width);
        }, 'lssw-width-options');
        setPressed(widthButtons, sidebarWidth);

        function addToggles(title, options, className = '') {
            const group = document.createElement('fieldset');
            group.className = `lssw-setting-group ${className}`.trim();
            const legend = document.createElement('legend');
            localize(() => { legend.textContent = strings[title]; });
            group.append(legend);
            const toggles = new Map();
            for (const [key, text] of options) {
                const name = document.createTextNode('');
                localize(() => { name.data = strings[text]; });
                const control = document.createElement('label');
                control.className = 'lssw-feature-toggle';
                const toggle = document.createElement('input');
                toggle.type = 'checkbox';
                toggle.addEventListener('change', () => {
                    setSetting(key, toggle.checked);
                    syncFeatures();
                });
                control.append(toggle, name);
                group.append(control);
                toggles.set(key, toggle);
            }
            settingsSection.append(group);
            return toggles;
        }

        const appearanceToggles = featureSettings ? addToggles('appearanceOptions', [
            [missionCardsKey, 'missionCards'],
            [gameButtonsKey, 'gameButtons'],
        ]) : new Map();
        const missionOptions = [[missionStyleKey, 'missionStyle']];
        if (featureSettings) missionOptions.push(
            [missionFactsKey, 'missionFacts'],
            [missionNeedsKey, 'missionNeeds'],
        );
        const missionToggles = addToggles('missionOptions', missionOptions, 'lssw-mission-options');
        // The SimModus window (issue #131) replaces the restyled window, so it sits under the same group.
        const missionLayoutSelect = missionLayoutSetting ? createSelectField('lssw-setting-select', () => strings.missionLayout,
            missionLayouts, missionLayout(), value => strings[value === 'sim' ? 'missionLayoutSim' : 'missionLayoutStandard'], value => {
                setSetting(missionLayoutKey, value);
                syncFeatures();
            }) : undefined;
        if (missionLayoutSelect) settingsSection.querySelector('.lssw-mission-options')?.append(missionLayoutSelect.label);
        if (!featureSettings) {
            const updateHint = document.createElement('p');
            updateHint.className = 'lssw-view-hint';
            localize(() => { updateHint.textContent = strings.featureSettingsUpdate; });
            settingsSection.append(updateHint);
        }
        if (firstResponderSettings) settingsSection.append(createFirstResponderSettings());
        // Language names stay in their own language, so a player can always find theirs.
        const languageNames = { de: 'Deutsch', en: 'English', nl: 'Nederlands' };
        const languageButtons = languageSetting ? addGroup('language', ['auto', ...uiLanguages], choice => {
            setValue(settingKey(languageKey), choice);
            applyLanguage();
        }, 'lssw-width-options lssw-language-options', choice => languageNames[choice] ?? strings.languageAuto) : new Map();
        for (const [choice, button] of languageButtons) if (choice !== 'auto') button.lang = choice;
        setPressed(languageButtons, languageChoice());
        settingsSection.append(createSettingsTransfer());

        const gameLinks = document.createElement('details');
        gameLinks.className = 'lssw-game-links';
        gameLinks.hidden = true;
        const linksLabel = document.createElement('summary');
        localize(() => { linksLabel.textContent = strings.gameLinks; });
        gameLinks.append(linksLabel);
        infoSection.append(gameLinks);

        const changelogButton = document.createElement('button');
        changelogButton.type = 'button';
        localize(() => { changelogButton.textContent = strings.changelog; });
        changelogButton.className = 'lssw-changelog-open';
        newsSection.append(changelogButton);
        const updateButton = updates && document.createElement('button');
        if (updateButton) {
            updateButton.type = 'button';
            newsSection.append(updateButton);
        }
        const versions = document.createElement('dl');
        versions.className = 'lssw-versions';
        // Installer 1.7.0 hat den ersten Updatekanal eingeführt und übergibt noch keine Versionsnummer.
        /** @type {Array<[string, () => string]>} */
        const versionRows = [
            ['layoutVersion', () => releaseVersion],
            ['installerVersion', () => installerVersion ?? '1.7.0'],
        ];
        const runtime = document.documentElement.dataset.lsswRuntime;
        if (runtime === 'pages' || runtime === 'bundled') {
            versionRows.push(['layoutSource', () => (runtime === 'pages' ? 'GitHub Pages' : strings.bundled)]);
        }
        for (const [name, number] of versionRows) {
            const term = document.createElement('dt');
            const value = document.createElement('dd');
            localize(() => {
                term.textContent = strings[name];
                value.textContent = number();
            });
            versions.append(term, value);
        }
        infoSection.append(versions);

        view.append(label, subnav, choices);
        view.addEventListener('keydown', event => {
            if (workspace || event.key !== 'Escape' || !view.open) return;
            event.preventDefault();
            event.stopPropagation();
            view.open = false;
            label.focus({ preventScroll: true });
        });
        dock.append(view);
        documentBody.append(dock);
        const changelog = setupChangelog(changelogButton, view, label, updateButton, manual => showSection('news', manual));
        showSection('settings');
        const restoreChangelog = () => {
            changelog.restore();
            showSection('settings');
        };
        const syncSection = () => showSection(section);
        const revealSection = node => {
            const part = node.closest('.lssw-view-section');
            if (part) showSection(part.id.replace('lssw-view-', ''));
        };
        return { dock, view, label, syncSection, revealSection, modeButtons, widthButtons, languageButtons, hint, gameLinks, appearanceToggles, missionToggles,
            missionLayoutSelect: missionLayoutSelect?.select, restoreChangelog };
    }

    // Type names come from the LSS-Manager vehicle catalog of the edition (#120). /api/vehicles names only the player's own
    // vehicle classes. LSSM has no catalog for the other editions, which then show numbered types.
    const vehicleCatalogLocale = {
        'www.operacni-stredisko.cz': 'cs_CZ', 'www.leitstellenspiel.de': 'de_DE',
        'www.missionchief-australia.com': 'en_AU', 'www.missionchief.co.uk': 'en_GB', 'www.missionchief.com': 'en_US',
        'www.centro-de-mando.es': 'es_ES', 'www.hatakeskuspeli.com': 'fi_FI', 'www.operateur112.fr': 'fr_FR',
        'www.operatore112.it': 'it_IT', 'www.nodsentralspillet.com': 'nb_NO', 'www.meldkamerspel.com': 'nl_NL',
        'www.operatorratunkowy.pl': 'pl_PL', 'www.jogo-operador112.com': 'pt_PT', 'www.larmcentralen-spelet.se': 'sv_SE',
    }[editionHost];

    async function vehicleTypeCatalog() {
        if (!vehicleCatalogLocale) return undefined;
        try {
            const response = await fetch(`https://api.lss-manager.de/${vehicleCatalogLocale}/vehicles`, {
                mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
                signal: AbortSignal.timeout(10000),
            });
            const catalog = response.ok ? await response.json() : undefined;
            return catalog && typeof catalog === 'object' && !Array.isArray(catalog) ? catalog : undefined;
        } catch {
            return undefined;
        }
    }

    /** A labelled select in the view menu. Its texts follow the interface language. */
    function createSelectField(className, title, values, selected, optionName, onChange) {
        const label = document.createElement('label');
        label.className = className;
        const name = document.createTextNode('');
        const select = document.createElement('select');
        for (const value of values) {
            const option = document.createElement('option');
            option.value = value;
            select.append(option);
        }
        localize(() => {
            name.data = title();
            for (const option of select.options) option.textContent = optionName(option.value);
        });
        select.value = selected;
        select.addEventListener('change', () => onChange(select.value));
        label.append(name, select);
        return { label, select };
    }

    function createFirstResponderSettings() {
        const group = document.createElement('fieldset');
        group.className = 'lssw-setting-group';
        const legend = document.createElement('legend');
        legend.textContent = 'First Responder';
        group.append(legend);

        function addSelect(key, title, values, selected, optionName) {
            group.append(createSelectField('lssw-first-responder-select', () => strings.firstResponder[title], values, selected,
                optionName, value => setSetting(key, value)).label);
        }

        const mode = getSetting(firstResponderModeKey, 'alarmNext');
        addSelect(firstResponderModeKey, 'mode', ['alarm', 'alarmNext'], mode === 'alarm' ? 'alarm' : 'alarmNext',
            value => strings.firstResponder[value]);
        addSelect(firstResponderHotkeyKey, 'hotkey', ['', ...'abcdefghijklmnopqrstuvwxyz0123456789'], firstResponderHotkey(),
            value => value ? value.toUpperCase() : strings.firstResponder.hotkeyOff);

        const types = document.createElement('details');
        types.className = 'lssw-first-responder-types';
        const summary = document.createElement('summary');
        const status = document.createElement('p');
        status.className = 'lssw-view-hint';
        status.setAttribute('role', 'status');
        const retry = createButton('');
        retry.hidden = true;
        const list = document.createElement('div');
        types.append(summary, status, retry, list);
        group.append(types);

        let state = 'idle';
        let namesMissing = false;
        const renderStatus = () => {
            status.textContent = strings.firstResponder[state === 'ready' && namesMissing ? 'namesMissing' : state] ?? '';
        };
        localize(() => {
            summary.textContent = strings.firstResponder.types;
            retry.textContent = strings.firstResponder.retry;
            renderStatus();
        });

        async function loadTypes() {
            state = 'loading';
            namesMissing = false;
            retry.hidden = true;
            renderStatus();
            try {
                const [response, catalog] = await Promise.all([
                    fetch('/api/vehicles', { mode: 'same-origin', redirect: 'error' }),
                    vehicleTypeCatalog(),
                ]);
                if (!response.ok) throw new Error();
                const fleet = await response.json();
                if (!Array.isArray(fleet)) throw new Error();
                // vehicle_type_caption is the player's own vehicle class, not the type name, and mostly null (#120).
                const captions = new Map();
                for (const vehicle of fleet) {
                    const id = vehicle?.vehicle_type;
                    if (!Number.isSafeInteger(id) || id < 0 || captions.has(id)) continue;
                    const caption = catalog && Object.hasOwn(catalog, id) ? catalog[id]?.caption : undefined;
                    captions.set(id, typeof caption === 'string' && caption.trim() ? caption.trim() : '');
                }
                if (fleet.length && !captions.size) throw new Error();
                namesMissing = [...captions.values()].some(caption => !caption);
                for (const [id, caption] of captions) {
                    if (!caption) captions.set(id, strings.firstResponder.typeNumber.replace('{id}', id));
                }

                const byName = new Intl.Collator(gameTextLanguage(), { numeric: true, sensitivity: 'base' });
                const options = [...captions].sort((a, b) => byName.compare(a[1], b[1]));
                const selected = firstResponderVehicleTypes();
                for (const [id, caption] of options) {
                    const label = document.createElement('label');
                    label.className = 'lssw-feature-toggle';
                    const input = document.createElement('input');
                    input.type = 'checkbox';
                    input.checked = selected.has(id);
                    input.addEventListener('change', () => {
                        const choices = firstResponderVehicleTypes();
                        if (input.checked) choices.add(id);
                        else choices.delete(id);
                        setSetting(firstResponderTypesKey, [...choices]);
                    });
                    label.append(input, caption);
                    list.append(label);
                }
                state = options.length ? 'ready' : 'empty';
            } catch {
                state = 'error';
                retry.hidden = false;
            }
            renderStatus();
        }

        types.addEventListener('toggle', () => {
            if (types.open && state === 'idle') void loadTypes();
        });
        retry.addEventListener('click', () => {
            summary.focus({ preventScroll: true });
            void loadTypes();
        });
        return group;
    }

    function setupChangelog(trigger, view, viewLabel, updateButton, showNews) {
        const panel = document.createElement('aside');
        panel.id = 'lssw-changelog';
        panel.className = 'lssw-changelog';
        panel.hidden = true;
        const header = document.createElement('header');
        header.className = 'lssw-changelog-header';
        const title = document.createElement('h2');
        title.id = 'lssw-changelog-title';
        panel.setAttribute('aria-labelledby', title.id);
        const close = document.createElement('button');
        close.type = 'button';
        header.append(title, close);

        const notes = document.createElement('div');
        notes.className = 'lssw-changelog-notes';
        const older = document.createElement('details');
        const summary = document.createElement('summary');
        older.append(summary);
        const latest = releases[0];
        const lists = new Map();
        for (const release of releases) {
            const section = document.createElement('section');
            const heading = document.createElement('h3');
            heading.textContent = release.version;
            const list = document.createElement('ul');
            lists.set(release, list);
            section.append(heading, list);
            (release === latest ? notes : older).append(section);
        }
        if (releases.length > 1) notes.append(older);
        localize(() => {
            panel.lang = language;
            title.textContent = `LSS-Redesign · ${strings.changelog}`;
            close.textContent = strings.close;
            summary.textContent = strings.olderReleases;
            for (const [release, list] of lists) {
                list.replaceChildren(...release[language].map(change => {
                    const item = document.createElement('li');
                    item.textContent = change;
                    return item;
                }));
            }
        });
        panel.append(header, notes);
        documentBody.append(panel);
        trigger.setAttribute('aria-controls', panel.id);

        function setOpen(open) {
            panel.hidden = !open;
            trigger.setAttribute('aria-expanded', String(open));
        }

        function openChangelog(manual) {
            if (workspace && active === 'view') {
                showNews(manual);
                return;
            }
            if (panel.parentElement !== documentBody) documentBody.append(panel);
            panel.classList.remove('lssw-embedded');
            if (!workspace) view.open = false;
            setOpen(true);
            if (manual) close.focus({ preventScroll: true });
        }

        // The news section of the sidebar tab shows the notes in place, without a close button.
        function embed(target) {
            if (target) {
                if (panel.parentElement !== target) target.append(panel);
                panel.classList.add('lssw-embedded');
                setOpen(true);
            } else if (panel.parentElement !== documentBody) {
                setOpen(false);
                panel.classList.remove('lssw-embedded');
                documentBody.append(panel);
            }
        }

        function dismiss() {
            const restoreFocus = panel.contains(document.activeElement);
            setOpen(false);
            if (restoreFocus) {
                const opener = panel.parentElement === documentBody
                    ? workspace?.tabs.get('view').button ?? viewLabel
                    : trigger;
                opener.focus();
            }
        }

        trigger.addEventListener('click', () => openChangelog(true));
        view.addEventListener('toggle', () => {
            if (view.open && panel.parentElement === documentBody) setOpen(false);
        });
        close.addEventListener('click', dismiss);
        panel.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || panel.classList.contains('lssw-embedded')) return;
            event.preventDefault();
            event.stopPropagation();
            dismiss();
        });

        const seenKey = 'changelogVersion';
        const isNew = getSetting(seenKey, '') !== latest.version;
        setOpen(isNew);
        if (isNew) setSetting(seenKey, latest.version);

        if (updateButton) {
            updateButton.setAttribute('aria-controls', panel.id);
            setupUpdateNotice(updateButton, notes, manual => {
                if (!manual && view.open) return false;
                openChangelog(manual);
                return true;
            });
        }
        return { embed, restore: () => embed(null) };
    }

    function setupUpdateNotice(button, notes, openNotice) {
        const section = document.createElement('section');
        section.className = 'lssw-update-notice';
        section.hidden = true;
        const message = document.createElement('p');
        message.setAttribute('role', 'status');
        const action = document.createElement('div');
        const link = document.createElement('a');
        link.href = updates.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const instructions = document.createElement('p');
        action.append(link, instructions);
        const reload = document.createElement('button');
        reload.type = 'button';
        reload.addEventListener('click', () => location.reload());
        section.append(message, action, reload);
        notes.prepend(section);

        // Der veröffentlichte Paketstand gilt für alle Spieladressen.
        const cacheKey = 'lssw-update-check-v1';
        const seenKey = 'lssw-update-notice-v1';
        const interval = 30 * 60 * 1000;
        const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
        const localVersion = updates.packageVersion.split('.').map(Number);
        const localLayout = releaseVersion.split('.').map(Number);
        let cached = getValue(cacheKey, null) ?? {};
        let availableLayout;
        let checking = false;
        let manualCheck = false;
        let shown;
        let offered = false;

        function render() {
            const text = strings.update;
            link.textContent = text.install;
            instructions.textContent = text.instructions;
            reload.textContent = text.reload;
            button.textContent = offered ? text.available : text.check;
            if (shown) message.textContent = shown === 'layoutReady' ? text.layoutReady.replace('{version}', availableLayout) : text[shown];
        }
        localize(render);

        function isNewer(version, installed = localVersion) {
            if (typeof version !== 'string' || !versionPattern.test(version)) return false;
            const parts = version.split('.').map(Number);
            const change = parts.findIndex((part, i) => part !== installed[i]);
            return change >= 0 && parts[change] > installed[change];
        }

        function show(state) {
            shown = state;
            render();
            action.hidden = state !== 'available';
            reload.hidden = state !== 'layoutReady';
            section.hidden = false;
        }

        function report(version, manual, layoutFailed = false) {
            const available = isNewer(version);
            offered = Boolean(available || availableLayout);
            render();
            if (available) {
                show('available');
                if (manual || (getValue(seenKey, '') !== version && openNotice(false))) {
                    setValue(seenKey, version);
                }
            } else if (availableLayout) {
                show('layoutReady');
            } else if (manual || !section.hidden) {
                show(layoutFailed ? 'layoutUnavailable' : 'current');
            }
        }

        function check(manual) {
            if (manual) {
                manualCheck = true;
                show('checking');
                openNotice(true);
            }
            if (checking) return;
            checking = true;
            cached = { ...cached, checkedAt: Date.now() };
            setValue(cacheKey, cached);

            let settled = false;
            function finish(version, latestLayout) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                checking = false;
                if (manualCheck && !manual && updates.onLayoutRelease) {
                    check(true);
                    return;
                }
                if (isNewer(latestLayout, localLayout)) availableLayout = latestLayout;
                if (version) {
                    cached = { ...cached, version };
                    setValue(cacheKey, cached);
                    report(version, manualCheck, manualCheck && latestLayout === null);
                } else if (isNewer(cached.version) || availableLayout) {
                    report(cached.version, manualCheck);
                } else if (manualCheck) {
                    show('unavailable');
                }
                manualCheck = false;
            }

            let request;
            const timer = setTimeout(() => {
                finish();
                request?.abort();
            }, 15000); // Queue plus an in-flight discovery and a fresh check (six seconds each).
            try {
                request = updates.request({
                    url: updates.url,
                    method: 'GET',
                    anonymous: true,
                    redirect: 'error',
                    checkLayout: manual,
                    onload(response) {
                        if (response.status !== 200 || response.finalUrl !== updates.url) {
                            finish(undefined, response.layoutVersion);
                            return;
                        }
                        const header = /^\/\/ ==UserScript==\r?\n([\s\S]*?)^\/\/ ==\/UserScript==/m
                            .exec(response.responseText)?.[1];
                        const version = /^\/\/[ \t]+@version[ \t]+([^\s]+)/m.exec(header ?? '')?.[1];
                        finish(version && versionPattern.test(version) ? version : undefined, response.layoutVersion);
                    },
                    onerror: () => finish(),
                    ontimeout: () => finish(),
                    onabort: () => finish(),
                });
            } catch {
                finish();
            }
        }

        button.addEventListener('click', () => {
            if (isNewer(cached.version) || availableLayout) {
                openNotice(true);
                report(cached.version, true);
            } else {
                check(true);
            }
        });
        updates.onLayoutRelease?.(version => {
            if (!isNewer(version, localLayout)) return;
            availableLayout = version;
            if (!isNewer(cached.version)) {
                report(cached.version, false);
                openNotice(false);
            }
        });

        function checkWhenVisible() {
            if (document.hidden || checking) return;
            cached = getValue(cacheKey, null) ?? {};
            const elapsed = Date.now() - cached.checkedAt;
            if (elapsed >= 0 && elapsed < interval) {
                if (cached.version) report(cached.version, false);
            } else {
                check(false);
            }
        }

        document.addEventListener('visibilitychange', checkWhenVisible);
        checkWhenVisible();
    }

    function mount() {
        const focused = /** @type {HTMLElement | null} */ (document.activeElement);
        const settingsFocused = settings.view.contains(focused);
        const focusedPanel = panels.find(({ node }) => node.contains(focused));
        const shell = document.createElement('div');
        shell.className = 'lssw-workspace';
        shell.dataset.width = sidebarWidth;
        const mapSlot = document.createElement('div');
        mapSlot.className = 'lssw-map-slot';
        const sidebar = document.createElement('div');
        sidebar.className = 'lssw-sidebar';
        const toolbar = document.createElement('div');
        toolbar.className = 'lssw-toolbar';
        const tablist = document.createElement('div');
        tablist.className = 'lssw-tabs';
        tablist.setAttribute('role', 'tablist');

        const footerDivider = document.getElementById('footer_hr');
        const nextToDivider = footerDivider?.nextElementSibling;
        const siteFooter = nextToDivider?.matches('footer.footer') ? nextToDivider
            : document.querySelector('#main_container > footer.footer');
        const clientId = documentBody.querySelector(':scope > .client-id');
        const { gameLinks } = settings;
        gameLinks.hidden = !(siteFooter || clientId);
        toolbar.append(tablist);
        sidebar.append(toolbar);
        shell.append(mapSlot, sidebar);

        // Den gemeinsamen Elternknoten beibehalten, damit die nativen delegierten Handler greifen.
        let parent = mapOuter.parentElement;
        while (panels.some(({ node }) => !parent.contains(node))) parent = parent.parentElement;
        let anchor = mapOuter;
        while (anchor.parentElement !== parent) anchor = anchor.parentElement;
        parent.insertBefore(shell, anchor);
        settings.dock.hidden = true;

        const moved = [];
        const marked = [];
        const tabs = new Map();
        function move(node, target) {
            const marker = document.createComment('lssw');
            node.before(marker);
            moved.push({ node, marker });
            target.append(node);
        }
        if (siteFooter) {
            if (nextToDivider === siteFooter) tag(footerDivider, 'lssw-footer-divider', marked);
            move(siteFooter, gameLinks);
            tag(siteFooter, 'lssw-site-footer', marked);
        }
        if (clientId) {
            move(clientId, gameLinks);
            tag(clientId, 'lssw-client-id', marked);
        }
        move(mapOuter, mapSlot);
        for (let element = mapElement.parentElement; element !== mapOuter; element = element.parentElement) {
            tag(element, 'lssw-map-fill', marked);
        }

        const viewPanel = { id: 'view', scrollId: '', icon: 'cog', node: settings.view };
        for (const { id, scrollId, icon, node } of [...panels, viewPanel]) {
            const button = document.createElement('button');
            button.id = `lssw-tab-${id}`;
            button.className = 'lssw-tab';
            button.type = 'button';
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-controls', `lssw-pane-${id}`);
            const symbol = document.createElement('span');
            const name = document.createTextNode('');
            if (id === 'view') {
                // Our own tab: the blue “LSSR” mark is its visible and accessible name in every language. The
                // tooltip and description spell out the project name.
                symbol.className = 'lssw-brand-mark';
                symbol.textContent = 'LSSR';
                button.title = 'LSS-Redesign';
                button.append(symbol);
            } else {
                symbol.setAttribute('aria-hidden', 'true');
                symbol.className = `glyphicon glyphicon-${icon}`;
                button.append(symbol, name);
            }
            button.addEventListener('click', () => selectPanel(id));
            tablist.append(button);

            const pane = document.createElement('div');
            pane.id = `lssw-pane-${id}`;
            pane.className = 'lssw-pane';
            pane.setAttribute('role', 'tabpanel');
            pane.setAttribute('aria-labelledby', button.id);
            pane.tabIndex = 0;
            sidebar.append(pane);
            move(node, pane);
            if (id !== 'view') tag(node, 'lssw-outer', marked);

            const scroll = document.getElementById(scrollId);
            if (scroll && node.contains(scroll)) {
                tag(scroll, 'lssw-scroll', marked);
                for (let element = scroll.parentElement; element !== pane; element = element.parentElement) {
                    tag(element, 'lssw-flex', marked);
                }
            }
            const activity = id === 'chat' || id === 'radio' ? watchTabActivity(id, node, button) : undefined;
            tabs.set(id, { button, pane, activity, name });
        }

        tablist.addEventListener('keydown', event => {
            const ids = [...tabs.keys()];
            const index = ids.indexOf(active);
            const next = {
                ArrowLeft: ids[(index + ids.length - 1) % ids.length],
                ArrowRight: ids[(index + 1) % ids.length],
                Home: ids[0],
                End: ids.at(-1),
            }[event.key];
            if (!next) return;
            event.preventDefault();
            event.stopPropagation();
            selectPanel(next, true);
        });

        workspace = { shell, tablist, tabs, moved, marked };
        localizeTabs(workspace);
        // A control inside the settings keeps focus; only the dock's own toggle hands it to the tab.
        const settingControl = settingsFocused && focused !== settings.label;
        selectPanel(settingsFocused ? 'view' : focusedPanel?.id ?? active, settingsFocused && !settingControl);
        if (settingControl) settings.revealSection(focused);
        if (settingControl || focusedPanel || mapOuter.contains(focused)) focused.focus({ preventScroll: true });
        dimensions.observe(mapElement);
        if (navbar) dimensions.observe(navbar);
        for (const node of [mapOuter, mapElement]) {
            popout.observe(node, { attributes: true, attributeFilter: ['style', 'hidden'] });
        }
        scheduleDimensions();
    }

    function unmount() {
        if (!workspace) return;
        const focused = /** @type {HTMLElement | null} */ (document.activeElement);
        const viewPane = workspace.tabs.get('view').pane;
        const settingsFocused = viewPane.contains(focused) || workspace.tabs.get('view').button === focused;
        const restoreFocus = mapOuter.contains(focused) || panels.some(({ node }) => node.contains(focused));
        // A player working in a setting keeps the dock open with focus where it was.
        // The section tabs and the inline notes are not part of the dock.
        const keepFocus = settingsFocused && Boolean(focused.closest('.lssw-choices')) && !focused.closest('.lssw-changelog');
        dimensions.disconnect();
        popout.disconnect();
        for (const { activity } of workspace.tabs.values()) activity?.disconnect();
        for (const { node, marker } of workspace.moved) marker.replaceWith(node);
        for (const [element, name] of workspace.marked) element.classList.remove(name);
        settings.gameLinks.hidden = true;
        settings.gameLinks.open = false;
        settings.restoreChangelog();
        settings.view.open = keepFocus;
        settings.dock.hidden = false;
        workspace.shell.remove();
        workspace = undefined;
        if (restoreFocus) focused.focus({ preventScroll: true });
        if (keepFocus) focused.focus({ preventScroll: true });
        else if (settingsFocused) settings.label.focus({ preventScroll: true });
        scheduleDimensions();
    }

    const overviewLabelSelectors = ['.map-filters-btn', '#search_input_field_missions', '#missions-sortable-select'];
    const overviewLabels = {
        de: ['Kartenfilter', 'Einsätze suchen', 'Einsätze sortieren', 'Filter', '{enabled} von {total} aktiv', 'Verbandsaktionen', 'Unbearbeitet',
            '{name} erwähnen', 'Privatnachricht an {name}', 'Chat-Töne'],
        en: ['Map filters', 'Search missions', 'Sort missions', 'Filters', '{enabled} of {total} active', 'Alliance actions', 'Unattended',
            'Mention {name}', 'Whisper to {name}', 'Chat sounds'],
        nl: ['Kaartfilters', 'Inzetten zoeken', 'Inzetten sorteren', 'Filters', '{enabled} van {total} actief', 'Teamacties', 'Onbehandeld',
            '{name} vermelden', 'Privébericht aan {name}', 'Chatgeluiden'],
    };
    const missionsOuter = panels[0].node;
    const buildingsOuter = panels.find(({ id }) => id === 'buildings')?.node;
    const filterSelector = '#missions-panel-head .mission_selection[role="button"]';
    const buildingFilterSelector = '#btn-group-building-select > .building_selection[id^="building_selection_"]';
    const chatOuter = panels.find(({ id }) => id === 'chat')?.node;
    // The chat's mention and whisper icons beside each name: the game answers only their mouse clicks.
    const chatActions = [['img.alliance_chat_copy_username', 7], ['a.alliance_chat_private_username:not([href])', 8]];
    const chatActionSelector = chatActions.map(([selector]) => `#mission_chat_messages ${selector}[username]`).join(', ');
    const missionActionsSelector = '.alliance_events_buttons:has(> :is(#btn-alliance-new-mission, #btn-alliance-new-event))';
    let missionActions;
    let missionFilters;
    const ownedOverviewAttributes = new Map();
    const ownedChatAttributes = new Map();
    const chatAccessibility = new MutationObserver(records => syncChatAccessibility(true, records));
    const overviewAccessibility = new MutationObserver(records => {
        const replacedMissionList = missionActions && !missionsOuter.contains(missionActions.marker);
        if (replacedMissionList || records.some(({ target, addedNodes }) => {
            const element = /** @type {Element | null} */ (target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement);
            return !element?.closest('#missions-panel-body, .leaflet-pane, #building_list') ||
                (!missionActions && [...addedNodes].some(node => node.nodeType === Node.ELEMENT_NODE &&
                    (/** @type {Element} */ (node).matches(missionActionsSelector) ||
                        /** @type {Element} */ (node).querySelector(missionActionsSelector))));
        })) syncOverviewAccessibility(true, records);
    });

    // The chat icons exposed as buttons answer Enter and Space. They act on release: the game then moves focus to
    // the message field, where a still held or repeating Enter would otherwise send the message.
    let pressedChatAction;
    const chatActionKey = event => {
        const control = ['Enter', ' '].includes(event.key) && !event.defaultPrevented && event.target.closest?.(chatActionSelector);
        return control?.matches('[role="button"]') && documentBody.classList.contains('lssw-tone') ? control : undefined;
    };
    chatOuter?.addEventListener('keydown', event => {
        const control = chatActionKey(event);
        if (!control) return;
        event.preventDefault();
        if (!event.repeat) pressedChatAction = { control, key: event.key };
    });
    chatOuter?.addEventListener('keyup', event => {
        const control = chatActionKey(event);
        const pressed = pressedChatAction;
        pressedChatAction = undefined;
        if (!control || pressed?.control !== control || pressed.key !== event.key) return;
        event.preventDefault();
        control.click();
    });
    chatOuter?.addEventListener('focusout', () => { pressedChatAction = undefined; });

    // Filter links exposed as buttons also answer the Space key, which links ignore.
    buildingsOuter?.addEventListener('keydown', event => {
        const control = event.key === ' ' && !event.defaultPrevented &&
            /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest?.(buildingFilterSelector));
        if (!control?.matches('a[role="button"]') || !documentBody.classList.contains('lssw-tone')) return;
        event.preventDefault();
        if (!event.repeat) control.click();
    });

    function syncMissionActions(styled) {
        const main = styled && missionsOuter.querySelector('#missions-panel-head > #missions-panel-main');
        // With the search row in place, the actions live in its menu; otherwise right below the mission types.
        const menu = main && missionFilters?.menu;
        const home = menu ?? main?.parentElement;
        if (missionActions && (!main || missionActions.group.parentElement !== home ||
            !missionsOuter.contains(missionActions.marker))) {
            const { group, marker } = missionActions;
            if (missionsOuter.contains(marker)) marker.replaceWith(group);
            else group.remove();
            missionActions = undefined;
        }
        if (!main || missionActions) return;
        const group = missionsOuter.querySelector(`#missions-panel-body ${missionActionsSelector}`);
        if (!group || group.closest('#missions') !== main.closest('#missions')) return;
        // Keep both links under the game's #missions delegate and retain its alliance visibility flag.
        const marker = document.createComment('lssw');
        group.before(marker);
        if (menu) menu.append(group);
        else main.after(group);
        missionActions = { group, marker };
    }

    // A small disclosure for the alliance actions next to the game's speed control.
    function createMissionMenu(labels) {
        const menu = document.createElement('div');
        menu.className = 'lssw-mission-menu';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'lssw-mission-menu-toggle';
        button.setAttribute('aria-expanded', 'false');
        menu.append(button);
        const setOpen = open => {
            menu.toggleAttribute('data-open', open);
            button.setAttribute('aria-expanded', String(open));
        };
        button.addEventListener('click', () => setOpen(!menu.hasAttribute('data-open')));
        menu.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !menu.hasAttribute('data-open')) return;
            setOpen(false);
            button.focus();
        });
        // Close after choosing an action; the game's own delegate still receives the click. If the chosen
        // action had focus and the game moves it nowhere else, focus returns to the toggle instead of the page.
        menu.addEventListener('click', event => {
            const action = /** @type {Element} */ (event.target).closest('.alliance_events_buttons a');
            if (!action) return;
            const focused = action.contains(document.activeElement);
            setOpen(false);
            if (focused) setTimeout(() => {
                if (button.isConnected && (document.activeElement === document.body || action.contains(document.activeElement))) button.focus();
            });
        });
        menu.addEventListener('focusout', event => {
            if (!menu.contains(/** @type {Node | null} */ (event.relatedTarget)) && event.relatedTarget) setOpen(false);
        });
        const outside = event => {
            if (!menu.isConnected) document.removeEventListener('pointerdown', outside, true);
            else if (!menu.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside, true);
        button.textContent = '+';
        // The game's own link texts name the button, so every edition gets its own language.
        const name = labels => {
            const actions = [...menu.querySelectorAll('.alliance_events_buttons a')].map(link => link.textContent.trim()).filter(Boolean);
            const text = actions.join(', ') || labels[5];
            if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text);
            if (button.title !== text) button.title = text;
        };
        name(labels);
        return { menu, name, remove() {
            document.removeEventListener('pointerdown', outside, true);
            menu.remove();
        } };
    }

    function syncMissionFilters(styled, labels) {
        const head = styled ? missionsOuter.querySelector('#missions-panel-head') : null;
        const toggle = /** @type {HTMLElement | null | undefined} */ (head?.querySelector('.filters-display-control'));
        const panel = /** @type {HTMLElement | null | undefined} */ (head?.querySelector('#mission-filters-block .mission-filters'));
        if (missionFilters && (missionFilters.toggle !== toggle || missionFilters.panel !== panel || !missionFilters.menu.isConnected)) {
            missionFilters.restore();
            missionFilters = undefined;
        }
        if (!toggle || !panel) return;
        if (!missionFilters) {
            const block = panel.closest('#mission-filters-block');
            const search = head.querySelector('#search_input_field_missions');
            const sort = head.querySelector('#missions-sortable-select')?.closest('.mission-sorting');
            const originals = [];
            const move = (node, place) => {
                const marker = document.createComment('lssw');
                node.before(marker);
                originals.push([node, marker]);
                place(node);
            };
            const searchRow = document.createElement('div');
            searchRow.className = 'lssw-mission-search';
            const main = head.querySelector('#missions-panel-main');
            const actionsMenu = createMissionMenu(labels);
            // Mission types and filters share the framed head; finding and actions follow below it.
            head.after(searchRow);
            if (main && (search || sort)) {
                for (const control of [search, sort]) {
                    if (control) move(control, node => searchRow.append(node));
                }
            }
            // The alliance actions take the right side of the framed head; without it they join the search row.
            if (main) main.after(actionsMenu.menu);
            else searchRow.append(actionsMenu.menu);
            move(toggle, node => block.before(node));
            toggle.classList.add('lssw-filter-toggle');
            const label = document.createElement('span');
            const status = createBadge();
            status.id = 'lssw-mission-filter-count';
            toggle.append(label, status);
            const saved = new Map(['tabindex', 'aria-controls', 'aria-expanded', 'aria-describedby', 'aria-label']
                .map(name => [name, toggle.getAttribute(name)]));
            if (toggle.tabIndex < 0) toggle.tabIndex = 0;
            // The visible label names the toggle (WCAG 2.5.3); the native aria-label returns with restore().
            toggle.removeAttribute('aria-label');
            if (!panel.id) panel.id = 'lssw-mission-filter-options';
            toggle.setAttribute('aria-controls', panel.id);
            toggle.setAttribute('aria-describedby', [saved.get('aria-describedby'), status.id].filter(Boolean).join(' '));
            const onKey = event => {
                if (!['Enter', ' '].includes(event.key) || toggle.matches('button, a[href], input')) return;
                event.preventDefault();
                toggle.click();
            };
            toggle.addEventListener('keydown', onKey);
            missionFilters = { toggle, panel, label, status, menu: actionsMenu.menu, actionsMenu, restore() {
                toggle.removeEventListener('keydown', onKey);
                toggle.classList.remove('lssw-filter-toggle');
                for (const [name, value] of saved) {
                    if (value === null) toggle.removeAttribute(name);
                    else toggle.setAttribute(name, value);
                }
                if (panel.id === 'lssw-mission-filter-options') panel.removeAttribute('id');
                label.remove();
                status.remove();
                for (const [node, marker] of originals) marker.replaceWith(node);
                actionsMenu.remove();
                searchRow.remove();
            } };
        }
        const options = panel.querySelectorAll('.mission_selection:is(.btn-success, .btn-danger):not(.btn-success.btn-danger)');
        const enabled = [...options].filter(option => option.classList.contains('btn-success')).length;
        const { label, status } = missionFilters;
        if (label.textContent !== labels[3]) label.textContent = labels[3];
        const activeText = options.length ? labels[4].replace('{enabled}', enabled).replace('{total}', options.length) : '';
        if (status.textContent !== activeText) status.textContent = activeText;
        status.hidden = !options.length;
        const expanded = String(!panel.hidden && !panel.classList.contains('hidden') && panel.style.display !== 'none');
        if (toggle.getAttribute('aria-expanded') !== expanded) toggle.setAttribute('aria-expanded', expanded);
    }

    // The square speed control shows a symbol per speed group; the exact value stays in the game's text and a tooltip.
    // The game's own label can keep an old value ("…, 0x"), so while the text is hidden the label follows it too.
    const speedMarks = new Map();
    const speedLabels = new Map();
    function syncMissionSpeed(styled) {
        const controls = /** @type {HTMLElement[]} */ (styled ? [...missionsOuter.querySelectorAll('#missions-panel-main .label-speedbutton')] : []);
        for (const [control, ownTitle] of speedMarks) {
            if (controls.includes(control)) continue;
            delete control.dataset.lsswSpeed;
            if (ownTitle !== null && control.title === ownTitle) control.removeAttribute('title');
            speedMarks.delete(control);
        }
        for (const [control, { original, own }] of speedLabels) {
            if (controls.includes(control)) continue;
            if (control.getAttribute('aria-label') === own) {
                if (original === null) control.removeAttribute('aria-label');
                else control.setAttribute('aria-label', original);
            }
            speedLabels.delete(control);
        }
        for (const control of controls) {
            const text = control.textContent.replace(/\s+/gu, ' ').trim();
            const value = Number.parseFloat(text.replace(',', '.'));
            const speed = control.id === 'mission_speed_pause' || control.querySelector('.glyphicon-pause') ? 'pause'
                : Number.isNaN(value) || value === 1 ? 'normal' : value < 1 ? 'slow' : 'fast';
            if (control.dataset.lsswSpeed !== speed) control.dataset.lsswSpeed = speed;
            // The game's label starts with its localized name for the control ("Einsatz-Geschwindigkeit, …").
            const mark = speedLabels.get(control);
            const current = control.getAttribute('aria-label');
            const original = mark && current === mark.own ? mark.original : current;
            const name = original?.split(',')[0].trim();
            const title = name && text ? `${name}: ${text}` : text;
            if (name && text) {
                const label = `${name}, ${text}`;
                if (current !== label) control.setAttribute('aria-label', label);
                speedLabels.set(control, { original, own: label });
            }
            const previous = speedMarks.get(control);
            if (control.hasAttribute('title') && control.title !== previous) {
                speedMarks.set(control, null);
                continue;
            }
            if (title && control.title !== title) control.title = title;
            speedMarks.set(control, title || null);
        }
    }

    // Mission types show only their total. The game writes "unattended/total"; the unattended part is
    // wrapped and hidden, so the text content stays the same for other scripts, and it moves to the tooltip.
    // When a total changes, the type lights up briefly and shows the change (+1, −2, …).
    const missionCounts = new WeakMap();
    const missionCountTimers = new Map();
    const missionTitles = new Map();
    const clearMissionCountChange = control => {
        clearTimeout(missionCountTimers.get(control));
        missionCountTimers.delete(control);
        control.classList.remove('lssw-count-changed');
        delete control.dataset.lsswDelta;
    };
    function syncMissionCounts(styled, labels) {
        const controls = /** @type {HTMLElement[]} */ ([...missionsOuter.querySelectorAll('#missions-panel-main > .mission_selection')]);
        // Editions offer different mission types, so the head grid gets one column per type.
        const head = /** @type {HTMLElement | null} */ (missionsOuter.querySelector('#missions-panel-head'));
        if (styled && controls.length) head?.style.setProperty('--lssw-head-types', String(controls.length));
        else head?.style.removeProperty('--lssw-head-types');
        for (const control of controls) {
            const wrapped = control.querySelector(':scope > .lssw-count-unattended');
            if (!styled) {
                if (wrapped) {
                    wrapped.replaceWith(wrapped.textContent);
                    control.normalize();
                }
                clearMissionCountChange(control);
                missionCounts.delete(control);
                continue;
            }
            if (!wrapped) {
                const text = /** @type {Text | undefined} */ ([...control.childNodes].find(node => node.nodeType === Node.TEXT_NODE &&
                /\d+\s*\/\s*\d+/u.test(/** @type {Text} */ (node).data)));
                const slash = text?.data.indexOf('/');
                if (text && slash > 0) {
                    const total = text.splitText(slash + 1);
                    const part = document.createElement('span');
                    part.className = 'lssw-count-unattended';
                    text.replaceWith(part);
                    part.append(text);
                    total.before(part);
                }
            }
            const [unattended, total] = control.textContent.replace(/\s+/gu, '').match(/(\d+)\/(\d+)/u)?.slice(1) ?? [];
            if (total === undefined) continue;
            // A title the game wrote since our last write becomes the new original.
            const mark = missionTitles.get(control);
            const original = mark && control.getAttribute('title') === mark.own ? mark.original : control.getAttribute('title');
            const name = original || control.getAttribute('aria-label') || '';
            const unattendedName = missionsOuter.querySelector('#mission_select_unattended')?.getAttribute('title') || labels[6];
            const title = `${name ? `${name}: ` : ''}${total} · ${unattendedName}: ${unattended}`;
            if (control.title !== title) control.title = title;
            missionTitles.set(control, { original, own: title });

            const previous = missionCounts.get(control);
            missionCounts.set(control, total);
            // The first value and the game's initial fill are not changes.
            if (previous === undefined || previous === total) continue;
            const delta = Number(total) - Number(previous);
            clearMissionCountChange(control);
            void control.offsetWidth;
            control.dataset.lsswDelta = `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;
            control.classList.add('lssw-count-changed');
            missionCountTimers.set(control, setTimeout(() => clearMissionCountChange(control), 1300));
        }
        if (styled) return;
        for (const control of missionCountTimers.keys()) clearMissionCountChange(control);
        for (const [control, { original, own }] of missionTitles) {
            if (control.getAttribute('title') === own) {
                if (original === null) control.removeAttribute('title');
                else control.setAttribute('title', original);
            }
            missionTitles.delete(control);
        }
    }

    // The radio lists carry their section names for assistive technology; the visible names come from CSS.
    const radioListLabels = new Map();
    function syncRadioLabels(styled) {
        const lists = [['radio_messages_important', radioLabels[0]], ['radio_messages', radioLabels[1]]];
        for (const [id, label] of lists) {
            const list = document.getElementById(id);
            const owned = radioListLabels.get(id);
            if (owned && (owned.list !== list || !styled)) {
                if (owned.list.getAttribute('aria-label') === owned.label) owned.list.removeAttribute('aria-label');
                radioListLabels.delete(id);
            }
            if (!styled || !list || radioListLabels.has(id) || list.hasAttribute('aria-label')) continue;
            list.setAttribute('aria-label', label);
            radioListLabels.set(id, { list, label });
        }
    }

    function syncOverviewAccessibility(styled, records = overviewAccessibility.takeRecords()) {
        overviewAccessibility.disconnect();
        const labels = overviewLabels[gameTextLanguage()];
        syncMissionFilters(styled, labels);
        syncMissionActions(styled);
        missionFilters?.actionsMenu.name(labels);
        syncMissionSpeed(styled);
        syncMissionCounts(styled, labels);
        for (const { target, attributeName } of records) {
            // External writes take ownership, even if they repeat the current value.
            ownedOverviewAttributes.get(target)?.delete(attributeName);
        }

        const wanted = new Map();
        const want = (control, attribute, value) => {
            if (!wanted.has(control)) wanted.set(control, new Map());
            wanted.get(control).set(attribute, value);
        };
        if (styled) {
            overviewLabelSelectors.forEach((selector, index) => {
                const root = index === 0 ? mapOuter : missionsOuter;
                for (const control of /** @type {NodeListOf<HTMLInputElement>} */ (root.querySelectorAll(selector))) {
                    // The empty search field shows what it searches.
                    if (index === 1 && (!control.hasAttribute('placeholder') || ownedOverviewAttributes.get(control)?.has('placeholder'))) {
                        want(control, 'placeholder', labels[index]);
                    }
                    if (control.matches('[aria-labelledby], [title]') || control.labels?.length ||
                        (index === 0 && (control.innerText?.trim() || control.querySelector('img[alt]:not([alt=""]), svg title')))) continue;
                    want(control, 'aria-label', labels[index]);
                    // The map filter button's picture only repeats the name.
                    for (const image of control.querySelectorAll('img')) want(image, 'alt', '');
                }
            });
            for (const control of missionsOuter.querySelectorAll(filterSelector)) {
                const included = control.classList.contains('btn-success');
                const excluded = control.classList.contains('btn-danger');
                if (included !== excluded) want(control, 'aria-pressed', String(included));
            }
            // The building type filters are links that toggle; as buttons they can say whether a type is shown.
            for (const control of buildingsOuter?.querySelectorAll(buildingFilterSelector) ?? []) {
                const included = control.classList.contains('btn-success');
                if (included === control.classList.contains('btn-danger')) continue;
                const role = control.getAttribute('role');
                if (role !== null && !ownedOverviewAttributes.get(control)?.has('role') && role !== 'button') continue;
                want(control, 'role', 'button');
                want(control, 'aria-pressed', String(included));
            }
        }

        applyOwnedAttributes(ownedOverviewAttributes, wanted);
        if (!styled) return;
        for (const root of [mapOuter, missionsOuter].filter(Boolean)) {
            overviewAccessibility.observe(root, {
                subtree: true, childList: true, characterData: true,
                attributes: true, attributeFilter: ['class', 'role', 'id', 'for', 'title', 'alt', 'aria-labelledby', 'aria-label', 'aria-pressed'],
            });
        }
        if (buildingsOuter) {
            // The panel's long building list is skipped; a new filter group is noticed and observed in turn.
            overviewAccessibility.observe(buildingsOuter, { subtree: true, childList: true });
            const buildingFilters = buildingsOuter.querySelector('#btn-group-building-select');
            if (buildingFilters) {
                overviewAccessibility.observe(buildingFilters, {
                    subtree: true, attributes: true, attributeFilter: ['class', 'role', 'aria-pressed'],
                });
            }
        }
        overviewAccessibility.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // Writes the wanted attributes and removes the layout's own ones that are no longer wanted. An attribute someone
    // else set is left alone until it is gone again.
    function applyOwnedAttributes(owned, wanted) {
        for (const [control, attributes] of owned) {
            for (const attribute of attributes) {
                if (wanted.get(control)?.has(attribute)) continue;
                control.removeAttribute(attribute);
                attributes.delete(attribute);
            }
            if (!attributes.size) owned.delete(control);
        }
        for (const [control, attributes] of wanted) {
            for (const [attribute, value] of attributes) {
                const mine = owned.get(control);
                if (!mine?.has(attribute) && control.hasAttribute(attribute)) continue;
                if (control.getAttribute(attribute) !== value) control.setAttribute(attribute, value);
                if (mine) mine.add(attribute);
                else owned.set(control, new Set([attribute]));
            }
        }
    }

    // The chat keeps its own observer: new messages arrive often and concern nothing else in the overview.
    function syncChatAccessibility(styled, records = chatAccessibility.takeRecords()) {
        chatAccessibility.disconnect();
        if (!chatOuter) return;
        for (const { target, attributeName } of records) ownedChatAttributes.get(target)?.delete(attributeName);
        const gameLanguage = document.documentElement.lang.toLowerCase().split(/[-_]/)[0];
        const labels = Object.hasOwn(overviewLabels, gameLanguage) ? overviewLabels[gameLanguage] : overviewLabels[language];
        const wanted = new Map();
        const want = (control, attribute, value) => {
            if (!wanted.has(control)) wanted.set(control, new Map());
            wanted.get(control).set(attribute, value);
        };
        if (styled) {
            for (const [selector, label] of chatActions) {
                for (const control of chatOuter.querySelectorAll(`#mission_chat_messages ${selector}`)) {
                    const name = control.getAttribute('username')?.trim();
                    const role = control.getAttribute('role');
                    if (!name || role !== null && !ownedChatAttributes.get(control)?.has('role') && role !== 'button') continue;
                    want(control, 'role', 'button');
                    want(control, 'tabindex', '0');
                    want(control, 'aria-label', labels[label].replace('{name}', () => name));
                    // The whisper icon's picture repeats the button it sits in.
                    for (const icon of control.matches('a') ? control.querySelectorAll(':scope > img') : []) want(icon, 'alt', '');
                }
            }
            // The sound menu's picture is that button's only content.
            const sound = chatOuter.querySelector('#chat_panel_heading .dropdown-toggle');
            const soundIcon = sound && !sound.textContent.trim() && sound.querySelector(':scope > img:only-child');
            if (soundIcon) want(soundIcon, 'alt', labels[9]);
        }
        applyOwnedAttributes(ownedChatAttributes, wanted);
        if (!styled) return;
        chatAccessibility.observe(chatOuter, {
            subtree: true, childList: true,
            attributes: true, attributeFilter: ['class', 'role', 'tabindex', 'aria-label', 'alt', 'username', 'href'],
        });
        chatAccessibility.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    let stopOverviewNeeds;
    let stopNavbarNames;
    let stopMissionCardNames;
    function syncFeatures() {
        const styled = documentBody.classList.contains('lssw-tone');
        if (styled && navbar) stopNavbarNames ??= mountNavbarNames(navbar);
        else if (stopNavbarNames) {
            stopNavbarNames();
            stopNavbarNames = undefined;
        }
        const missionStyled = featureEnabled(missionStyleKey);
        for (const [key, toggle] of settings.appearanceToggles) {
            toggle.checked = featureEnabled(key);
            toggle.disabled = key === gameButtonsKey ? mode === 'off' || (!styled && !missionStyled) : !styled;
        }
        // Key details and the collapsible requirements belong to the standard window.
        const simWindow = missionLayout() === 'sim';
        for (const [key, toggle] of settings.missionToggles) {
            toggle.checked = featureEnabled(key);
            toggle.disabled = mode === 'off' || (key !== missionStyleKey && (!missionStyled || simWindow));
        }
        if (settings.missionLayoutSelect) {
            settings.missionLayoutSelect.value = missionLayout();
            settings.missionLayoutSelect.disabled = mode === 'off' || !missionStyled;
        }
        const cards = styled && featureEnabled(missionCardsKey);
        documentBody.classList.toggle('lssw-mission-cards', cards);
        if (cards) stopOverviewNeeds ??= mountOverviewNeeds(missionsOuter);
        else if (stopOverviewNeeds) {
            stopOverviewNeeds();
            stopOverviewNeeds = undefined;
        }
        documentBody.classList.toggle('lssw-game-buttons', styled && featureEnabled(gameButtonsKey));
        if (styled) stopMissionCardNames ??= mountMissionCardNames(missionsOuter);
        else if (stopMissionCardNames) {
            stopMissionCardNames();
            stopMissionCardNames = undefined;
        }
    }

    // Keeps attributes the layout adds to the game's markup while the game changes it. `collect(want)` names each
    // wanted attribute and is asked again after every change. An attribute someone else writes becomes theirs, even
    // with the same value; stopping removes only the layout's own.
    function mountOwnedAttributes(targets, collect, attributeFilter, { onResize = false } = {}) {
        const owned = new Map();
        const release = records => {
            for (const { type, target, attributeName } of records) {
                if (type === 'attributes') owned.get(target)?.delete(attributeName);
            }
        };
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
        const sync = records => {
            observer.disconnect();
            release(records);
            try {
                const wanted = new Map();
                collect((element, attribute, value) => wanted.set(element, (wanted.get(element) ?? new Map()).set(attribute, value)));
                apply(wanted);
            } finally {
                for (const target of targets) {
                    observer.observe(target, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter });
                }
            }
        };
        const observer = new MutationObserver(sync);
        sync([]);
        // Names that depend on what is shown are checked again when a breakpoint may have changed it.
        let frame = 0;
        const resized = () => {
            frame ||= requestAnimationFrame(() => {
                frame = 0;
                sync(observer.takeRecords());
            });
        };
        if (onResize) window.addEventListener('resize', resized);
        return () => {
            window.removeEventListener('resize', resized);
            cancelAnimationFrame(frame);
            // Writes still waiting in the observer were someone else's; they must not be removed with the layout's.
            release(observer.takeRecords());
            observer.disconnect();
            apply(new Map());
        };
    }

    // The game's top bar shows its pictures without text: the logo, the credit and coin icons whose links show only a
    // number, and icons beside a label. The daily reward button has its label only at phone width.
    function mountNavbarNames(bar) {
        /** @type {Array<[RegExp, string]>} */
        const currencies = [[/\/credits$/u, 'Credits'], [/\/coins$/u, 'Coins']];
        // A link whose label is shown only at phone width, and that has no named picture, is named with that label.
        const hiddenLabel = link => {
            if (!(link instanceof HTMLElement)) return '';
            const text = link.textContent.replace(/\s+/gu, ' ').trim();
            const named = link.matches('[aria-labelledby], [title]:not([title=""])') ||
                link.querySelector('img[alt]:not([alt=""]), svg title, [aria-label]:not([aria-label=""]), [aria-labelledby]');
            return text && !named && !link.innerText.trim() ? text : '';
        };
        return mountOwnedAttributes([bar], want => {
            // The logo names the game as the page title does.
            const brand = document.title.split(/\s+[-–|]\s+/u)[0].trim() || location.hostname.replace(/^www\./u, '');
            for (const image of bar.querySelectorAll('img')) {
                const link = image.closest('a:not(svg a)');
                const href = link?.getAttribute('href') ?? '';
                const currency = image.matches('.navbar-icon') && currencies.find(([pattern]) => pattern.test(href))?.[1];
                const label = link ? hiddenLabel(link) : '';
                if (currency) want(image, 'alt', currency);
                else if (link?.matches('.navbar-brand')) want(image, 'alt', brand);
                else if ((link ?? image.parentElement)?.innerText?.trim()) want(image, 'alt', '');
                else if (label) {
                    want(image, 'alt', '');
                    want(link, 'aria-label', label);
                }
            }
            for (const link of bar.querySelectorAll('a:not(svg a, :has(img))')) {
                const label = hiddenLabel(link);
                if (label) want(link, 'aria-label', label);
            }
        }, ['class', 'style', 'src', 'href', 'alt', 'title', 'aria-label', 'aria-labelledby'], { onResize: true });
    }

    function applyMode() {
        nativeWindows = documentBody.classList.contains('bigMap');
        legacyActive = Boolean(document.querySelector(legacy));
        const styled = mode !== 'off' && !legacyActive;
        documentBody.classList.toggle('lssw-tone', styled);
        syncOverviewAccessibility(styled);
        syncChatAccessibility(styled);
        syncRadioLabels(styled);
        setPressed(settings.modeButtons, mode);
        syncFeatures();
        const hint = mode !== 'layout' ? '' : legacyActive ? strings.legacyLayout
            : nativeWindows ? strings.windowDesign : !desktop.matches ? strings.narrowScreen : '';
        settings.hint.hidden = !hint;
        settings.hint.textContent = hint;
        if (styled && mode === 'layout' && desktop.matches && !nativeWindows) {
            if (!workspace) mount();
        } else {
            unmount();
        }
    }

    document.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return;
        const { view } = settings;
        if (!workspace && view.open && !view.contains(event.target)) view.open = false;
        // Normale Klicks auf die vorhandenen Verbandsfunktionen dürfen das passende Panel zeigen.
        // Hatte die Aktion den Fokus, wandert er auf den Gebäude-Tab, statt mit dem Menü zu verschwinden.
        const allianceAction = event.target.closest('#btn-alliance-new-mission, #btn-alliance-new-event');
        if (allianceAction) selectPanel('buildings', allianceAction.contains(document.activeElement));
    });
    desktop.addEventListener('change', applyMode);
    window.addEventListener('resize', () => { if (workspace) scheduleDimensions(); }, { passive: true });
    const layoutChanges = new MutationObserver(records => {
        const headChanged = records.some(record => record.target === document.head);
        if (documentBody.classList.contains('bigMap') !== nativeWindows ||
            (headChanged && Boolean(document.querySelector(legacy)) !== legacyActive)) {
            applyMode();
        }
    });
    layoutChanges.observe(documentBody, { attributes: true, attributeFilter: ['class'] });
    layoutChanges.observe(document.head, { childList: true });
    for (const key of [...settings.appearanceToggles.keys(), ...settings.missionToggles.keys()]) {
        addValueChangeListener(settingKey(key), syncFeatures);
    }
    if (missionLayoutSetting) addValueChangeListener(settingKey(missionLayoutKey), syncFeatures);
    addValueChangeListener(settingKey(modeKey), () => {
        const saved = getSetting(modeKey, 'layout');
        mode = modes.includes(saved) ? saved : 'layout';
        applyMode();
    });
    if (languageSetting) addValueChangeListener(settingKey(languageKey), applyLanguage);
    addValueChangeListener(settingKey(widthKey), () => {
        const saved = getSetting(widthKey, 'standard');
        sidebarWidth = widths.includes(saved) ? saved : 'standard';
        if (workspace) workspace.shell.dataset.width = sidebarWidth;
        setPressed(settings.widthButtons, sidebarWidth);
    });
    applyMode();

    // Building and vehicle windows stay native. With game button styling on, their buttons and status labels use
    // the shared palette, small buttons reach the 24 px target size, and every control shows the shared focus ring.
    function styleGameWindow() {
        const container = document.getElementById('iframe-inside-container');
        if (!container) return;
        const scope = 'body.lssw-window.lssw-game-buttons #iframe-inside-container';
        // The vehicle window's previous and next arrows, and its action buttons below the details card.
        const vehicleArrows = '.btn-group:has(> .btn > .glyphicon-arrow-left)';
        const vehicleActions = '#vehicle_details ~ .btn-group';
        addStyle(`
            ${buttonStyles}
            ${uiStyles}
            ${Object.entries({ ...buttonColors, default: labelDefault }).map(([variant, colors]) => `
                ${scope} .label-${variant}:not(.building_list_vehicle_element .label, .btn .label) {
                    background-color: ${Array.isArray(colors) ? colors[0] : colors};
                    color: #fff;
                }
            `).join('')}
            /* The game's own badges with white text below 4.5:1; the fire and THW badges already pass. */
            ${Object.entries({
                blue: buttonColors.primary[0], grey: labelDefault,
                polizei: buttonColors.success[0], rettungsdienst: buttonColors.danger[0],
            }).map(([variant, color]) => `
                ${scope} .badge-${variant} {
                    background-color: ${color};
                    color: #fff;
                }
            `).join('')}
            /* Bootstrap's extra small buttons, alone or in a group like the vehicle's distance filter, are 22 px tall;
               two more pixels reach the WCAG 2.5.8 target size. */
            ${scope} :is(.btn-xs, .btn-group-xs > .btn) {
                padding-block: 2px;
            }
            /* The dispatch rules page (/aaos, issue #110): each column lists its rules with line breaks between the
               button groups. The column becomes a list with a 4 px gap, and each rule and its menu toggle are 24 px
               tall. The player's colours, the order and the menus stay as the game sets them. */
            ${scope} #mission-aao-group .tab-pane > .row > [class*="col-"]:has(> .aao_btn_group) {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: 4px;
                margin-block-end: 8px;
            }
            ${scope} #mission-aao-group .tab-pane > .row > [class*="col-"] > br { display: none; }
            ${scope} #mission-aao-group .aao_btn_group { display: inline-flex; max-width: 100%; }
            ${scope} #mission-aao-group .aao_btn_group > .btn {
                display: inline-flex;
                align-items: center;
                min-block-size: 24px;
            }
            ${scope} #mission-aao-group .aao_btn_group > .btn:first-child {
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            ${scope} #mission-aao-group .aao_btn_group > .dropdown-toggle { min-inline-size: 24px; justify-content: center; }
            /* A rule without its own colour comes with an empty background and black text in the inline style, which
               is unreadable on the dark button surface. It takes the theme's text colour instead. */
            ${scope} #mission-aao-group .aao_btn_group > .btn[style*="background-color:#;"] {
                color: var(--lssw-text) !important;
            }
            /* The settings page (/settings/index, issue #112): each checkbox row is a 24 px target with an 18 px box,
               rows sit 8 px apart instead of behind blank lines, section headings are smaller, and the save button
               floats at the bottom right instead of in a full-width coloured bar. Fields, values and the form stay
               as the game sends them. */
            ${scope} #form_settings .settings-tab-body > br { display: none; }
            ${scope} #form_settings .check-box-label {
                display: flex;
                align-items: center;
                gap: 8px;
                inline-size: fit-content;
                max-inline-size: 100%;
                min-block-size: 24px;
                margin-block: 8px;
                font-weight: 400;
            }
            ${scope} #form_settings .check-box-label > input[type="checkbox"] {
                flex: none;
                inline-size: 18px;
                block-size: 18px;
                margin: 0;
                accent-color: var(--lssw-link);
            }
            ${scope} #form_settings .select-container { margin-block-end: 12px; }
            ${scope} #form_settings .settings-tab-body h2 { font-size: 22px; margin-block: 16px 8px; }
            ${scope} #form_settings .settings-tab-body h3 { font-size: 18px; }
            ${scope} #form_settings .settings-tab-body { padding-block-end: 72px; }
            ${scope} #form_settings .navbar-fixed-bottom {
                inset-inline: auto 0;
                min-block-size: 0;
                border: 0;
                background: none;
                box-shadow: none;
                pointer-events: none;
            }
            ${scope} #form_settings .navbar-fixed-bottom .form-actions > [type="submit"] {
                margin: 0 16px 16px 0;
                box-shadow: 0 2px 8px rgb(0 0 0 / 30%);
                pointer-events: auto;
            }
            /* Alliance pages (issue #111): the sub-navigation's links sit in one compact, wrapping row of 32 px targets
               instead of 50 px rows with wide gaps, and links in tables, such as member names and forum threads,
               reach 24 px. The links, their order and the game's colours stay. */
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                float: none;
                margin: 0;
                padding-block: 0 8px;
            }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li { float: none; }
            /* The bar keeps the game's white text on red in both themes; the window's link colour would fall below 4.5:1. */
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) :is(.navbar-brand, .navbar-nav > li > a) { color: #fff; }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li > a {
                display: flex;
                align-items: center;
                min-block-size: 32px;
                padding: 4px 10px;
                border-radius: 6px;
                line-height: 1.3;
            }
            ${scope} .navbar:has(#bs-example-navbar-collapse-alliance) .navbar-nav > li > a:hover {
                background-color: rgb(0 0 0 / 18%);
            }
            ${scope} .table td :is(a, h5 > a):not(.btn) {
                display: inline-block;
                min-block-size: 24px;
                padding-block: 2px;
            }
            /* Buttons keep the shared ring inside, which no clipping container can hide; other controls get it outside. */
            ${scope} :is(a, button, input, select, textarea, summary, [tabindex]):not(.btn):focus-visible {
                outline: 2px solid var(--lssw-focus);
                outline-offset: 2px;
            }
            /* Bootstrap also rings its buttons and tabs after a mouse click; keyboard focus keeps the ring above. */
            ${scope} :is(.btn, .nav > li > a):focus:not(:focus-visible) {
                outline: none;
            }
            /* The building's facts list: every value and its actions share one 24 px line, rows and controls get room. */
            ${scope} dl.dl-horizontal > :is(dt, dd) {
                line-height: 24px;
            }
            ${scope} dl.dl-horizontal > dd {
                margin-block-end: 4px;
            }
            ${scope} dl.dl-horizontal > dd > :is(.btn, .btn-group) {
                margin-inline-start: 4px;
                vertical-align: middle;
            }
            /* Joined button groups in the facts list and the building navigation become separate buttons. */
            ${scope} :is(dl.dl-horizontal > dd > .btn-group, #building-navigation-container, ${vehicleArrows}) {
                display: inline-flex;
                flex-wrap: wrap;
                gap: 4px;
            }
            ${scope} :is(dl.dl-horizontal > dd > .btn-group, #building-navigation-container, ${vehicleArrows}, ${vehicleActions}) > .btn {
                float: none;
                margin: 0;
                border-radius: 7px;
            }
            ${scope} ${vehicleArrows} > .btn { min-inline-size: 28px; }
            /* The vehicle's actions: one wrapping row; deleting keeps its distance at the end. */
            ${scope} ${vehicleActions} {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                float: none;
                inline-size: 100%;
            }
            ${scope} ${vehicleActions} > .btn-danger { margin-inline-start: auto; }
            /* The vehicle's details card is narrow: each name sits above its value, so neither wraps mid-name. */
            ${scope} #vehicle_details .row {
                display: grid;
                gap: 1px;
                margin: 0 0 8px;
            }
            ${scope} #vehicle_details .row::before, ${scope} #vehicle_details .row::after { content: none; }
            ${scope} #vehicle_details .row > [class*="col-"] {
                float: none;
                inline-size: auto;
                padding: 0;
            }
            ${scope} #vehicle_details .row > :first-child {
                color: var(--lssw-muted);
                font-size: 12px;
                font-weight: 600;
            }
            ${scope} #vehicle_details .row > :first-child :is(b, strong) { font-weight: inherit; }
            /* The distance filter stays one segmented choice, with larger segments and rounded ends. */
            ${scope} #group_max_distance {
                display: flex;
                flex-wrap: wrap;
            }
            ${scope} #group_max_distance > h4 { flex-basis: 100%; }
            ${scope} #group_max_distance > .btn-distance-filter {
                float: none;
                min-block-size: 28px;
                padding: 4px 9px;
                font-size: 12px;
            }
            ${scope} #group_max_distance > .btn-distance-filter:nth-child(1 of .btn-distance-filter) {
                border-start-start-radius: 7px;
                border-end-start-radius: 7px;
            }
            ${scope} #group_max_distance > .btn-distance-filter:nth-last-child(1 of .btn-distance-filter) {
                border-start-end-radius: 7px;
                border-end-end-radius: 7px;
            }
            /* A breadcrumb with only the building's own name repeats the title below it. */
            ${scope} > ol.breadcrumb:not(:has(> li + li)) { display: none; }
            /* Tabs: the overview's quiet segmented style instead of the game's coloured active tab. */
            ${scope} :is(.nav-tabs, .nav-pills) {
                display: flex;
                flex-wrap: wrap;
                gap: 2px;
                inline-size: fit-content;
                max-inline-size: 100%;
                margin-block-end: 8px;
                padding: 3px;
                border: 1px solid var(--lssw-line);
                border-radius: 9px;
                background: var(--lssw-soft);
            }
            ${scope} :is(.nav-tabs, .nav-pills)::before, ${scope} :is(.nav-tabs, .nav-pills)::after { content: none; }
            ${scope} :is(.nav-tabs, .nav-pills) > li { float: none; margin: 0; }
            ${scope} :is(.nav-tabs, .nav-pills) > li > a {
                margin: 0;
                padding: 6px 12px;
                border: 1px solid transparent;
                border-radius: 7px;
                background: transparent;
                color: var(--lssw-muted);
                font-weight: 600;
                line-height: 1.3;
            }
            ${scope} :is(.nav-tabs, .nav-pills) > li:not(.active) > a:hover {
                border-color: transparent;
                background: var(--lssw-raised);
                color: var(--lssw-text);
            }
            ${scope} :is(.nav-tabs, .nav-pills) > li.active > a,
            ${scope} :is(.nav-tabs, .nav-pills) > li.active > a:is(:hover, :focus) {
                border-color: var(--lssw-line);
                background: var(--lssw-selected);
                color: var(--lssw-text);
                box-shadow: var(--lssw-shadow);
            }
            /* The building's vehicles: compact rows. Players choose their own vehicle graphics, so large or wide ones
               scale into the space of the game's standard 77 × 38 picture, keeping their proportions; smaller ones
               stay as they are. */
            ${scope} #vehicle_table > tbody > tr > td {
                padding-block: 4px;
                vertical-align: middle;
            }
            ${scope} #vehicle_table > tbody > tr > td > img.vehicle_image_reload {
                block-size: auto;
                max-block-size: 40px;
                inline-size: auto;
                max-inline-size: 120px;
                vertical-align: middle;
            }
            /* Plain selects and text fields, such as the school's room and sharing choices, are 20 px tall. */
            ${scope} :is(select:not([multiple]), input:is(:not([type]), [type="text"], [type="search"], [type="number"])) {
                min-block-size: 24px;
            }
            /* Forced colours drop the game's fills, the only visible sign of the selected tab and distance. */
            @media (forced-colors: active) {
                body.lssw-window #iframe-inside-container :is([role="tab"][aria-selected="true"], .btn[aria-current="true"]) {
                    border-color: Highlight;
                    background: Highlight;
                    color: HighlightText;
                    text-decoration: underline;
                }
            }
            /* The vehicle's status switch sits between two detail rows and is longer in some languages. */
            ${scope} #vehicle_details #change_fms {
                max-inline-size: 100%;
                margin-block: 3px 6px;
                white-space: normal;
                text-align: start;
            }
            /* Tasks: the game writes each count in white across its light green bar and grey track, below 3:1 on the
               bar. The count moves beside a slim bar in the card's own text colour; the bar keeps its share. */
            ${scope} .task_panel .progress {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                align-items: center;
                column-gap: 8px;
                block-size: auto;
                overflow: visible;
                border-radius: 0;
                background: none !important;
                box-shadow: none;
            }
            ${scope} .task_panel .progress::before,
            ${scope} .task_panel .progress > .progress-bar {
                grid-area: 1 / 1;
                block-size: 8px;
                border-radius: 4px;
            }
            ${scope} .task_panel .progress::before {
                content: '';
                background: var(--lssw-line);
            }
            ${scope} .task_panel .progress > .progress-bar {
                background: var(--lssw-green);
                box-shadow: none;
            }
            ${scope} .task_panel .progress > :not(.progress-bar) {
                position: static !important;
                grid-area: 1 / 2;
                inline-size: auto !important;
                min-inline-size: 9ch;
                color: inherit !important;
                text-align: end !important;
                font-variant-numeric: tabular-nums;
            }
            ${scope} .task_panel {
                margin-block-end: 8px;
            }
            ${scope} .finished-tasks-tab {
                background-color: ${buttonColors.success[0]};
                color: #fff;
            }
            /* The game's dark task heading fades down from bright green, under 3:1 for its grey text at the top. */
            body.lssw-window.lssw-game-buttons${nativeDark} #iframe-inside-container .task-tab-content .panel-success > .panel-heading {
                background: var(--lssw-success-surface);
                color: var(--lssw-text);
            }
            @media (forced-colors: active) {
                ${scope} .task_panel .progress::before {
                    outline: 1px solid CanvasText;
                }
                ${scope} .task_panel .progress > .progress-bar {
                    forced-color-adjust: none;
                    background: Highlight;
                }
            }
        `);
        // The game marks the selected tab and distance only by colour, and its icon buttons have no usable name.
        const { code } = missionResourceLabels();
        const arrowNames = {
            de: { vehicles: ['Vorheriges Fahrzeug', 'Nächstes Fahrzeug'], buildings: ['Vorheriges Gebäude', 'Nächstes Gebäude'] },
            en: { vehicles: ['Previous vehicle', 'Next vehicle'], buildings: ['Previous building', 'Next building'] },
            nl: { vehicles: ['Vorig voertuig', 'Volgend voertuig'], buildings: ['Vorig gebouw', 'Volgend gebouw'] },
        };
        const [previousName, nextName] = (arrowNames[code] ?? arrowNames.en)[location.pathname.split('/')[1]] ?? [];
        // Every attribute the layout wrote is tracked until it is removed again. A write by the game, even of the
        // same value, makes the attribute the game's; the layout only fills it again once the game removes it.
        const managed = ['aria-selected', 'aria-current', 'aria-label', 'aria-labelledby', 'id',
            'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext', 'aria-hidden', 'alt'];
        const owned = new Map();
        let enabled = false;
        let observer;
        let frame;
        let focusedFilter;
        const release = records => {
            for (const { type, target, attributeName } of records) {
                if (type === 'attributes' && managed.includes(attributeName)) owned.get(target)?.delete(attributeName);
            }
        };
        const wanted = () => {
            const values = new Map();
            const want = (element, name, value) => {
                if (!values.has(element)) values.set(element, new Map());
                values.get(element).set(name, value);
            };
            for (const tab of container.querySelectorAll('[role="tablist"] > li > [role="tab"]')) {
                want(tab, 'aria-selected', String(tab.parentElement.classList.contains('active')));
            }
            for (const filter of container.querySelectorAll('.btn-distance-filter.btn-success')) want(filter, 'aria-current', 'true');
            // Icon-only buttons: the icon font's private-use character is no name; the game's tooltip or ours is.
            for (const button of container.querySelectorAll(':is(a, button).btn:has(> .glyphicon:only-child)')) {
                if (button.textContent.trim()) continue;
                const icon = /** @type {HTMLElement | null} */ (button.firstElementChild);
                const name = icon.title.trim() || (icon.classList.contains('glyphicon-arrow-left') ? previousName
                    : icon.classList.contains('glyphicon-arrow-right') ? nextName : '');
                if (name) want(button, 'aria-label', name);
            }
            // The school's course select has only a heading above it, and its sharing label points at the wrong select:
            // "Earnings per day and trainees" stands before the price but names the duration under "Share with the alliance".
            const heading = node => (node?.matches('h1, h2, h3, h4, h5, h6') ? node : undefined);
            const select = id => /** @type {HTMLSelectElement | null} */ (container.querySelector(`select#${id}:not([aria-label])`));
            const course = select('education_select');
            const price = select('alliance_cost');
            const duration = select('alliance_duration');
            const misplaced = price?.previousElementSibling?.matches('label[for="alliance_duration"]')
                ? price.previousElementSibling : undefined;
            const names = [
                [course, !course?.labels.length && heading(course?.previousElementSibling)],
                [price, !price?.labels.length && misplaced],
                [duration, misplaced && [...duration?.labels ?? []].every(label => label === misplaced)
                    && duration?.previousElementSibling?.matches('.alert')
                    && heading(duration.previousElementSibling.previousElementSibling)],
            ];
            for (const [control, label] of names) {
                if (!control || !label) continue;
                const labelId = owned.get(label)?.get('id') ?? (label.id || `lssw-label-${control.id}`);
                if (!label.id || owned.get(label)?.has('id')) want(label, 'id', labelId);
                want(control, 'aria-labelledby', labelId);
            }
            // Task bars have neither name nor value: the task names the bar, and the count beside it is its value.
            // A range the game sets itself is kept whole, and the count stays readable unless the bar carries it.
            const range = ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'];
            for (const bar of container.querySelectorAll('.task_panel .progress > .progress-bar[role="progressbar"]')) {
                const count = [...bar.parentElement.children].find(node => !node.matches('.progress-bar'));
                const text = count?.textContent.trim().replace(/\s+/g, ' ') ?? '';
                const title = bar.closest('.task_panel').querySelector('.panel-heading > div > div:first-child')
                    ?.textContent.trim().replace(/\s+/g, ' ');
                if (title) want(bar, 'aria-label', title);
                if (range.some(name => bar.hasAttribute(name) && !owned.get(bar)?.has(name))) continue;
                const [now, max] = /^(\d[\d.,\s]*)\/\s*(\d[\d.,\s]*)$/.exec(text)?.slice(1)
                    .map(part => Number(part.replace(/\D/g, ''))) ?? [];
                if (!(max > 0)) continue;
                want(bar, 'aria-valuemin', '0');
                want(bar, 'aria-valuemax', String(max));
                want(bar, 'aria-valuenow', String(Math.min(now, max)));
                want(bar, 'aria-valuetext', text);
                want(count, 'aria-hidden', 'true');
            }
            // The credit icon beside each reward repeats the word after it.
            for (const icon of container.querySelectorAll('.task_panel img.navbar-icon')) want(icon, 'alt', '');
            return values;
        };
        const describe = () => {
            if (observer) release(observer.takeRecords());
            const values = enabled ? wanted() : new Map();
            for (const [element, mine] of owned) {
                for (const name of mine.keys()) {
                    if (values.get(element)?.has(name)) continue;
                    element.removeAttribute(name);
                    mine.delete(name);
                }
                if (!mine.size) owned.delete(element);
            }
            for (const [element, entries] of values) {
                for (const [name, value] of entries) {
                    const mine = owned.get(element) ?? new Map();
                    if (!mine.has(name) && element.hasAttribute(name)) continue;
                    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
                    owned.set(element, mine.set(name, value));
                }
            }
            // The layout's own writes are not the game's.
            observer?.takeRecords();
            // The game rebuilds the distance filter on every choice, which drops keyboard focus to the page.
            if (focusedFilter && !focusedFilter.element.isConnected && document.activeElement === documentBody) {
                const pane = container.querySelector(`[id="${CSS.escape(focusedFilter.pane)}"]`);
                /** @type {HTMLElement | null | undefined} */ (pane?.querySelector(`.btn-distance-filter[distance="${CSS.escape(focusedFilter.distance)}"]`))
                    ?.focus({ preventScroll: true });
            }
        };
        const relevant = ({ type, target, attributeName }) => {
            // Task countdowns tick every second and hold nothing the layout names.
            const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
            if (element?.closest('[id^="task_countdown_"]')) return false;
            if (type === 'childList') return true;
            if (type === 'characterData') return Boolean(target.parentElement?.closest('.btn, .task_panel :is(.progress, .panel-heading)'));
            // The game's own write to one of these attributes can make another one of ours obsolete.
            if (managed.includes(attributeName) || attributeName === 'for') return true;
            if (attributeName === 'title') return target.matches('.glyphicon');
            return target.matches('li, a, button, input, .glyphicon');
        };
        const schedule = records => {
            release(records);
            if (!records.some(relevant)) return;
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                describe();
            });
        };
        container.addEventListener('focusin', event => {
            const filter = /** @type {Element} */ (event.target).closest('.btn-distance-filter');
            focusedFilter = filter && {
                element: filter,
                pane: filter.closest('.tab-pane')?.id ?? '',
                distance: filter.getAttribute('distance') ?? '',
            };
        });
        const observe = () => {
            if (enabled && !observer) {
                observer = new MutationObserver(schedule);
                observer.observe(container, {
                    subtree: true, childList: true, characterData: true,
                    attributes: true, attributeFilter: ['class', 'title', 'for', ...managed],
                });
            } else if (!enabled && observer) {
                observer.disconnect();
                observer = undefined;
                if (frame !== undefined) cancelAnimationFrame(frame);
                frame = undefined;
            }
        };
        const sync = () => {
            enabled = getSetting(modeKey, 'layout') !== 'off';
            documentBody.classList.toggle('lssw-window', enabled);
            documentBody.classList.toggle('lssw-game-buttons', enabled && featureEnabled(gameButtonsKey));
            describe();
            observe();
        };
        addValueChangeListener(settingKey(modeKey), sync);
        if (featureSettings) addValueChangeListener(settingKey(gameButtonsKey), sync);
        sync();
    }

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
            :is(.lssw-mission, .lssw-sim) #container_navbar_alarm > .lssw-first-responder {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 8px;
                min-inline-size: 0;
            }
            :is(.lssw-mission, .lssw-sim) #container_navbar_alarm:has(> .container-fluid) > .lssw-first-responder {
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
        const syncStyle = () => {
            const styled = getSetting(modeKey, 'layout') !== 'off' && featureEnabled(missionStyleKey);
            // One window at a time: the SimModus window leaves before the standard one mounts, and arrives after it left.
            const sim = styled && missionLayout() === 'sim';
            const enabled = styled && !sim;
            if (!sim) {
                removeSim?.();
                removeSim = undefined;
            }
            documentBody.classList.toggle('lssw-sim', sim);
            documentBody.classList.toggle('lssw-mission', enabled);
            documentBody.classList.toggle('lssw-game-buttons', enabled && featureEnabled(gameButtonsKey));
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
            // First Responder sits in the game's own dispatch bar, which both windows keep in place.
            if (firstResponderSettings && (enabled || sim)) removeFirstResponder ??= mountFirstResponder();
            else {
                removeFirstResponder?.();
                removeFirstResponder = undefined;
            }
            const nextFacts = enabled && featureEnabled(missionFactsKey);
            const nextNeeds = enabled && featureEnabled(missionNeedsKey);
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
            if (sim) removeSim ??= mountSimMission(() => {
                setSetting(missionLayoutKey, 'standard');
                syncStyle();
            });
        };
        const watchKeys = [modeKey, missionStyleKey];
        if (missionLayoutSetting) watchKeys.push(missionLayoutKey);
        if (featureSettings) watchKeys.push(missionFactsKey, missionNeedsKey, gameButtonsKey);
        for (const key of watchKeys) {
            addValueChangeListener(settingKey(key), syncStyle);
        }
        syncStyle();
    }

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
        }[editionHost];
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
        const roles = groups[editionHost] ?? [];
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

    // The vehicle types that can fill each named requirement in this edition, shared by the needs table and the
    // SimModus suggestion.
    function missionVehicleTypes() {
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
        for (const [labels, types] of editionTypes[editionHost] ?? []) {
            for (const label of labels) {
                knownLabels.add(normalize(label));
                if (types) typesByLabel.set(normalize(label), [...new Set(types)]);
            }
        }
        return { typesByLabel, knownLabels, normalize, germanRescueLabels, dutchSurfaceRescue, dutchFireOfficer,
            usBattalionChief, usPlatformTruck, usHeavyRescue, usWaterTanker };
    }

    function mountMissionVehicleNeeds(planned) {
        const { typesByLabel, knownLabels, normalize, germanRescueLabels, dutchSurfaceRescue, dutchFireOfficer,
            usBattalionChief, usPlatformTruck, usHeavyRescue, usWaterTanker } = missionVehicleTypes();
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
        for (const [types, labels] of concurrentRoles[editionHost] ?? []) {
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
        const { details: activeDetails, summary: activeSummary } = createDisclosure('lssw-needs-section lssw-active-needs');
        const activeTitle = document.createElement('span');
        activeSummary.append(activeTitle);
        const openStrip = createOpenNeedsStrip(activeDetails, activeSummary);
        const active = createMissionVehicleNeedsTable(false, activeSummary, openStrip.update);
        activeTitle.textContent = active.title;
        activeDetails.append(active.breakdown, active.table);
        const personnel = createNativeNeedsList();
        const { details: personnelDetails, summary: personnelSummary } =
            createDisclosure('lssw-needs-section lssw-personnel-needs');
        const personnelNote = document.createElement('p');
        personnelNote.className = 'lssw-crew-note';
        const { code, labels: [, staffTitle, suppliesTitle] } = missionResourceLabels();
        const german = code === 'de';
        const dutch = code === 'nl';
        const locale = german ? 'de-DE' : dutch ? 'nl-NL' : 'en';
        personnelNote.textContent = german ? 'Bedarf → voraussichtlich offen. Besatzungsstärken können abweichen.'
            : dutch ? 'Benodigd → naar verwachting nog nodig. De bezetting kan afwijken.'
                : 'Required → estimated remaining. Actual crew sizes may vary.';
        personnelDetails.append(personnelNote, personnel.list);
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
            // The briefing box above the columns keeps the control in its header while the needs are inside it.
            const sortSlot = document.querySelector('.lssw-briefing-sort');
            if (sortHost && sortSlot?.closest('.lssw-briefing')?.contains(sortHost)) {
                if (sorting.parentElement !== sortSlot) sortSlot.append(sorting);
            } else if (sortHost) {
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

    // Once the player has scrolled past the needs table, a compact copy of the open vehicle needs sits at the start
    // of the dispatch bar, next to the dispatch buttons. The bar is fixed, so the copy never shifts the list. It is
    // not a live region: the table's own status already announces changes.
    function createOpenNeedsStrip(details, summary) {
        const { code } = missionResourceLabels();
        const [title, done, back, unknownMark] = {
            de: ['Noch offen', 'Alle Fahrzeuge abgedeckt', 'Zum Bedarf', '?'],
            nl: ['Nog nodig', 'Alle voertuigen gedekt', 'Naar behoeften', '?'],
        }[code] ?? ['Still needed', 'All vehicles covered', 'To requirements', '?'];
        const strip = document.createElement('div');
        strip.className = 'lssw-open-strip';
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', title);
        strip.hidden = true;
        const heading = document.createElement('strong');
        heading.textContent = title;
        const list = document.createElement('ul');
        const button = createButton(back);
        button.addEventListener('click', () => {
            details.open = true;
            summary.focus({ preventScroll: true });
            details.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
        strip.append(heading, list, button);
        let enabled = false;
        let passed = false;
        let hasItems = false;
        const render = () => {
            const show = enabled && passed && hasItems && strip.isConnected;
            if (strip.hidden === !show) return;
            // Focus inside the strip moves back to the summary instead of disappearing with it.
            if (!show && strip.contains(document.activeElement)) summary.focus({ preventScroll: true });
            strip.hidden = !show;
        };
        const observer = new IntersectionObserver(([entry]) => {
            passed = !entry.isIntersecting && entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0) + 1;
            render();
        });
        return {
            toggle(on) {
                const bar = on ? document.getElementById('container_navbar_alarm') : null;
                if (bar && strip.parentElement !== bar) bar.prepend(strip);
                else if (!bar) strip.remove();
                enabled = Boolean(bar);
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
                render();
            },
            destroy() {
                observer.disconnect();
                strip.remove();
            },
        };
    }

    function createMissionVehicleNeedsTable(scheduled, summary, onValues) {
        const { code, labels: [title] } = missionResourceLabels();
        const german = code === 'de';
        const dutch = code === 'nl';
        const status = createBadge();
        status.setAttribute('role', 'status');
        summary.append(' ', status);
        const table = document.createElement('table');
        table.className = 'lssw-mission-needs';
        table.id = scheduled ? 'lssw-planned-vehicles' : 'lssw-active-vehicles';
        table.setAttribute('aria-label', title);
        const breakdown = createButton(german ? 'Anfahrt und Auswahl' : dutch ? 'Aanrijdend en geselecteerd' : 'En route and selected',
            'lssw-vehicle-breakdown');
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
            // Verified missing vehicles, whatever the text says (a partial preview can still have some).
            status.dataset.missing = String(Number.isSafeInteger(open) && open > 0 ? open : 0);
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
                // An unchecked row shows "?" as its remaining count, as the dispatch bar does, so it never reads as
                // nothing open; the tooltip names why (issue #17). Counts that cannot be made stay "–".
                for (const amount of [...amounts, open ?? '?']) {
                    const cell = row.insertCell();
                    cell.setAttribute('role', 'cell');
                    cell.textContent = amount;
                }
                if (open === null) row.cells[row.cells.length - 1].title = german ? 'Ungeprüft: Fahrzeugtyp unbekannt'
                    : dutch ? 'Onbekend: voertuigtype niet bekend' : 'Unchecked: vehicle type unknown';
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
            const { details, summary } = createDisclosure(`lssw-needs-section ${classes}`);
            summary.textContent = caption;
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
    // Arrival times in the vehicle list read as m:ss or h:mm:ss. The game's own text ("02 Min. 14 Sek.",
    // "00 minuten 34 seconden") stays in the cell, so screen readers and the game's column sorting keep reading it;
    // the short form is CSS generated content with an empty alternative text. A time that does not read as two or
    // three numbers in the order hours, minutes, seconds keeps the game's text.
    function shortTravelTime(text) {
        if (!/^[\d\s\p{L}.]+$/u.test(text)) return undefined;
        const parts = text.match(/\d+/g)?.map(Number);
        if (!parts || parts.length < 2 || parts.length > 3 || parts.slice(1).some(part => part > 59)) return undefined;
        const [first, ...rest] = parts;
        return [String(first), ...rest.map(part => String(part).padStart(2, '0'))].join(':');
    }

    // The game's arrival countdown of vehicles en route ("00:07:55") reads as m:ss or h:mm:ss, like the times above.
    function shortClock(text) {
        const parts = /^(\d{1,3}):(\d{2}):(\d{2})$/u.exec(text)?.slice(1).map(Number);
        if (!parts || parts[1] > 59 || parts[2] > 59) return undefined;
        const [hours, minutes, seconds] = parts;
        const pad = part => String(part).padStart(2, '0');
        return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
    }

    function mountTravelTimes() {
        const timeCells = 'td[class^="alarm_distance"], td[class*=" alarm_distance"]';
        const root = document.getElementById('iframe-inside-container') ?? documentBody;
        const tables = new Set();
        const columnTables = new Set();
        /** @type {Array<[string, (text: string) => string | undefined]>} */
        const sources = [
            [`#mission-form table[id^="vehicle_show_table_"] > tbody > tr > :is(${timeCells})`, shortTravelTime],
            ['#mission_vehicle_driving > tbody > tr > td[sortvalue][id]', shortClock],
        ];
        const render = () => {
            // Which column layout a vehicle table has, as an attribute for the styles: "timed" when its fourth
            // column is the game's arrival time, "native" when the game's five columns have nothing added. A CSS
            // :has() on the table did the same, but made every change of a time recalculate the whole table's styles.
            for (const table of root.querySelectorAll('#mission-form table[id^="vehicle_show_table_"]')) {
                const rows = [...table.querySelectorAll(':scope > tbody > tr:first-child')];
                const timed = rows.some(row => row.children[3]?.matches(timeCells));
                const columns = timed ? (rows.some(row => row.children.length > 5) ? 'timed' : 'native') : null;
                if (table.getAttribute('data-lssw-columns') !== columns) {
                    if (columns) table.setAttribute('data-lssw-columns', columns);
                    else table.removeAttribute('data-lssw-columns');
                }
                columnTables.add(table);
            }
            for (const [selector, shorten] of sources) for (const cell of root.querySelectorAll(selector)) {
                const short = shorten(cell.textContent.trim());
                if (short === undefined) cell.removeAttribute('data-lssw-time');
                else if (cell.getAttribute('data-lssw-time') !== short) cell.setAttribute('data-lssw-time', short);
                const table = cell.closest('table');
                if (table && !tables.has(table)) {
                    tables.add(table);
                    // The cell's own font size is 0 to hide the game's text; the short form uses the table's.
                    table.style.setProperty('--lssw-time-size', getComputedStyle(table).fontSize);
                }
            }
        };
        let frame;
        const observer = new MutationObserver(() => {
            if (frame !== undefined) return;
            frame = requestAnimationFrame(() => {
                frame = undefined;
                render();
            });
        });
        observer.observe(root, { subtree: true, childList: true, characterData: true });
        render();
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const cell of root.querySelectorAll('[data-lssw-time]')) cell.removeAttribute('data-lssw-time');
            for (const table of tables) table.style.removeProperty('--lssw-time-size');
            for (const table of columnTables) table.removeAttribute('data-lssw-columns');
        };
    }

    // The vehicles the player has picked appear as chips at the start of the dispatch bar, so the selection stays in
    // view while the list scrolls. Each chip is a button that clears the game's own checkbox; the game keeps the
    // selection, its counter and its dispatch. The row stays the click target in the list and gets a mark there too.
    function mountPickedVehicles() {
        const bar = document.getElementById('container_navbar_alarm');
        if (!bar) return () => {};
        const { code } = missionResourceLabels();
        const [title, remove, clearText] = {
            de: ['Ausgewählte Fahrzeuge', ['', ' abwählen'], 'Auswahl aufheben'],
            nl: ['Geselecteerde voertuigen', ['', ' deselecteren'], 'Selectie wissen'],
        }[code] ?? ['Selected vehicles', ['Deselect ', ''], 'Clear selection'];
        const selector = ':is(#mission-form, #occupied) input.vehicle_checkbox:checked:enabled';
        const group = document.createElement('div');
        group.className = 'lssw-picked';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', title);
        group.hidden = true;
        // The chips scroll sideways in their own strip; clearing stays beside it, outside the scrolling area.
        const list = document.createElement('div');
        list.className = 'lssw-picked-list';
        const clear = createButton(clearText, 'lssw-picked-clear');
        group.append(list, clear);
        // Below the open needs, when they are shown, and above the game's buttons.
        const needs = bar.querySelector(':scope > .lssw-open-strip');
        if (needs) needs.after(group);
        else bar.prepend(group);
        const chips = new Map();
        // Where focus goes once the chips it was on are gone.
        const dispatchTarget = '#mission_alarm_btn, [type="submit"], button:not(.lssw-picked-chip, .lssw-picked-clear)';
        const vehicleName = checkbox => {
            const row = checkbox.closest('tr');
            const label = row?.querySelector('.mission_vehicle_label') ?? row?.querySelector(`label[for="${CSS.escape(checkbox.id)}"]:not(:has(.building_list_fms))`);
            return (label?.textContent ?? checkbox.getAttribute('aria-label') ?? checkbox.value).trim().replace(/\s+/gu, ' ');
        };
        const createChip = checkbox => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'lssw-picked-chip';
            const status = document.createElement('span');
            status.setAttribute('aria-hidden', 'true');
            // The button's name is the visible vehicle name with the action as hidden text around it, so the
            // name a speech user reads out also matches.
            const [before, after] = remove.map(text => {
                const part = document.createElement('span');
                part.className = 'lssw-picked-action';
                part.textContent = text;
                return part;
            });
            const name = document.createElement('span');
            name.className = 'lssw-picked-name';
            const mark = document.createElement('span');
            mark.className = 'lssw-picked-remove';
            mark.setAttribute('aria-hidden', 'true');
            mark.textContent = '✕';
            chip.append(status, before, name, after, mark);
            chip.addEventListener('click', () => {
                const items = [...list.children];
                const index = items.indexOf(chip);
                const next = items[index + 1] ?? items[index - 1];
                if (checkbox.checked && !checkbox.disabled) checkbox.click();
                render();
                const target = /** @type {HTMLElement | null} */ (next?.isConnected ? next
                    : bar.querySelector(dispatchTarget));
                target?.focus();
            });
            return chip;
        };
        // One deliberate click clears the selection through the game's own checkboxes, as each chip does; it never
        // dispatches. Focus moves to the dispatch button once the chips are gone.
        clear.addEventListener('click', () => {
            for (const checkbox of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll(selector))) {
                if (checkbox.checked && !checkbox.disabled) checkbox.click();
            }
            render();
            /** @type {HTMLElement | null} */ (bar.querySelector(dispatchTarget))?.focus();
        });
        const render = () => {
            const picked = [...document.querySelectorAll(selector)];
            const keep = new Set(picked);
            for (const [checkbox, chip] of chips) {
                if (!keep.has(checkbox)) {
                    chip.remove();
                    chips.delete(checkbox);
                }
            }
            picked.forEach((checkbox, index) => {
                let chip = chips.get(checkbox);
                if (!chip) {
                    chip = createChip(checkbox);
                    chips.set(checkbox, chip);
                }
                const name = vehicleName(checkbox);
                const [status, , label] = chip.children;
                const fms = checkbox.closest('tr')?.querySelector('.building_list_fms');
                status.className = fms ? `lssw-picked-status ${[...fms.classList].filter(name => name.startsWith('building_list_fms')).join(' ')}` : 'lssw-picked-status';
                status.textContent = fms?.textContent.trim() ?? '';
                status.hidden = !fms;
                if (label.textContent !== name) label.textContent = name;
                if (list.children[index] !== chip) list.insertBefore(chip, list.children[index] ?? null);
            });
            group.hidden = picked.length === 0;
        };
        let frame;
        const queue = () => {
            frame ??= requestAnimationFrame(() => {
                frame = undefined;
                render();
            });
        };
        const observer = new MutationObserver(records => {
            if (records.some(({ target }) => !group.contains(target))) queue();
        });
        const form = document.getElementById('mission-form');
        if (form) observer.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ['checked', 'disabled'] });
        // The game updates its selected counter after its own selections, such as a dispatch rule.
        observer.observe(bar, { subtree: true, childList: true, characterData: true });
        const onSelection = event => {
            if (event.target instanceof Element && event.target.closest('input.vehicle_checkbox, #mission-aao-group, #mission-form')) queue();
        };
        for (const type of ['change', 'click']) documentBody.addEventListener(type, onSelection, true);
        render();
        return () => {
            observer.disconnect();
            if (frame !== undefined) cancelAnimationFrame(frame);
            for (const type of ['change', 'click']) documentBody.removeEventListener(type, onSelection, true);
            group.remove();
        };
    }
    function firstResponderVehicleTypes() {
        const types = getSetting(firstResponderTypesKey, []);
        return new Set(Array.isArray(types) ? types.filter(id => Number.isSafeInteger(id) && id >= 0) : []);
    }

    function firstResponderHotkey() {
        const key = getSetting(firstResponderHotkeyKey, '');
        return typeof key === 'string' && /^[a-z0-9]$/u.test(key) ? key : '';
    }

    function mountFirstResponder() {
        const bar = document.getElementById('container_navbar_alarm');
        if (!bar || !document.querySelector('#alert_btn, .alert_next, .alert_next_alliance, #mission_next_mission_btn')) return;

        const labels = firstResponderLabels(gameTextLanguage());
        const actions = document.createElement('div');
        actions.className = 'lssw-first-responder';
        const alarm = createButton(labels.alarm);
        const share = createButton(labels.share);
        const status = document.createElement('span');
        status.id = 'lssw-first-responder-status';
        const sharedMark = document.createElement('span');
        sharedMark.textContent = '✓ ';
        sharedMark.setAttribute('aria-hidden', 'true');
        share.prepend(sharedMark);
        share.setAttribute('aria-describedby', status.id);
        actions.append(alarm, share, status);
        bar.append(actions);

        const shareState = () => document.getElementById('new_mission_reply') ? 'shared'
            : document.querySelector('#mission_alliance_share_btn, .alert_next_alliance') ? 'available' : 'unavailable';
        const renderShare = () => {
            const state = shareState();
            share.disabled = state === 'unavailable';
            sharedMark.hidden = state !== 'shared';
            share.toggleAttribute('data-shared', state === 'shared');
            status.textContent = state === 'shared' ? labels.shared : state === 'unavailable' ? labels.unavailable : '';
            // The check mark carries the visible state. Keep its description available to screen readers.
            status.hidden = state !== 'unavailable';
        };
        renderShare();

        const visible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

        // One press may cause one native action. The game loads a new page after it, so further presses on this
        // page are ignored until then; otherwise quick repeated presses select and dispatch several vehicles.
        let acted = false;
        const onPageShow = event => { if (event.persisted) acted = false; };
        window.addEventListener('pageshow', onPageShow);

        function dispatch(wantsShare) {
            if (acted) return;
            const state = shareState();
            if (wantsShare && state === 'unavailable') return;

            const types = firstResponderVehicleTypes();
            const vehicle = document.querySelector('#missionH1 .glyphicon-user') ? undefined
                : [...document.querySelectorAll('input.vehicle_checkbox[vehicle_type_id]:enabled:not(:checked)')]
                    // As in FirstResponderReloaded, a vehicle hidden by the category tab or the search still counts.
                .find(node => {
                        const id = node.getAttribute('vehicle_type_id');
                        return /^\d+$/u.test(id) && types.has(Number(id));
                    });
            if (!(vehicle instanceof HTMLInputElement)) {
                const next = document.getElementById('mission_next_mission_btn');
                if (next) {
                    acted = true;
                    next.click();
                }
                return;
            }

            const selector = wantsShare && state === 'available' ? '.alert_next_alliance'
                : getSetting(firstResponderModeKey, 'alarmNext') === 'alarm' ? '#alert_btn' : '.alert_next';
            acted = true;
            vehicle.click();
            // The game's checkbox handler updates the selection and may enable its dispatch controls.
            if (!vehicle.checked) return;
            const control = [...document.querySelectorAll(selector)].find(node =>
                !node.matches(':disabled, .disabled, [aria-disabled="true"]') && visible(node));
            if (control instanceof HTMLElement) control.click();
        }

        alarm.addEventListener('click', event => { if (event.isTrusted && !event.defaultPrevented) dispatch(false); });
        share.addEventListener('click', event => { if (event.isTrusted && !event.defaultPrevented) dispatch(true); });
        const onKey = event => {
            if (!event.isTrusted || event.defaultPrevented || event.repeat || event.isComposing ||
                event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.target instanceof Element && (event.target.closest('input, textarea, select') ||
                event.target instanceof HTMLElement && event.target.isContentEditable)) return;
            if (event.key.toLowerCase() !== firstResponderHotkey() || !visible(alarm)) return;
            event.preventDefault();
            dispatch(false);
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('pageshow', onPageShow);
            actions.remove();
        };
    }

    // From 1200px of mission width the game puts the dispatch rules and the vehicle list side by side. There the
    // window itself stops scrolling, so the mission header stays in view; instead each list scrolls in its own area:
    // on the left the dispatch rules in a box of their own under the facts, and below them the vehicles en route and
    // at the mission; on the
    // right only the vehicle table, under the dispatch buttons, the categories and its own heading. The areas end
    // above the game's fixed dispatch bar, so a list never moves when another one scrolls or grows. The dispatch
    // rules can be collapsed at every width, which leaves the vehicles more room; the choice is kept per game
    // address in the game's own storage. Below 1200px, or when a window is too low for two areas, the window
    // scrolls as before and the wrappers do not take part in the layout.
    function mountMissionPanes(columns) {
        const left = columns?.querySelector(':scope > #col_left');
        const right = columns?.querySelector(':scope > #col_right');
        const rules = left?.querySelector(':scope > #mission-aao-group');
        if (!left || !right || !rules) return () => {};
        const container = document.getElementById('iframe-inside-container');
        const bar = document.getElementById('container_navbar_alarm');
        const storageKey = 'lssw-aao-collapsed';
        const minimum = 200;

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-disclosure lssw-rules-toggle';
        toggle.textContent = { de: 'AAO', en: 'Dispatch rules', nl: 'Uitrukvoorstellen' }[gameTextLanguage()];
        if (rules.id) toggle.setAttribute('aria-controls', rules.id);
        const collapse = collapsed => {
            toggle.setAttribute('aria-expanded', String(!collapsed));
            rules.classList.toggle('lssw-rules-collapsed', collapsed);
        };
        try {
            collapse(localStorage.getItem(storageKey) === '1');
        } catch {
            collapse(false);
        }

        // The facts come first, then a box with the toggle as its header and the dispatch rules, which scroll inside
        // the box; the rest are the vehicles at the mission. The game's nodes move unchanged, so their handlers and
        // live updates stay; nodes added later join the nearest area.
        const facts = document.createElement('div');
        facts.className = 'lssw-pane lssw-pane-facts';
        const box = document.createElement('div');
        box.className = 'lssw-rules-box';
        const units = document.createElement('div');
        units.className = 'lssw-pane lssw-pane-units';
        const nodes = [...left.childNodes];
        const split = nodes.indexOf(rules);
        facts.append(...nodes.slice(0, split));
        box.append(toggle, rules);
        units.append(...nodes.slice(split + 1));
        left.append(facts, box, units);
        const wrappers = [facts, box, units];
        const adopt = () => {
            for (const node of [...left.childNodes]) {
                if (wrappers.includes(/** @type {HTMLDivElement} */ (node))) continue;
                if (node.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) facts.append(node);
                else units.append(node);
            }
        };

        // Each area ends above the dispatch bar. Its top only moves when something above it changes size, so those
        // elements are observed rather than the lists themselves.
        let frame;
        let active = false;
        const schedule = () => {
            frame ??= requestAnimationFrame(measure);
        };
        const above = () => {
            const watched = new Set(/** @type {Element[]} */ ([bar]));
            // Inside the vehicle step, the controls above the list (the categories and the distance panel) count too.
            for (const child of document.getElementById('vehicle_list_step')?.children ?? []) {
                if (!child.matches('.tab-content')) watched.add(child);
            }
            for (const node of [container?.children, right.children, document.getElementById('mission-form')?.children]) {
                for (const child of node ?? []) {
                    if (child === columns || child.id === 'mission-form' || child.id === 'vehicle_list_step') break;
                    watched.add(child);
                }
            }
            return [...watched].filter(Boolean);
        };
        const sizes = new ResizeObserver(schedule);
        let observed = [];
        const observe = () => {
            for (const node of observed) sizes.unobserve(node);
            observed = above();
            for (const node of observed) sizes.observe(node);
        };
        const set = (name, value) => {
            if (documentBody.style.getPropertyValue(name) !== value) documentBody.style.setProperty(name, value);
        };
        const measure = () => {
            frame = undefined;
            adopt();
            const step = document.getElementById('vehicle_list_step');
            // Only a table in the game's tab content can scroll on its own; other markup keeps the window scrolling.
            const list = step?.querySelector(':scope > .tab-content');
            let wide = innerWidth >= 1200 && Boolean(step && list && right.contains(step));
            // Tops as they are with the window scrolled to its start, where the areas are laid out.
            const offset = (container?.scrollTop ?? 0) + scrollY;
            const barTop = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight;
            const bottom = Math.min(innerHeight, barTop) - 8;
            const leftHeight = Math.floor(bottom - left.getBoundingClientRect().top - offset);
            const rightHeight = step ? Math.floor(bottom - step.getBoundingClientRect().top - offset) : 0;
            const listHead = list?.querySelector(':scope > .tab-pane.active table > thead') ?? list?.querySelector('table > thead');
            const headHeight = Math.ceil(listHead?.getBoundingClientRect().height ?? 0);
            // The list itself needs room for a few rows below its sticky heading, whatever stands above it.
            const listHeight = list ? Math.floor(bottom - list.getBoundingClientRect().top - offset) - headHeight : 0;
            wide &&= leftHeight >= minimum && rightHeight >= minimum && listHeight >= minimum / 2;
            if (wide && !active) {
                if (container) container.scrollTop = 0;
                scrollTo({ top: 0, behavior: 'instant' });
            }
            if (wide) {
                set('--lssw-pane-left', `${leftHeight}px`);
                set('--lssw-pane-right', `${rightHeight}px`);
                // Focus inside the vehicle table scrolls clear of its sticky heading.
                set('--lssw-pane-head', `${headHeight}px`);
            }
            if (wide !== active) {
                active = wide;
                documentBody.classList.toggle('lssw-mission-panes', active);
                if (!active) for (const name of ['--lssw-pane-left', '--lssw-pane-right', '--lssw-pane-head']) {
                    documentBody.style.removeProperty(name);
                }
            }
        };
        toggle.addEventListener('click', () => {
            const collapsed = toggle.getAttribute('aria-expanded') === 'true';
            collapse(collapsed);
            try {
                if (collapsed) localStorage.setItem(storageKey, '1');
                else localStorage.removeItem(storageKey);
            } catch {
                // Without storage the choice lasts for this window.
            }
        });
        const structure = new MutationObserver(() => {
            observe();
            schedule();
        });
        for (const node of [container, right, document.getElementById('mission-form'), document.getElementById('vehicle_list_step'), left]) {
            if (node) structure.observe(node, { childList: true });
        }
        // A category switch changes the table, and with it the height of the sticky heading.
        const onClick = event => {
            if (event.target instanceof Element && event.target.closest('#tabs')) schedule();
        };
        right.addEventListener('click', onClick);
        addEventListener('resize', schedule);
        observe();
        measure();

        return () => {
            structure.disconnect();
            sizes.disconnect();
            right.removeEventListener('click', onClick);
            removeEventListener('resize', schedule);
            if (frame !== undefined) cancelAnimationFrame(frame);
            documentBody.classList.remove('lssw-mission-panes');
            for (const name of ['--lssw-pane-left', '--lssw-pane-right', '--lssw-pane-head']) documentBody.style.removeProperty(name);
            toggle.remove();
            for (const wrapper of wrappers) {
                if (wrapper.parentNode === left) wrapper.replaceWith(...wrapper.childNodes);
            }
            rules.classList.remove('lssw-rules-collapsed');
        };
    }

    // What the game and the layout show between the mission header and the columns (vehicle needs, care and supply
    // notes) goes into one box whose header collapses it, so the lists below get the room. The choice is kept per
    // game address like the dispatch rules, and the header repeats the needs' own count. Like the game's red notice
    // the box draws attention: red while vehicles are missing, yellow while needs are unchecked or only notes are
    // shown, green once all are covered; the count says the same in words. The needs' sort control sits in the
    // header, since it orders every list in the box. The game's flash messages and toasts stay outside. Nodes the
    // game or the layout add there later join the box.
    function mountMissionBriefing(columns, header) {
        const container = columns?.parentElement;
        if (!container || !header || header.parentElement !== container) return () => {};
        const storageKey = 'lssw-briefing-collapsed';
        const [label] = {
            de: ['Bedarf und Hinweise'],
            nl: ['Behoeften en meldingen'],
        }[gameTextLanguage()] ?? ['Requirements and notes'];
        const box = document.createElement('div');
        box.className = 'lssw-briefing';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-disclosure lssw-briefing-toggle';
        const name = document.createElement('span');
        name.textContent = label;
        const badge = createBadge();
        badge.hidden = true;
        toggle.append(name, badge);
        const content = document.createElement('div');
        content.id = 'lssw-briefing-content';
        content.className = 'lssw-briefing-content';
        toggle.setAttribute('aria-controls', content.id);
        const head = document.createElement('div');
        head.className = 'lssw-briefing-head';
        const sortSlot = document.createElement('div');
        sortSlot.className = 'lssw-briefing-sort';
        head.append(toggle, sortSlot);
        box.append(head, content);
        const collapse = collapsed => {
            toggle.setAttribute('aria-expanded', String(!collapsed));
            content.hidden = collapsed;
        };
        try {
            collapse(localStorage.getItem(storageKey) === '1');
        } catch {
            collapse(false);
        }
        toggle.addEventListener('click', () => {
            const collapsed = !content.hidden;
            collapse(collapsed);
            try {
                if (collapsed) localStorage.setItem(storageKey, '1');
                else localStorage.removeItem(storageKey);
            } catch {
                // Without storage the choice lasts for this window.
            }
        });

        // The open needs strip in the dispatch bar leads back to the needs; that opens the box for this window first.
        const onBack = event => {
            if (content.hidden && event.target instanceof Element && event.target.closest('.lssw-open-strip .lssw-button')) collapse(false);
        };
        documentBody.addEventListener('click', onBack, true);

        // The box starts after the header and the game's message slots and ends at the columns.
        const kept = node => node instanceof Element && (node.matches('#flash_insert_point, #infoBox, #toast_layer, #lightbox_close_inside, script')
            || node.id.endsWith('sticky_header-heightdiv') || (node.matches('.clearfix') && !node.childNodes.length));
        let start = header;
        while (start.nextSibling && start.nextSibling !== columns && kept(start.nextSibling)) start = start.nextSibling;
        start.after(box);
        const adopt = () => {
            for (let node = box.nextSibling; node && node !== columns; node = box.nextSibling) {
                if (kept(node)) {
                    // A kept node after the box moves before it, so the box stays next to the columns.
                    box.before(node);
                    continue;
                }
                content.append(node);
            }
        };
        const visible = () => [...content.childNodes].some(node => (node.nodeType === Node.TEXT_NODE ? node.textContent.trim() !== ''
            : node instanceof Element && getComputedStyle(node).display !== 'none' && node.textContent.trim() !== ''));
        let frame;
        const render = () => {
            frame = undefined;
            adopt();
            box.hidden = !visible();
            // A hidden section (such as a scheduled preview replaced by the live needs) does not count.
            // The box's own collapsed state does not hide what it reports.
            const shown = selector => [...content.querySelectorAll(selector)].find(node => {
                const hidden = node.closest('[hidden]');
                return !hidden || hidden === content || !content.contains(hidden);
            });
            const count = shown('.lssw-summary-badge')?.textContent.trim() ?? '';
            if (badge.textContent !== count) badge.textContent = count;
            badge.hidden = !count;
            const status = /** @type {HTMLElement | undefined} */ (shown('.lssw-active-needs > summary > .lssw-summary-badge'));
            const missing = Number(status?.dataset.missing ?? 0);
            const state = !status ? 'notes' : status.dataset.open === 'false' ? 'done' : missing > 0 ? 'open' : 'unchecked';
            if (box.dataset.state !== state) box.dataset.state = state;
            const sorting = document.querySelector('.lssw-need-sort');
            if (sorting && sorting.parentElement !== sortSlot && content.querySelector('.lssw-needs-section')) sortSlot.append(sorting);
        };
        const schedule = () => {
            frame ??= requestAnimationFrame(render);
        };
        const observer = new MutationObserver(schedule);
        observer.observe(container, { childList: true });
        observer.observe(content, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        render();

        return () => {
            observer.disconnect();
            documentBody.removeEventListener('click', onBack, true);
            if (frame !== undefined) cancelAnimationFrame(frame);
            adopt();
            const sorting = sortSlot.querySelector('.lssw-need-sort');
            box.replaceWith(...content.childNodes);
            // The needs place their sort control again on their next update; until then it stays by the notice.
            const notice = document.getElementById('missing_text');
            if (sorting && notice) notice.before(sorting);
            else sorting?.remove();
        };
    }
    // The game's maximum distance choices for vehicles and aircraft sit at the foot of the left column, far from the
    // vehicle list they filter. They move behind a gear button at the end of the vehicle categories, the list's other
    // filter, and open in a panel between the categories and the list. The choices stay the game's own links, which reload the mission with the new distance; the button's
    // name and tooltip carry the current values. The game's copies for extra small screens stay where they are.
    function mountDistanceMenu() {
        const groups = [...document.querySelectorAll('#col_left :is(#group_max_distance, #group_aircraft_max_distance)')];
        const categories = document.querySelector('#vehicle_list_step > #tabs');
        if (!groups.length || !categories) return () => {};
        const [name, aircraft] = {
            de: ['Maximale Entfernung', 'Luftfahrzeuge'],
            nl: ['Maximale afstand', 'Luchtvaartuigen'],
        }[gameTextLanguage()] ?? ['Maximum distance', 'Aircraft'];

        const panel = document.createElement('div');
        panel.id = 'lssw-distance-panel';
        panel.className = 'lssw-distance-panel';
        panel.hidden = true;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'lssw-distance-toggle';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', panel.id);
        // A gear drawn from circles: a ring, eight teeth from a dashed outer stroke, and the hub.
        toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" '
            + 'stroke="currentColor"><circle cx="12" cy="12" r="6.5" stroke-width="2"/>'
            + '<circle cx="12" cy="12" r="8.5" stroke-width="3" stroke-dasharray="3.34 3.34"/>'
            + '<circle cx="12" cy="12" r="2.2" stroke-width="2"/></svg>';

        // Each group returns to its place when the layout lets go.
        const places = groups.map(group => {
            const mark = document.createComment('lssw-distance');
            group.before(mark);
            return [group, mark];
        });
        panel.append(...groups);
        // The categories and the gear share a row; the game's list moves unchanged and returns on teardown.
        const filters = document.createElement('div');
        filters.className = 'lssw-vehicle-filters';
        categories.before(filters);
        filters.append(categories, toggle);
        filters.after(panel);

        const describe = () => {
            const values = groups.map(group => group.querySelector('.btn-success')?.textContent.trim()).filter(Boolean);
            const text = values.length ? `${name}: ${values[0]}${values[1] ? `, ${aircraft} ${values[1]}` : ''}` : name;
            toggle.setAttribute('aria-label', text);
            toggle.title = text;
        };
        describe();
        toggle.addEventListener('click', () => {
            const open = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(open));
            panel.hidden = !open;
        });
        // Escape closes the open panel from inside it and returns to the gear.
        const onKey = event => {
            if (event.key !== 'Escape' || panel.hidden) return;
            panel.hidden = true;
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
        };
        panel.addEventListener('keydown', onKey);

        return () => {
            panel.removeEventListener('keydown', onKey);
            for (const [group, mark] of places) {
                if (mark.parentNode) mark.replaceWith(group);
            }
            panel.remove();
            if (filters.parentNode) filters.replaceWith(categories);
        };
    }
    // Settings files. A file belongs to one edition and carries a schema number. Import accepts every
    // schema up to the current one: migrations bring older files forward, then each value passes the same check the
    // settings controls apply. Unknown, retired and invalid entries are skipped and the current value stays, so an
    // old file can never write a value a newer release does not understand.
    // The overview builds its settings before this part runs, so the rules are a function, not constants.
    function settingsFileRules() {
        // Entry n turns schema n + 1 into schema n + 2. Add an entry with each change of meaning and never remove one;
        // the schema number follows from the list.
        /** @type {Array<(settings: Record<string, unknown>) => Record<string, unknown>>} */
        const migrations = [];
        return {
            format: 'lss-redesign-settings',
            schema: migrations.length + 1,
            migrations,
            limit: 256 * 1024,
            edition: editionHost.replace(/^www\./u, ''),
        };
    }

    /**
     * Every setting a file may carry, with its default, its check and whether this installer can store it.
     * @returns {Array<[string, unknown, (value: any) => boolean, boolean]>}
     */
    function transferableSettings() {
        const isBoolean = value => typeof value === 'boolean';
        return [
            [modeKey, 'layout', value => modes.includes(value), true],
            [widthKey, 'standard', value => widths.includes(value), true],
            [missionStyleKey, true, isBoolean, true],
            [missionLayoutKey, 'standard', value => missionLayouts.includes(value), missionLayoutSetting],
            [simTemplatesKey, [], validSimTemplates, missionLayoutSetting],
            ...[missionCardsKey, gameButtonsKey, missionFactsKey, missionNeedsKey]
                .map(key => /** @type {[string, unknown, (value: any) => boolean, boolean]} */ ([key, true, isBoolean, featureSettings])),
            [languageKey, 'auto', value => value === 'auto' || uiLanguages.includes(value), languageSetting],
            [firstResponderTypesKey, [], value => Array.isArray(value) && value.length <= 1024 &&
                value.every(id => Number.isSafeInteger(id) && id >= 0) && new Set(value).size === value.length,
            firstResponderSettings],
            [firstResponderModeKey, 'alarmNext', value => value === 'alarm' || value === 'alarmNext', firstResponderSettings],
            [firstResponderHotkeyKey, '', value => typeof value === 'string' && /^[a-z0-9]?$/u.test(value), firstResponderSettings],
        ];
    }

    function exportSettings() {
        const rules = settingsFileRules();
        /** @type {Record<string, unknown>} */
        const settings = {};
        for (const [key, fallback, valid, stored] of transferableSettings()) {
            if (!stored) continue;
            // The type list drops broken entries instead of the whole list, like the First Responder code does.
            const value = key === firstResponderTypesKey ? [...firstResponderVehicleTypes()].slice(0, 1024) : getSetting(key, fallback);
            settings[key] = valid(value) ? value : fallback;
        }
        return {
            format: rules.format,
            schema: rules.schema,
            edition: editionHost,
            layoutVersion: releaseVersion,
            exportedAt: new Date().toISOString(),
            settings,
        };
    }

    /**
     * Checks a parsed file and returns either an error name or the values to write.
     * @param {any} file
     */
    function readSettingsFile(file) {
        const rules = settingsFileRules();
        if (file === null || typeof file !== 'object' || file.format !== rules.format ||
            !Number.isSafeInteger(file.schema) || file.schema < 1 ||
            file.settings === null || typeof file.settings !== 'object' || Array.isArray(file.settings)) {
            return { error: 'invalid' };
        }
        if (file.schema > rules.schema) return { error: 'newer' };
        // A police address maps to www., a test or future host may have no www. at all.
        const fileEdition = typeof file.edition === 'string' ? file.edition.replace(/^www\./u, '') : '';
        if (fileEdition !== rules.edition) return { error: 'edition', edition: fileEdition.slice(0, 64) || '?' };
        let settings = { ...file.settings };
        for (const migrate of rules.migrations.slice(file.schema - 1)) settings = migrate(settings);
        /** @type {Array<[string, unknown]>} */
        const values = [];
        let unsupported = 0;
        for (const [key, , valid, stored] of transferableSettings()) {
            if (!Object.hasOwn(settings, key) || !valid(settings[key])) continue;
            if (stored) values.push([key, settings[key]]);
            else unsupported++;
        }
        const skipped = Object.keys(settings).length - values.length - unsupported;
        return values.length ? { values, skipped, unsupported } : { error: 'empty' };
    }

    function createSettingsTransfer() {
        const { edition, limit } = settingsFileRules();
        const group = document.createElement('fieldset');
        group.className = 'lssw-setting-group lssw-settings-transfer';
        const legend = document.createElement('legend');
        const hint = document.createElement('p');
        hint.className = 'lssw-view-hint';
        const controls = document.createElement('div');
        controls.className = 'lssw-width-options lssw-transfer-options';
        const exportButton = document.createElement('button');
        exportButton.type = 'button';
        const importButton = document.createElement('button');
        importButton.type = 'button';
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.hidden = true;
        input.tabIndex = -1;
        controls.append(exportButton, importButton);
        const status = document.createElement('p');
        status.className = 'lssw-view-hint';
        status.setAttribute('role', 'status');
        // One follow-up action: apply a checked file, then reload so every window reads the restored values.
        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'lssw-transfer-next';
        next.hidden = true;
        group.append(legend, hint, controls, input, status, next);

        // The last result as message names with their values, so a language change can say it again.
        /** @type {Array<[string, Record<string, unknown>?]>} */
        let message = [];
        /** @type {Array<[string, unknown]> | null} */
        let pending = null;
        let appliedAt = 0;
        const format = (text, values = {}) => text.replace(/\{(\w+)\}/gu, (match, name) => String(values[name] ?? match));
        function render() {
            status.textContent = message.map(([text, values]) => format(strings.transfer[text], values)).join(' ');
            next.hidden = !pending && !appliedAt;
            next.textContent = pending ? strings.transfer.apply : strings.transfer.reload;
        }
        function report(...parts) {
            message = parts;
            render();
        }
        localize(() => {
            legend.textContent = strings.transfer.title;
            hint.textContent = format(strings.transfer.hint, { edition });
            exportButton.textContent = strings.transfer.export;
            importButton.textContent = strings.transfer.import;
            render();
        });

        // A finished import keeps its reload button until the page reloads.
        exportButton.addEventListener('click', () => {
            const text = `${JSON.stringify(exportSettings(), null, 2)}\n`;
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
            link.download = `lss-redesign-${edition}-${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            pending = null;
            report(['exported', { edition }]);
        });

        let reading = false;
        importButton.addEventListener('click', () => {
            if (!reading) input.click();
        });
        input.addEventListener('change', async () => {
            const [file] = input.files ?? [];
            if (!file || reading) return;
            reading = true;
            pending = null;
            let result;
            try {
                result = file.size > limit ? { error: 'invalid' } : readSettingsFile(JSON.parse(await file.text()));
            } catch {
                result = { error: 'invalid' };
            } finally {
                reading = false;
                input.value = '';
            }
            if (result.error) {
                report([result.error, { edition: result.edition }]);
                return;
            }
            pending = result.values;
            /** @type {Array<[string, Record<string, unknown>]>} */
            const parts = [['ready', { count: result.values.length, edition }]];
            if (result.skipped > 0) parts.push(['skipped', { count: result.skipped }]);
            if (result.unsupported > 0) parts.push(['installer', { count: result.unsupported }]);
            report(...parts);
        });

        next.addEventListener('click', () => {
            if (!pending) {
                // A double click on Apply must not reload the page before the player has read the result.
                if (performance.now() - appliedAt > 800) location.reload();
                return;
            }
            const values = pending;
            pending = null;
            appliedAt = performance.now();
            // The mode goes last and through the mode switch, so the view moves to the dock at once if needed.
            let saved = 0;
            const same = (key, value) => JSON.stringify(getSetting(key, null)) === JSON.stringify(value);
            for (const [key, value] of values) {
                if (key === modeKey) continue;
                setSetting(key, value);
                if (same(key, value)) saved++;
            }
            const nextMode = values.find(([key]) => key === modeKey)?.[1];
            if (nextMode !== undefined) {
                if (nextMode !== mode) setMode(nextMode);
                else setSetting(modeKey, nextMode);
                if (same(modeKey, nextMode)) saved++;
            }
            /** @type {Array<[string, Record<string, unknown>]>} */
            const parts = [['imported', { count: saved }]];
            // An older installer can refuse a value this layout accepts.
            if (saved < values.length) parts.push(['installer', { count: values.length - saved }]);
            report(...parts);
            // Outside the sidebar the view lives in the dock; keep it open so the result stays readable.
            if (!workspace && !settings.view.open) settings.view.open = true;
            next.focus({ preventScroll: true });
        });
        return group;
    }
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
    // Tools of the SimModus mission window (issue #131): the head's mission state, the vehicle suggestion and the
    // reply helpers. Like the window itself they are function declarations with their own texts, because the mission
    // window starts before the later parts run. None of them dispatches: a suggestion only ticks the game's own vehicle
    // checkboxes, and a reply helper only writes into the reply field.
    function simToolTexts() {
        const english = {
            state: { rot: 'Unattended', gelb: 'Needs open', gruen: 'Needs met' },
            number: 'Mission number',
            actions: 'Actions',
            more: 'More game content',
            suggest: 'Suggest',
            suggestTitle: 'Selects free vehicles of the open requirements. Does not dispatch.',
            clear: 'Clear selection',
            picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'vehicle' : 'vehicles'} selected`,
                unknown ? `${unknown} ${unknown === 1 ? 'requirement' : 'requirements'} without a known vehicle type` : ''],
            nothing: 'No open vehicle requirement found.',
            reply: name => `Reply to ${name}`,
            templates: 'Templates',
            save: 'Save as template',
            remove: text => `Delete template “${text}”`,
            empty: 'No templates yet. Type a message and save it as a template.',
        };
        return {
            de: {
                state: { rot: 'Unbearbeitet', gelb: 'Bedarf offen', gruen: 'Bedarf gedeckt' },
                number: 'Einsatznummer',
                actions: 'Maßnahmen',
                more: 'Weitere Inhalte des Spiels',
                suggest: 'Vorschlag',
                suggestTitle: 'Wählt freie Fahrzeuge für den offenen Bedarf aus. Alarmiert nicht.',
                clear: 'Auswahl aufheben',
                picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'Fahrzeug' : 'Fahrzeuge'} ausgewählt`,
                    unknown ? `${unknown} ${unknown === 1 ? 'Anforderung' : 'Anforderungen'} ohne bekannten Fahrzeugtyp` : ''],
                nothing: 'Kein offener Fahrzeugbedarf gefunden.',
                reply: name => `Antwort an ${name}`,
                templates: 'Vorlagen',
                save: 'Als Vorlage speichern',
                remove: text => `Vorlage „${text}“ löschen`,
                empty: 'Noch keine Vorlagen. Schreib eine Nachricht und speichere sie als Vorlage.',
            },
            en: english,
            nl: {
                state: { rot: 'Onverwerkt', gelb: 'Nog niet compleet', gruen: 'Compleet' },
                number: 'Inzetnummer',
                actions: 'Maatregelen',
                more: 'Meer inhoud van het spel',
                suggest: 'Voorstel',
                suggestTitle: 'Selecteert vrije voertuigen voor wat nog nodig is. Alarmeert niet.',
                clear: 'Selectie wissen',
                picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'voertuig' : 'voertuigen'} geselecteerd`,
                    unknown ? `${unknown} ${unknown === 1 ? 'vereiste' : 'vereisten'} zonder bekend voertuigtype` : ''],
                nothing: 'Geen openstaande voertuigbehoefte gevonden.',
                reply: name => `Antwoord aan ${name}`,
                templates: 'Sjablonen',
                save: 'Opslaan als sjabloon',
                remove: text => `Sjabloon „${text}” verwijderen`,
                empty: 'Nog geen sjablonen. Typ een bericht en sla het op als sjabloon.',
            },
        }[language] ?? english;
    }

    /** Valid saved reply templates: up to 20 distinct texts of 1 to 200 characters. */
    function validSimTemplates(value) {
        return Array.isArray(value) && value.length <= 20 && new Set(value).size === value.length
            && value.every(text => typeof text === 'string' && text.trim() === text && text.length > 0 && text.length <= 200);
    }

    function simMissionToolStyles() {
        return `
            body.lssw-sim .lssw-sim-meta {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 10px;
                color: var(--lssw-muted);
            }
            body.lssw-sim .lssw-sim-state {
                padding: 1px 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 999px;
                color: var(--lssw-text);
                font-weight: 600;
            }
            body.lssw-sim .lssw-sim-state[data-state="rot"] { border-color: var(--lssw-off-line); background: var(--lssw-off-surface); color: var(--lssw-off-text); }
            body.lssw-sim .lssw-sim-state[data-state="gelb"] { border-color: var(--lssw-pause-line); background: var(--lssw-pause-surface); color: var(--lssw-pause-text); }
            body.lssw-sim .lssw-sim-state[data-state="gruen"] { border-color: var(--lssw-on-line); background: var(--lssw-on-surface); color: var(--lssw-on-text); }
            body.lssw-sim .lssw-sim-number { font-variant-numeric: tabular-nums; font-weight: 600; color: var(--lssw-text); }
            body.lssw-sim :is(.lssw-sim-state, .lssw-sim-created, .lssw-sim-number):empty { display: none; }
            body.lssw-sim .lssw-sim-tool-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px 8px;
                margin: 0 0 8px;
            }
            body.lssw-sim .lssw-sim-tool-row > [role="status"] { color: var(--lssw-muted); }
            body.lssw-sim .lssw-sim-templates {
                margin: 8px 0;
                padding: 6px 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 6px;
            }
            body.lssw-sim .lssw-sim-templates > h3 {
                margin: 0 0 6px;
                color: var(--lssw-muted);
                font: 600 12px/1.3 system-ui, sans-serif;
            }
            body.lssw-sim .lssw-sim-template-list {
                display: flex;
                flex-wrap: wrap;
                gap: 4px 6px;
                margin: 0 0 6px;
                padding: 0;
                list-style: none;
            }
            body.lssw-sim .lssw-sim-template-list > li { display: inline-flex; }
            body.lssw-sim .lssw-sim-template-list .lssw-button {
                max-width: 32ch;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            body.lssw-sim .lssw-sim-template-list .lssw-button:first-child { border-start-end-radius: 0; border-end-end-radius: 0; }
            body.lssw-sim .lssw-sim-template-list .lssw-button + .lssw-button {
                border-inline-start: 0;
                border-start-start-radius: 0;
                border-end-start-radius: 0;
            }
            body.lssw-sim .lssw-sim-template-empty { margin: 0 0 6px; color: var(--lssw-muted); }
            body.lssw-sim .lssw-sim-reply-to {
                min-block-size: 24px;
                margin-inline-end: 4px;
                padding: 0 6px;
            }
            body.lssw-sim .lssw-sim-more > summary {
                display: flex;
                align-items: center;
                gap: 8px;
                min-height: 30px;
                color: var(--lssw-text);
                font-weight: 600;
            }
        `;
    }

    /** The head's creation time, mission state and number, read from the game's markup. */
    function readSimMissionMeta() {
        const title = document.getElementById('missionH1');
        const created = title?.getAttribute('data-original-title') || title?.getAttribute('title') || '';
        const picture = [...document.querySelectorAll('#mission_general_info img')]
            .find(image => /_(rot|gelb|gruen)\.(?:png|svg|gif)(?:\?.*)?$/u.test(image.getAttribute('src') ?? ''));
        // Graphic sets of their own do not name the state. Then it follows the game's rule: no vehicle yet is red,
        // vehicles with needs still open are yellow, all needs met is green.
        const assigned = [...document.querySelectorAll('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr')]
            .some(row => row.querySelector('td'));
        const missing = document.getElementById('missing_text');
        const open = Boolean(missing && getComputedStyle(missing).display !== 'none' && missing.textContent.trim());
        const state = /_(rot|gelb|gruen)\./u.exec(picture?.getAttribute('src') ?? '')?.[1]
            ?? (document.getElementById('missionH1') ? !assigned ? 'rot' : open ? 'gelb' : 'gruen' : '');
        const number = /^\/missions\/(\d+)/u.exec(location.pathname)?.[1] ?? '';
        return { created: created.trim(), state, stateName: state ? missionStateName(`_${state}.png`, gameTextLanguage()) : '', number };
    }

    /**
     * Ticks the game's checkboxes of free vehicles for the open vehicle requirements, nearest first as the game lists
     * them. Vehicles the player already picked count towards their requirement. Returns what happened.
     * @param {ParentNode} root
     */
    function suggestSimVehicles(root) {
        const source = document.querySelector('#missing_text [data-requirement-type="vehicles"]');
        const entries = source ? parseNativeNeeds(source).filter(Boolean) : [];
        if (!entries.length) return undefined;
        const { typesByLabel, normalize } = missionVehicleTypes();
        // Exact vehicle types that a requirement names one to one, read from the game's vehicle pages. They only
        // propose vehicles; the needs table keeps its own, complete list, as other types may also count there.
        const exact = {
            'www.missionchief.com': [
                [['Patrol car', 'Patrol cars'], [10]],
                [['Police Supervisor / Sheriff', 'Police Supervisors / Sheriffs'], [47]],
            ],
        }[editionHost] ?? [];
        for (const [labels, types] of exact) {
            for (const label of labels) if (!typesByLabel.has(normalize(label))) typesByLabel.set(normalize(label), types);
        }
        const boxes = [...root.querySelectorAll('#mission-form input.vehicle_checkbox[vehicle_type_id]:enabled')]
            .filter(box => box instanceof HTMLInputElement);
        const typeOf = box => Number(box.getAttribute('vehicle_type_id'));
        const counted = new Set();
        let picked = 0;
        let unknown = 0;
        // Requirements with fewer vehicle types first, so a flexible one does not take a vehicle a strict one needs.
        const known = entries.map(entry => ({ ...entry, types: typesByLabel.get(normalize(entry.label)) }));
        unknown = known.filter(entry => !entry.types).length;
        for (const entry of known.filter(entry => entry.types).sort((a, b) => a.types.length - b.types.length)) {
            const fits = box => !counted.has(box) && entry.types.includes(typeOf(box));
            let open = entry.amount;
            for (const box of boxes) {
                if (open <= 0) break;
                if (box.checked && fits(box)) {
                    counted.add(box);
                    open--;
                }
            }
            for (const box of boxes) {
                if (open <= 0) break;
                if (box.checked || !fits(box)) continue;
                counted.add(box);
                // The game's own checkbox handler updates its counters and dispatch buttons.
                box.click();
                if (box.checked) {
                    picked++;
                    open--;
                }
            }
        }
        return { picked, unknown };
    }

    /**
     * Adds the suggestion row to the Vehicles tab and returns its teardown.
     * @param {HTMLElement} panel
     */
    function mountSimSuggestion(panel) {
        const texts = simToolTexts();
        const row = document.createElement('div');
        row.className = 'lssw-sim-tool-row lssw-sim-vehicle-tools';
        const suggest = createButton(texts.suggest, 'lssw-sim-suggest');
        suggest.title = texts.suggestTitle;
        const clear = createButton(texts.clear, 'lssw-sim-clear');
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        suggest.addEventListener('click', event => {
            // Only the player's own press selects vehicles.
            if (!event.isTrusted) return;
            const result = suggestSimVehicles(panel);
            status.textContent = result ? texts.picked(result.picked, result.unknown).filter(Boolean).join(' · ') : texts.nothing;
        });
        clear.addEventListener('click', event => {
            if (!event.isTrusted) return;
            for (const box of panel.querySelectorAll('#mission-form input.vehicle_checkbox:checked:enabled')) {
                if (box instanceof HTMLInputElement) box.click();
            }
            status.textContent = '';
        });
        row.append(suggest, clear, status);
        panel.prepend(row);
        return () => row.remove();
    }

    /**
     * Adds "@" reply buttons to the game's replies and saved templates to the reply form. Returns the teardown.
     * @param {HTMLElement} panel
     * @param {boolean} storable whether the installer can keep templates
     */
    function mountSimReplyTools(panel, storable) {
        const texts = simToolTexts();
        const field = /** @type {HTMLInputElement | null} */ (document.getElementById('mission_reply_content'));
        if (!field) return () => {};
        const insert = text => {
            const value = field.value.trim();
            field.value = value ? `${value} ${text}` : text;
            field.focus();
            field.setSelectionRange(field.value.length, field.value.length);
            field.dispatchEvent(new Event('input', { bubbles: true }));
        };

        // "@" before each author: starts the reply with the author's name.
        const replies = document.getElementById('mission_replies');
        const addReplyButtons = () => {
            for (const author of replies?.querySelectorAll(':scope > li a[href*="/profile/"]') ?? []) {
                if (author.previousElementSibling?.classList.contains('lssw-sim-reply-to')) continue;
                const name = author.textContent.trim().replace(/:$/u, '');
                if (!name) continue;
                const button = createButton('@', 'lssw-sim-reply-to');
                button.setAttribute('aria-label', texts.reply(name));
                button.title = texts.reply(name);
                button.addEventListener('click', () => {
                    const mention = `@${name}`;
                    if (!field.value.includes(mention)) {
                        field.value = field.value.trim() ? `${mention} ${field.value.trim()}` : `${mention} `;
                    }
                    field.focus();
                    field.setSelectionRange(field.value.length, field.value.length);
                });
                author.before(button);
            }
        };
        addReplyButtons();
        const watcher = replies ? new MutationObserver(addReplyButtons) : undefined;
        watcher?.observe(replies, { childList: true });

        // Templates: one press writes a saved text into the field; sending stays the game's button.
        let box;
        if (storable) {
            box = document.createElement('section');
            box.className = 'lssw-sim-templates';
            const heading = document.createElement('h3');
            heading.textContent = texts.templates;
            const list = document.createElement('ul');
            list.className = 'lssw-sim-template-list';
            const empty = document.createElement('p');
            empty.className = 'lssw-sim-template-empty';
            empty.textContent = texts.empty;
            const save = createButton(texts.save, 'lssw-sim-template-save');
            const read = () => {
                const saved = getSetting(simTemplatesKey, []);
                return validSimTemplates(saved) ? saved : [];
            };
            const render = () => {
                const templates = read();
                list.replaceChildren(...templates.map(text => {
                    const item = document.createElement('li');
                    const use = createButton(text);
                    use.title = text;
                    use.addEventListener('click', () => insert(text));
                    const remove = createButton('×');
                    remove.setAttribute('aria-label', texts.remove(text));
                    remove.title = texts.remove(text);
                    remove.addEventListener('click', () => {
                        setSetting(simTemplatesKey, read().filter(other => other !== text));
                        render();
                        save.focus();
                    });
                    item.append(use, remove);
                    return item;
                }));
                list.hidden = !templates.length;
                empty.hidden = templates.length > 0;
                save.disabled = templates.length >= 20;
            };
            save.addEventListener('click', () => {
                const text = field.value.trim().slice(0, 200);
                const templates = read();
                if (!text || templates.includes(text) || templates.length >= 20) return;
                setSetting(simTemplatesKey, [...templates, text]);
                render();
            });
            render();
            box.append(heading, list, empty, save);
            const form = document.getElementById('new_mission_reply');
            if (form?.parentElement === panel) form.after(box);
            else panel.prepend(box);
            // Another tab may change the templates. A listener cannot be removed, so it stops once the box is gone.
            addValueChangeListener(settingKey(simTemplatesKey), () => { if (box?.isConnected) render(); });
        }
        return () => {
            watcher?.disconnect();
            for (const button of replies?.querySelectorAll('.lssw-sim-reply-to') ?? []) button.remove();
            box?.remove();
        };
    }
}
