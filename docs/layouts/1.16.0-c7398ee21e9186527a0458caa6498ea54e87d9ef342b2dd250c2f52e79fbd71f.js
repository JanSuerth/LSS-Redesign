function lssRedesignStart(installerVersion, updates, platform) {
    'use strict';

    const releaseVersion = '1.16.0';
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
        optionSettings = platform == null,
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

    // Settings areas (issue #132). The player turns each area on or off separately:
    //   redesign: colours, surfaces and effects of the game's own elements,
    //   layout:   changes that move, regroup or collapse elements,
    //   features: added functions, each started by a deliberate player action.
    // Every option belongs to one area and works only while that area is on. To add an option, add an entry to
    // `settingOptions`, its name under `strings.options` in every language, and ask `optionOn(id)` where it applies.
    // A choice between views lists its `choices` (names under `strings.choices`); ask `optionValue(id)` for it.
    // `requires` names options this one builds on, or a choice with the value it needs.
    // Installers with `optionSettings` store every `area.*` and `option.*` key holding a boolean or a short word, so a
    // new option needs no installer release. With older installers the areas follow the stored view mode, and only
    // the options with keys that installer already knows can be changed.
    const viewModes = ['layout', 'appearance', 'off'];
    const settingAreas = ['redesign', 'layout', 'features'];
    const areaKey = area => `area.${area}`;
    const mapLayoutKey = 'option.mapLayout';
    const firstResponderKey = 'option.firstResponder';
    const cardSectionsKey = 'option.missionCardSections';
    const legacyMode = () => {
        const saved = getSetting(modeKey, 'layout');
        return viewModes.includes(saved) ? saved : 'layout';
    };
    /**
     * @typedef {object} SettingOption
     * @property {string} id the option's name in `strings.options` and for `optionOn`
     * @property {string} area
     * @property {string} key storage key
     * @property {boolean} stored whether this installer can store the key
     * @property {(string | {id: string, value: string | string[]})[]} [requires] options or choices this one builds on;
     * a choice may list several values that each meet the need
     * @property {string[]} [choices] the values of a choice, the first one being the default
     * @property {() => (boolean | string)} [fallback] the value while nothing is stored: `true` for a switch, the first
     * choice for a choice, unless this says otherwise
     * @property {boolean} [available] false when this installer cannot run the option at all
     * @property {boolean} [hidden] true when the settings show another option in its place
     */
    const standardWindow = { id: 'missionWindow', value: 'standard' };
    const simWindow = { id: 'missionWindow', value: 'sim' };
    // The mission window layouts (issue #143): the game's own arrangement, LSS-Redesign's ("Custom": collapsible
    // sections, panes, key details in the header) and the SimModus window. The installer's own key knows only standard
    // and sim, so the choice lives in an option key, and installers without option keys keep the two older windows.
    const layoutChoice = optionSettings && missionLayoutSetting;
    const missionWindows = layoutChoice ? ['standard', 'custom', 'sim'] : missionLayouts;
    // Additions that belong to the Custom layout. Without the layout choice the restyle switch still brings that layout.
    const customWindow = layoutChoice ? [{ id: 'missionWindow', value: 'custom' }] : ['missionStyle', standardWindow];
    // The mission window designs ("skins"): the game's own look, LSS-Redesign's ("Custom") and the SimDispatcher look.
    // Each one is a set of skin tokens in 21-mission-designs.js, which also says how to add one.
    const missionDesigns = ['standard', 'custom', 'sim'];
    // The mission list (issue #146) takes its own layout and design: the game's own, LSS-Redesign's ("Custom") and,
    // for the design, the SimDispatcher look. Until chosen both keep what the redesign showed before: Custom.
    const missionLists = optionSettings ? ['standard', 'custom', 'sim'] : ['standard', 'custom'];
    const simList = { id: 'missionList', value: 'sim' };
    const missionListDesigns = ['standard', 'custom', 'sim'];
    const customList = { id: 'missionList', value: 'custom' };
    /** @type {SettingOption[]} */
    const settingOptions = [
        { id: 'missionListDesign', area: 'redesign', key: 'option.missionListDesign', stored: optionSettings,
            choices: missionListDesigns, fallback: () => 'custom' },
        // The card look belongs to the Custom design of the list. Older installers keep it as their own switch.
        { id: 'missionCards', area: 'redesign', key: missionCardsKey, stored: featureSettings,
            requires: optionSettings ? [{ id: 'missionListDesign', value: 'custom' }] : undefined },
        { id: 'gameButtons', area: 'redesign', key: gameButtonsKey, stored: featureSettings },
        // The older restyle switch. With option keys the settings show the layout and design choices instead and keep
        // this key in step with the Custom layout, since the installer's mission start reads it.
        { id: 'missionStyle', area: 'redesign', key: missionStyleKey, stored: true, hidden: layoutChoice },
        { id: 'mapLayout', area: 'layout', key: mapLayoutKey, stored: optionSettings, fallback: () => legacyMode() === 'layout' },
        { id: 'missionList', area: 'layout', key: 'option.missionList', stored: optionSettings, choices: missionLists,
            fallback: () => 'custom' },
        // Collapsible needs and patients in the mission list. Until chosen it follows the restyled cards it came with.
        { id: 'missionCardSections', area: 'layout', key: cardSectionsKey, stored: optionSettings,
            fallback: () => optionChecked('missionCards'), requires: optionSettings ? [customList] : undefined },
        // The SimModus list: missions grouped by state, and how many lines a mission takes.
        { id: 'missionListGroups', area: 'layout', key: 'option.missionListGroups', stored: optionSettings, available: optionSettings,
            requires: [simList] },
        { id: 'missionListDensity', area: 'layout', key: 'option.missionListDensity', stored: optionSettings, available: optionSettings,
            choices: ['comfortable', 'compact'], requires: [simList] },
        // The SimModus window (issue #131) replaces the game's mission window with its own arrangement.
        // Until chosen it keeps what the player saw: the SimModus window, or the restyled window while the restyle is on.
        { id: 'missionWindow', area: 'layout', key: layoutChoice ? 'option.missionWindow' : missionLayoutKey,
            stored: missionLayoutSetting, available: missionLayoutSetting, choices: missionWindows,
            fallback: () => (getSetting(missionLayoutKey, 'standard') === 'sim' ? 'sim'
                : optionChecked('missionStyle') ? 'custom' : 'standard') },
        // The look of either mission window (redesign), apart from its arrangement (layout). Until chosen it keeps what
        // each window showed before: SimDispatcher for the SimModus window, the restyle switch for the standard one.
        { id: 'missionDesign', area: 'redesign', key: 'option.missionDesign', stored: optionSettings, choices: missionDesigns,
            fallback: () => (missionWindowValue() === 'sim' ? 'sim' : optionChecked('missionStyle') ? 'custom' : 'standard') },
        { id: 'missionFacts', area: 'layout', key: missionFactsKey, stored: featureSettings, requires: customWindow },
        { id: 'missionNeeds', area: 'layout', key: missionNeedsKey, stored: featureSettings, requires: customWindow },
        // Older installers have no First Responder switch; there it keeps to the restyled mission window as before.
        { id: 'firstResponder', area: 'features', key: firstResponderKey, stored: optionSettings, available: firstResponderSettings,
            requires: optionSettings ? undefined : ['missionStyle'] },
        { id: 'vehicleSuggestion', area: 'features', key: 'option.vehicleSuggestion', stored: optionSettings, available: missionLayoutSetting,
            requires: [simWindow] },
        { id: 'replyTemplates', area: 'features', key: 'option.replyTemplates', stored: optionSettings, available: missionLayoutSetting,
            requires: [simWindow] },
    ];
    const optionById = new Map(settingOptions.map(option => [option.id, option]));
    const savedFlag = (key, fallback) => {
        const saved = getSetting(key, null);
        return typeof saved === 'boolean' ? saved : fallback();
    };
    /** Whether an area is on. Without a stored choice it follows the older view mode. */
    const areaOn = area => (optionSettings ? savedFlag(areaKey(area), () => legacyMode() !== 'off') : legacyMode() !== 'off');
    /** The option's own switch, regardless of its area. */
    const optionChecked = id => {
        const option = optionById.get(id);
        const fallback = option.fallback ?? (() => true);
        return option.stored ? savedFlag(option.key, fallback) : fallback();
    };
    /** The chosen value of a choice, regardless of its area. */
    const optionChoice = id => {
        const { key, stored, choices, fallback } = optionById.get(id);
        const saved = stored ? getSetting(key, null) : null;
        if (choices.includes(saved)) return saved;
        const assumed = fallback?.();
        return typeof assumed === 'string' && choices.includes(assumed) ? assumed : choices[0];
    };
    /** The value of a choice in effect: its default while unavailable or while its area is off. */
    const optionValue = id => {
        const option = optionById.get(id);
        return option.available !== false && areaOn(option.area) ? optionChoice(id) : option.choices[0];
    };
    /** Whether a requirement is met: an option in effect, or a choice set to the value. */
    const requirementMet = requirement => (typeof requirement === 'string' ? optionOn(requirement)
        : [requirement.value].flat().includes(optionValue(requirement.id)));
    /** Whether an option takes effect: available, its area on, its switch on and what it builds on in effect. */
    const optionOn = id => {
        const option = optionById.get(id);
        return Boolean(option) && option.available !== false && areaOn(option.area) && optionChecked(id) &&
            (option.requires ?? []).every(requirementMet);
    };
    /** The mission window layout in effect. Without the layout choice the restyle switch brings the Custom layout. */
    const missionWindowValue = () => {
        const value = optionValue('missionWindow');
        return layoutChoice || value === 'sim' ? value : optionOn('missionStyle') ? 'custom' : 'standard';
    };
    /**
     * Stores the mission window layout, with the older keys the installer's mission start reads: the SimModus window,
     * and the restyle switch for the Custom layout. Leaving the SimModus window keeps the switch for the way back.
     * @param {string} value
     */
    function storeMissionWindow(value) {
        if (layoutChoice) setSetting('option.missionWindow', value);
        setSetting(missionLayoutKey, value === 'sim' ? 'sim' : 'standard');
        if (value !== 'sim') setSetting(missionStyleKey, value === 'custom');
    }
    /** The stored keys whose change can switch an option, for change listeners. */
    const optionWatchKeys = id => {
        const option = optionById.get(id);
        const keys = [modeKey];
        if (optionSettings) keys.push(areaKey(option.area));
        if (option.stored) keys.push(option.key);
        for (const requirement of option.requires ?? []) {
            keys.push(...optionWatchKeys(typeof requirement === 'string' ? requirement : requirement.id));
        }
        return [...new Set(keys)];
    };
    /**
     * Stores the three areas and the map layout together, with the matching view mode for older readers such as the
     * installer's mission start, so nothing falls back to a mode that no longer fits.
     * @param {{redesign: boolean, layout: boolean, features: boolean, mapLayout: boolean}} view
     */
    function storeView(view) {
        if (optionSettings) {
            for (const area of settingAreas) setSetting(areaKey(area), view[area]);
            setSetting(mapLayoutKey, view.mapLayout);
        }
        setSetting(modeKey, view.redesign || view.layout ? (view.layout && view.mapLayout ? 'layout' : 'appearance') : 'off');
    }
    const currentView = () => ({
        redesign: areaOn('redesign'), layout: areaOn('layout'), features: areaOn('features'), mapLayout: optionChecked('mapLayout'),
    });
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

    // Shared palette: only the game decides the effective theme, including Automatic. `lssw-ui` carries only the
    // tokens, for our own elements (the sidebar, First Responder) while the game's elements keep their look.
    const themeStyles = `
        body.lssw-ui, body.lssw-tone, body.lssw-mission, body.lssw-sim, body.lssw-window, .lssw-settings-dock, .lssw-changelog {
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
        body.lssw-ui${nativeDark}, body.lssw-tone${nativeDark}, body.lssw-mission${nativeDark}, body.lssw-sim${nativeDark}, body.lssw-window${nativeDark},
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
            gameLinks: 'Spielinfos & Links', display: 'Darstellung',
            areas: {
                redesign: { name: 'Redesign', toggle: 'Redesign verwenden', about: 'Farben, Flächen und Effekte der Spielelemente.' },
                layout: { name: 'Layout', toggle: 'Layout verwenden', about: 'Ordnet Elemente neu an, gruppiert oder klappt sie ein.' },
                features: { name: 'Features', toggle: 'Features verwenden', about: 'Zusätzliche Funktionen, die du selbst auslöst.' },
            },
            options: {
                missionCards: 'Einsatzkarten gestalten', gameButtons: 'Spielbuttons gestalten', missionStyle: 'Einsatzfenster gestalten',
                mapLayout: 'Kartenlayout mit Seitenleiste', missionCardSections: 'Bedarf und Patienten in der Einsatzliste einklappbar',
                missionFacts: 'Eckdaten in den Einsatzkopf',
                missionNeeds: 'Fahrzeugbedarf einklappbar', firstResponder: 'First Responder',
                missionWindow: 'Einsatzfenster-Layout', missionDesign: 'Einsatzfenster-Design', missionList: 'Einsatzliste-Layout', missionListGroups: 'Einsatzliste nach Status gruppieren', missionListDensity: 'Zeilen der Einsatzliste', missionListDesign: 'Einsatzliste-Design', vehicleSuggestion: 'Fahrzeugvorschlag', replyTemplates: 'Rückmeldevorlagen',
            },
            choices: {
                missionWindow: { standard: 'Standard', custom: 'Custom', sim: 'SimModus' },
                missionDesign: { standard: 'Standard', custom: 'Custom', sim: 'SimModus' },
                missionList: { standard: 'Standard', custom: 'Custom', sim: 'SimModus' },
                missionListDensity: { comfortable: 'Zwei Zeilen', compact: 'Kompakt' },
                missionListDesign: { standard: 'Standard', custom: 'Custom', sim: 'SimModus' },
            },
            optionRequires: 'Braucht „{name}“ unter {area}.',
            listGroups: ['Disponierung erforderlich', 'Unterwegs, Bedarf offen', 'Bedarf erfüllt'],
            listTotals: [['Einsatz', 'Einsätze'], ['Patient', 'Patienten']],
            featureSettingsUpdate: 'Für einzelne Schalter ist ein Installer-Update nötig.',
            areaSettingsUpdate: 'Um Redesign, Layout und Features einzeln zu schalten, aktualisiere den Installer.',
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
            gameLinks: 'Game info & links', display: 'Display mode',
            areas: {
                redesign: { name: 'Redesign', toggle: 'Use the redesign', about: 'Colours, surfaces and effects of the game’s elements.' },
                layout: { name: 'Layout', toggle: 'Use the layout', about: 'Moves, groups or collapses elements.' },
                features: { name: 'Features', toggle: 'Use the features', about: 'Extra functions that you start yourself.' },
            },
            options: {
                missionCards: 'Restyle mission cards', gameButtons: 'Restyle game buttons', missionStyle: 'Restyle mission windows',
                mapLayout: 'Map layout with sidebar', missionCardSections: 'Collapsible needs and patients in the mission list',
                missionFacts: 'Show key details in the header',
                missionNeeds: 'Collapsible vehicle requirements', firstResponder: 'First Responder',
                missionWindow: 'Mission window layout', missionDesign: 'Mission window design', missionList: 'Mission list layout', missionListGroups: 'Group the mission list by state', missionListDensity: 'Mission list rows', missionListDesign: 'Mission list design', vehicleSuggestion: 'Vehicle suggestion', replyTemplates: 'Reply templates',
            },
            choices: {
                missionWindow: { standard: 'Standard', custom: 'Custom', sim: 'Sim mode' },
                missionDesign: { standard: 'Standard', custom: 'Custom', sim: 'Sim mode' },
                missionList: { standard: 'Standard', custom: 'Custom', sim: 'Sim mode' },
                missionListDensity: { comfortable: 'Two lines', compact: 'Compact' },
                missionListDesign: { standard: 'Standard', custom: 'Custom', sim: 'Sim mode' },
            },
            optionRequires: 'Needs “{name}” under {area}.',
            listGroups: ['Dispatch needed', 'En route, needs open', 'Needs met'],
            listTotals: [['mission', 'missions'], ['patient', 'patients']],
            featureSettingsUpdate: 'Update the installer to use individual switches.',
            areaSettingsUpdate: 'Update the installer to switch Redesign, Layout and Features separately.',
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
            gameLinks: 'Spelinfo & links', display: 'Weergavemodus',
            areas: {
                redesign: { name: 'Redesign', toggle: 'Redesign gebruiken', about: 'Kleuren, vlakken en effecten van de spelelementen.' },
                layout: { name: 'Lay-out', toggle: 'Lay-out gebruiken', about: 'Verplaatst, groepeert of klapt elementen in.' },
                features: { name: 'Functies', toggle: 'Functies gebruiken', about: 'Extra functies die je zelf start.' },
            },
            options: {
                missionCards: 'Inzetkaarten opmaken', gameButtons: 'Spelknoppen opmaken', missionStyle: 'Inzetvensters opmaken',
                mapLayout: 'Kaartindeling met zijbalk', missionCardSections: 'Inklapbare behoeften en patiënten in de inzetlijst',
                missionFacts: 'Kerngegevens in de inzetkop',
                missionNeeds: 'Inklapbare voertuigvereisten', firstResponder: 'First Responder',
                missionWindow: 'Indeling inzetvenster', missionDesign: 'Ontwerp inzetvenster', missionList: 'Indeling inzetlijst', missionListGroups: 'Inzetlijst groeperen op status', missionListDensity: 'Regels van de inzetlijst', missionListDesign: 'Ontwerp inzetlijst', vehicleSuggestion: 'Voertuigvoorstel', replyTemplates: 'Terugmeldingssjablonen',
            },
            choices: {
                missionWindow: { standard: 'Standaard', custom: 'Custom', sim: 'SimModus' },
                missionDesign: { standard: 'Standaard', custom: 'Custom', sim: 'SimModus' },
                missionList: { standard: 'Standaard', custom: 'Custom', sim: 'SimModus' },
                missionListDensity: { comfortable: 'Twee regels', compact: 'Compact' },
                missionListDesign: { standard: 'Standaard', custom: 'Custom', sim: 'SimModus' },
            },
            optionRequires: 'Vereist ‘{name}’ onder {area}.',
            listGroups: ['Alarmering nodig', 'Onderweg, behoefte open', 'Behoefte gedekt'],
            listTotals: [['inzet', 'inzetten'], ['patiënt', 'patiënten']],
            featureSettingsUpdate: 'Werk de installer bij voor afzonderlijke schakelaars.',
            areaSettingsUpdate: 'Werk de installer bij om Redesign, Lay-out en Functies apart te schakelen.',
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
                'Das SimModus-Einsatzfenster zeigt Einsatztyp und Erweiterung, durchschnittliche Credits (bei einer Credits-Aktion mit Faktor), mögliche Patienten, eventuell benötigte Fahrzeuge, Ausbreitungen und Folgeeinsätze. Die Daten laden nach dem Fenster und bleiben einen Tag gespeichert.',
                'SimModus-Einsatzfenster: Vorheriger und Nächster zeigen wie im Spiel, wie viele Einsätze davor und danach kommen.',
            ],
            en: [
                'The SimModus mission window shows the mission type and expansion, average credits (with the factor of a credits event), possible patients, possibly needed vehicles, expansions and follow-up missions. The data loads after the window and is kept for a day.',
                'Sim mode mission window: Previous and Next show how many missions come before and after, as in the game.',
            ],
            nl: [
                'Het SimModus-inzetvenster toont inzettype en uitbreiding, gemiddeld aantal credits (bij een creditsactie met factor), mogelijke patiënten, mogelijk benodigde voertuigen, uitbreidingen en vervolginzetten. De gegevens laden na het venster en blijven een dag bewaard.',
                'Sim-modus inzetvenster: Vorige en Volgende tonen zoals in het spel hoeveel inzetten ervoor en erna komen.',
            ],
        },
        {
            version: '1.15.1',
            de: [
                'SimModus: Vorschlag, Alarmieren und die übrigen Buttons im Tab Fahrzeuge stehen jetzt auch in breiten Fenstern fest am rechten Rand und wandern nicht mehr mit der Länge der Fehlt-Liste.',
            ],
            en: [
                'Sim mode: Suggest, Dispatch and the other buttons in the Vehicles tab now stay at the right edge in wide windows too and no longer move with the length of the missing list.',
            ],
            nl: [
                'SimModus: Voorstel, Alarmeren en de andere knoppen in het tabblad Voertuigen staan nu ook in brede vensters vast aan de rechterrand en verschuiven niet meer met de lengte van de lijst met wat ontbreekt.',
            ],
        },
        {
            version: '1.15.0',
            de: [
                'SimModus-Einsatzliste: Einsatzarten als Tabs mit Anzahl, darunter Suche, Sortierung und Geschwindigkeit, dann die Status-Filter. Eine Fußzeile zählt Einsätze und Patienten.',
            ],
            en: [
                'SimModus mission list: mission types as tabs with their count, then search, sorting and speed, then the state filters. A footer counts missions and patients.',
            ],
            nl: [
                'SimModus-inzetlijst: inzetsoorten als tabbladen met aantal, daaronder zoeken, sorteren en snelheid, dan de statusfilters. Een voettekst telt inzetten en patiënten.',
            ],
        },
        {
            version: '1.14.0',
            de: [
                'Neu: Für die Einsatzliste wählst du Layout und Design getrennt, darunter ein SimModus-Design im Stil des SimModus-Einsatzfensters.',
                'Neu: SimModus-Layout für die Einsatzliste – jeder Einsatz eine Zeile, nach Status gruppiert, wahlweise kompakt.',
            ],
            en: [
                'New: choose the mission list\'s layout and design separately, including a Sim mode design that matches the Sim mode mission window.',
                'New: Sim mode layout for the mission list – one row per mission, grouped by state, optionally compact.',
            ],
            nl: [
                'Nieuw: kies indeling en ontwerp van de inzetlijst apart, met een SimModus-ontwerp in de stijl van het SimModus-inzetvenster.',
                'Nieuw: SimModus-indeling voor de inzetlijst – één regel per inzet, gegroepeerd op status, optioneel compact.',
            ],
        },
        {
            version: '1.13.0',
            de: [
                'Neu im SimModus: Nach „Alarmieren und weiter“ zeigt ein Streifen unter der oberen Leiste kurz die Meldung des Spiels, zum Beispiel welches Fahrzeug informiert wurde. Erfolg verschwindet nach fünf Sekunden, ein Fehler bleibt, bis du ihn schließt.',
                'Neu: Unter Layout wählst du das Einsatzfenster-Layout: Standard (Anordnung des Spiels), Custom (LSS-Redesign mit einklappbaren Bereichen und Eckdaten) oder SimModus. Jedes Layout lässt sich mit jedem Design kombinieren.',
                'Neu: Unter Redesign wählst du das Einsatzfenster-Design getrennt von der Ansicht unter Layout: Standard (wie im Spiel), Custom (LSS-Redesign) oder SimModus. Jedes Fenster kann jedes Design tragen. Die Auswahl ersetzt den Schalter „Einsatzfenster gestalten“.',
                'SimModus: Die AAO-Leiste zeigt eine Zeile mit „N weitere“ und hält ihren Platz, bis das Spiel die passenden AAO berechnet hat. Die Fahrzeugliste darunter springt beim Öffnen nicht mehr.',
                'SimModus: Vorschlag, Alarmieren und die übrigen Buttons im Tab Fahrzeuge bleiben rechtsbündig an ihrem Platz, egal wie viel noch fehlt. Eine lange Fehlt-Liste wird gekürzt. In sehr schmalen Fenstern stehen die Buttons in einer eigenen Zeile am rechten Rand.',
                'SimModus: Fehlt nach dem Vorschlag noch etwas und lädst du mit „Mehr laden“ weitere Fahrzeuge, ergänzt ein erneuter Druck auf „Vorschlag“ die nun passenden Fahrzeuge. Ist nichts mehr zu ergänzen, nimmt er den Vorschlag wie bisher zurück.',
            ],
            en: [
                'New in sim mode: after “Dispatch and next”, a strip under the top bar briefly shows the game\'s message, for example which vehicle was informed. A confirmation leaves after five seconds; an error stays until you close it.',
                'New: under Layout you choose the mission window layout: Standard (the game\'s arrangement), Custom (LSS-Redesign with collapsible sections and key details) or Sim mode. Every layout works with every design.',
                'New: under Redesign you choose the mission window design apart from the view under Layout: Standard (as in the game), Custom (LSS-Redesign) or Sim mode. Each window can wear each design. The choice replaces the “Restyle mission windows” switch.',
                'SimModus: the ARR bar shows one row with “N more” and keeps its place until the game has worked out the matching rules. The vehicle list below no longer jumps when the window opens.',
                'Sim mode: Suggest, Dispatch and the other buttons in the Vehicles tab stay right-aligned in their place, however much is missing. A long missing list is shortened. In very narrow windows the buttons get a row of their own at the right edge.',
                'Sim mode: if something is still missing after the suggestion and you load more vehicles, pressing “Suggest” again adds the vehicles that now fit. With nothing left to add, it takes the suggestion back as before.',
            ],
            nl: [
                'Nieuw in de simmodus: na „Alarmeren en volgende” toont een strook onder de bovenste balk kort de melding van het spel, bijvoorbeeld welk voertuig is geïnformeerd. Een bevestiging verdwijnt na vijf seconden, een fout blijft staan tot je hem sluit.',
                'Nieuw: onder Layout kies je de indeling van het inzetvenster: Standaard (indeling van het spel), Custom (LSS-Redesign met inklapbare delen en kerngegevens) of SimModus. Elke indeling werkt met elk ontwerp.',
                'Nieuw: onder Redesign kies je het ontwerp van het inzetvenster los van de weergave onder Layout: Standaard (zoals in het spel), Custom (LSS-Redesign) of SimModus. Elk venster kan elk ontwerp dragen. De keuze vervangt de schakelaar ‘Inzetvensters opmaken’.',
                'SimModus: de balk met uitrukvoorstellen toont één rij met „N meer” en houdt zijn plaats vast tot het spel de passende voorstellen heeft berekend. De voertuiglijst eronder verspringt niet meer bij het openen.',
                'SimModus: Voorstel, Alarmeren en de andere knoppen in het tabblad Voertuigen blijven rechts uitgelijnd op hun plek, hoeveel er ook ontbreekt. Een lange lijst met ontbrekende voertuigen wordt ingekort. In zeer smalle vensters krijgen de knoppen een eigen regel aan de rechterrand.',
                'SimModus: ontbreekt er na het voorstel nog iets en laad je met „Meer laden” extra voertuigen, dan vult een nieuwe druk op „Voorstel” aan met de voertuigen die nu passen. Valt er niets meer aan te vullen, dan neemt hij het voorstel zoals voorheen terug.',
            ],
        },
        {
            version: '1.12.0',
            de: [
                'Neu: Die Einstellungen trennen drei Bereiche, die du einzeln schaltest: Redesign (Farben und Effekte), Layout (Anordnung, z. B. das Kartenlayout, die SimModus-Ansicht und der einklappbare Bedarf in der Einsatzliste) und Features (z. B. First Responder sowie Fahrzeugvorschlag und Rückmeldevorlagen im SimModus). First Responder funktioniert jetzt auch ohne gestaltetes Einsatzfenster.',
            ],
            en: [
                'New: the settings separate three areas that you turn on separately: Redesign (colours and effects), Layout (arrangement, such as the map layout, the Sim mode view and the collapsible needs in the mission list) and Features (such as First Responder, and the vehicle suggestion and reply templates in Sim mode). First Responder now also works without the restyled mission window.',
            ],
            nl: [
                'Nieuw: de instellingen scheiden drie onderdelen die je apart schakelt: Redesign (kleuren en effecten), Lay-out (indeling, zoals de kaartindeling, de SimModus-weergave en de inklapbare behoeften in de inzetlijst) en Functies (zoals First Responder en het voertuigvoorstel en de terugmeldingssjablonen in SimModus). First Responder werkt nu ook zonder opgemaakt inzetvenster.',
            ],
        },
        {
            version: '1.11.0',
            de: [
                'Neu: das SimModus-Einsatzfenster. Du wählst es in der Ansicht unter „Einsatzfenster-Ansicht“. Links stehen die Einsatzdaten mit Bedarf, Anfahrt mit oder ohne Sondersignal, Patienten und Lage vor Ort. Oben siehst du Fortschritt, Restzeit, Eingangszeit, Status und Einsatznummer. Die Tabs heißen Im Einsatz, Fahrzeuge (mit AAO, Vorschlag und First Responder), Patienten, Maßnahmen und Dokumentation. „Vorschlag“ merkt freie Fahrzeuge für den offenen Bedarf vor, alarmiert aber nicht. In der Dokumentation antwortest du mit „@“ und nutzt Vorlagen mit Variablen wie {einsatz} oder {fehlt}. Ein Sprechwunsch lässt den Tab Im Einsatz blinken. Jeder Klick löst genau eine Aktion des Spiels aus. Über „Standardfenster“ geht es zurück.',
            ],
            en: [
                'New: the Sim mode mission window. Choose it in the view menu under “Mission window view”. The mission data is on the left with requirements, response with or without siren, patients and the situation on scene. Progress, remaining time, creation time, state and mission number are at the top. The tabs are Assigned, Vehicles (with dispatch rules, Suggest and First Responder), Patients, Actions and Log. “Suggest” selects free vehicles for the open requirements but does not dispatch. In the log you reply with “@” and use templates with variables such as {mission} or {missing}. A request to speak makes the Assigned tab blink. Each click triggers exactly one action of the game. “Standard window” switches back.',
            ],
            nl: [
                'Nieuw: het SimModus-inzetvenster. Je kiest het in de weergave onder „Weergave inzetvenster”. Links staan de inzetgegevens met benodigdheden, aanrijden met of zonder prio, patiënten en de situatie ter plaatse. Bovenaan zie je voortgang, resterende tijd, begintijd, status en inzetnummer. De tabbladen heten Ingezet, Voertuigen (met uitrukvoorstellen, Voorstel en First Responder), Patiënten, Maatregelen en Documentatie. „Voorstel” selecteert vrije voertuigen voor wat nog ontbreekt, maar alarmeert niet. In de documentatie antwoord je met „@” en gebruik je sjablonen met variabelen zoals {inzet} of {ontbreekt}. Een spraakaanvraag laat het tabblad Ingezet knipperen. Elke klik voert precies één actie van het spel uit. Met „Standaardvenster” ga je terug.',
            ],
        },
        {
            version: '1.10.1',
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

    // The mission list's layout and design are chosen apart (issue #146): the Custom layout arranges its head (types and
    // filters in one framed grid, the search row, the alliance actions menu), the Custom design gives it LSS-Redesign's
    // look. Either one works with the game's own version of the other.
    const listLayout = 'body.lssw-list-custom';
    const listLook = 'body.lssw-list-look';
    addStyle(`
        ${buttonStyles}
        ${uiStyles}
        ${missionListSimStyles()}
        ${missionListLayoutStyles()}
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
        ${listLayout} #missions-panel-head {
            --lssw-head-size: 32px;
            --lssw-head-gap: 5px;
        }
        ${listLook} #missions-panel-head {
            padding: 6px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 8px;
            background: var(--lssw-surface);
            color: var(--lssw-text);
        }
        ${listLayout} #missions-panel-main {
            display: grid;
            grid-template-columns: auto repeat(5, minmax(0, 1fr)) 22px;
            gap: var(--lssw-head-gap);
            align-items: stretch;
        }
        ${listLayout} #missions-panel-main > .dropdown { grid-column: auto; display: flex; }
        /* The game's speed control is a label; give it the size, type and contrast of the buttons beside it. */
        ${listLook} #missions-panel-main .label-speedbutton:not([style*="none"]) {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            box-sizing: border-box;
            min-width: var(--lssw-head-size, 24px);
            min-height: var(--lssw-head-size, 24px);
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
        ${listLook} #missions-panel-main .label-speedbutton.label-warning {
            border-color: var(--lssw-pause-line);
            background: var(--lssw-pause-surface);
            color: var(--lssw-pause-text);
        }
        ${listLook} #missions-panel-main .label-speedbutton.label-danger {
            border-color: var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
        }
        ${listLook} #missions-panel-main .label-speedbutton:is(:hover, :focus-visible, [aria-expanded="true"]) { border-color: currentColor; }
        ${listLook} #missions-panel-main .label-speedbutton > .glyphicon { top: 0; font-size: 10px; }
        /* Square symbol: pause, slower than 1x (outlined), 1x, faster than 1x. The text stays for assistive technology. */
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed]:not([style*="none"]) {
            width: var(--lssw-head-side, var(--lssw-head-size));
            height: var(--lssw-head-side, var(--lssw-head-size));
            align-self: flex-start;
            gap: 0;
            margin: 0;
            padding: 0;
            font-size: 0;
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed] > .glyphicon { display: none; }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed]::before {
            content: "";
            width: 16px;
            height: 16px;
            background: currentColor;
            mask: center / contain no-repeat var(--lssw-speed-icon);
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="pause"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Crect x='2' y='1.5' width='3' height='9'/%3E%3Crect x='7' y='1.5' width='3' height='9'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="slow"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 1.5v9l8-4.5z' fill='none' stroke='%23fff' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="normal"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M2.5 1.5v9l8-4.5z'/%3E%3C/svg%3E");
        }
        ${listLayout} #missions-panel-main .label-speedbutton[data-lssw-speed="fast"] {
            --lssw-speed-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='%23fff'%3E%3Cpath d='M.5 2v8L6 6zM6 2v8l5.5-4z'/%3E%3C/svg%3E");
        }
        /* With our filter row in place, types and filters form one 2 × 5 grid: speed on the left and the
           alliance actions on the right are squares as tall as both rows. */
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) { display: contents; }
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) > .dropdown { grid-column: 1; grid-row: 1 / span 2; align-self: center; }
        ${listLayout} #missions-panel-main:has(~ .lssw-filter-toggle) > .mission_selection { grid-row: 1; }
        ${listLayout} .lssw-mission-search {
            display: flex;
            align-items: center;
            gap: 5px;
            margin-block: 5px;
        }
        ${listLayout} .lssw-mission-search > #search_input_field_missions { flex: 1 1 auto; min-width: 0; }
        ${listLayout} #missions_outer .lssw-mission-search > .mission-sorting { flex: 0 1 42%; min-width: 0; width: auto; }
        .lssw-mission-menu { position: relative; flex: none; display: flex; }
        .lssw-mission-menu:not(:has(> .alliance_events_buttons:not([hidden]):not([style*="none"]))) { display: none; }
        ${listLayout} .lssw-mission-menu-toggle {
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
        ${listLayout} .lssw-mission-menu-toggle:hover,
        ${listLayout} .lssw-mission-menu-toggle[aria-expanded="true"] { background: var(--lssw-soft); }
        ${listLayout} .lssw-mission-menu-toggle:focus-visible { outline: 2px solid var(--lssw-focus); outline-offset: 1px; }
        ${listLayout} .lssw-mission-menu:not([data-open]) > .alliance_events_buttons { display: none !important; }
        ${listLayout} .lssw-mission-menu > .alliance_events_buttons:not([hidden]) {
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
        ${listLayout} .lssw-mission-menu > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 6px;
            text-align: start;
            white-space: normal;
        }
        /* The filter buttons and their collapse toggle share the row below the mission types. */
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) {
            /* Speed and alliance actions are squares centred beside both rows, a little smaller than the rows. */
            --lssw-head-side: 48px;
            display: grid;
            grid-template-columns: var(--lssw-head-side) repeat(var(--lssw-head-types, 5), minmax(0, 1fr)) auto;
            column-gap: var(--lssw-head-gap);
            align-items: start;
        }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > * { grid-column: 1 / -1; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > #mission-filters-block { grid-column: 2 / -2; grid-row: 2; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) > .lssw-mission-menu { grid-column: -2; grid-row: 1 / span 2; align-self: center; }
        /* The filters stay visible in this grid; the game's collapse toggle and its stored choice are left alone. */
        ${listLayout} #missions_outer #missions-panel-head > .lssw-filter-toggle { display: none; }
        ${listLayout} #missions-panel-head:has(> .lssw-filter-toggle) .mission-filters { display: flex !important; }
        .lssw-filter-toggle > :is(span:not([class]), .lssw-summary-badge) { display: none; }
        ${listLayout} #missions-panel-head > .alliance_events_buttons:not([hidden]) {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-block: 5px;
        }
        ${listLayout} #missions-panel-head > .alliance_events_buttons > .btn {
            margin: 0;
            border-radius: 7px;
            white-space: normal;
            overflow-wrap: anywhere;
        }
        ${listLayout} #missions-panel-head .mission-filters-top { margin-top: var(--lssw-head-gap); }
        ${listLayout} #missions-panel-head .mission-filters {
            display: flex;
            flex-flow: row wrap;
            align-items: center;
            gap: 4px;
            min-width: 0;
        }
        ${listLayout} #missions-panel-head .mission-filters-row {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            flex: 1 1 210px;
            gap: var(--lssw-head-gap);
            margin: 0;
        }
        ${listLayout} #missions-panel-head :is(.mission-state-filters, .mission-participation-filters) {
            display: grid;
            grid-column: span 3;
            grid-template-columns: subgrid;
            gap: var(--lssw-head-gap);
            min-width: 0;
            margin: 0;
        }
        ${listLayout} #missions-panel-head .mission-participation-filters {
            grid-column: span 2;
        }
        ${listLayout} #missions_outer #missions-panel-head :is(.mission_selection, .filters-display-control:where(:not(.lssw-filter-toggle))) {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            min-width: 0;
            margin: 0;
            /* Counts such as 361/361 stay whole; the icon and the count stack when space runs out. */
            flex-wrap: wrap;
            white-space: nowrap;
        }
        ${listLook} #missions_outer #missions-panel-head :is(.mission_selection, .filters-display-control:where(:not(.lssw-filter-toggle))) {
            min-height: var(--lssw-head-size, 24px);
            padding: 2px 3px;
            font-size: 12px;
            border-radius: 6px;
            font-variant-numeric: tabular-nums;
            line-height: 1.3;
        }
        ${listLayout} #missions-panel-head .mission_selection { position: relative; overflow: hidden; }
        ${listLayout} #missions-panel-main .lssw-count-unattended { display: none; }
        @media (prefers-reduced-motion: no-preference) {
            ${listLayout} #missions_outer #missions-panel-main > .mission_selection.lssw-count-changed {
                animation: lssw-count-flash 900ms ease-out;
            }
            ${listLayout} #missions-panel-main > .mission_selection.lssw-count-changed[data-lssw-delta]::after {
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
        ${listLayout} #missions-panel-head .mission_selection > :is(.icon, .glyphicon) {
            flex: 0 0 auto;
        }
        /* Soft tinted toggles. Excluded ones are struck through, so the state does not rely on color. */
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-success {
            border: 1px solid var(--lssw-on-line);
            background: var(--lssw-on-surface);
            color: var(--lssw-on-text);
            text-decoration: none;
        }
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            border: 1px solid var(--lssw-off-line);
            background: var(--lssw-off-surface);
            color: var(--lssw-off-text);
            text-decoration: none;
        }
        /* Excluded toggles are struck through corner to corner, so the state does not rely on color. */
        ${listLook} #missions_outer #missions-panel-head .mission_selection.btn-danger:not(.btn-success) {
            background-image: linear-gradient(to top right, transparent calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% - 0.75px),
                color-mix(in srgb, currentColor 70%, transparent) calc(50% + 0.75px), transparent calc(50% + 0.75px));
        }
        /* Emoji symbols for the mission types and the first three state filters; "new" and "started" keep the
           game's symbols. The game's icon stays in the markup, and the emoji has no text alternative of its own. */
        ${listLook} #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')}) > :is(img.icon, .icon) { display: none; }
        ${listLook} #missions-panel-head :is(${Object.keys(missionEmoji).map(id => `#${id}`).join(', ')})::before {
            font: 13px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
            text-decoration: none;
        }
        ${Object.entries(missionEmoji).map(([id, emoji]) => `${listLook} #missions-panel-head #${id}::before { content: "${emoji}" / ""; }`).join('\n        ')}
        ${listLook} #missions_outer #missions-panel-head .mission_selection:is(.btn-success, .btn-danger):is(:hover, :focus-visible) {
            border-color: currentColor;
        }
        ${listLook} #missions-panel-head .mission_selection > img.icon { width: 13px; height: 13px; filter: var(--lssw-toggle-icon); }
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
        ${listLook} #missions_outer #missions-panel-head .mission_selection { gap: 5px; font-weight: 600; line-height: 1; }
        ${listLook} #missions-panel-head .mission_selection > .icon:not(img) { margin: 0; }
        ${listLook} #missions-panel-head .mission_selection > .icon > svg { filter: var(--lssw-status-icon); }
        ${listLook} #missions-panel-head .counter {
            min-width: 0;
            font-weight: 600;
        }
        ${listLayout} :is(#missions-panel-head, .lssw-mission-search) .mission-sorting { flex: 1 1 120px; width: auto; min-width: 0; }
        ${listLook} :is(#missions-panel-head, .lssw-mission-search) :is(#missions-sortable-select, #search_input_field_missions) {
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
        ${listLook} #missions-panel-head #search_input_field_missions { margin: 4px 0 0; }
        ${listLayout} #missions_outer .lssw-mission-search :is(#search_input_field_missions, #missions-sortable-select) {
            height: 32px;
            margin: 0;
            border-radius: 6px;
            background: var(--lssw-surface);
        }
        ${listLook} :is(#missions-panel-head, .lssw-mission-search) :focus-visible {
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
        .lssw-card-sections #missions_outer .lssw-card-native-need[data-requirement-type],
        .lssw-card-sections #missions_outer .lssw-card-patients[aria-expanded="false"] ~ :is([id^="patient_"]:has(.patient_progress), [id^="mission_patient_summary_"]) {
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
        .lssw-card-sections #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) {
            margin-inline: 0;
        }
        .lssw-card-sections #missions_outer [id^="mission_patients_"]:has(> .lssw-card-patients, > [id^="mission_patient_summary_"]) > [class*="col-"] {
            padding-inline: 0;
        }
        .lssw-card-patients { width: 100%; }
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] {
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
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > strong {
            color: var(--lssw-text);
            font-size: 13px;
        }
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > img {
            flex: none;
            width: 18px;
            height: 18px;
        }
        /* Each patient need ("1x Wir benötigen: NEF") is a compact pill in the summary's wrapping row instead of a
           full-width block, so several needs share a line (issue #21). */
        .lssw-card-sections #missions_outer [id^="mission_patient_summary_"] > .alert {
            flex: none;
            max-width: 100%;
            margin: 2px 0 0;
            padding: 1px 6px;
            border-radius: 5px;
            overflow-wrap: anywhere;
        }
        /* The collapsed "open needs" disclosure sits beside the progress bar rather than below it (issue #21). It
           takes the full width again when opened, and stays below when the game shows needs we do not group. */
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            column-gap: 8px;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"]:has(> .mission_progress + [id^="mission_missing_"]:not([id^="mission_missing_short_"]) > .lssw-card-needs) > * {
            flex: 1 1 100%;
            min-width: 0;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress:has(+ [id^="mission_missing_"] > .lssw-card-needs:not([open])) {
            flex: 1 1 120px;
            margin-block: 0;
        }
        .lssw-card-sections #missions_outer .missionSideBarEntry .row > [class*="col-"] > .mission_progress + [id^="mission_missing_"]:has(> .lssw-card-needs:not([open])):not(:has(> [data-requirement-type]:not(.lssw-card-native-need))) {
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
        /* Settings areas: the area's switch and what it covers, then its options on an indented rail. */
        .lssw-area > legend { color: var(--lssw-text); font-size: 13px; }
        .lssw-area > .lssw-area-toggle { font-size: 13px; }
        .lssw-area > .lssw-area-about { margin-block-start: 0; }
        .lssw-area-options {
            margin-inline-start: 12px;
            padding-inline-start: 4px;
            border-inline-start: 2px solid var(--lssw-line);
        }
        .lssw-area-options > .lssw-setting-group { margin-inline: 8px 0; padding-inline: 3px; }
        /* The narrow dock keeps the rail but gives its width to the choices. */
        .lssw-settings-dock .lssw-area-options { margin-inline-start: 6px; padding-inline-start: 2px; }
        .lssw-settings-dock .lssw-area-options > .lssw-setting-group { margin-inline: 2px 0; }
        .lssw-settings-dock .lssw-area-options .lssw-width-options button { padding-inline: 0; }
        .lssw-view-hint.lssw-option-note { margin-block-start: -4px; padding-inline-start: 20px; }
        .lssw-option-details { min-inline-size: 0; margin: 0; margin-inline-start: 20px; padding: 0; border: 0; }
        .lssw-option-details > legend {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .lssw-feature-toggle:has(input:disabled), .lssw-setting-select:has(select:disabled) { opacity: 0.65; cursor: default; }
        /* A choice among the options reads like a switch: same weight for its name, the list in regular text. */
        .lssw-area-options > .lssw-setting-select { padding-inline: 8px 3px; font-weight: 600; }
        .lssw-area-options > .lssw-setting-select > select { font-weight: 400; }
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
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) :is(.panel-default, .panel-default > .panel-body):where(:not(.missionSideBarEntry *)) {
            background-color: var(--lssw-surface);
            border-color: var(--lssw-line);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .panel-default > :is(.panel-heading, .panel-footer):where(:not(.missionSideBarEntry *)) {
            background: var(--lssw-raised);
            border-color: var(--lssw-line);
            color: var(--lssw-text);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .form-control:not(:disabled, [readonly]) {
            background-color: var(--lssw-soft);
            border-color: var(--lssw-control-line);
            color: var(--lssw-text);
        }
        :is(${listLook} #missions_outer, body.lssw-tone :is(#buildings_outer, #chat_outer, #radio_outer)) .form-control::placeholder {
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
        const head = `${list} #missions-panel-head`;
        // Three ids, so the tabs outrank every design's own rules for the game's type filters.
        const types = `${head} #missions-panel-main > .mission_selection`;
        return `
            ${list} {
                /* The game's muted grey is too light for small text on its own panel colours. */
                --lssw-list-mut: color-mix(in oklab, var(--sm-mut) 60%, var(--sm-tx));
                color: var(--sm-tx);
                font-family: var(--sm-font);
            }
            /* The head in three rows, as in SimDispatcher: the mission types as tabs, then search, sorting and speed,
               then the state and participation filters. They stay the game's own controls (mountSimMissionList). */
            ${head} {
                display: flex;
                flex-direction: column;
                align-items: stretch;
                gap: 0;
                margin: 0;
                padding: 0;
                border: 0;
                border-block-end: 1px solid var(--sm-line);
                border-radius: 0;
                background: var(--sm-b200);
                color: var(--sm-tx);
            }
            ${head} > #missions-panel-main {
                container: lssw-list-tabs / inline-size;
                display: flex;
                flex-wrap: nowrap;
                align-items: stretch;
                gap: 0;
                margin: 0;
                padding: 4px 6px 0;
                border-block-end: 1px solid var(--sm-line);
            }
            /* The filters stay open: their row replaces the game's switch that folds them away. */
            ${head} .filters-display-control { display: none; }
            ${types} {
                display: inline-flex;
                flex: 0 1 auto;
                align-items: center;
                gap: 5px;
                min-width: 24px;
                min-height: 30px;
                margin: 0 0 -1px;
                padding: 4px 9px;
                border: 0;
                border-block-end: 2px solid transparent;
                border-radius: 0;
                background: transparent;
                background-image: none;
                box-shadow: none;
                color: var(--lssw-list-mut);
                font: 400 12.5px/1.2 var(--sm-font);
                text-decoration: none;
                text-shadow: none;
                white-space: nowrap;
            }
            /* A shown type is the selected tab; several can be selected, as the game's filters allow. */
            ${types}.btn-success:not(.btn-danger) {
                border-block-end-color: var(--sm-primary);
                background: var(--sm-b100);
                color: var(--sm-tx);
                font-weight: 600;
            }
            ${types}:is(:hover, :focus-visible) { background: color-mix(in oklab, var(--sm-tx) 8%, var(--sm-b200)); color: var(--sm-tx); }
            /* The game's type icons are white for its coloured buttons; the difference blend shows them dark on a
               light tab and light on a dark one. */
            ${types} > img { order: 0; flex: none; mix-blend-mode: difference; }
            ${types}.btn-danger:not(.btn-success) > img { opacity: 0.6; }
            /* The game's own name of the type (its accessible name) is the tab's visible label. */
            /* Long names shorten, so the tabs stay on one line. */
            ${types}::before {
                content: attr(aria-label);
                order: 1;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            ${types} > .lssw-count-unattended { display: none; }
            ${types} > .lssw-count-total {
                order: 2;
                flex: none;
                min-width: 18px;
                padding: 1px 5px;
                border-radius: 9px;
                background: color-mix(in oklab, var(--sm-tx) 14%, transparent);
                font: 600 11px/1.3 var(--sm-font);
                font-variant-numeric: tabular-nums;
                text-align: center;
            }
            /* Below 600px the tabs show only their icon and count; the name stays the accessible name and the tooltip. */
            @container lssw-list-tabs (max-width: 600px) {
                ${types}::before { display: none; }
            }
            @container lssw-list-tabs (max-width: 340px) {
                ${types} { padding-inline: 5px; }
            }
            ${head} > .lssw-list-tools {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px;
                padding: 6px 6px 0;
            }
            ${head} > .lssw-list-tools > #search_input_field_missions {
                flex: 1 1 140px;
                float: none;
                width: auto;
                min-width: 0;
                min-height: 28px;
                margin: 0;
            }
            ${head} > .lssw-list-tools > :is(.mission-sorting, .dropdown) { flex: none; float: none; margin: 0; }
            ${head} > .lssw-list-tools #missions-sortable-select { width: auto; min-height: 28px; margin: 0; }
            ${head} > #mission-filters-block { margin: 0; padding: 6px; }
            ${head} > #mission-filters-block :is(.mission-filters-top, .mission-filters-row, .mission-state-filters, .mission-participation-filters) {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px;
                margin: 0;
                padding: 0;
            }
            ${head} > #mission-filters-block .mission-filters {
                display: flex !important;
                margin: 0;
                padding: 0;
            }
            ${head} > #mission-filters-block .mission-participation-filters {
                padding-inline-start: 6px;
                border-inline-start: 1px solid var(--sm-line);
            }
            ${head} > #mission-filters-block .mission_selection {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                min-width: 24px;
                min-height: 24px;
                margin: 0;
                padding: 0 7px;
                font-variant-numeric: tabular-nums;
            }
            ${head} > #mission-filters-block .mission_selection .icon { display: inline-flex; width: 12px; height: 12px; }
            ${head} > #mission-filters-block .mission_selection svg { width: 12px; height: 12px; fill: currentColor; }
            /* Every other control in the head stays at least 24px for the pointer (WCAG 2.5.8), in every design. */
            ${head} .label-speedbutton { min-width: 24px; min-height: 24px; }
            ${list} .lssw-list-foot {
                display: flex;
                flex-shrink: 0;
                flex-wrap: wrap;
                gap: 4px 14px;
                padding: 5px 10px;
                border-block-start: 1px solid var(--sm-line);
                background: var(--sm-b200);
                color: var(--lssw-list-mut);
                font: 12px/1.4 var(--sm-font);
            }
            ${list} .lssw-list-foot b { color: var(--sm-tx); font-variant-numeric: tabular-nums; }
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
     * Arranges the head of the SimModus list in rows: the mission types stay in the game's #missions-panel-main and
     * become the tabs; search, sorting and speed move into a row of their own below them; the state and participation
     * filters follow in the game's filter block. The nodes keep their ids, classes and handlers, and return to
     * their places on teardown. Returns the teardown.
     * @param {Element} missionsOuter
     */
    function mountSimListHead(missionsOuter) {
        const head = missionsOuter.querySelector('#missions-panel-head');
        const main = head?.querySelector(':scope > #missions-panel-main');
        if (!head || !main) return () => {};
        const tools = document.createElement('div');
        tools.className = 'lssw-list-tools';
        const originals = [];
        const move = node => {
            if (!node) return;
            const marker = document.createComment('lssw');
            node.before(marker);
            originals.push([node, marker]);
            tools.append(node);
        };
        const sort = missionsOuter.querySelector('#missions-sortable-select');
        move(missionsOuter.querySelector('#search_input_field_missions'));
        move(sort?.closest('.mission-sorting') ?? sort);
        move(main.querySelector(':scope > .dropdown'));
        main.after(tools);
        return () => {
            for (const [node, marker] of originals.reverse()) {
                if (marker.isConnected) marker.replaceWith(node);
                else marker.remove();
            }
            tools.remove();
        };
    }

    /**
     * Mounts the SimModus list's own parts: a heading per state, the patient count of each mission, the flash of a
     * new mission and Escape for the details. Returns the teardown.
     * @param {Element} missionsOuter
     */
    function mountSimMissionList(missionsOuter) {
        const listBody = missionsOuter.querySelector('#missions-panel-body');
        if (!listBody) return () => {};
        const stopHead = mountSimListHead(missionsOuter);
        // A footer with the number of listed missions and their patients.
        const foot = document.createElement('div');
        foot.className = 'lssw-list-foot';
        const totals = strings.listTotals.map(() => {
            const item = document.createElement('span');
            const value = document.createElement('b');
            const label = document.createTextNode('');
            item.append(value, ' ', label);
            foot.append(item);
            return { value, label };
        });
        listBody.after(foot);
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
            let shown = 0;
            let shownPatients = 0;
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
                const visible = !entry.classList.contains('hidden') && entry.offsetParent !== null;
                if (panel) {
                    const patients = patientsOf(panel);
                    if (visible) {
                        shown += 1;
                        shownPatients += patients;
                    }
                    const value = patients ? String(patients) : null;
                    if (panel.getAttribute('data-lssw-patients') !== value) {
                        if (value) panel.setAttribute('data-lssw-patients', value);
                        else panel.removeAttribute('data-lssw-patients');
                    }
                }
                const state = entry.getAttribute('data-mission-state-filter');
                if (counts.has(state) && visible) {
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
            [shown, shownPatients].forEach((number, index) => {
                const { value, label } = totals[index];
                const text = strings.listTotals[index][number === 1 ? 0 : 1];
                if (value.textContent !== String(number)) value.textContent = String(number);
                if (label.data !== text) label.data = text;
            });
            if (!foot.isConnected) listBody.after(foot);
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
            foot.remove();
            stopHead();
            for (const panel of listBody.querySelectorAll('.missionSideBarEntry > .panel')) {
                panel.classList.remove('lssw-list-new');
                panel.removeAttribute('data-lssw-patients');
                panel.removeAttribute('data-lssw-quiet');
            }
        };
    }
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
    const desktop = matchMedia('(min-width: 992px)');
    const modes = viewModes;
    const widths = ['narrow', 'standard', 'wide'];
    const legacy = '#lss-layout-01, #lssm_layout01_menu, #lss-redesign-01, .lssmv3-redesign-01';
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

    // The view modes stay as presets for the Tampermonkey menu: the map layout turns every area on, Restyle only
    // keeps the redesign without the layout, and the original view turns every area off.
    function setMode(next) {
        const view = currentView();
        if (next === 'layout') storeView({ redesign: true, layout: true, features: true, mapLayout: true });
        else if (next === 'appearance') storeView({ ...view, redesign: true, layout: false });
        else storeView({ redesign: false, layout: false, features: false, mapLayout: view.mapLayout });
        applyMode();
    }

    /** Changes areas or the map layout from the settings. */
    function changeView(change) {
        storeView({ ...currentView(), ...change });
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

        function addGroup(title, options, onSelect, layout = '', name = option => strings[option], parent = settingsSection) {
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
            parent.append(group);
            return buttons;
        }

        // Installers without area storage keep the three view modes; the areas then follow the chosen mode.
        const modeButtons = optionSettings ? new Map() : addGroup('display', modes, option => {
            const fromDock = !workspace;
            setMode(option);
            if (!workspace) {
                view.open = false;
                label.focus({ preventScroll: true });
            } else if (fromDock) {
                selectPanel('view', true);
            }
        });
        if (!optionSettings) {
            const updateHint = document.createElement('p');
            updateHint.className = 'lssw-view-hint';
            localize(() => { updateHint.textContent = strings[featureSettings ? 'areaSettingsUpdate' : 'featureSettingsUpdate']; });
            settingsSection.append(updateHint);
        }

        /** A checkbox with its visible name. */
        function addToggle(parent, text, onChange, className = '') {
            const control = document.createElement('label');
            control.className = `lssw-feature-toggle ${className}`.trim();
            const toggle = document.createElement('input');
            toggle.type = 'checkbox';
            const name = document.createTextNode('');
            localize(() => { name.data = text(); });
            toggle.addEventListener('change', () => onChange(toggle.checked));
            control.append(toggle, name);
            parent.append(control);
            return toggle;
        }

        // One group per area: its switch, what it covers, and its options. An option's details follow its switch.
        /** @type {Map<string, HTMLInputElement>} */
        const areaToggles = new Map();
        /** @type {Map<string, {toggle: HTMLInputElement | HTMLSelectElement, note?: HTMLElement, describeNeed: () => boolean}>} */
        const optionToggles = new Map();
        const hint = document.createElement('p');
        hint.className = 'lssw-view-hint';
        hint.hidden = true;
        let widthButtons = new Map();
        // The map layout's notice and its sidebar width.
        function addMapLayoutDetails(list) {
            list.append(hint);
            widthButtons = addGroup('width', widths, width => {
                sidebarWidth = width;
                setSetting(widthKey, width);
                if (workspace) workspace.shell.dataset.width = width;
                setPressed(widthButtons, width);
            }, 'lssw-width-options', undefined, list);
        }
        for (const area of settingAreas) {
            const group = document.createElement('fieldset');
            group.className = 'lssw-setting-group lssw-area';
            group.dataset.area = area;
            const legend = document.createElement('legend');
            const about = document.createElement('p');
            about.className = 'lssw-view-hint lssw-area-about';
            about.id = `lssw-area-${area}-about`;
            localize(() => {
                legend.textContent = strings.areas[area].name;
                about.textContent = strings.areas[area].about;
            });
            group.append(legend);
            if (optionSettings) {
                const toggle = addToggle(group, () => strings.areas[area].toggle, checked => changeView({ [area]: checked }),
                    'lssw-area-toggle');
                toggle.setAttribute('aria-describedby', about.id);
                areaToggles.set(area, toggle);
            }
            group.append(about);
            const list = document.createElement('div');
            list.className = 'lssw-area-options';
            group.append(list);
            for (const option of settingOptions) {
                if (option.area !== area || option.available === false || !option.stored || option.hidden) continue;
                let toggle;
                if (option.choices) {
                    const field = createSelectField('lssw-setting-select', () => strings.options[option.id], option.choices,
                        optionChoice(option.id), value => strings.choices[option.id][value], value => {
                            if (option.id === 'missionWindow') storeMissionWindow(value);
                            else setSetting(option.key, value);
                            syncFeatures();
                        });
                    list.append(field.label);
                    toggle = field.select;
                } else {
                    toggle = addToggle(list, () => strings.options[option.id], checked => {
                        if (option.id === 'mapLayout') changeView({ mapLayout: checked });
                        else {
                            setSetting(option.key, checked);
                            syncFeatures();
                        }
                    });
                }
                // An option that builds on another says so while that one is off. The note names the first unmet need.
                let note;
                if (option.requires) {
                    note = document.createElement('p');
                    note.className = 'lssw-view-hint lssw-option-note';
                    note.id = `lssw-option-${option.id}-note`;
                    note.hidden = true;
                    list.append(note);
                }
                // Names the first need that is not met, in the current language; called on every sync.
                const describeNeed = () => {
                    const unmet = option.requires?.find(requirement => !requirementMet(requirement));
                    if (!note || !unmet) return false;
                    const required = optionById.get(typeof unmet === 'string' ? unmet : unmet.id);
                    const name = typeof unmet === 'string' ? strings.options[unmet]
                        : `${strings.options[unmet.id]}: ${[unmet.value].flat().map(value => strings.choices[unmet.id][value]).join(' / ')}`;
                    note.textContent = strings.optionRequires.replace('{name}', name).replace('{area}', strings.areas[required.area].name);
                    return true;
                };
                if (note) localize(describeNeed);
                optionToggles.set(option.id, { toggle, note, describeNeed });
                if (option.id === 'mapLayout') addMapLayoutDetails(list);
                if (option.id === 'firstResponder') list.append(createFirstResponderSettings(true));
            }
            // Older installers know the map layout only as a view mode and keep its width with the area.
            if (area === 'layout' && !optionSettings) addMapLayoutDetails(list);
            if (area === 'features' && firstResponderSettings && !optionSettings) {
                list.append(createFirstResponderSettings());
            }
            if (list.childElementCount) settingsSection.append(group);
        }
        setPressed(widthButtons, sidebarWidth);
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
        return { dock, view, label, syncSection, revealSection, modeButtons, widthButtons, languageButtons, hint, gameLinks, areaToggles, optionToggles,
            restoreChangelog };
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

    /**
     * The First Responder choices. Under its switch, which already shows the name, the group's title is only read
     * out; older installers have no switch and show it.
     * (A div with role="group" named through aria-labelledby crashed Firefox in the type list test.)
     * @param {boolean} [underSwitch]
     */
    function createFirstResponderSettings(underSwitch = false) {
        const group = document.createElement('fieldset');
        group.className = underSwitch ? 'lssw-option-details' : 'lssw-setting-group';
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
        })) syncOverviewAccessibility(documentBody.classList.contains('lssw-tone'), records);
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
                const parts = control.querySelectorAll(':scope > :is(.lssw-count-unattended, .lssw-count-total)');
                for (const part of parts) part.replaceWith(part.textContent);
                if (parts.length) control.normalize();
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
                    // The total gets its own element, so a layout can show it as a count badge.
                    const totalPart = document.createElement('span');
                    totalPart.className = 'lssw-count-total';
                    total.replaceWith(totalPart);
                    totalPart.append(total);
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

    // `styled` (the redesign) brings names and states; the Custom list layout arranges the mission list's head.
    function syncOverviewAccessibility(styled, records = overviewAccessibility.takeRecords()) {
        overviewAccessibility.disconnect();
        const labels = overviewLabels[gameTextLanguage()];
        const arranged = documentBody.classList.contains('lssw-list-custom');
        // The SimModus list layout shows the type totals as tab counts, so it splits the counts as well.
        const counted = arranged || documentBody.classList.contains('lssw-list-sim');
        syncMissionFilters(arranged, labels);
        syncMissionActions(arranged);
        missionFilters?.actionsMenu.name(labels);
        syncMissionSpeed(arranged);
        syncMissionCounts(counted, labels);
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
        if (!styled && !counted) return;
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

    // The mission list's layout and design (issue #146). Says whether the custom arrangement changed.
    let stopSimMissionList;
    function syncListClasses() {
        const own = !legacyActive;
        const layout = own ? optionValue('missionList') : 'standard';
        const arranged = layout === 'custom';
        const sim = layout === 'sim';
        const design = own && areaOn('redesign') ? optionValue('missionListDesign') : 'standard';
        const changed = documentBody.classList.contains('lssw-list-custom') !== arranged ||
            documentBody.classList.contains('lssw-list-sim') !== sim;
        // The SimModus layout leaves before the Custom arrangement returns, and the Custom arrangement leaves before
        // the SimModus layout moves the head's nodes: both put the same native nodes in places of their own.
        if (!sim && stopSimMissionList) {
            stopSimMissionList();
            stopSimMissionList = undefined;
        }
        documentBody.classList.toggle('lssw-list-custom', arranged);
        documentBody.classList.toggle('lssw-list-sim', sim);
        documentBody.classList.toggle('lssw-list-grouped', sim && optionOn('missionListGroups'));
        documentBody.classList.toggle('lssw-list-compact', sim && optionValue('missionListDensity') === 'compact');
        documentBody.classList.toggle('lssw-list-look', design === 'custom');
        // The SimModus layout takes its colours from the design's skin tokens, so it needs them for every design.
        if (design === 'sim' || sim) documentBody.dataset.lsswListDesign = design;
        else delete documentBody.dataset.lsswListDesign;
        if (changed) syncOverviewAccessibility(documentBody.classList.contains('lssw-tone'));
        if (sim) stopSimMissionList ??= mountSimMissionList(missionsOuter);
        return changed;
    }

    let stopOverviewNeeds;
    let stopNavbarNames;
    let stopMissionCardNames;
    function syncFeatures() {
        const styled = documentBody.classList.contains('lssw-ui');
        if (styled && navbar) stopNavbarNames ??= mountNavbarNames(navbar);
        else if (stopNavbarNames) {
            stopNavbarNames();
            stopNavbarNames = undefined;
        }
        syncSettingControls();
        const tone = documentBody.classList.contains('lssw-tone');
        syncListClasses();
        const cards = documentBody.classList.contains('lssw-list-look') && !documentBody.classList.contains('lssw-list-sim') &&
            optionOn('missionCards');
        documentBody.classList.toggle('lssw-mission-cards', cards);
        const sections = styled && optionOn('missionCardSections');
        documentBody.classList.toggle('lssw-card-sections', sections);
        if (sections) stopOverviewNeeds ??= mountOverviewNeeds(missionsOuter);
        else if (stopOverviewNeeds) {
            stopOverviewNeeds();
            stopOverviewNeeds = undefined;
        }
        documentBody.classList.toggle('lssw-game-buttons', tone && optionOn('gameButtons'));
        if (styled) stopMissionCardNames ??= mountMissionCardNames(missionsOuter);
        else if (stopMissionCardNames) {
            stopMissionCardNames();
            stopMissionCardNames = undefined;
        }
    }

    // The switches and choices show what is stored. An option is off limits while its area is off; one that builds on
    // another option or choice says so while that is not in effect.
    function syncSettingControls() {
        for (const [area, toggle] of settings.areaToggles) toggle.checked = areaOn(area);
        for (const [id, { toggle, note, describeNeed }] of settings.optionToggles) {
            const option = optionById.get(id);
            const areaActive = areaOn(option.area);
            const blocked = describeNeed();
            if (toggle instanceof HTMLSelectElement) toggle.value = optionChoice(id);
            else toggle.checked = optionChecked(id);
            toggle.disabled = !areaActive;
            if (note) {
                note.hidden = !areaActive || !blocked;
                if (note.hidden) toggle.removeAttribute('aria-describedby');
                else toggle.setAttribute('aria-describedby', note.id);
            }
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
        // Redesign recolours the game's panels; the layout only needs our tokens for the sidebar around them.
        const redesign = areaOn('redesign') && !legacyActive;
        const mapLayout = optionOn('mapLayout');
        const styled = (redesign || areaOn('layout')) && !legacyActive;
        documentBody.classList.toggle('lssw-ui', styled);
        documentBody.classList.toggle('lssw-tone', redesign);
        syncListClasses();
        // Names and states that go with the restyled lists follow the redesign.
        syncOverviewAccessibility(redesign);
        syncChatAccessibility(redesign);
        syncRadioLabels(redesign);
        setPressed(settings.modeButtons, legacyMode());
        syncFeatures();
        const hint = !mapLayout ? '' : legacyActive ? strings.legacyLayout
            : nativeWindows ? strings.windowDesign : !desktop.matches ? strings.narrowScreen : '';
        settings.hint.hidden = !hint;
        settings.hint.textContent = hint;
        if (styled && mapLayout && desktop.matches && !nativeWindows) {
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
    // Another tab or window may change a setting; the area switches and the map layout change what is mounted.
    for (const id of settings.optionToggles.keys()) {
        if (id !== 'mapLayout') addValueChangeListener(settingKey(optionById.get(id).key), syncFeatures);
    }
    for (const key of [modeKey, mapLayoutKey, ...settingAreas.map(areaKey)]) {
        if (key === modeKey || optionSettings) addValueChangeListener(settingKey(key), applyMode);
    }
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
            enabled = areaOn('redesign');
            documentBody.classList.toggle('lssw-window', enabled);
            documentBody.classList.toggle('lssw-game-buttons', optionOn('gameButtons'));
            describe();
            observe();
        };
        for (const key of optionWatchKeys('gameButtons')) addValueChangeListener(settingKey(key), sync);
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
            #container_navbar_alarm > .lssw-first-responder {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 8px;
                min-inline-size: 0;
            }
            #container_navbar_alarm:has(> .container-fluid) > .lssw-first-responder {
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
        let mountedSimFeatures;
        const syncStyle = () => {
            // One window at a time: the SimModus window (a layout choice) leaves before the standard one mounts, and
            // arrives after it left. First Responder is a feature of its own and also runs in the game's unstyled window.
            // The layout (arrangement) and the design (colours) are chosen apart: every layout takes every design.
            // The Custom layout is our restyled window, the standard layout the game's own, which a design other
            // than the game's own only colours (lssw-mission-skin).
            const layout = missionWindowValue();
            const sim = layout === 'sim';
            const design = optionValue('missionDesign');
            const enabled = layout === 'custom';
            const skin = layout === 'standard' && design !== 'standard';
            const firstResponder = optionOn('firstResponder');
            // The SimModus window builds its features in once, so it is built again when one of them changes.
            const simFeatures = ['firstResponder', 'vehicleSuggestion', 'replyTemplates'].map(id => optionOn(id)).join();
            if (!sim || simFeatures !== mountedSimFeatures) {
                removeSim?.();
                removeSim = undefined;
            }
            documentBody.classList.toggle('lssw-sim', sim);
            documentBody.classList.toggle('lssw-mission-skin', skin);
            // The design's skin tokens (21-mission-designs.js) apply while a styled window shows.
            if (sim || enabled || skin) documentBody.dataset.lsswDesign = design;
            else delete documentBody.dataset.lsswDesign;
            documentBody.classList.toggle('lssw-mission', enabled);
            documentBody.classList.toggle('lssw-ui', enabled || firstResponder);
            documentBody.classList.toggle('lssw-game-buttons', enabled && optionOn('gameButtons'));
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
            // First Responder sits in the game's own dispatch bar. The SimModus window mounts it in its own action bar.
            if (firstResponder && !sim) removeFirstResponder ??= mountFirstResponder();
            else {
                removeFirstResponder?.();
                removeFirstResponder = undefined;
            }
            const nextFacts = optionOn('missionFacts');
            const nextNeeds = optionOn('missionNeeds');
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
            mountedSimFeatures = simFeatures;
            if (sim) removeSim ??= mountSimMission(() => {
                storeMissionWindow(optionChecked('missionStyle') ? 'custom' : 'standard');
                syncStyle();
            });
        };
        const watchKeys = new Set(['missionWindow', 'missionDesign', 'missionStyle', 'firstResponder', 'missionFacts', 'missionNeeds', 'gameButtons', 'vehicleSuggestion',
            'replyTemplates'].flatMap(optionWatchKeys));
        // The window's fallback follows the installer's own SimModus key.
        watchKeys.add(missionLayoutKey);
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

    /**
     * Mounts the First Responder buttons and returns their teardown.
     * @param {{ host?: HTMLElement, compact?: boolean }} [options] the SimModus window passes its action bar: the
     *     buttons then show an icon with a short label, and the game's dispatch controls, which that window keeps
     *     hidden, still count.
     */
    function mountFirstResponder(options = {}) {
        const bar = options.host ?? document.getElementById('container_navbar_alarm');
        if (!bar || !document.querySelector('#alert_btn, .alert_next, .alert_next_alliance, #mission_next_mission_btn')) return;

        const labels = firstResponderLabels(gameTextLanguage());
        const actions = document.createElement(options.compact ? 'span' : 'div');
        actions.className = 'lssw-first-responder';
        const alarm = createButton(labels.alarm);
        const share = createButton(labels.share);
        if (options.compact) {
            actions.className = 'lssw-first-responder sm-frg';
            const flash = () => simIcon('lightning-fill');
            alarm.className = 'sm-btn sm-fr';
            alarm.replaceChildren(flash(), 'FR');
            share.className = 'sm-btn sm-fr sm-sq';
            share.replaceChildren(flash(), simIcon('users-three'));
            for (const [button, label] of [[alarm, labels.alarm], [share, labels.share]]) {
                button.setAttribute('aria-label', label);
                button.title = label;
            }
        }
        const status = document.createElement('span');
        status.id = 'lssw-first-responder-status';
        const sharedMark = document.createElement('span');
        sharedMark.textContent = '✓ ';
        sharedMark.setAttribute('aria-hidden', 'true');
        if (!options.compact) share.prepend(sharedMark);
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
            if (options.compact) status.className = 'sm-vh';
        };
        renderShare();

        const visible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        // The SimModus window keeps the game's controls in the page but out of sight.
        const usable = element => options.compact || visible(element);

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
                !node.matches(':disabled, .disabled, [aria-disabled="true"]') && usable(node));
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
    /**
     * Derives the areas and the map layout from the view mode of a file that has none, as a schema 1 file or a file
     * from an installer without area storage. Under schema 1, First Responder ran only in restyled mission windows,
     * so the features follow the mode as well.
     * @param {Record<string, unknown>} settings
     */
    function areasFromMode(settings) {
        const mode = settings[modeKey];
        const hasAreas = [...settingAreas.map(areaKey), mapLayoutKey].some(key => Object.hasOwn(settings, key));
        if (hasAreas || typeof mode !== 'string' || !viewModes.includes(mode)) return settings;
        return {
            ...settings,
            [areaKey('redesign')]: mode !== 'off',
            [areaKey('layout')]: mode !== 'off',
            [areaKey('features')]: mode !== 'off',
            [mapLayoutKey]: mode === 'layout',
        };
    }

    function settingsFileRules() {
        // Entry n turns schema n + 1 into schema n + 2. Add an entry with each change of meaning and never remove one;
        // the schema number follows from the list.
        /** @type {Array<(settings: Record<string, unknown>) => Record<string, unknown>>} */
        const migrations = [
            // Schema 2 splits the view mode into the Redesign, Layout and Features areas and the map layout option.
            areasFromMode,
        ];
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
            ...settingAreas.map(area => /** @type {[string, unknown, (value: any) => boolean, boolean]} */ (
                [areaKey(area), true, isBoolean, optionSettings])),
            [widthKey, 'standard', value => widths.includes(value), true],
            ...settingOptions.filter(option => option.available !== false).map(option =>
                /** @type {[string, unknown, (value: any) => boolean, boolean]} */ (option.choices
                    ? [option.key, option.choices[0], value => option.choices.includes(value), option.stored]
                    : [option.key, true, isBoolean, option.stored])),
            // The installer's own SimModus key, kept in step with the layout choice for its mission start.
            ...(layoutChoice ? [/** @type {[string, unknown, (value: any) => boolean, boolean]} */ (
                [missionLayoutKey, 'standard', value => missionLayouts.includes(value), true])] : []),
            [simTemplatesKey, [], validSimTemplates, missionLayoutSetting],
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
            // Areas and options without a stored choice export what is in effect, which may follow the view mode.
            const area = settingAreas.find(name => areaKey(name) === key);
            const option = settingOptions.find(entry => entry.key === key);
            const value = key === firstResponderTypesKey ? [...firstResponderVehicleTypes()].slice(0, 1024)
                : area ? areaOn(area) : option ? (option.choices ? optionChoice(option.id) : optionChecked(option.id)) : getSetting(key, fallback);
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
        // A schema 2 file from an installer without area storage carries only the view mode.
        settings = areasFromMode(settings);
        /** @type {Array<[string, unknown]>} */
        const values = [];
        let unsupported = 0;
        let covered = 0;
        // An installer without area storage keeps the areas in the view mode, so they need no report of their own.
        const inMode = key => !optionSettings && Object.hasOwn(settings, modeKey) &&
            (key === mapLayoutKey || settingAreas.some(area => areaKey(area) === key));
        for (const [key, , valid, stored] of transferableSettings()) {
            if (!Object.hasOwn(settings, key) || !valid(settings[key])) continue;
            if (stored) values.push([key, settings[key]]);
            else if (inMode(key)) covered++;
            else unsupported++;
        }
        const skipped = Object.keys(settings).length - values.length - unsupported - covered;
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
            // The view follows at once, so it moves to the dock if the map layout ends.
            let saved = 0;
            const same = (key, value) => JSON.stringify(getSetting(key, null)) === JSON.stringify(value);
            for (const [key, value] of values) {
                setSetting(key, value);
                if (same(key, value)) saved++;
            }
            applyMode();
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
    // Icons of the SimModus window: Phosphor Icons 2.1.1 (MIT License, Copyright (c) 2023 Phosphor Icons), inlined as
    // path data so the window loads nothing from the network.
    function simIconPaths() {
        return {
        'caret-left': 'M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z',
        'caret-right': 'M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z',
        'caret-down': 'M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z',
        'caret-up': 'M213.66,165.66a8,8,0,0,1-11.32,0L128,91.31,53.66,165.66a8,8,0,0,1-11.32-11.32l80-80a8,8,0,0,1,11.32,0l80,80A8,8,0,0,1,213.66,165.66Z',
        'share-network': 'M176,160a39.89,39.89,0,0,0-28.62,12.09l-46.1-29.63a39.8,39.8,0,0,0,0-28.92l46.1-29.63a40,40,0,1,0-8.66-13.45l-46.1,29.63a40,40,0,1,0,0,55.82l46.1,29.63A40,40,0,1,0,176,160Zm0-128a24,24,0,1,1-24,24A24,24,0,0,1,176,32ZM64,152a24,24,0,1,1,24-24A24,24,0,0,1,64,152Zm112,72a24,24,0,1,1,24-24A24,24,0,0,1,176,224Z',
        'flag-checkered': 'M227.32,48.75A8,8,0,0,0,218.76,50c-28,24.22-51.72,12.48-79.21-1.13C111.07,34.76,78.78,18.79,42.76,50A8,8,0,0,0,40,56V224a8,8,0,0,0,16,0V179.77c26.79-21.16,49.87-9.75,76.45,3.41,28.49,14.09,60.77,30.06,96.79-1.13a8,8,0,0,0,2.76-6V56A8,8,0,0,0,227.32,48.75ZM216,71.6v40.65c-14,11.06-27,13.22-40,10.88V79.34A60.05,60.05,0,0,0,216,71.6Zm-56,3.76v43c-6.66-2.67-13.43-6-20.45-9.48-8.82-4.37-18-8.91-27.55-12.18v-43c6.66,2.66,13.43,6,20.45,9.48C141.27,67.55,150.46,72.09,160,75.36ZM96,48.91V92.69a60.06,60.06,0,0,0-40,7.75V59.78C70,48.72,83,46.57,96,48.91ZM86.58,152A60.06,60.06,0,0,0,56,160.43V119.78c14-11.06,27-13.22,40-10.88v43.8A65.61,65.61,0,0,0,86.58,152ZM112,156.67v-43c6.66,2.66,13.43,6,20.45,9.48,8.82,4.37,18,8.9,27.55,12.17v43c-6.66-2.67-13.43-6-20.45-9.48C130.73,164.47,121.54,159.94,112,156.67Zm64,26.45v-43.8a65.61,65.61,0,0,0,9.42.72A60.11,60.11,0,0,0,216,131.57v40.68C202,183.31,189,185.46,176,183.12Z',
        'plus-circle': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48-88a8,8,0,0,1-8,8H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32A8,8,0,0,1,176,128Z',
        'warning-circle': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm-8-80V80a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,172Z',
        'clock': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm64-88a8,8,0,0,1-8,8H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48A8,8,0,0,1,192,128Z',
        'check-circle': 'M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z',
        'calendar-check': 'M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-38.34-85.66a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35A8,8,0,0,1,169.66,122.34Z',
        'question': 'M140,180a12,12,0,1,1-12-12A12,12,0,0,1,140,180ZM128,72c-22.06,0-40,16.15-40,36v4a8,8,0,0,0,16,0v-4c0-11,10.77-20,24-20s24,9,24,20-10.77,20-24,20a8,8,0,0,0-8,8v8a8,8,0,0,0,16,0v-.72c18.24-3.35,32-17.9,32-35.28C168,88.15,150.06,72,128,72Zm104,56A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z',
        'check': 'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
        'buildings': 'M240,208H224V96a16,16,0,0,0-16-16H144V32a16,16,0,0,0-24.88-13.32L39.12,72A16,16,0,0,0,32,85.34V208H16a8,8,0,0,0,0,16H240a8,8,0,0,0,0-16ZM208,96V208H144V96ZM48,85.34,128,32V208H48ZM112,112v16a8,8,0,0,1-16,0V112a8,8,0,1,1,16,0Zm-32,0v16a8,8,0,0,1-16,0V112a8,8,0,1,1,16,0Zm0,56v16a8,8,0,0,1-16,0V168a8,8,0,0,1,16,0Zm32,0v16a8,8,0,0,1-16,0V168a8,8,0,0,1,16,0Z',
        'x-circle': 'M165.66,101.66,139.31,128l26.35,26.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z',
        'info': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z',
        'arrow-right': 'M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z',
        'hand-heart': 'M230.33,141.06a24.34,24.34,0,0,0-18.61-4.77C230.5,117.33,240,98.48,240,80c0-26.47-21.29-48-47.46-48A47.58,47.58,0,0,0,156,48.75,47.58,47.58,0,0,0,119.46,32C93.29,32,72,53.53,72,80c0,11,3.24,21.69,10.06,33a31.87,31.87,0,0,0-14.75,8.4L44.69,144H16A16,16,0,0,0,0,160v40a16,16,0,0,0,16,16H120a7.93,7.93,0,0,0,1.94-.24l64-16a6.94,6.94,0,0,0,1.19-.4L226,182.82l.44-.2a24.6,24.6,0,0,0,3.93-41.56ZM119.46,48A31.15,31.15,0,0,1,148.6,67a8,8,0,0,0,14.8,0,31.15,31.15,0,0,1,29.14-19C209.59,48,224,62.65,224,80c0,19.51-15.79,41.58-45.66,63.9l-11.09,2.55A28,28,0,0,0,140,112H100.68C92.05,100.36,88,90.12,88,80,88,62.65,102.41,48,119.46,48ZM16,160H40v40H16Zm203.43,8.21-38,16.18L119,200H56V155.31l22.63-22.62A15.86,15.86,0,0,1,89.94,128H140a12,12,0,0,1,0,24H112a8,8,0,0,0,0,16h32a8.32,8.32,0,0,0,1.79-.2l67-15.41.31-.08a8.6,8.6,0,0,1,6.3,15.9Z',
        'truck': 'M255.42,117l-14-35A15.93,15.93,0,0,0,226.58,72H192V64a8,8,0,0,0-8-8H32A16,16,0,0,0,16,72V184a16,16,0,0,0,16,16H49a32,32,0,0,0,62,0h50a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V120A7.94,7.94,0,0,0,255.42,117ZM192,88h34.58l9.6,24H192ZM32,72H176v64H32ZM80,208a16,16,0,1,1,16-16A16,16,0,0,1,80,208Zm81-24H111a32,32,0,0,0-62,0H32V152H176v12.31A32.11,32.11,0,0,0,161,184Zm31,24a16,16,0,1,1,16-16A16,16,0,0,1,192,208Zm48-24H223a32.06,32.06,0,0,0-31-24V128h48Z',
        'binoculars': 'M237.2,151.87v0a47.1,47.1,0,0,0-2.35-5.45L193.26,51.8a7.82,7.82,0,0,0-1.66-2.44,32,32,0,0,0-45.26,0A8,8,0,0,0,144,55V80H112V55a8,8,0,0,0-2.34-5.66,32,32,0,0,0-45.26,0,7.82,7.82,0,0,0-1.66,2.44L21.15,146.4a47.1,47.1,0,0,0-2.35,5.45v0A48,48,0,1,0,112,168V96h32v72a48,48,0,1,0,93.2-16.13ZM76.71,59.75a16,16,0,0,1,19.29-1v73.51a47.9,47.9,0,0,0-46.79-9.92ZM64,200a32,32,0,1,1,32-32A32,32,0,0,1,64,200ZM160,58.74a16,16,0,0,1,19.29,1l27.5,62.58A47.9,47.9,0,0,0,160,132.25ZM192,200a32,32,0,1,1,32-32A32,32,0,0,1,192,200Z',
        'users': 'M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z',
        'list-checks': 'M224,128a8,8,0,0,1-8,8H128a8,8,0,0,1,0-16h88A8,8,0,0,1,224,128ZM128,72h88a8,8,0,0,0,0-16H128a8,8,0,0,0,0,16Zm88,112H128a8,8,0,0,0,0,16h88a8,8,0,0,0,0-16ZM82.34,42.34,56,68.69,45.66,58.34A8,8,0,0,0,34.34,69.66l16,16a8,8,0,0,0,11.32,0l32-32A8,8,0,0,0,82.34,42.34Zm0,64L56,132.69,45.66,122.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0-11.32-11.32Zm0,64L56,196.69,45.66,186.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0-11.32-11.32Z',
        'notebook': 'M184,112a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h64A8,8,0,0,1,184,112Zm-8,24H112a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm48-88V208a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM48,208H72V48H48Zm160,0V48H88V208H208Z',
        'magic-wand': 'M48,64a8,8,0,0,1,8-8H72V40a8,8,0,0,1,16,0V56h16a8,8,0,0,1,0,16H88V88a8,8,0,0,1-16,0V72H56A8,8,0,0,1,48,64ZM184,192h-8v-8a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0v-8h8a8,8,0,0,0,0-16Zm56-48H224V128a8,8,0,0,0-16,0v16H192a8,8,0,0,0,0,16h16v16a8,8,0,0,0,16,0V160h16a8,8,0,0,0,0-16ZM219.31,80,80,219.31a16,16,0,0,1-22.62,0L36.68,198.63a16,16,0,0,1,0-22.63L176,36.69a16,16,0,0,1,22.63,0l20.68,20.68A16,16,0,0,1,219.31,80Zm-54.63,32L144,91.31l-96,96L68.68,208ZM208,68.69,187.31,48l-32,32L176,100.69Z',
        'eraser': 'M225,80.4,183.6,39a24,24,0,0,0-33.94,0L31,157.66a24,24,0,0,0,0,33.94l30.06,30.06A8,8,0,0,0,66.74,224H216a8,8,0,0,0,0-16h-84.7L225,114.34A24,24,0,0,0,225,80.4ZM108.68,208H70.05L42.33,180.28a8,8,0,0,1,0-11.31L96,115.31,148.69,168Zm105-105L160,156.69,107.31,104,161,50.34a8,8,0,0,1,11.32,0l41.38,41.38a8,8,0,0,1,0,11.31Z',
        'siren': 'M120,16V8a8,8,0,0,1,16,0v8a8,8,0,0,1-16,0Zm80,32a8,8,0,0,0,5.66-2.34l8-8a8,8,0,0,0-11.32-11.32l-8,8A8,8,0,0,0,200,48ZM50.34,45.66A8,8,0,0,0,61.66,34.34l-8-8A8,8,0,0,0,42.34,37.66Zm87,26.45a8,8,0,1,0-2.64,15.78C153.67,91.08,168,108.32,168,128a8,8,0,0,0,16,0C184,100.6,163.93,76.57,137.32,72.11ZM232,176v24a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V176a16,16,0,0,1,16-16V128a88,88,0,0,1,88.67-88c48.15.36,87.33,40.29,87.33,89v31A16,16,0,0,1,232,176ZM56,160H200V129c0-40-32.05-72.71-71.45-73H128a72,72,0,0,0-72,72Zm160,40V176H40v24H216Z',
        'users-three': 'M244.8,150.4a8,8,0,0,1-11.2-1.6A51.6,51.6,0,0,0,192,128a8,8,0,0,1-7.37-4.89,8,8,0,0,1,0-6.22A8,8,0,0,1,192,112a24,24,0,1,0-23.24-30,8,8,0,1,1-15.5-4A40,40,0,1,1,219,117.51a67.94,67.94,0,0,1,27.43,21.68A8,8,0,0,1,244.8,150.4ZM190.92,212a8,8,0,1,1-13.84,8,57,57,0,0,0-98.16,0,8,8,0,1,1-13.84-8,72.06,72.06,0,0,1,33.74-29.92,48,48,0,1,1,58.36,0A72.06,72.06,0,0,1,190.92,212ZM128,176a32,32,0,1,0-32-32A32,32,0,0,0,128,176ZM72,120a8,8,0,0,0-8-8A24,24,0,1,1,87.24,82a8,8,0,1,0,15.5-4A40,40,0,1,0,37,117.51,67.94,67.94,0,0,0,9.6,139.19a8,8,0,1,0,12.8,9.61A51.6,51.6,0,0,1,64,128,8,8,0,0,0,72,120Z',
        'stack': 'M230.91,172A8,8,0,0,1,228,182.91l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,36,169.09l92,53.65,92-53.65A8,8,0,0,1,230.91,172ZM220,121.09l-92,53.65L36,121.09A8,8,0,0,0,28,134.91l96,56a8,8,0,0,0,8.06,0l96-56A8,8,0,1,0,220,121.09ZM24,80a8,8,0,0,1,4-6.91l96-56a8,8,0,0,1,8.06,0l96,56a8,8,0,0,1,0,13.82l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,24,80Zm23.88,0L128,126.74,208.12,80,128,33.26Z',
        'magnifying-glass': 'M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z',
        'minus-circle': 'M176,128a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,128Zm56,0A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z',
        'arrow-clockwise': 'M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16H211.4L184.81,71.64l-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,0,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60L224,85.8V56a8,8,0,1,1,16,0Z',
        'arrow-u-up-left': 'M232,144a64.07,64.07,0,0,1-64,64H80a8,8,0,0,1,0-16h88a48,48,0,0,0,0-96H51.31l34.35,34.34a8,8,0,0,1-11.32,11.32l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,85.66,45.66L51.31,80H168A64.07,64.07,0,0,1,232,144Z',
        'chat-circle-dots': 'M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM84,116a12,12,0,1,0,12,12A12,12,0,0,0,84,116Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,172,116Zm60,12A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z',
        'user': 'M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z',
        'at': 'M128,24a104,104,0,0,0,0,208c21.51,0,44.1-6.48,60.43-17.33a8,8,0,0,0-8.86-13.33C166,210.38,146.21,216,128,216a88,88,0,1,1,88-88c0,26.45-10.88,32-20,32s-20-5.55-20-32V88a8,8,0,0,0-16,0v4.26a48,48,0,1,0,5.93,65.1c6,12,16.35,18.64,30.07,18.64,22.54,0,36-17.94,36-48A104.11,104.11,0,0,0,128,24Zm0,136a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z',
        'note': 'M88,96a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H96A8,8,0,0,1,88,96Zm8,40h64a8,8,0,0,0,0-16H96a8,8,0,0,0,0,16Zm32,16H96a8,8,0,0,0,0,16h32a8,8,0,0,0,0-16ZM224,48V156.69A15.86,15.86,0,0,1,219.31,168L168,219.31A15.86,15.86,0,0,1,156.69,224H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM48,208H152V160a8,8,0,0,1,8-8h48V48H48Zm120-40v28.7L196.69,168Z',
        'paper-plane-tilt': 'M227.32,28.68a16,16,0,0,0-15.66-4.08l-.15,0L19.57,82.84a16,16,0,0,0-2.49,29.8L102,154l41.3,84.87A15.86,15.86,0,0,0,157.74,248q.69,0,1.38-.06a15.88,15.88,0,0,0,14-11.51l58.2-191.94c0-.05,0-.1,0-.15A16,16,0,0,0,227.32,28.68ZM157.83,231.85l-.05.14,0-.07-40.06-82.3,48-48a8,8,0,0,0-11.31-11.31l-48,48L24.08,98.25l-.07,0,.14,0L216,40Z',
        'chats-circle': 'M232.07,186.76a80,80,0,0,0-62.5-114.17A80,80,0,1,0,23.93,138.76l-7.27,24.71a16,16,0,0,0,19.87,19.87l24.71-7.27a80.39,80.39,0,0,0,25.18,7.35,80,80,0,0,0,108.34,40.65l24.71,7.27a16,16,0,0,0,19.87-19.86ZM62,159.5a8.28,8.28,0,0,0-2.26.32L32,168l8.17-27.76a8,8,0,0,0-.63-6,64,64,0,1,1,26.26,26.26A8,8,0,0,0,62,159.5Zm153.79,28.73L224,216l-27.76-8.17a8,8,0,0,0-6,.63,64.05,64.05,0,0,1-85.87-24.88A79.93,79.93,0,0,0,174.7,89.71a64,64,0,0,1,41.75,92.48A8,8,0,0,0,215.82,188.23Z',
        'warning': 'M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z',
        'truck-trailer': 'M224,96.8V96a56.06,56.06,0,0,0-56-56h-8a16,16,0,0,0-16,16V176H128V72a8,8,0,0,0-8-8H16A16,16,0,0,0,0,80V184a32,32,0,0,0,56,21.13A32,32,0,0,0,111,192h82a32,32,0,0,0,63-8V136A40.07,40.07,0,0,0,224,96.8ZM160,56h8a40,40,0,0,1,40,40v8a8,8,0,0,0,8,8,24,24,0,0,1,24,24v20.31A31.71,31.71,0,0,0,224,152a32.06,32.06,0,0,0-31,24H160ZM112,80v96h-1a32,32,0,0,0-55-13.13,31.9,31.9,0,0,0-40-6.56V80ZM32,200a16,16,0,1,1,16-16A16,16,0,0,1,32,200Zm48,0a16,16,0,1,1,16-16A16,16,0,0,1,80,200Zm144,0a16,16,0,1,1,16-16A16,16,0,0,1,224,200Z',
        'ruler': 'M235.32,73.37,182.63,20.69a16,16,0,0,0-22.63,0L20.68,160a16,16,0,0,0,0,22.63l52.69,52.68a16,16,0,0,0,22.63,0L235.32,96A16,16,0,0,0,235.32,73.37ZM84.68,224,32,171.31l32-32,26.34,26.35a8,8,0,0,0,11.32-11.32L75.31,128,96,107.31l26.34,26.35a8,8,0,0,0,11.32-11.32L107.31,96,128,75.31l26.34,26.35a8,8,0,0,0,11.32-11.32L139.31,64l32-32L224,84.69Z',
        'sidebar-simple': 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z',
        'app-window': 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,160H40V56H216V200ZM80,84A12,12,0,1,1,68,72,12,12,0,0,1,80,84Zm40,0a12,12,0,1,1-12-12A12,12,0,0,1,120,84Z',
        'x': 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
        'map-pin': 'M128,64a40,40,0,1,0,40,40A40,40,0,0,0,128,64Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,128,128Zm0-112a88.1,88.1,0,0,0-88,88c0,31.4,14.51,64.68,42,96.25a254.19,254.19,0,0,0,41.45,38.3,8,8,0,0,0,9.18,0A254.19,254.19,0,0,0,174,200.25c27.45-31.57,42-64.85,42-96.25A88.1,88.1,0,0,0,128,16Zm0,206c-16.53-13-72-60.75-72-118a72,72,0,0,1,144,0C200,161.23,144.53,209,128,222Z',
        'coins-fill': 'M184,89.57V84c0-25.08-37.83-44-88-44S8,58.92,8,84v40c0,20.89,26.25,37.49,64,42.46V172c0,25.08,37.83,44,88,44s88-18.92,88-44V132C248,111.3,222.58,94.68,184,89.57ZM56,146.87C36.41,141.4,24,132.39,24,124V109.93c8.16,5.78,19.09,10.44,32,13.57Zm80-23.37c12.91-3.13,23.84-7.79,32-13.57V124c0,8.39-12.41,17.4-32,22.87Zm-16,71.37C100.41,189.4,88,180.39,88,172v-4.17c2.63.1,5.29.17,8,.17,3.88,0,7.67-.13,11.39-.35A121.92,121.92,0,0,0,120,171.41Zm0-44.62A163,163,0,0,1,96,152a163,163,0,0,1-24-1.75V126.46A183.74,183.74,0,0,0,96,128a183.74,183.74,0,0,0,24-1.54Zm64,48a165.45,165.45,0,0,1-48,0V174.4a179.48,179.48,0,0,0,24,1.6,183.74,183.74,0,0,0,24-1.54ZM232,172c0,8.39-12.41,17.4-32,22.87V171.5c12.91-3.13,23.84-7.79,32-13.57Z',
        'lightning-fill': 'M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z',
        'drop-fill': 'M174,47.75a254.19,254.19,0,0,0-41.45-38.3,8,8,0,0,0-9.18,0A254.19,254.19,0,0,0,82,47.75C54.51,79.32,40,112.6,40,144a88,88,0,0,0,176,0C216,112.6,201.49,79.32,174,47.75Zm9.85,105.59a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z',
        'fire-fill': 'M143.38,17.85a8,8,0,0,0-12.63,3.41l-22,60.41L84.59,58.26a8,8,0,0,0-11.93.89C51,87.53,40,116.08,40,144a88,88,0,0,0,176,0C216,84.55,165.21,36,143.38,17.85Zm40.51,135.49a57.6,57.6,0,0,1-46.56,46.55A7.65,7.65,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z',
        };
    }

    /**
     * Creates a decorative icon. Text next to it, a title or an aria-label names the control.
     * @param {string} name Phosphor icon name, '-fill' for the filled weight
     */
    function simIcon(name) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 256 256');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('class', 'lssw-sim-icon');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', simIconPaths()[name] ?? '');
        svg.append(path);
        return svg;
    }
    // Mission window designs ("skins", issue #132). A design only colours: every window layout reads the same skin
    // tokens, so each layout can wear each design. The player picks the design under Redesign and the layout under
    // Layout; syncStyle names the design in `data-lssw-design` on the body while a styled window shows.
    //
    // Skin tokens (light by default, with a dark set for the game's dark design where it differs):
    //   --sm-b100, --sm-b200, --sm-b300           base, secondary and raised surfaces
    //   --sm-tx, --sm-mut                         text and supporting text
    //   --sm-line, --sm-field                     separators and control borders
    //   --sm-primary, --sm-success, --sm-error, --sm-warning, --sm-info   accents, with
    //   --sm-*-c (text on the accent) and --sm-warning-t, --sm-info-t (accent as text on a surface)
    //   --sm-font                                 the font family; gameFont is the game's own
    //
    // To add a design: add its id to `missionDesigns` (01-core.js), its name under `strings.choices.missionDesign` in
    // every language, and a block below that sets every skin token for body[data-lssw-design="<id>"]. A layout uses
    // only these tokens for colour, so a new design needs no change in any layout, and a new layout none in any design.
    //
    // Layouts (issue #143) are `missionWindows` in 01-core.js: the game's own arrangement (Standard), LSS-Redesign's
    // (Custom, body.lssw-mission) and the SimModus window (body.lssw-sim). A new layout reads its colours from the skin
    // tokens, either directly like the SimModus window, or through the shared --lssw-* tokens they are handed to below.
    /**
     * The skin tokens of every design, for the elements that `design(id)` selects. The mission window and the mission
     * list (issue #146) share them, so a design looks the same in both.
     * @param {(id: string) => string} design
     */
    function missionSkinTokens(design) {
        // The game's own font, from its application stylesheet.
        const gameFont = '"Helvetica Neue", Helvetica, Arial, sans-serif';
        return `
            /* Standard: the game's own colours (its Bootstrap 3 palette and its dark theme, read from the game's
               application stylesheet) and the game's font. Contrast is the game's. */
            ${design('standard')} {
                --sm-b100: #fff; --sm-b200: #f5f5f5; --sm-b300: #e8e8e8;
                --sm-tx: #333; --sm-mut: #777;
                --sm-line: #ddd; --sm-field: #ccc;
                --sm-primary: #337ab7; --sm-primary-c: #fff;
                --sm-warning: #f0ad4e; --sm-warning-c: #fff; --sm-warning-t: #8a6d3b;
                --sm-success: #5cb85c; --sm-success-c: #fff;
                --sm-error: #d9534f; --sm-error-c: #fff;
                --sm-info: #5bc0de; --sm-info-t: #31708f;
                --sm-font: ${gameFont};
            }
            ${design('standard')}${nativeDark} {
                --sm-b100: #505050; --sm-b200: #404040; --sm-b300: #2b2b2b;
                --sm-tx: #fff; --sm-mut: #ddd;
                --sm-line: #3a3a3a; --sm-field: #252525;
                --sm-warning-t: #f0ad4e;
                --sm-error: #e74c3c;
                --sm-info: #3498db; --sm-info-t: #5bc0de;
            }
            /* Custom: LSS-Redesign's own palette (the shared --lssw-* tokens of 02-ui.js) and the game's font. */
            ${design('custom')} {
                --sm-b100: var(--lssw-surface); --sm-b200: var(--lssw-soft); --sm-b300: var(--lssw-raised);
                --sm-tx: var(--lssw-text); --sm-mut: var(--lssw-muted);
                --sm-line: var(--lssw-line); --sm-field: var(--lssw-control-line);
                --sm-primary: var(--lssw-focus); --sm-primary-c: var(--lssw-surface);
                --sm-warning: #f0ad4e; --sm-warning-c: #2b1d00; --sm-warning-t: var(--lssw-pause-text);
                --sm-success: var(--lssw-green); --sm-success-c: var(--lssw-surface);
                --sm-error: var(--lssw-red); --sm-error-c: var(--lssw-surface);
                --sm-info: #5bc0de; --sm-info-t: var(--lssw-link);
                --sm-font: ${gameFont};
            }
            /* SimModus: the SimDispatcher palette and font of the approved mockup (issue #131). */
            ${design('sim')} {
                --sm-b100: oklch(97% .008 260); --sm-b200: oklch(93% .013 260); --sm-b300: oklch(88% .018 260);
                --sm-tx: oklch(25% .038 260); --sm-mut: color-mix(in oklab, var(--sm-tx) 76%, transparent);
                --sm-line: #0000001a; --sm-field: #00000030;
                --sm-primary: oklch(50% .175 260); --sm-primary-c: oklch(97% .006 260);
                --sm-warning: oklch(65% .158 73); --sm-warning-c: oklch(18% .05 73); --sm-warning-t: oklch(46% .12 68);
                --sm-success: oklch(50% .15 145); --sm-success-c: oklch(97% .006 145);
                --sm-error: oklch(50% .205 25); --sm-error-c: oklch(97% .006 25);
                --sm-info: oklch(52% .155 220); --sm-info-t: oklch(40% .155 220);
                --sm-font: "Noto Sans", system-ui, sans-serif;
            }
            ${design('sim')}${nativeDark} {
                --sm-b100: oklch(25.33% .016 252.42); --sm-b200: oklch(23.26% .014 253.1); --sm-b300: oklch(21.15% .012 254.09);
                --sm-tx: oklch(97.807% .029 256.847); --sm-mut: color-mix(in oklab, var(--sm-tx) 64%, transparent);
                --sm-line: #ffffff12; --sm-field: #ffffff33;
                --sm-primary: #2f73a7; --sm-primary-c: oklch(98% .006 260);
                --sm-warning: oklch(82% .189 84.429); --sm-warning-c: oklch(13% .022 73); --sm-warning-t: var(--sm-warning);
                --sm-success: oklch(76% .177 163.223); --sm-success-c: oklch(13% .022 145);
                --sm-error: oklch(70% .191 22.216); --sm-error-c: oklch(0% 0 0);
                --sm-info: oklch(74% .16 232.661); --sm-info-t: var(--sm-info);
            }
        `;
    }

    function missionDesignStyles() {
        const design = id => `body[data-lssw-design="${id}"]`;
        // The game's own arrangement in another design: only colours change, nothing moves.
        const skin = 'body.lssw-mission-skin';
        // Under the container's id, so the skin outranks the game's id and dark theme rules.
        const inside = `${skin} #iframe-inside-container`;
        const accents = { primary: 'primary', success: 'success', danger: 'error', warning: 'warning', info: 'info' };
        return `
            ${missionSkinTokens(design)}
            /* The Custom layout and our own elements are drawn with the shared --lssw-* tokens. Every design but Custom,
               whose skin tokens come from them, hands its skin tokens down to them. */
            body[data-lssw-design]:not([data-lssw-design="custom"]),
            body[data-lssw-design]:not([data-lssw-design="custom"])${nativeDark} {
                --lssw-surface: var(--sm-b100); --lssw-soft: var(--sm-b200); --lssw-raised: var(--sm-b300);
                --lssw-text: var(--sm-tx); --lssw-muted: var(--sm-mut); --lssw-line: var(--sm-field);
                --lssw-focus: var(--sm-primary);
                --lssw-red: var(--sm-error); --lssw-green: var(--sm-success); --lssw-yellow: var(--sm-warning-t);
            }
            body.lssw-mission[data-lssw-design]:not([data-lssw-design="custom"]) {
                background: var(--sm-b200);
                font-family: var(--sm-font);
            }

            /* The game's own arrangement in a design: page, panels, tables, fields, buttons, labels, tabs and alerts take
               the skin tokens. Player colours (AAO buttons) and vehicle status colours stay the game's. */
            ${skin}, ${skin}${nativeDark} {
                background: var(--sm-b200);
                color: var(--sm-tx);
                font-family: var(--sm-font);
            }
            ${inside} :is(.mission_header_info, .panel, .panel-body, .panel-default, .well, .modal-content, .dropdown-menu,
                .list-group-item, .navbar, #mission_general_info, #mission_progress_info),
            ${skin} :is(#container_navbar_alarm, .navbar-fixed-bottom) {
                background: var(--sm-b100);
                border-color: var(--sm-line);
                color: var(--sm-tx);
            }
            ${inside} :is(.panel-heading, .panel-footer, .table > thead > tr > th, .table > thead > tr > td) {
                background: var(--sm-b300);
                background-image: none;
                border-color: var(--sm-line);
                color: var(--sm-tx);
            }
            ${inside} .table > :is(thead, tbody, tfoot) > tr > :is(th, td) { border-color: var(--sm-line); }
            ${inside} .table-striped > tbody > tr:nth-of-type(odd) { background: var(--sm-b200); }
            ${inside} .table-striped > tbody > tr:nth-of-type(even) { background: var(--sm-b100); }
            ${inside} :is(.text-muted, .help-block, small) { color: var(--sm-mut); }
            ${inside} a:not(.btn, .aao_btn, .label, .badge) { color: var(--sm-info-t); }
            ${inside} :is(.form-control, .input-group-addon, select, textarea, input:not([type="checkbox"], [type="radio"])) {
                background: var(--sm-b100);
                border-color: var(--sm-field);
                color: var(--sm-tx);
            }
            ${inside} .form-control::placeholder { color: var(--sm-mut); }
            ${inside} .btn.btn-default:not(.aao_btn) {
                background: var(--sm-b100);
                border-color: var(--sm-field);
                color: var(--sm-tx);
                text-shadow: none;
            }
            ${inside} .btn.btn-default:not(.aao_btn):is(:hover, :focus-visible, .active) { background: var(--sm-b300); }
            ${Object.entries(accents).map(([variant, token]) => `
                ${inside} .btn.btn-${variant}:not(.aao_btn) {
                    background: var(--sm-${token});
                    border-color: var(--sm-${token});
                    color: var(--sm-${token}-c) !important;
                    text-shadow: none;
                }
                ${inside} .btn.btn-${variant}:not(.aao_btn):is(:hover, :focus-visible, .active) {
                    background: color-mix(in oklab, var(--sm-${token}) 85%, #000);
                }
                ${inside} .label-${variant}, ${inside} .progress-bar-${variant} {
                    background-color: var(--sm-${token});
                    color: var(--sm-${token}-c);
                }
                ${inside} .alert-${variant} {
                    background: color-mix(in oklab, var(--sm-${token}) 16%, var(--sm-b100));
                    background-image: none;
                    border-color: var(--sm-${token});
                    color: var(--sm-tx);
                }
            `).join('')}
            ${inside} .btn .badge { background: var(--sm-b100); color: var(--sm-tx); }
            ${inside} .progress { background: var(--sm-b300); }
            ${inside} .nav-tabs { border-color: var(--sm-line); }
            ${inside} :is(.nav-tabs, .nav-pills) > li > a:not(.btn) { border-color: transparent; color: var(--sm-tx); }
            ${inside} :is(.nav-tabs, .nav-pills) > li > a:not(.btn):is(:hover, :focus-visible) { background: var(--sm-b300); }
            ${inside} :is(.nav-tabs, .nav-pills) > li.active > a:not(.btn) {
                background: var(--sm-primary);
                border-color: var(--sm-primary);
                color: var(--sm-primary-c);
            }
            ${inside} :focus-visible { outline: 2px solid var(--sm-primary); outline-offset: 1px; }
        `;
    }
    // Styles of the SimModus mission window (issue #131), following the approved mockup (design/sim-mode/mockup.html,
    // v7 with the audit fixes). Tokens follow the game's theme: the light set by default, the dark set with the game's
    // dark design. Status tiles keep the game's own building_list_fms_N colours.
    function simWindowStyles() {
        const root = 'body.lssw-sim #lssw-sim';
        return `
            body.lssw-sim { overflow: hidden; }
            body.lssw-sim #iframe-inside-container > :not(#lssw-sim, #lightbox_close_inside, #toast_layer, script, style),
            body.lssw-sim #iframe-bottom-content { display: none !important; }
            body.lssw-sim #lightbox_close_inside { position: fixed; top: 6px; right: 8px; z-index: 1001; }
            ${root} {
                --sm-badge: #c81e1e;
                position: fixed;
                inset: 0;
                z-index: 1000;
                display: grid;
                grid-template-rows: minmax(39px, auto) minmax(0, 1fr);
                grid-template-columns: minmax(0, 1fr);
                overflow: hidden;
                background: var(--sm-b100);
                color: var(--sm-tx);
                font-size: 14px;
                line-height: 1.4;
                font-family: var(--sm-font);
                container: sim-window / inline-size;
                color-scheme: light;
                text-align: start;
            }
            body.lssw-sim${nativeDark} #lssw-sim { color-scheme: dark; }
            ${root} *, ${root} *::before, ${root} *::after { box-sizing: border-box; }
            ${root} :is(h2, h3, p, ul, ol, table) { margin: 0; }
            ${root} a { color: inherit; }
            ${root} .lssw-sim-icon { width: 16px; height: 16px; flex: none; fill: currentColor; vertical-align: -3px; }
            ${root} button { font: inherit; color: inherit; }
            ${root} :is(button, a, input, textarea, [tabindex]):focus-visible { outline: 2px solid var(--sm-primary); outline-offset: 1px; }
            ${root} [hidden] { display: none !important; }
            ${root} .sm-vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
            ${root} .sm-sp { flex: 1; }
            ${root} .sm-mono { font-family: ui-monospace, Menlo, monospace; }

            /* top bar */
            ${root} .sm-top { position: relative; display: flex; align-items: stretch; min-width: 0; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); font-size: 12px; }
            body.lssw-sim:has(#lightbox_close_inside) #lssw-sim .sm-top { padding-right: 40px; }
            ${root} .sm-tb { position: relative; display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 0; background: none; color: var(--sm-tx); white-space: nowrap; cursor: pointer; font-size: 12px; }
            ${root} .sm-tb:hover:not(:disabled) { background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-tb:disabled { opacity: .4; cursor: default; }
            ${root} .sm-tb.sm-split { border-right: 1px solid var(--sm-line); }
            ${root} .sm-top .sm-cnt { background: var(--sm-b300); font-variant-numeric: tabular-nums; }
            ${root} .sm-coin { display: inline-flex; align-items: center; gap: 3px; padding: 0 5px; background: color-mix(in oklab, var(--sm-warning) 35%, transparent); color: oklch(30% .06 73); font: 600 11px ui-monospace, Menlo, monospace; }
            body.lssw-sim${nativeDark} #lssw-sim .sm-coin { background: color-mix(in oklab, var(--sm-warning) 22%, transparent); color: color-mix(in oklab, var(--sm-warning) 80%, white); }
            ${root} .sm-coin .lssw-sim-icon { width: 11px; height: 11px; }
            ${root} .sm-meta { display: flex; align-items: center; gap: 14px; padding: 0 14px; color: var(--sm-mut); white-space: nowrap; }
            ${root} .sm-meta b { color: var(--sm-tx); font-weight: 600; }
            ${root} .sm-pw { flex: 1; min-width: 0; padding: 0 28px; gap: 10px; overflow: hidden; }
            ${root} .sm-pw > .sm-rz { flex: none; }
            ${root} .sm-plan-meta { flex: 1; justify-content: center; gap: 12px; }
            ${root} .sm-prog { position: relative; flex: 1 1 120px; min-width: 48px; height: 6px; background: var(--sm-line); }
            ${root} .sm-prog > i { display: block; height: 100%; background: var(--sm-warning); }
            ${root} [data-tone="r"] .sm-prog > i { background: var(--sm-error); }
            ${root} [data-tone="g"] .sm-prog > i { background: var(--sm-success); }
            ${root} .sm-pct { position: absolute; left: 50%; top: 50%; translate: -50% -50%; padding: 0 22px; opacity: 0; transition: opacity .15s;
                background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--sm-b200) 88%, transparent) 32%, color-mix(in oklab, var(--sm-b200) 88%, transparent) 68%, transparent);
                color: var(--sm-tx); font: 600 12px/16px ui-monospace, Menlo, monospace; }
            ${root} .sm-pw:hover .sm-pct { opacity: 1; }
            ${root} .sm-rz { margin-left: 18px; }
            /* the game's message after a dispatch: a strip under the top bar, as wide as the window, over the content for a moment */
            ${root} .sm-note { position: absolute; top: 100%; left: 0; right: 0; z-index: 5; display: flex; align-items: center; gap: 4px; min-height: 36px; padding: 4px 6px 4px 10px; overflow: hidden;
                background: var(--sm-b100); color: var(--sm-tx); border-left: 3px solid var(--sm-tone); border-bottom: 1px solid var(--sm-line); box-shadow: 0 3px 8px #0000002e; font-size: 12.5px; animation: sm-note-in .15s ease-out; }
            ${root} .sm-note:not([data-tone]) { width: 1px; height: 1px; min-height: 0; padding: 0; border: 0; clip-path: inset(50%); animation: none; }
            ${root} .sm-note[data-tone="g"] { --sm-tone: var(--sm-success); }
            ${root} .sm-note[data-tone="r"] { --sm-tone: var(--sm-error); }
            ${root} .sm-note[data-tone="b"] { --sm-tone: var(--sm-info); }
            ${root} .sm-note-m { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; }
            ${root} .sm-note-m > .lssw-sim-icon { color: var(--sm-tone); }
            ${root} .sm-note-t { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 15px; overflow-wrap: anywhere; }
            /* Pointer or keyboard on the strip shows a shortened message in full. */
            ${root} .sm-note:is(:hover, :focus-within) .sm-note-t { display: block; }
            ${root} .sm-note-x { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 3px; background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-note-x:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-note-x .lssw-sim-icon { width: 13px; height: 13px; }
            ${root} .sm-note[data-run]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--sm-tone); opacity: .45; transform-origin: left; animation: sm-note-run 5s linear forwards; }
            ${root} .sm-note:is(:hover, :focus-within)::after { animation-play-state: paused; }
            @keyframes sm-note-in { from { opacity: 0; } }
            @keyframes sm-note-run { to { transform: scaleX(0); } }
            ${root} .sm-gen { display: flex; align-items: center; gap: 5px; color: var(--sm-tx); }
            ${root} .sm-ulink { display: inline-block; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-height: 24px; line-height: 22px;
                padding: 1px 4px; margin-left: -2px; border-radius: 3px; color: var(--sm-mut); text-decoration: none; cursor: pointer; transition: color .15s, background-color .15s; }
            ${root} .sm-ulink:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); text-decoration: underline; text-decoration-color: color-mix(in oklab, var(--sm-tx) 35%, transparent); text-underline-offset: 3px; }
            ${root} .sm-state { display: flex; align-items: center; gap: 6px; padding: 0 16px; font-weight: 600; font-size: 14px; white-space: nowrap; }
            ${root} .sm-state[data-tone="y"] { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-state[data-tone="r"] { background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-state[data-tone="g"] { background: var(--sm-success); color: var(--sm-success-c); }
            ${root} .sm-state[data-tone="b"] { background: var(--sm-info); color: oklch(15% .03 230); }
            ${root} .sm-mid { display: flex; align-items: center; padding: 0 12px; font: 600 14px ui-monospace, Menlo, monospace; white-space: nowrap; }
            ${root} .sm-std { display: flex; align-items: center; padding: 0 10px; border: 0; border-left: 1px solid var(--sm-line); background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-std:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }

            /* body */
            ${root} .sm-bd { display: grid; grid-template-columns: 400px minmax(0, 1fr); min-height: 0; }
            ${root} .sm-left { position: relative; min-height: 0; overflow: auto; scrollbar-width: thin; background: var(--sm-b200); border-right: 4px solid var(--sm-b300); }
            ${root} .sm-sh { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 2px 8px; min-height: 36px; padding: 6px 10px; border-bottom: 1px solid var(--sm-line); font-weight: 700; font-size: 13px; }
            ${root} .sm-sh > h2 { font: inherit; }
            ${root} .sm-sh small { color: var(--sm-mut); font-weight: 400; font-size: 12px; }
            ${root} .sm-sh small .lssw-sim-icon { width: 12px; height: 12px; vertical-align: -1px; }
            ${root} .sm-sh.sm-alert { box-shadow: inset 3px 0 0 var(--sm-error); }
            ${root} .sm-sb { padding: 8px 10px 12px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-title { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
            ${root} .sm-title .sm-ic { width: 40px; height: 40px; flex: none; display: grid; place-items: center; background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-title .sm-ic[data-tone="y"] { background: var(--sm-warning); }
            ${root} .sm-title .sm-ic[data-tone="g"] { background: var(--sm-success); }
            ${root} .sm-title .sm-ic[data-tone="b"] { background: var(--sm-info); }
            ${root} .sm-title .sm-ic img { max-width: 32px; max-height: 32px; }
            ${root} .sm-title b { display: block; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; }
            ${root} .sm-title small { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tl { font-size: 11px; padding: 0 6px; margin-left: 6px; border: 1px solid var(--sm-field); color: var(--sm-mut); white-space: nowrap; }
            ${root} .sm-help { margin-left: auto; display: grid; place-items: center; width: 28px; height: 28px; flex: none; border: 0; background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-help:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-fld { position: relative; min-height: 28px; margin-bottom: 6px; padding: 4px 10px; display: flex; align-items: center; gap: 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); font-size: 12px; overflow-wrap: break-word; }
            ${root} .sm-fld > :not(.sm-l, .sm-lk) { min-width: 0; }
            ${root} .sm-fld .sm-l { flex: none; max-width: 70%; color: var(--sm-mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-fld .sm-lk { margin-left: auto; flex: none; color: var(--sm-mut); }
            ${root} .sm-fld.sm-fo { flex-wrap: wrap; gap: 0 8px; padding-right: 36px; }
            ${root} .sm-fld.sm-fo .sm-l { width: 100%; font-size: 11px; }
            ${root} .sm-fld.sm-fo .sm-lk { position: absolute; right: 10px; top: 50%; translate: 0 -50%; }
            ${root} .sm-fld a { color: var(--sm-tx); text-decoration: none; font-weight: 600; }
            ${root} .sm-fld a:hover { text-decoration: underline; }
            /* The folded rows about the mission type: a header bar like SimDispatcher's folding sections (12px/600, a step darker than its
               surface, the arrow on the right), as tall as a field. */
            ${root} .sm-ttoggle { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; margin-bottom: 6px; padding: 4px 10px; border: 0; border-bottom: 1px solid var(--sm-line); background: var(--sm-b300); color: var(--sm-tx); font: inherit; font-size: 12px; font-weight: 600; text-align: left; cursor: pointer; }
            ${root} .sm-ttoggle:hover { background: color-mix(in oklab, var(--sm-tx) 6%, var(--sm-b300)); }
            ${root} .sm-ttoggle .sm-ic2 { display: inline-flex; margin-left: auto; color: var(--sm-mut); }
            ${root} .sm-tmore .sm-fld a { text-decoration: underline; text-decoration-color: color-mix(in oklab, currentColor 40%, transparent); text-underline-offset: 2px; }
            ${root} .sm-ok-ic { color: var(--sm-success); }
            ${root} .sm-coin-ic { color: var(--sm-warning-t); }
            ${root} .sm-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
            ${root} .sm-need { width: 100%; border-collapse: collapse; font-size: 13px; }
            ${root} .sm-need td { padding: 5px 0; border-bottom: 1px solid var(--sm-line); vertical-align: top; }
            ${root} .sm-need td:last-child { padding-left: 8px; text-align: right; white-space: nowrap; font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-need .lssw-sim-icon { width: 13px; height: 13px; vertical-align: -2px; margin-right: 4px; }
            ${root} .sm-miss { color: var(--sm-error); }
            ${root} .sm-pend { color: var(--sm-warning-t); }
            ${root} .sm-ok { color: var(--sm-success); }
            ${root} .sm-need .sm-mut { color: var(--sm-mut); }
            ${root} .sm-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
            ${root} .sm-sg { min-height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid var(--sm-field); background: var(--sm-b100); font-size: 13px; font-weight: 600; cursor: pointer; text-align: start; }
            ${root} .sm-sg .sm-k { width: 18px; height: 18px; flex: none; display: grid; place-items: center; border: 1.5px solid currentColor; font: 700 11px system-ui; }
            ${root} .sm-sg.sm-sig { color: var(--sm-error); }
            ${root} .sm-sg.sm-sig[aria-pressed="true"] { background: var(--sm-error); color: var(--sm-error-c); border-color: var(--sm-error); }
            ${root} .sm-sg.sm-nos[aria-pressed="true"] { background: var(--sm-warning); color: var(--sm-warning-c); border-color: var(--sm-warning); }
            ${root} .sm-tlink { display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 4px 6px; margin-right: -6px; border: 0; border-radius: 3px; background: none; color: var(--sm-mut); font-size: 12px; font-weight: 500; cursor: pointer; }
            ${root} .sm-tlink:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-tlink .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-psum { display: flex; gap: 8px; flex-wrap: wrap; font-size: 12px; }
            ${root} .sm-psum span { padding: 2px 8px; border: 1px solid var(--sm-field); }
            ${root} .sm-psum .sm-r { border-color: var(--sm-error); color: var(--sm-error); }
            ${root} .sm-care { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 4px; color: var(--sm-mut); font-size: 12.5px; }
            ${root} .sm-care b { color: var(--sm-tx); }
            ${root} .sm-care .lssw-sim-icon { width: 17px; height: 17px; margin-top: 1px; color: var(--sm-info); }
            ${root} .sm-wl { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; font-size: 12.5px; }
            ${root} .sm-wl .lssw-sim-icon { color: var(--sm-info); }
            ${root} .sm-wl b { font: 600 12.5px ui-monospace, Menlo, monospace; }
            ${root} .sm-wl .sm-miss { margin-left: auto; font: 600 12px ui-monospace, Menlo, monospace; }
            ${root} .sm-wbar { height: 8px; margin-bottom: 10px; display: flex; background: var(--sm-b300); }
            ${root} .sm-wbar i { display: block; height: 100%; background: var(--sm-info); }
            ${root} .sm-wbar i.sm-p { opacity: .8; background: repeating-linear-gradient(135deg, var(--sm-info) 0 4px, transparent 4px 8px); }
            ${root} .sm-kv { display: grid; grid-template-columns: 86px 1fr; gap: 4px 8px; align-items: center; font-size: 12px; }
            ${root} .sm-kv > span { color: var(--sm-mut); }
            ${root} .sm-mini { display: flex; gap: 4px; flex-wrap: wrap; }
            ${root} .sm-mini span { padding: 1px 6px; background: var(--sm-b100); border: 1px solid var(--sm-line); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-mini span.sm-ok { color: var(--sm-success); }
            ${root} .sm-mini span.sm-miss { color: var(--sm-error); border-color: color-mix(in oklab, var(--sm-error) 50%, transparent); }
            ${root} .sm-facts { margin-top: 6px; }
            ${root} .sm-lrail { display: none; }

            /* right: tabs and panes */
            ${root} .sm-right { display: grid; grid-template-rows: minmax(35px, auto) minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); min-width: 0; min-height: 0; }
            ${root} .sm-tabs { display: flex; min-width: 0; overflow: hidden; background: var(--sm-b300); }
            ${root} .sm-tab { position: relative; display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 0; background: none; color: var(--sm-mut); white-space: nowrap; cursor: pointer; font-size: 14px; }
            ${root} .sm-tab:hover { color: var(--sm-tx); }
            ${root} .sm-tab[aria-selected="true"] { background: var(--sm-b100); color: var(--sm-tx); }
            ${root} .sm-cnt { padding: 0 5px; background: var(--sm-b200); color: var(--sm-tx); font: 700 11px/16px system-ui; }
            ${root} .sm-cnt.sm-w { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-cnt.sm-e { background: var(--sm-badge); color: #fff; font-size: 12px; }
            ${root} .sm-cnt:empty { display: none; }
            @keyframes sm-tab-alarm { 50% { color: var(--sm-tx); } }
            ${root} .sm-tab[data-alarm] { color: var(--sm-error); }
            ${root} .sm-tab[data-alarm] > :is(.lssw-sim-icon, .sm-lb) { animation: sm-tab-alarm 1s steps(2, jump-none) infinite; }
            ${root} .sm-pane { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); min-width: 0; min-height: 0; overflow: hidden; }
            ${root} .sm-pane > * { min-width: 0; }
            ${root} .sm-scroll { min-height: 0; overflow: auto; }
            ${root} .sm-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-height: 44px; padding: 6px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-bar .sm-t { font-weight: 700; line-height: 20px; }
            ${root} .sm-bar .sm-m { color: var(--sm-mut); font-size: 12px; line-height: 20px; }
            ${root} .sm-vg { display: inline-flex; align-items: center; gap: 8px; margin-left: 12px; color: var(--sm-mut); font-size: 12px; white-space: nowrap; }
            ${root} .sm-vg { min-width: 0; flex: 0 1 auto; overflow: hidden; }
            ${root} .sm-vg > span:last-child { overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-vg .sm-miss { font-weight: 600; }
            ${root} .sm-bar > .sm-sp { flex: 1 0 0; }
            ${root} .sm-actbar { flex-wrap: nowrap; }
            ${root} .sm-actbar > :not(.sm-vg, .sm-sp) { flex: none; }
            /* The buttons keep their place at the right edge; only the missing list shrinks, and its title holds the full list. */
            ${root} .sm-actbar .sm-vg { flex: 0 1 auto; }
            ${root} .sm-btn { height: 28px; padding: 0 12px; border: 0; border-radius: 0; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; cursor: pointer;
                background: color-mix(in oklab, var(--sm-tx) 10%, transparent); color: var(--sm-tx); font: 600 12px "Noto Sans", system-ui, sans-serif; text-decoration: none; }
            ${root} .sm-btn:hover:not(:disabled) { background: color-mix(in oklab, var(--sm-tx) 16%, transparent); }
            ${root} .sm-btn:disabled { cursor: default; color: color-mix(in oklab, var(--sm-tx) 30%, transparent); }
            ${root} .sm-btn.sm-y { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-btn.sm-b { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-btn.sm-g { background: var(--sm-success); color: var(--sm-success-c); }
            ${root} .sm-btn.sm-r { background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-btn:is(.sm-y, .sm-b, .sm-g, .sm-r):hover:not(:disabled) { filter: brightness(1.08); }
            ${root} .sm-btn:is(.sm-y, .sm-b, .sm-g, .sm-r):disabled { filter: saturate(.3); opacity: .6; }
            ${root} .sm-btn.sm-sq { width: 28px; padding: 0; justify-content: center; }
            ${root} .sm-btn.sm-vs { box-shadow: inset 0 0 0 1px var(--sm-primary); }
            ${root} .sm-btn.sm-on2 { background: color-mix(in oklab, var(--sm-primary) 30%, transparent); }
            ${root} .sm-btn.sm-fr { background: color-mix(in oklab, var(--sm-warning) 25%, transparent); color: var(--sm-warning-c); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--sm-warning) 55%, transparent); }
            body.lssw-sim${nativeDark} #lssw-sim .sm-btn.sm-fr { background: color-mix(in oklab, var(--sm-warning) 16%, transparent); color: var(--sm-warning); }
            ${root} .sm-btn.sm-fr.sm-sq { width: auto; min-width: 36px; padding: 0 6px; gap: 0; }
            ${root} .sm-btn.sm-fr[data-shared]::after { content: "✓"; margin-left: 2px; font-size: 11px; }
            ${root} .sm-frg { display: inline-flex; gap: 1px; }
            ${root} .sm-vsep { width: 1px; height: 22px; margin: 0 2px; background: var(--sm-line); }
            @property --sm-aura { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
            @keyframes sm-aura-spin { to { --sm-aura: 360deg; } }
            ${root} .sm-aura { position: relative; display: inline-block; padding: 1px; color: var(--sm-warning); }
            ${root} .sm-aura[data-live] { background: conic-gradient(from var(--sm-aura), transparent 225deg, currentColor); animation: sm-aura-spin 6s linear infinite; }
            ${root} .sm-aura[data-live]::before, ${root} .sm-aura[data-live]::after { content: ""; position: absolute; inset: 0; z-index: 0; background: inherit; animation: inherit; opacity: .7; filter: blur(4px); }
            ${root} .sm-aura[data-live]::after { opacity: .3; filter: blur(16px); }
            ${root} .sm-aura > * { position: relative; z-index: 1; }

            /* AAO */
            ${root} .sm-aaop { border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-ah { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 2px; min-height: 34px; padding: 5px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-ah .sm-l { display: flex; align-items: center; gap: 4px; margin-right: 8px; color: var(--sm-mut); font-size: 12px; font-weight: 700; }
            ${root} .sm-ah .sm-l .lssw-sim-icon { width: 14px; height: 14px; }
            ${root} .sm-at { height: 24px; display: inline-flex; align-items: center; gap: 5px; padding: 0 9px; border: 0; background: none; color: var(--sm-mut); font-size: 12px; cursor: pointer; }
            ${root} .sm-at small { font: 600 10.5px ui-monospace, Menlo, monospace; }
            ${root} .sm-at[aria-pressed="true"] { color: var(--sm-tx); box-shadow: inset 0 -2px 0 var(--sm-primary); font-weight: 600; }
            ${root} .sm-as { flex: 0 1 150px; min-width: 90px; height: 24px; margin-left: 10px; display: flex; align-items: center; gap: 6px; padding: 0 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-mut); font-size: 12px; }
            ${root} :is(.sm-as, .sm-search) input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: var(--sm-tx); font: inherit; outline: none; }
            ${root} :is(.sm-as, .sm-search):focus-within { outline: 2px solid var(--sm-primary); outline-offset: -1px; }
            ${root} .sm-aao-collapse { margin-left: auto; }
            /* One row of rules until the player shows more, so the list below never moves when the rules arrive. */
            ${root} .sm-abx { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-height: 40px; padding: 7px 10px; }
            /* Rules past the row stay rendered so their hotkeys keep working, but out of sight and out of the tab order. */
            ${root} .sm-abx > .sm-off { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); pointer-events: none; }
            ${root} .sm-aem { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-spin { display: inline-block; width: 11px; height: 11px; flex: none; border: 2px solid color-mix(in oklab, var(--sm-tx) 15%, transparent); border-top-color: var(--sm-primary); border-radius: 50%; animation: sm-spin .8s linear infinite; }
            @keyframes sm-spin { to { transform: rotate(1turn); } }
            ${root} .sm-sk { display: block; height: 10px; border-radius: 5px; --sm-sk: color-mix(in oklab, var(--sm-tx) 9%, transparent); background: linear-gradient(90deg, var(--sm-sk) 0 30%, color-mix(in oklab, var(--sm-tx) 18%, transparent) 50%, var(--sm-sk) 70% 100%) 0 0 / 300% 100%; animation: sm-sk 1.4s linear infinite; }
            @keyframes sm-sk { from { background-position: 100% 0; } to { background-position: 0 0; } }
            ${root} .sm-skr { flex: 1; display: flex; align-items: center; height: 26px; }
            ${root} .sm-skr .sm-sk { width: 100%; }
            ${root} .sm-ab1 { height: 26px; max-width: 250px; display: inline-flex; align-items: center; gap: 6px; padding: 0 4px 0 8px; border: 0; white-space: nowrap; cursor: pointer;
                background: color-mix(in oklab, var(--sm-tx) 10%, transparent); color: var(--sm-tx); font: 500 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-ab1 .sm-nm { overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-ab1 .sm-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--sm-success); box-shadow: 0 0 0 1px #0004; }
            ${root} .sm-ab1 .sm-dot[data-a="part"] { background: var(--sm-warning); }
            ${root} .sm-ab1 .sm-dot[data-a="no"] { background: var(--sm-error); }
            ${root} .sm-ab1 .sm-dot[data-a="unknown"] { display: none; }
            ${root} .sm-ab1 kbd { padding: 0 4px; border: 1px solid currentColor; border-radius: 3px; background: none; color: inherit; box-shadow: none; font: 700 10px ui-monospace, Menlo, monospace; }
            ${root} .sm-ab1[data-na] { background: transparent !important; color: var(--sm-mut) !important; box-shadow: inset 0 0 0 1px var(--sm-field); }
            ${root} .sm-ab1.sm-more { padding: 0 8px; background: transparent; color: oklch(42% .17 260); font-weight: 600; }
            body.lssw-sim${nativeDark} #lssw-sim .sm-ab1.sm-more { color: var(--sm-info); }

            /* grids */
            ${root} .sm-grid { font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-gh, ${root} .sm-u { display: grid; grid-template-columns: 50px minmax(150px, 360px) minmax(130px, 300px) minmax(130px, 1fr) 44px; align-items: center; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-gh { height: 34px; background: var(--sm-b100); font-size: 12.5px; font-weight: 500; }
            ${root} .sm-gh > span:nth-child(2) { padding-left: 10px; }
            ${root} .sm-u { min-height: 42px; font-size: 14px; }
            ${root} .sm-u > * { min-width: 0; }
            ${root} .sm-s { position: relative; align-self: stretch; display: grid; place-items: center; margin: 0; border-radius: 0; font: 700 20px "IBM Plex Sans", system-ui, sans-serif; }
            /* The tile keeps the game's status colours (building_list_fms_N) but fills its cell. */
            ${root} .sm-s.building_list_fms { display: grid !important; width: auto; height: auto; min-height: 42px; margin: 0; padding: 0; border-radius: 0; font-size: 20px; line-height: 1; }
            ${root} .sm-n { padding: 0 10px; line-height: 1.15; }
            ${root} .sm-u > .sm-st { padding-right: 10px; }
            ${root} .sm-n b, ${root} .sm-n small, ${root} .sm-u > .sm-st { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            ${root} .sm-n b { font-weight: 600; }
            ${root} .sm-n small { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-e { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-e b { color: var(--sm-tx); font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-x { align-self: stretch; display: grid; place-items: center; border: 0; background: none; cursor: pointer; }
            ${root} .sm-x .lssw-sim-icon { width: 18px; height: 18px; }
            ${root} .sm-x:hover { background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-x.sm-rm { color: var(--sm-warning-t); }
            ${root} .sm-x.sm-add { color: var(--sm-success); }
            ${root} .sm-u.sm-fit { box-shadow: inset 3px 0 0 var(--sm-success); }
            ${root} .sm-u.sm-fit .sm-n small::before { content: var(--sm-fit-label); color: var(--sm-success); font-weight: 600; }
            ${root} .sm-u.sm-sugg { box-shadow: inset 3px 0 0 var(--sm-primary); }
            ${root} .sm-u.sm-gap { background: color-mix(in oklab, var(--sm-error) 10%, transparent); }
            ${root} .sm-u.sm-gap .sm-n b { color: var(--sm-error); }
            ${root} .sm-u.sm-gap .sm-s { background: var(--sm-b300); color: var(--sm-mut); }
            ${root} .sm-vtag { margin-left: 6px; padding: 0 5px; background: color-mix(in oklab, var(--sm-primary) 25%, transparent); color: var(--sm-tx); font: 600 10.5px system-ui; vertical-align: 1px; }
            ${root} .sm-cell { display: contents; }
            ${root} .sm-e .sm-chp + .sm-chp { margin-left: 4px; }
            ${root} .sm-chp.sm-intime { color: var(--sm-success); background: color-mix(in oklab, var(--sm-success) 16%, transparent); }
            ${root} .sm-chp.sm-late { color: var(--sm-error); background: color-mix(in oklab, var(--sm-error) 16%, transparent); }
            /* The game's dark theme colours every table; ours take their colours from the tokens. */
            ${root} :is(table, tbody, tr, td, th) { background: transparent; color: inherit; }
            ${root} .sm-grp { min-height: 26px; display: flex; align-items: center; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-filt { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 44px; padding: 6px 10px; border-top: 4px solid var(--sm-b300); border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-chip { min-height: 24px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border: 0; background: none; color: var(--sm-mut); font-size: 12px; cursor: pointer; }
            ${root} .sm-chip[aria-pressed="true"] { background: var(--sm-primary); color: var(--sm-primary-c); font-weight: 600; }
            ${root} .sm-search { flex: 1 1 180px; height: 28px; display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-more-v { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-info) 8%, transparent); color: var(--sm-mut); font-size: 12.5px; }
            ${root} .sm-more-v > .lssw-sim-icon { color: var(--sm-info); }
            ${root} .sm-more-v b { color: var(--sm-tx); }
            ${root} .sm-more-v .sm-btn { margin-left: auto; }
            ${root} .sm-empty { padding: 16px 12px; color: var(--sm-mut); font-size: 13px; }

            /* assigned */
            ${root} .sm-wc .sm-gh, ${root} .sm-wc .sm-u { grid-template-columns: 50px 34px minmax(150px, 340px) minmax(130px, 280px) 90px minmax(200px, 1fr) 44px; }
            ${root} .sm-cc { display: grid; place-items: center; }
            ${root} .sm-own { display: inline-flex; align-items: center; gap: 4px; margin: -5px 0 -5px 6px; padding: 5px; border-radius: 3px; color: var(--sm-mut); font-size: 12px; font-weight: 400; vertical-align: 1px; cursor: help; }
            ${root} .sm-own .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-own em { display: none; font-style: normal; }
            ${root} .sm-own:is(:hover, :focus-visible) { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-own:is(:hover, :focus-visible) em { display: inline; }
            ${root} .sm-fst { color: var(--sm-mut); }
            ${root} .sm-wc .sm-u .sm-ulink { max-width: 100%; margin-left: -4px; padding: 4px 6px; color: var(--sm-tx); }
            ${root} .sm-crew { display: flex; align-items: center; gap: 5px; font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-crew .lssw-sim-icon { width: 14px; height: 14px; color: var(--sm-mut); }
            ${root} .sm-crew small { margin-left: -5px; color: var(--sm-mut); font-weight: 400; }
            ${root} .sm-crew.sm-low { color: var(--sm-warning-t); }
            ${root} .sm-chp { display: inline-flex; align-items: center; gap: 5px; margin-right: 6px; padding: 1px 6px; white-space: nowrap; font: 600 12px ui-monospace, Menlo, monospace; }
            ${root} .sm-chp small { font: 500 11px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-chp.sm-an { background: color-mix(in oklab, #f3d470 35%, transparent); color: var(--sm-tx); }
            ${root} .sm-chp.sm-ok2 { background: color-mix(in oklab, var(--sm-success) 22%, transparent); color: var(--sm-success); }
            @keyframes sm-s5 { 50% { background-color: color-mix(in oklab, #ff0000 38%, transparent); } }
            ${root} .sm-u.sm-s5row { background: color-mix(in oklab, #ff0000 18%, transparent); animation: sm-s5 1.5s ease-in-out 5; }
            ${root} .sm-plan { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-info) 14%, transparent); font-size: 12.5px; }
            ${root} .sm-plan b { color: var(--sm-info-t); }
            ${root} .sm-plan .lssw-sim-icon { color: var(--sm-info); }

            /* patients */
            ${root} .sm-mgrp { min-height: 30px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-manv { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-error) 14%, transparent); font-size: 13px; }
            ${root} .sm-manv b { color: color-mix(in oklab, var(--sm-error) 80%, var(--sm-tx)); }
            ${root} .sm-manv .lssw-sim-icon { color: var(--sm-error); }
            ${root} .sm-ph2, ${root} .sm-pr { display: grid; grid-template-columns: 8px minmax(120px, 1.1fr) minmax(140px, 1.3fr) minmax(120px, 1.4fr); align-items: center; border-bottom: 1px solid var(--sm-line); font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-ph2 { height: 34px; background: var(--sm-b100); font-size: 12.5px; font-weight: 500; }
            ${root} .sm-ph2 > span:nth-child(2) { padding-left: 10px; }
            ${root} .sm-pr { min-height: 46px; font-size: 14px; }
            ${root} .sm-pr > .sm-pst { align-self: stretch; }
            ${root} .sm-pr .sm-nm { padding: 0 10px; font-weight: 600; overflow-wrap: anywhere; }
            ${root} .sm-pr .sm-nm small { display: block; color: var(--sm-mut); font-size: 12px; font-weight: 400; }
            ${root} .sm-pb { position: relative; height: 8px; margin-right: 16px; background: var(--sm-b300); }
            ${root} .sm-pb i { display: block; height: 100%; }
            ${root} .sm-pbl { margin-top: 3px; color: var(--sm-mut); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-nd { display: flex; flex-wrap: wrap; gap: 4px; }
            ${root} .sm-nd span { padding: 1px 6px; border: 1px solid var(--sm-error); color: var(--sm-error); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-nd span.sm-none { border-color: transparent; color: var(--sm-mut); }
            ${root} .sm-nd span.sm-ok { border-color: transparent; color: var(--sm-success); font: 500 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-pstat { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 10px 12px 8px; }
            ${root} .sm-ps { display: flex; align-items: baseline; gap: 8px; padding: 6px 10px; background: var(--sm-b200); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-ps b { color: var(--sm-tx); font: 700 20px ui-monospace, Menlo, monospace; }
            ${root} .sm-ps.sm-r b { color: var(--sm-error); }
            ${root} .sm-ps.sm-y b { color: var(--sm-warning-t); }
            ${root} .sm-ps.sm-g b { color: var(--sm-success); }
            ${root} .sm-psbar { grid-column: 1 / -1; display: flex; height: 6px; background: var(--sm-b300); }
            ${root} .sm-psbar i { display: block; height: 100%; }
            ${root} .sm-pg { width: 100%; display: grid; grid-template-columns: 28px 6px 54px minmax(0, 1fr) minmax(0, 190px); align-items: center; min-height: 38px; border: 0; border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); color: var(--sm-tx); font-size: 13.5px; text-align: start; cursor: pointer; }
            ${root} .sm-pgr { display: flex; align-items: center; gap: 8px; padding-right: 10px; border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-pgr > .sm-pg { flex: 1; min-width: 0; border-bottom: 0; }
            ${root} .sm-pgv { flex: none; width: 190px; justify-content: center; }
            ${root} .sm-pgv.sm-off { visibility: hidden; }
            ${root} .sm-pg[aria-expanded="true"] { background: var(--sm-b100); }
            ${root} .sm-pg > .lssw-sim-icon { justify-self: center; color: var(--sm-mut); }
            ${root} .sm-pg .sm-pgs { height: 22px; }
            ${root} .sm-pg b { padding-right: 10px; text-align: right; font: 700 14px ui-monospace, Menlo, monospace; }
            ${root} .sm-pmore { min-height: 28px; display: flex; align-items: center; padding-left: 50px; border-bottom: 1px solid var(--sm-line); color: var(--sm-info-t); font-size: 12px; }
            ${root} .sm-bt { display: grid; gap: 6px; align-content: start; padding: 8px 14px 12px; font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-btk { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 4px; }
            ${root} .sm-kpi { flex: 1 1 160px; display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--sm-b200); }
            ${root} .sm-kpi b { font: 700 22px ui-monospace, Menlo, monospace; }
            ${root} .sm-kpi span { font-size: 12.5px; line-height: 1.2; }
            ${root} .sm-btr { display: grid; grid-template-columns: minmax(120px, 190px) minmax(80px, 1fr) 80px; align-items: center; gap: 10px; min-height: 28px; font-size: 13.5px; }
            ${root} .sm-btr .sm-pb { margin: 0; }
            ${root} .sm-btr b { text-align: right; font: 600 13px ui-monospace, Menlo, monospace; }

            /* actions */
            ${root} .sm-mx { display: grid; grid-template-columns: 190px minmax(0, 1fr); min-height: 0; }
            ${root} .sm-rail { padding: 8px 0; background: var(--sm-b200); border-right: 1px solid var(--sm-line); overflow: auto; }
            ${root} .sm-rail button { width: 100%; height: 32px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; border: 0; background: none; color: var(--sm-mut); font-size: 13px; cursor: pointer; text-align: start; }
            ${root} .sm-rail button[aria-pressed="true"] { background: var(--sm-b100); color: var(--sm-tx); box-shadow: inset 3px 0 0 var(--sm-primary); font-weight: 600; }
            ${root} .sm-rail .sm-cnt { background: var(--sm-b300); }
            ${root} .sm-rail .sm-cnt.sm-e { background: var(--sm-badge); color: #fff; }
            ${root} .sm-ml { min-height: 0; overflow: auto; }
            ${root} .sm-mtool { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-mg { min-height: 28px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-mg .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-mi { display: grid; grid-template-columns: 34px minmax(0, 1fr) 110px minmax(0, 250px); align-items: center; min-height: 44px; border-bottom: 1px solid var(--sm-line); font-family: "IBM Plex Sans", system-ui, sans-serif; font-size: 13.5px; }
            ${root} .sm-mi > .lssw-sim-icon { justify-self: center; width: 17px; height: 17px; color: var(--sm-mut); }
            ${root} .sm-mi b { font-weight: 600; }
            ${root} .sm-mi small { display: block; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-mi .sm-st2 { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-mi .sm-act { padding: 4px 10px 4px 0; text-align: right; }
            ${root} .sm-mi .sm-act .sm-btn { height: auto; min-height: 28px; padding: 4px 10px; white-space: normal; text-align: left; line-height: 1.2; }
            ${root} .sm-mi .sm-act :is(select, .btn-group) { max-width: 100%; }
            ${root} .sm-mi.sm-must { box-shadow: inset 3px 0 0 var(--sm-error); }
            ${root} .sm-mi.sm-must > .lssw-sim-icon { color: var(--sm-error); }
            ${root} .sm-mi.sm-done :is(b, small, .sm-st2) { color: var(--sm-mut); }
            ${root} .sm-mi.sm-done > .lssw-sim-icon { color: var(--sm-success); }
            ${root} .sm-dist { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px; }
            ${root} .sm-dist .sm-btn { height: 24px; padding: 0 8px; font-weight: 500; }
            ${root} .sm-dist .sm-btn[aria-current] { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-ftg.sm-btn[aria-pressed="true"] { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-ftg.sm-tlink[aria-pressed="true"] { color: var(--sm-tx); }
            ${root} .sm-mtool .sm-search { flex: 1 1 220px; }

            /* log */
            ${root} .sm-docpane { grid-row: 1 / -1; display: grid; grid-template-rows: minmax(0, 1fr) auto; min-height: 0; }
            ${root} .sm-doc { display: grid; gap: 10px; align-content: start; padding: 16px 40px; min-height: 0; overflow: auto; }
            ${root} .sm-msg { padding: 10px 14px; background: var(--sm-b200); border-left: 3px solid var(--sm-info); overflow-wrap: anywhere; }
            ${root} .sm-msg.sm-me { border-left-color: var(--sm-warning); }
            ${root} .sm-msg .sm-h { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 3px; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-msg .sm-h a.sm-ulink { max-width: 260px; margin-left: -4px; color: var(--sm-tx); font-weight: 700; }
            ${root} .sm-mr2 { display: inline-flex; align-items: center; gap: 10px; }
            ${root} .sm-btn.sm-rep { height: 22px; padding: 0 8px; font-size: 11.5px; font-weight: 500; opacity: 0; }
            ${root} .sm-msg:is(:hover, :focus-within) .sm-rep { opacity: 1; }
            ${root} .sm-msg:hover { box-shadow: inset 0 0 0 1px var(--sm-line); }
            ${root} .sm-compose { display: grid; gap: 6px; margin: 8px 40px 16px; }
            ${root} .sm-ta { width: 100%; min-height: 70px; padding: 8px 10px; border: 1px solid var(--sm-field); border-radius: 0; background: var(--sm-b100); color: var(--sm-tx); font: 13px/1.4 "Noto Sans", system-ui, sans-serif; resize: vertical; }
            ${root} .sm-ta.sm-ally { border-color: var(--sm-success); box-shadow: inset 3px 0 0 var(--sm-success); }
            ${root} .sm-cr { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 10px; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tgl { display: inline-flex; align-items: center; gap: 8px; min-height: 24px; margin-right: auto; padding: 3px 0; border: 0; background: none; color: var(--sm-tx); font-size: 13px; cursor: pointer; }
            ${root} .sm-sw2 { position: relative; width: 34px; height: 18px; flex: none; border-radius: 9px; background: var(--sm-b300); box-shadow: inset 0 0 0 1px var(--sm-field); }
            ${root} .sm-sw2::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--sm-mut); }
            ${root} .sm-tgl[aria-checked="true"] .sm-sw2 { background: var(--sm-success); box-shadow: none; }
            ${root} .sm-tgl[aria-checked="true"] .sm-sw2::after { left: 18px; background: var(--sm-success-c); }
            ${root} .sm-tgl[aria-checked="true"] > .lssw-sim-icon { color: var(--sm-success); }
            ${root} .sm-tplm { margin-bottom: 6px; border: 1px solid var(--sm-field); background: var(--sm-b200); box-shadow: 0 8px 24px #0005; }
            ${root} .sm-tplh { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tplh b { color: var(--sm-tx); font-size: 13px; }
            ${root} .sm-tpli { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-tpli > button:first-child { display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 2px 12px; padding: 7px 12px; border: 0; background: none; color: var(--sm-tx); font-size: 13px; text-align: start; cursor: pointer; }
            ${root} .sm-tpli > button:first-child:is(:hover, :focus-visible) { background: color-mix(in oklab, var(--sm-primary) 16%, transparent); }
            ${root} .sm-tpli b { overflow-wrap: anywhere; }
            ${root} .sm-tpli code { color: var(--sm-mut); background: none; padding: 0; font: 12px ui-monospace, Menlo, monospace; overflow-wrap: anywhere; white-space: normal; }
            ${root} .sm-tpli small { grid-column: 2; display: none; color: var(--sm-tx); font-size: 12px; overflow-wrap: anywhere; }
            /* As in the mockup, the filled-in preview shows for the template under the pointer or the keyboard. */
            ${root} .sm-tpli > button:first-child:is(:hover, :focus-visible) small { display: block; }
            ${root} .sm-tpli .sm-x { width: 36px; color: var(--sm-mut); }
            ${root} .sm-tpln { display: grid; grid-template-columns: 130px minmax(0, 1fr) auto; gap: 6px; padding: 8px 12px; }
            ${root} .sm-tpln input { min-width: 0; height: 28px; padding: 0 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-tx); font: 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-tplv { padding: 0 12px 8px; color: var(--sm-mut); font-size: 11.5px; }
            ${root} .sm-tplv code { color: var(--sm-tx); background: none; padding: 0; font: 11.5px ui-monospace, Menlo, monospace; }

            @media (prefers-reduced-motion: reduce) {
                ${root} .sm-aura[data-live], ${root} .sm-aura[data-live]::before, ${root} .sm-aura[data-live]::after,
                ${root} .sm-tab[data-alarm] > :is(.lssw-sim-icon, .sm-lb), ${root} .sm-u.sm-s5row,
                ${root} .sm-note, ${root} .sm-sk { animation: none; }
                ${root} .sm-note[data-run]::after { display: none; }
                ${root} .sm-spin { animation: none; border-top-color: color-mix(in oklab, var(--sm-tx) 15%, transparent); }
            }
            /* Under 1200 px: a narrower column, icon-only navigation and tabs. */
            @container sim-window (max-width: 1199px) {
                ${root} .sm-bd { grid-template-columns: 320px minmax(0, 1fr); }
                ${root} :is(.sm-top .sm-tb, .sm-rz, .sm-tab) .sm-lb { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
                ${root} .sm-tab { gap: 6px; padding: 0 12px; }
                ${root} .sm-pw { padding: 0 12px; }
                ${root} .sm-doc { padding: 12px 16px; }
                ${root} .sm-compose { margin: 8px 16px 12px; }
                ${root} .sm-fld .sm-l { width: auto; }
                ${root} .sm-mi { grid-template-columns: 34px minmax(0, 1fr) 90px minmax(0, 200px); }
                ${root} .sm-mx { grid-template-columns: 150px minmax(0, 1fr); }
            }
            /* Under 1000 px: the column becomes an icon rail that opens as a drawer. */
            @container sim-window (max-width: 999px) {
                ${root} .sm-bd { grid-template-columns: 48px minmax(0, 1fr); }
                ${root} .sm-left { overflow: visible; }
                ${root} .sm-left > :not(.sm-lrail) { display: none; }
                ${root} .sm-left[data-open] > :not(.sm-lrail) { display: block; }
                ${root} .sm-left[data-open] > .sm-drawer { position: absolute; inset: 0 auto 0 48px; z-index: 5; width: min(360px, 80vw); overflow: auto; background: var(--sm-b200); border-right: 4px solid var(--sm-b300); box-shadow: 8px 0 24px #0005; }
                ${root} .sm-lrail { display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; padding: 8px 0; }
                ${root} .sm-lrail button { position: relative; width: 36px; height: 36px; display: grid; place-items: center; border: 0; background: transparent; color: var(--sm-mut); cursor: pointer; }
                ${root} .sm-lrail button .lssw-sim-icon { width: 18px; height: 18px; }
                ${root} .sm-lrail button:hover { background: var(--sm-b100); color: var(--sm-tx); }
                ${root} .sm-lrail button[data-r] { color: var(--sm-error); }
                ${root} .sm-lrail b { width: 20px; height: 20px; display: grid; place-items: center; border: 1.5px solid currentColor; font: 700 12px system-ui; }
                ${root} .sm-lrail em { position: absolute; right: 1px; top: 1px; padding: 0 3px; background: var(--sm-badge); color: #fff; font: 700 10px/14px system-ui; font-style: normal; }
                ${root} .sm-lrail em:empty { display: none; }
                ${root} .sm-gen .sm-ulink { display: none; }
                ${root} .sm-wc .sm-gh, ${root} .sm-wc .sm-u { grid-template-columns: 50px 34px minmax(120px, 1fr) minmax(100px, 1fr) 70px minmax(150px, 1fr) 44px; }
                ${root} .sm-mx { grid-template-columns: minmax(0, 1fr); }
                ${root} .sm-rail { display: flex; flex-wrap: wrap; padding: 4px; border-right: 0; border-bottom: 1px solid var(--sm-line); }
                ${root} .sm-rail button { width: auto; gap: 6px; }
            }
            /* Under 720 px the buttons no longer fit beside the selection: they take a row of their own at the right edge. */
            @container sim-window (max-width: 719px) {
                ${root} .sm-actbar { flex-wrap: wrap; justify-content: flex-end; }
                ${root} .sm-actbar .sm-vg { flex: 1 1 0; }
                ${root} .sm-actbar > .sm-sp { flex: 1 0 100%; }
            }
            /* Under 600 px (a desktop at high zoom): the top bar and the tabs wrap instead of cutting off the state. */
            @container sim-window (max-width: 599px) {
                ${root} .sm-top { flex-wrap: wrap; }
                ${root} .sm-top > :is(.sm-pw, .sm-plan-meta, .sm-meta) { order: 1; flex: 1 1 100%; min-height: 28px; justify-content: flex-start; padding: 0 10px; border-top: 1px solid var(--sm-line); }
                ${root} .sm-state { flex: 1 1 0; min-width: 0; justify-content: center; padding: 0 8px; }
                ${root} .sm-state > :last-child { overflow: hidden; text-overflow: ellipsis; }
                ${root} .sm-top .sm-tb, ${root} .sm-mid { padding: 0 8px; }
                ${root} .sm-tabs { flex-wrap: wrap; }
                ${root} .sm-tab { padding: 0 8px; }
            }
        `;
    }
    // Views of the SimModus mission window (issue #131): the mission column and the five tabs. Each view builds its
    // nodes once and updates them from the model on every change, so focus and hover stay where they are while the
    // game's counters tick. Buttons that act hand the press to the game's own control (context.act).

    /** Counts the vehicles en route of the types a requirement can mean. */
    function simPendingFor(model, label) {
        return simAssignedFor(model, label)?.driving ?? 0;
    }

    /** Counts the assigned vehicles of the types a requirement can mean, or undefined for an unknown label. */
    function simAssignedFor(model, label) {
        const { typesByLabel, normalize } = simVehicleTypes();
        const types = typesByLabel.get(normalize(label));
        // Without a known type, the game's own type caption of a vehicle may still name the requirement.
        const matching = types ? model.assigned.filter(vehicle => types.includes(Number(vehicle.typeId)))
            : model.assigned.filter(vehicle => vehicle.type && normalize(vehicle.type) === normalize(label));
        if (!types && !matching.length) return undefined;
        return { driving: matching.filter(vehicle => vehicle.driving).length, present: matching.filter(vehicle => !vehicle.driving).length };
    }

    /**
     * The care needs with what is there: the game names each need with its total and, among the missing
     * requirements, what is still missing. Labels match as words, so "Betreuungshelfer" never takes the missing
     * "Betreuungs- und Verpflegungsausstattung".
     */
    function simCareRows(model) {
        const words = text => text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        return model.care.needs.map(need => {
            const key = words(need.label);
            const missing = model.needs.find(entry => {
                const other = words(entry.label);
                return other === key || other.startsWith(key) || key.startsWith(other);
            });
            return { ...need, have: missing ? Math.max(0, need.amount - missing.amount) : need.amount, missing: Boolean(missing) };
        });
    }

    /** A table cell around a button, so the button keeps its role; it takes no box of its own in the grid. */
    function simCell(h, button) {
        return h('div', 'sm-cell', button);
    }

    /** The mission column: mission card, requirements, response, patients, care and the situation on scene. */
    function simMissionColumn(context) {
        const { texts, h, icon, act } = context;
        const node = h('div', 'sm-left');
        node.id = 'lssw-sim-column';
        const drawer = h('div', 'sm-drawer');
        const rail = h('div', 'sm-lrail');
        node.append(rail, drawer);
        const section = (title, extra) => {
            const head = h('div', 'sm-sh', h('h2', '', title), extra);
            const box = h('div', 'sm-sb');
            drawer.append(head, box);
            return { head, box };
        };

        // Mission card.
        const mission = section(texts.mission);
        const pictureBox = h('div', 'sm-ic');
        const picture = h('img');
        picture.alt = '';
        pictureBox.append(picture);
        const title = h('b');
        const subtitle = h('small');
        const expansion = h('span', 'sm-tl');
        const help = h('button', 'sm-help', icon('question'));
        help.title = texts.help;
        help.setAttribute('aria-label', texts.help);
        help.addEventListener('click', act(() => readSimModel().controls.help));
        mission.box.append(h('div', 'sm-title', pictureBox, h('div', '', title, subtitle), help));
        const field = (label, wide) => {
            const value = h('span');
            const box = h('div', `sm-fld${wide ? ' sm-fo' : ''}`, h('span', 'sm-l', label), value);
            return { box, value };
        };
        const place = field(texts.location);
        mission.box.append(place.box);
        const factGrid = h('div', 'sm-row2');
        const alliance = field(texts.alliance);
        const allianceIcon = h('span', 'sm-lk sm-ok-ic', icon('check'));
        alliance.box.append(allianceIcon);
        const patientsField = field(texts.patients);
        const credits = field(texts.credits);
        const missionType = field(texts.missionType);
        const typeLink = h('a');
        missionType.value.append(typeLink);
        mission.box.append(factGrid);
        const origin = field(texts.origin, true);
        const originLink = h('a');
        origin.value.append(originLink);
        origin.box.append(h('span', 'sm-lk', icon('buildings')));
        mission.box.append(origin.box);
        // What the game's mission type list adds: possible patients, optional vehicles, expansions and follow-ups.
        const typePatients = field(texts.possiblePatients, true);
        const typeChances = field(texts.chances, true);
        const typeExpansions = field(texts.expansions, true);
        const typeFollowups = field(texts.followups, true);
        // They are secondary, so they stay folded until the player opens them; the choice holds for the session.
        // The header bar follows SimDispatcher's folding form sections (daisyUI collapse-arrow).
        const typeRows = [typePatients, typeChances, typeExpansions, typeFollowups];
        const typeMore = h('div', 'sm-tmore');
        typeMore.id = 'lssw-sim-type-more';
        const typeToggle = h('button', 'sm-ttoggle', h('span', '', texts.typeMore), h('span', 'sm-ic2'));
        typeToggle.type = 'button';
        typeToggle.setAttribute('aria-controls', typeMore.id);
        let typeOpen = context.session.get('type-more', '0') === '1';
        const showTypeMore = () => {
            typeToggle.setAttribute('aria-expanded', String(typeOpen));
            // As SimDispatcher's folding sections: the arrow on the right points down while closed, up while open.
            typeToggle.lastElementChild.replaceChildren(icon(typeOpen ? 'caret-up' : 'caret-down'));
            typeMore.hidden = !typeOpen;
        };
        typeToggle.addEventListener('click', () => {
            typeOpen = !typeOpen;
            context.session.set('type-more', typeOpen ? '1' : '0');
            showTypeMore();
        });
        showTypeMore();
        for (const row of typeRows) {
            row.box.hidden = true;
            typeMore.append(row.box);
        }
        typeToggle.hidden = true;
        mission.box.append(typeToggle, typeMore);
        const missionLinks = (row, ids, types) => {
            const known = ids.filter(id => types[id]?.name);
            row.box.hidden = !known.length;
            const key = known.join();
            if (row.value.dataset.key === key) return;
            row.value.dataset.key = key;
            row.value.replaceChildren(...known.flatMap((id, index) => {
                const link = h('a', '', types[id].name);
                link.href = `/einsaetze/${id}`;
                return index ? [' · ', link] : [link];
            }));
            row.box.title = known.map(id => types[id].name).join(' · ');
        };

        // Requirements.
        const legend = h('small', '', h('span', 'sm-miss', icon('x-circle'), ` ${texts.missing}`), ' · ',
            h('span', 'sm-pend', icon('clock'), ` ${texts.pending}`), ' · ', h('span', 'sm-ok', icon('check-circle'), ` ${texts.met}`));
        const needs = section(texts.needs, legend);
        const needsTitle = needs.head.firstElementChild;
        needs.head.classList.add('sm-alert');
        const needTable = h('table', 'sm-need');
        const needBody = h('tbody');
        needTable.append(needBody);
        needs.box.append(needTable);

        // Response: with or without lights and siren for the next dispatch.
        const response = section(texts.response, h('small', '', texts.responseHint));
        const siren = h('button', 'sm-sg sm-sig', h('span', 'sm-k', 'S'), h('span', '', texts.siren));
        const noSiren = h('button', 'sm-sg sm-nos', h('span', 'sm-k', '–'), h('span', '', texts.noSiren));
        response.box.append(h('div', 'sm-seg', siren, noSiren));
        // In editions without the game's switch the hidden field is added; the game's server reads it.
        let ownInput;
        const setSiren = wanted => event => {
            if (!event.isTrusted) return;
            const { controls } = readSimModel();
            if (controls.siren) {
                const current = controls.sirenInput?.value !== '0';
                if (current !== wanted) controls.siren.click();
            } else {
                const form = document.getElementById('mission-form');
                if (!wanted && form && !ownInput) {
                    ownInput = h('input');
                    ownInput.type = 'hidden';
                    ownInput.name = 'sonderrechte';
                    ownInput.value = '0';
                    ownInput.dataset.lsswSim = '';
                    form.append(ownInput);
                } else if (wanted) {
                    ownInput?.remove();
                    ownInput = undefined;
                }
            }
            context.refresh();
        };
        // The standard window has no switch for it: leaving SimModus drops the field again.
        context.cleanup.push(() => {
            ownInput?.remove();
            ownInput = undefined;
        });
        siren.addEventListener('click', setSiren(true));
        noSiren.addEventListener('click', setSiren(false));
        context.cleanup.push(() => ownInput?.remove());

        // Patients.
        const toPatients = h('button', 'sm-tlink', texts.toPatients, icon('arrow-right'));
        toPatients.addEventListener('click', () => context.select('patients', true));
        const patients = section(texts.patients, toPatients);
        const patientSummary = h('div', 'sm-psum');
        patients.box.append(patientSummary);

        // Care.
        const careInfo = h('small', '', icon('info'));
        careInfo.title = texts.careInfo;
        const care = section(texts.care, careInfo);
        const careLine = h('div', 'sm-care', icon('hand-heart'));
        const careText = h('span');
        careLine.append(careText);
        const careTable = h('table', 'sm-need');
        const careBody = h('tbody');
        careTable.append(careBody);
        care.box.append(careLine, careTable);

        // Situation on scene.
        const scene = section(texts.scene, h('small', '', texts.sceneHint));
        const supplies = h('div');
        const peopleRow = h('div', 'sm-kv');
        const peopleChips = h('div', 'sm-mini');
        peopleRow.append(h('span', '', texts.personnel), peopleChips);
        scene.box.append(supplies, peopleRow);

        // Under 1000 px the column is a rail of icons with counts; a press opens it as a drawer.
        const railButton = (iconName, label, open) => {
            const count = h('em');
            const button = h('button', '', typeof iconName === 'string' ? icon(iconName) : iconName, count);
            button.title = label;
            button.setAttribute('aria-label', label);
            // The name carries the visible count (WCAG 2.5.3).
            new MutationObserver(() => button.setAttribute('aria-label', button.title.includes(count.textContent ?? '') ? button.title : `${button.title} ${count.textContent}`))
                .observe(count, { childList: true, characterData: true, subtree: true });
            button.addEventListener('click', open ?? (() => toggleDrawer(true)));
            rail.append(button);
            return button;
        };
        const toggleDrawer = open => {
            node.toggleAttribute('data-open', open);
            railToggle.setAttribute('aria-expanded', String(open));
            if (open) drawer.querySelector('button, a[href]')?.focus();
        };
        const railMission = railButton('fire-fill', texts.mission);
        const railNeeds = railButton('list-checks', texts.needs);
        const railSiren = railButton(h('b', '', 'S'), texts.response);
        const railPatients = railButton('users', texts.patients);
        const railCare = railButton('hand-heart', texts.care);
        railButton('drop-fill', texts.scene);
        rail.append(h('span', 'sm-sp'));
        const railToggle = railButton('sidebar-simple', texts.expand, () => toggleDrawer(!node.hasAttribute('data-open')));
        railToggle.setAttribute('aria-controls', node.id);
        railToggle.setAttribute('aria-expanded', 'false');
        node.addEventListener('keydown', event => {
            if (event.key === 'Escape' && node.hasAttribute('data-open')) {
                toggleDrawer(false);
                railToggle.focus();
            }
        });

        const needRow = (row, iconName, tone, label, value, title) => {
            row.className = '';
            const [first, second] = row.cells.length ? row.cells : [row.insertCell(), row.insertCell()];
            first.replaceChildren(h('span', `sm-${tone}`, icon(iconName)), label);
            second.className = `sm-${tone}`;
            simSetText(second, value);
            if (title) row.title = title;
            else row.removeAttribute('title');
        };

        return {
            node,
            update(model) {
                // Mission card.
                if (picture.getAttribute('src') !== model.picture) picture.src = model.picture;
                pictureBox.hidden = !model.picture;
                // As in the mockup, the tile takes the colour of the mission's state.
                pictureBox.dataset.tone = model.state;
                simSetText(title, model.title);
                simSetText(subtitle, model.createdLabel ? `${model.createdLabel}: ${model.created}` : model.created);
                expansion.hidden = !model.overlays;
                simSetText(expansion, model.overlays ? `+ ${texts.expansion}: ${model.overlays.toUpperCase()}` : '');
                if (model.overlays && !expansion.isConnected) subtitle.append(expansion);
                help.hidden = !model.controls.help;
                simSetText(place.value, model.address);
                place.box.hidden = !model.address;
                const facts = model.facts.filter(fact => fact.label && !/^(?:benötigte?|benodigde?|required|vereist)/iu.test(fact.label)
                    && !/start|beginn|begint/iu.test(fact.label) && fact.value !== model.countdown);
                // The mission type and its data in the game's mission type list, which loads after the window.
                const typeKey = simMissionTypeKey(model);
                const types = typeKey ? simMissionTypes(context.refresh) : null;
                // A variant has its own numbers: the base type's would look right and be wrong.
                const type = types?.[typeKey] ?? null;
                missionType.box.hidden = !typeKey;
                const variant = typeKey.slice(model.typeId.length);
                simSetText(typeLink, `#${model.typeId}${variant.startsWith('/') ? ` + ${variant.slice(1).toUpperCase()}` : variant}`);
                const helpHref = model.controls.help?.getAttribute('href');
                typeLink.href = helpHref && /^\/einsaetze\/\d+/u.test(helpHref) ? helpHref : `/einsaetze/${model.typeId}`
                    + (model.overlays ? `?additive_overlays=${model.overlays}` : model.overlayIndex ? `?overlay_index=${model.overlayIndex}` : '');
                typeLink.title = texts.openHelp;
                const factor = simCreditFactor();
                credits.box.hidden = !typeKey || (types !== undefined && !Number.isFinite(type?.credits));
                simSetText(credits.value, Number.isFinite(type?.credits) ? `${type.credits.toLocaleString(gameTextLanguage())}${factor ? ` ${factor}` : ''}` : '…');
                credits.box.title = Number.isFinite(type?.credits) ? [texts.creditsTitle, factor && texts.creditsEvent(factor)].filter(Boolean).join(' · ') : texts.loadingType;
                const names = simChanceNames();
                const patientChances = ['nef', 'helicopter', 'patient_other_treatment', 'patient_critical_care']
                    .filter(name => type?.chances[name] && names[name]).map(name => `${names[name]} ${type.chances[name]} %`);
                if (type?.chances.patient_transport) patientChances.push(`${texts.transport} ${type.chances.patient_transport} %`);
                const patientRange = !type?.patients ? '' : type.patientsMin && type.patientsMin < type.patients
                    ? `${type.patientsMin}–${type.patients}` : type.patientsMin ? String(type.patients) : texts.upTo(type.patients);
                const patientText = [patientRange, ...patientChances].filter(Boolean).join(' · ');
                typePatients.box.hidden = !patientText;
                simSetText(typePatients.value, patientText);
                typePatients.box.title = patientText;
                const vehicleText = Object.entries(type?.chances ?? {})
                    .filter(([name]) => !/^(?:nef|helicopter|patient_)/u.test(name) && names[name])
                    .map(([name, chance]) => `${names[name]} ${chance} %`).join(' · ');
                typeChances.box.hidden = !vehicleText;
                simSetText(typeChances.value, vehicleText);
                typeChances.box.title = vehicleText;
                missionLinks(typeExpansions, type?.expansions ?? [], types ?? {});
                missionLinks(typeFollowups, type?.followups ?? [], types ?? {});
                const typeShown = typeRows.filter(row => !row.box.hidden).map(row => row.box.firstElementChild.textContent);
                typeToggle.hidden = !typeShown.length;
                typeToggle.title = typeShown.join(' · ');
                simSync(factGrid, [...facts.map(fact => ({ key: fact.label, ...fact })),
                    { key: 'alliance', box: alliance.box }, { key: 'patients', box: patientsField.box },
                    { key: 'type', box: missionType.box }, { key: 'credits', box: credits.box }],
                item => item.key,
                (item) => item.box ?? h('div', 'sm-fld', h('span', 'sm-l'), h('span')),
                (box, item) => {
                    if (item.box) return;
                    simSetText(box.firstElementChild, item.label);
                    simSetText(box.lastElementChild, item.value);
                    box.title = `${item.label}: ${item.value}`;
                },
                );
                simSetText(alliance.value, model.shared ? texts.sharedValue : texts.notShared);
                allianceIcon.hidden = !model.shared;
                patientsField.box.hidden = !model.patients.length;
                simSetText(patientsField.value, String(model.patients.length));
                const station = model.vehicles.find(vehicle => vehicle.stationId === model.generatingBuilding)?.station;
                origin.box.hidden = !model.generatingBuilding;
                originLink.href = `/buildings/${model.generatingBuilding}`;
                originLink.title = texts.openStation;
                simSetText(originLink, station || `#${model.generatingBuilding}`);

                // Requirements: what the game still lists as missing, and matching vehicles en route.
                const required = model.facts.filter(fact => /^(?:benötigte?|benodigde?|required|vereist)/iu.test(fact.label))
                    .map(fact => ({ label: fact.label.replace(/^(?:benötigte?|benodigde?|required|vereiste?)\s*/iu, ''), amount: readCount(fact.value.split(/\s/u)[0] ?? '') }))
                    .filter(fact => Number.isFinite(fact.amount) && fact.amount > 0);
                // A planned mission lists what it needs, not what is missing: the assigned vehicles count against it.
                const rows = model.needs.length ? model.needs.map(need => ({ ...need, pending: simPendingFor(model, need.label) }))
                    : model.planned ? required.map(need => {
                        const assigned = simAssignedFor(model, need.label);
                        if (!assigned) return { ...need, countText: String(need.amount), pending: 0, unknown: true };
                        const left = Math.max(0, need.amount - assigned.present);
                        return left ? { ...need, amount: left, countText: String(left), pending: assigned.driving }
                            : { label: need.label, ok: true, total: need.amount };
                    }) : [];
                const openNeeds = rows.filter(row => !row.ok);
                // A planned mission needs its vehicles on scene by the start.
                simSetText(needsTitle, model.planned ? `${texts.needs} · ${texts.byStart}` : texts.needs);
                const showNeeds = rows.length > 0 || model.state !== 'r';
                needs.head.hidden = !showNeeds;
                needs.box.hidden = !showNeeds;
                needs.head.classList.toggle('sm-alert', openNeeds.length > 0);
                legend.hidden = !rows.length;
                simSync(needBody, rows.length ? rows : [{ label: texts.allMet, ok: true }], row => row.label, () => h('tr'), (row, need) => {
                    const label = need.label.charAt(0).toLocaleUpperCase() + need.label.slice(1);
                    // Large amounts (water, foam) read better with the game language's grouping.
                    if (/^\d{4,}$/u.test(need.countText ?? '')) need = { ...need, countText: Number(need.countText).toLocaleString(gameTextLanguage()) };
                    if (need.ok) return needRow(row, 'check-circle', 'ok', label, need.total ? `${need.total}/${need.total}` : '✓');
                    if (need.unknown) return needRow(row, 'question', 'mut', label, `${need.countText} ${texts.needed}`);
                    const pending = Math.min(need.pending, need.amount);
                    const tone = pending >= need.amount ? 'pend' : 'miss';
                    // The game lists what is still missing; vehicles en route of a matching type come on top.
                    needRow(row, tone === 'pend' ? 'clock' : 'x-circle', tone, label,
                        pending ? `+${pending} · ${need.countText} ${texts.missing}` : `${need.countText} ${texts.missing}`,
                        `${need.countText} ${texts.missing}${pending ? ` · ${pending} ${texts.pending}` : ''}`);
                });

                // Response.
                const sirenOn = model.controls.sirenInput ? model.controls.sirenInput.value !== '0' : !ownInput;
                siren.setAttribute('aria-pressed', String(sirenOn));
                noSiren.setAttribute('aria-pressed', String(!sirenOn));
                const nativeLabel = simText(document.getElementById('sonderrechte_text'));
                siren.title = nativeLabel || texts.siren;
                railSiren.toggleAttribute('data-r', sirenOn);
                const hasForm = Boolean(document.getElementById('mission-form'));
                response.head.hidden = !hasForm;
                response.box.hidden = !hasForm;
                railSiren.hidden = !hasForm;

                // Patients.
                const total = model.patients.length;
                const running = model.patients.filter(patient => patient.running).length;
                const open = model.patients.filter(patient => patient.needs.length || (!patient.running && patient.tone === 'r')).length;
                patients.head.hidden = !total;
                patients.box.hidden = !total;
                railPatients.hidden = !total;
                simSync(patientSummary, total ? [
                    { key: 'total', text: `${total} ${texts.total}` },
                    { key: 'running', text: `${running} ${texts.inTreatment}` },
                    { key: 'open', text: `${open} ${texts.openNeeds}`, tone: open ? 'sm-r' : '' },
                ] : [], item => item.key, () => h('span'), (chip, item) => {
                    simSetText(chip, item.text);
                    chip.className = item.tone ?? '';
                });
                simSetText(railPatients.querySelector('em'), open ? String(open) : '');
                railPatients.toggleAttribute('data-r', open > 0);

                // Care.
                care.head.hidden = !model.care.shown;
                care.box.hidden = !model.care.shown;
                railCare.hidden = !model.care.shown;
                const firstSentence = model.care.text.split(/\.(?!\d)/u)[0] ?? '';
                const parts = firstSentence.split(/(\d+(?:[.,]\d{3})*)/u);
                const careKey = parts.join('|');
                if (careText.dataset.key !== careKey) {
                    careText.dataset.key = careKey;
                    careText.replaceChildren(...parts.map((part, index) => (index % 2 ? h('b', '', part) : part)));
                }
                const careRows = simCareRows(model);
                const careMissing = careRows.filter(need => need.missing).length;
                simSync(careBody, careRows, need => need.label, () => h('tr'), (row, need) => {
                    needRow(row, need.missing ? 'x-circle' : 'check-circle', need.missing ? 'miss' : 'ok', need.label, `${need.have} / ${need.amount}`);
                });
                simSetText(railCare.querySelector('em'), careMissing ? String(careMissing) : '');
                railCare.toggleAttribute('data-r', careMissing > 0);

                // Situation on scene.
                simSync(supplies, model.supplies, supply => supply.key, () => h('div', '', h('div', 'sm-wl'), h('div', 'sm-wbar')), (box, supply) => {
                    const [line, barBox] = box.children;
                    const label = { water: texts.water, foam: texts.foam, pump: texts.pump }[supply.kind];
                    const number = value => value.toLocaleString(gameTextLanguage());
                    const amounts = supply.need !== undefined ? `${number(supply.have)} / ${number(supply.need)}` : supply.text;
                    const key = `${label}|${amounts}|${supply.missing}`;
                    if (line.dataset.key !== key) {
                        line.dataset.key = key;
                        line.replaceChildren(icon('drop-fill'), label, h('b', '', amounts));
                        if (supply.missing > 0) line.append(h('span', 'sm-miss', `${texts.missing} ${number(supply.missing)}`));
                    }
                    line.title = supply.text;
                    // On scene solid, en route and selected striped; the rest of the bar is what is missing.
                    simSync(barBox, supply.bars, bar => bar.part, () => h('i'), (fill, bar) => {
                        fill.style.width = `${bar.width}%`;
                        fill.className = bar.part === 'at' ? '' : 'sm-p';
                    });
                });
                simSync(peopleChips, model.people, person => person.label, () => h('span'), (chip, person) => {
                    simSetText(chip, `${person.label} ${person.value}`);
                    chip.className = person.tone === 'miss' ? 'sm-miss' : '';
                });
                const hasScene = model.people.length > 0 || model.supplies.length > 0;
                scene.head.hidden = !hasScene;
                scene.box.hidden = !hasScene;
                peopleRow.hidden = !model.people.length;

                const missingCount = openNeeds.length;
                simSetText(railNeeds.querySelector('em'), missingCount ? String(missingCount) : '');
                railNeeds.toggleAttribute('data-r', missingCount > 0);
                railNeeds.title = `${texts.needs}${missingCount ? `: ${missingCount} ${texts.missing}` : ''}`;
                railMission.title = model.title;
            },
        };
    }

    /** The Assigned tab: vehicles at the mission and en route, with requests to speak first. */
    function simAssignedView(context) {
        const { texts, h, icon, act } = context;
        const bar = h('div', 'sm-bar');
        const summary = h('span', 'sm-m');
        const recallAll = h('button', 'sm-btn', icon('arrow-u-up-left'), h('span'));
        recallAll.addEventListener('click', act(() => readSimModel().controls.recallAll[0]));
        bar.append(h('span', 'sm-t', texts.assigned), summary, h('span', 'sm-sp'), recallAll);
        const scroll = h('div', 'sm-scroll');
        const plan = h('div', 'sm-plan', icon('calendar-check'), h('span'));
        const grid = h('div', 'sm-grid sm-wc');
        grid.setAttribute('role', 'table');
        grid.setAttribute('aria-label', texts.assigned);
        const head = h('div', 'sm-gh', h('span'), h('span'), h('span', '', texts.vehicle), h('span', '', texts.station),
            h('span', '', texts.crew), h('span', '', texts.progressCol), h('span'));
        head.setAttribute('role', 'row');
        for (const cell of head.children) cell.setAttribute('role', 'columnheader');
        const rows = h('div');
        const empty = h('p', 'sm-empty', texts.noUnits);
        grid.append(head, rows);
        scroll.append(plan, grid, empty);

        const createRow = item => {
            if (item.group) {
                const label = h('span');
                label.setAttribute('role', 'cell');
                const group = h('div', 'sm-grp', label);
                group.setAttribute('role', 'row');
                return group;
            }
            const row = h('div', 'sm-u');
            row.setAttribute('role', 'row');
            const tile = h('span', 'sm-s');
            const badge = h('span', 'sm-cc');
            const name = h('b');
            const owner = h('span', 'sm-own', icon('user'), h('em'));
            owner.setAttribute('role', 'img');
            owner.tabIndex = 0;
            const type = h('small');
            const nameCell = h('div', 'sm-n', name, type);
            const station = h('div', 'sm-st');
            const crew = h('div', 'sm-crew', icon('users'), h('span'), h('small'));
            const progress = h('div', 'sm-e');
            const recall = h('button', 'sm-x');
            recall.append(icon('arrow-u-up-left'));
            recall.addEventListener('click', act(() => rowsByKey.get(row.dataset.key)?.recall));
            row.append(tile, badge, nameCell, station, crew, progress, simCell(h, recall));
            for (const cell of row.children) cell.setAttribute('role', 'cell');
            row.parts = { tile, name, owner, type, station, crew, progress, recall };
            return row;
        };
        const rowsByKey = new Map();
        const speakButton = key => {
            const button = h('button', 'sm-btn sm-r', icon('chat-circle-dots'), texts.speak);
            button.addEventListener('click', act(() => rowsByKey.get(key)?.link));
            return button;
        };
        const updateRow = (row, item) => {
            if (item.group) return simSetText(row.firstChild, item.group);
            const { tile, name, owner, type, station, crew, progress, recall } = row.parts;
            const vehicle = item.vehicle;
            rowsByKey.set(vehicle.key, vehicle);
            row.dataset.key = vehicle.key;
            row.classList.toggle('sm-s5row', vehicle.fms === '5');
            tile.className = `sm-s ${vehicle.fmsClass}`;
            simSetText(tile, vehicle.fms);
            simSetText(name, vehicle.name);
            if (!vehicle.own && vehicle.owner) {
                name.append(owner);
                owner.title = `${texts.owner}: ${vehicle.owner}`;
                owner.setAttribute('aria-label', `${texts.owner}: ${vehicle.owner}`);
                simSetText(owner.querySelector('em'), vehicle.owner);
            } else owner.remove();
            name.title = vehicle.name;
            simSetText(type, vehicle.type);
            const stationKey = `${vehicle.own}|${vehicle.station}`;
            if (station.dataset.key !== stationKey) {
                station.dataset.key = stationKey;
                if (vehicle.own && vehicle.stationLink) {
                    const link = h('a', 'sm-ulink', vehicle.station);
                    link.href = vehicle.stationLink.getAttribute('href') ?? '#';
                    link.addEventListener('click', event => {
                        event.preventDefault();
                        act(() => rowsByKey.get(vehicle.key)?.stationLink)(event);
                    });
                    station.replaceChildren(link);
                } else station.replaceChildren(h('span', 'sm-fst', vehicle.station));
            }
            station.title = vehicle.stationTitle || vehicle.station;
            crew.hidden = !vehicle.crew;
            // "2/3" as in the mockup: the crew against the type's standard maximum. A crew above it means the player
            // changed this vehicle's maximum, so the standard one is left out.
            const max = simCrewMax(vehicle.typeId);
            const known = max !== undefined && max > 0 && Number(vehicle.crew) <= max;
            simSetText(crew.children[1], vehicle.crew);
            simSetText(crew.lastElementChild, known ? `/${max}` : '');
            crew.classList.toggle('sm-low', known && Number(vehicle.crew) < max);
            crew.title = known ? texts.crewOf(vehicle.crew, max) : `${texts.crew} ${vehicle.crew}`;
            // On a planned mission, whether the vehicle arrives before the start decides whether it counts.
            const eta = simSeconds(vehicle.eta);
            const intime = item.startIn !== undefined && eta !== undefined ? eta <= item.startIn : undefined;
            const progressKey = vehicle.fms === '5' ? 'speak' : vehicle.driving ? `eta|${vehicle.eta}|${intime}` : 'scene';
            if (progress.dataset.key !== progressKey) {
                progress.dataset.key = progressKey;
                if (vehicle.fms === '5') progress.replaceChildren(speakButton(vehicle.key));
                else if (vehicle.driving) {
                    progress.replaceChildren(h('span', 'sm-chp sm-an', h('small', '', texts.arrives), vehicle.eta));
                    if (intime !== undefined) progress.append(h('span', `sm-chp ${intime ? 'sm-intime' : 'sm-late'}`, intime ? texts.beforeStart : texts.afterStart));
                }
                else progress.replaceChildren(texts.onScene);
            }
            recall.hidden = !vehicle.recall;
            recall.title = texts.recall(vehicle.name);
            recall.setAttribute('aria-label', texts.recall(vehicle.name));
        };

        return {
            nodes: [bar, scroll],
            alarm: model => model.assigned.some(vehicle => vehicle.fms === '5'),
            counts(model) {
                const speak = model.assigned.filter(vehicle => vehicle.fms === '5').length;
                return [{ text: model.assigned.length ? String(model.assigned.length) : '' }, { text: speak ? texts.speakCount(speak) : '', tone: 'e', label: texts.speakRequests }];
            },
            update(model) {
                const speak = model.assigned.filter(vehicle => vehicle.fms === '5');
                const scene = model.assigned.filter(vehicle => !vehicle.driving && vehicle.fms !== '5');
                const route = model.assigned.filter(vehicle => vehicle.driving && vehicle.fms !== '5');
                const people = model.assigned.reduce((sum, vehicle) => sum + (Number(vehicle.crew) || 0), 0);
                simSetText(summary, `${route.length} ${texts.enRoute} · ${scene.length + speak.length} ${texts.onScene}${people ? ` · ${people} ${texts.personnelCount}` : ''}`);
                const recallLink = model.controls.recallAll[0];
                recallAll.hidden = !recallLink;
                simSetText(recallAll.lastElementChild, simText(recallLink) || texts.recallAll);
                plan.hidden = !model.planned;
                simSetText(plan.lastElementChild, texts.planned(simStartClock(model) || model.start));
                rowsByKey.clear();
                const items = [
                    ...speak.map(vehicle => ({ key: vehicle.key, vehicle })),
                    ...(scene.length ? [{ key: 'g-scene', group: `${texts.onScene} · ${scene.length}` }] : []),
                    ...scene.map(vehicle => ({ key: vehicle.key, vehicle })),
                    ...(route.length ? [{ key: 'g-route', group: `${texts.travel} · ${route.length}` }] : []),
                    ...route.map(vehicle => ({ key: vehicle.key, vehicle, startIn: model.planned ? simSeconds(model.start) : undefined })),
                ];
                simSync(rows, items, item => (item.group ? item.key : `v-${item.key}`), createRow, updateRow);
                grid.hidden = !model.assigned.length;
                empty.hidden = model.assigned.length > 0;
            },
        };
    }

    /** The Vehicles tab: action bar, dispatch rules, the selection and the free vehicles. */
    function simVehiclesView(context) {
        const { texts, h, icon, act, session } = context;
        const selected = () => readSimModel().vehicles.filter(vehicle => vehicle.checked && !vehicle.disabled);

        // Action bar.
        const bar = h('div', 'sm-bar sm-actbar');
        const count = h('span', 'sm-cnt');
        const after = h('span', 'sm-vg', texts.after, h('span', 'sm-miss'));
        const suggest = h('button', 'sm-btn sm-vs', icon('magic-wand'), texts.suggest);
        suggest.title = texts.suggestTitle;
        const clear = h('button', 'sm-btn sm-sq', icon('eraser'));
        clear.title = texts.clear;
        clear.setAttribute('aria-label', texts.clear);
        const dispatch = h('button', 'sm-btn sm-y', icon('siren'), texts.dispatch);
        const dispatchAura = h('span', 'sm-aura', dispatch);
        const next = h('button', 'sm-btn sm-b sm-sq', icon('arrow-right'));
        next.title = texts.dispatchNext;
        next.setAttribute('aria-label', texts.dispatchNext);
        const share = h('button', 'sm-btn sm-g sm-sq', icon('users-three'));
        share.title = texts.dispatchShare;
        share.setAttribute('aria-label', texts.dispatchShare);
        const separator = h('span', 'sm-vsep');
        // The suggestion is a feature of its own (issue #132); without it the button stays out of the bar.
        bar.append(h('span', 'sm-t', texts.selected), count, after, h('span', 'sm-sp'), ...optionOn('vehicleSuggestion') ? [suggest] : [], clear,
            dispatchAura, next, share);
        dispatch.addEventListener('click', act(() => readSimModel().controls.alarm));
        const keys = simGameKeys();
        simKeyHint(dispatch, keys.dispatch);
        simKeyHint(next, keys.dispatchNext);
        simKeyHint(share, keys.dispatchShare);
        next.addEventListener('click', act(() => readSimModel().controls.alarmNext));
        share.addEventListener('click', act(() => readSimModel().controls.shareNext));
        let removeResponder;
        if (optionOn('firstResponder')) {
            bar.append(separator);
            removeResponder = mountFirstResponder({ host: bar, compact: true });
            if (!removeResponder) separator.remove();
        }
        context.cleanup.push(() => removeResponder?.());

        // Suggestion: ticks the nearest free vehicles of the open requirements. Once the player loaded more vehicles, a
        // second press adds the ones that now fit; with nothing left to add, it unticks the suggestion again. Clear unticks the whole selection.
        suggest.addEventListener('click', event => {
            if (!event.isTrusted) return;
            const model = readSimModel();
            const plan = planSimVehicles(model);
            if (context.picks.size && !plan.picks.length) {
                for (const vehicle of model.vehicles) if (context.picks.has(vehicle.key) && vehicle.checked) vehicle.box.click();
                context.picks.clear();
                context.suggested = false;
            } else {
                for (const { vehicle } of plan.picks) {
                    vehicle.box.click();
                    if (vehicle.box.checked) context.picks.add(vehicle.key);
                }
                context.suggested = true;
            }
            context.refresh();
        });
        clear.addEventListener('click', event => {
            if (!event.isTrusted) return;
            for (const vehicle of selected()) vehicle.box.click();
            context.picks.clear();
            context.suggested = false;
            context.refresh();
        });

        // Dispatch rules.
        const rules = h('div', 'sm-aaop');
        const rulesHead = h('div', 'sm-ah', h('span', 'sm-l', icon('stack'), texts.rules));
        const ruleTabs = h('span');
        ruleTabs.style.display = 'contents';
        const ruleSearch = h('label', 'sm-as', icon('magnifying-glass'));
        const ruleInput = h('input');
        ruleInput.type = 'search';
        ruleInput.placeholder = texts.filterRules;
        ruleInput.setAttribute('aria-label', texts.filterRules);
        ruleSearch.append(ruleInput);
        const collapse = h('button', 'sm-at sm-aao-collapse', icon('caret-up'));
        // Until the game's first availability pass ends, a loading state holds the rules' place.
        // The tabs stand from the start; their counts turn while the game still works them out.
        const rulesLoading = h('span', 'sm-vh');
        rulesLoading.setAttribute('role', 'status');
        rulesHead.append(ruleTabs, ruleSearch, collapse);
        const ruleBox = h('div', 'sm-abx');
        const moreRules = h('button', 'sm-ab1 sm-more', icon('caret-down'), h('span'));
        const ruleSkeleton = h('span', 'sm-skr', h('i', 'sm-sk'));
        ruleSkeleton.setAttribute('aria-hidden', 'true');
        const ruleEmpty = h('span', 'sm-aem');
        rules.append(rulesHead, ruleBox);
        let rulesReady = false;
        const readyTimer = setTimeout(() => {
            rulesReady = true;
            fitted = '';
            context.refresh();
        }, 5000);
        context.cleanup.push(() => clearTimeout(readyTimer));
        let ruleTab = session.get('aao-tab', 'matching');
        let rulesOpen = false;
        let rulesCollapsed = false;
        try { rulesCollapsed = localStorage.getItem('lssw-aao-collapsed') === '1'; } catch {}
        const setCollapsed = value => {
            rulesCollapsed = value;
            ruleBox.hidden = value;
            collapse.replaceChildren(icon(value ? 'caret-down' : 'caret-up'));
            collapse.title = value ? texts.expandRules : texts.collapse;
            collapse.setAttribute('aria-label', collapse.title);
            collapse.setAttribute('aria-expanded', String(!value));
            try { localStorage.setItem('lssw-aao-collapsed', value ? '1' : '0'); } catch {}
        };
        setCollapsed(rulesCollapsed);
        collapse.addEventListener('click', () => setCollapsed(!rulesCollapsed));
        moreRules.addEventListener('click', () => {
            rulesOpen = !rulesOpen;
            context.refresh();
        });
        ruleInput.addEventListener('input', () => context.refresh());
        ruleTabs.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('[data-rule-tab]') : null;
            if (!(button instanceof HTMLElement)) return;
            ruleTab = button.dataset.ruleTab;
            session.set('aao-tab', ruleTab);
            context.refresh();
        });
        // One row: the rules that fit, then "N more". The rest stay rendered out of sight for their hotkeys.
        let fitted = '';
        const hideRule = (chip, off) => {
            chip.classList.toggle('sm-off', off);
            chip.tabIndex = off ? -1 : 0;
            if (off) chip.setAttribute('aria-hidden', 'true');
            else chip.removeAttribute('aria-hidden');
        };
        // A hotkey focuses a rule out of sight: it shows until the next change, with its focus ring.
        ruleBox.addEventListener('focusin', event => {
            if (event.target instanceof HTMLElement && event.target.classList.contains('sm-off')) hideRule(event.target, false);
        });
        const fitRules = () => {
            const chips = [...ruleBox.querySelectorAll('[data-aao]')];
            const fold = !rulesOpen && !ruleInput.value.trim() && moreRules.isConnected;
            const width = ruleBox.clientWidth;
            const signature = [width, fold, chips.map(chip => chip.dataset.aao).join()].join('|');
            // While the tab is hidden nothing can be measured; its chips may be rebuilt meanwhile, so fit again later.
            if (!width) {
                fitted = '';
                return;
            }
            if (signature === fitted) return;
            fitted = signature;
            // Until availability arrives every chip waits out of sight, so its hotkey already works.
            if (!rulesReady) {
                for (const chip of chips) hideRule(chip, true);
                return;
            }
            for (const chip of chips) hideRule(chip, false);
            moreRules.hidden = false;
            if (!fold || !chips.length) return;
            const top = chips[0].offsetTop;
            let cut = chips.findIndex(chip => chip.offsetTop > top);
            if (cut < 0) {
                moreRules.hidden = true;
                return;
            }
            // The button's own label counts, so it is set before each measurement.
            for (const chip of chips.slice(cut)) hideRule(chip, true);
            simSetText(moreRules.lastElementChild, texts.more(chips.length - cut));
            while (cut > 1 && moreRules.offsetTop > top) {
                hideRule(chips[--cut], true);
                simSetText(moreRules.lastElementChild, texts.more(chips.length - cut));
            }
        };
        // Chip widths change once the window's fonts arrive.
        document.fonts?.ready.then(() => {
            fitted = '';
            fitRules();
        });
        const ruleWidth = new ResizeObserver(fitRules);
        ruleWidth.observe(ruleBox);
        context.cleanup.push(() => ruleWidth.disconnect());
        const aaoByKey = new Map();
        ruleBox.addEventListener('click', event => {
            const chip = event.target instanceof Element ? event.target.closest('[data-aao]') : null;
            if (!(chip instanceof HTMLElement)) return;
            act(() => aaoByKey.get(chip.dataset.aao)?.button)(event);
        });

        // The selection.
        const scroll = h('div', 'sm-scroll');
        const picked = h('div', 'sm-grid');
        const gaps = h('div', 'sm-grid');

        // Free vehicles.
        const filter = h('div', 'sm-filt', h('span', 'sm-t', texts.available));
        const chips = h('span');
        chips.style.display = 'contents';
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.search;
        searchInput.setAttribute('aria-label', texts.search);
        search.append(searchInput);
        filter.append(chips, search);
        const list = h('div', 'sm-grid');
        list.setAttribute('role', 'table');
        list.setAttribute('aria-label', texts.available);
        const listHead = h('div', 'sm-gh', h('span'), h('span', '', texts.vehicle), h('span', '', texts.station), h('span', '', texts.travel), h('span'));
        const listRows = h('div');
        const noVehicles = h('p', 'sm-empty', texts.noVehicles);
        const more = h('div', 'sm-more-v', icon('info'), h('span'));
        const moreButton = h('button', 'sm-btn', icon('arrow-clockwise'), texts.loadMoreVehicles);
        more.append(moreButton);
        moreButton.addEventListener('click', act(() => readSimModel().controls.loadMore));
        simKeyHint(moreButton, simGameKeys().loadMore);
        list.append(listHead, listRows);
        // The status stays outside the busy region, so screen readers announce it.
        scroll.append(rulesLoading, rules, picked, gaps, filter, list, noVehicles, more);
        let vehicleFilter = session.get('vehicle-filter', 'fits');
        chips.addEventListener('click', event => {
            const chip = event.target instanceof Element ? event.target.closest('[data-filter]') : null;
            if (!(chip instanceof HTMLElement)) return;
            vehicleFilter = chip.dataset.filter;
            session.set('vehicle-filter', vehicleFilter);
            context.refresh();
        });
        searchInput.addEventListener('input', () => context.refresh());

        const vehicleByKey = new Map();
        const toggle = event => {
            const row = event.target instanceof Element ? event.target.closest('[data-vehicle]') : null;
            if (!(row instanceof HTMLElement) || !event.target.closest('.sm-x')) return;
            const vehicle = vehicleByKey.get(row.dataset.vehicle);
            if (!vehicle || !event.isTrusted) return;
            vehicle.box.click();
            if (!vehicle.box.checked) context.picks.delete(vehicle.key);
            context.refresh();
        };
        picked.addEventListener('click', toggle);
        listRows.addEventListener('click', toggle);
        const createVehicle = () => {
            const row = h('div', 'sm-u');
            row.setAttribute('role', 'row');
            const tile = h('span', 'sm-s');
            const name = h('b');
            const tag = h('span', 'sm-vtag', texts.suggestionTag);
            const type = h('small');
            const station = h('div', 'sm-st');
            const eta = h('div', 'sm-e', h('b'), h('span'));
            const button = h('button', 'sm-x');
            row.append(tile, h('div', 'sm-n', name, type), station, eta, simCell(h, button));
            for (const cell of row.children) cell.setAttribute('role', 'cell');
            row.parts = { tile, name, tag, type, station, eta, button };
            return row;
        };
        /** @param {any} row @param {any} item */
        const updateVehicle = (row, item) => {
            const { vehicle, mode, fit, need } = item;
            if (!vehicle) {
                row.className = 'sm-grp';
                simSetText(row, need);
                return;
            }
            const { tile, name, tag, type, station, eta, button } = row.parts;
            vehicleByKey.set(vehicle.key, vehicle);
            row.dataset.vehicle = vehicle.key;
            row.className = `sm-u${fit ? ' sm-fit' : ''}${context.picks.has(vehicle.key) ? ' sm-sugg' : ''}`;
            tile.className = `sm-s ${vehicle.fmsClass || `building_list_fms building_list_fms_${vehicle.fms}`}`;
            simSetText(tile, vehicle.fms);
            simSetText(name, vehicle.name);
            name.title = vehicle.name;
            if (context.picks.has(vehicle.key)) name.append(tag);
            else tag.remove();
            simSetText(type, mode === 'picked' && need ? `${vehicle.type} · ${texts.forNeed(need)}` : vehicle.type);
            simSetText(station, vehicle.station);
            station.title = vehicle.station;
            simSetText(eta.firstElementChild, shortTravelTime(vehicle.time) || vehicle.time);
            simSetText(eta.lastElementChild, Number.isFinite(vehicle.distance) ? ` · ${vehicle.distance.toLocaleString(gameTextLanguage())} km` : '');
            const add = mode !== 'picked';
            const iconKey = add ? 'add' : 'rm';
            if (button.dataset.mode !== iconKey) {
                button.dataset.mode = iconKey;
                button.className = `sm-x sm-${iconKey}`;
                button.replaceChildren(icon(add ? 'plus-circle' : 'minus-circle'));
            }
            const label = add ? texts.add(vehicle.name) : texts.remove(vehicle.name);
            button.title = label;
            button.setAttribute('aria-label', label);
            button.disabled = vehicle.disabled;
        };

        return {
            nodes: [bar, scroll],
            counts(model) {
                // As in the mockup: the free vehicles the game loaded; the selection stands in the action bar.
                const free = model.vehicles.filter(vehicle => !vehicle.disabled).length;
                return [{ text: free ? String(free) : '', tone: 'w', label: texts.freeVehicles }];
            },
            update(model) {
                const plan = planSimVehicles(model);
                const chosen = model.vehicles.filter(vehicle => vehicle.checked);
                for (const key of [...context.picks]) if (!chosen.some(vehicle => vehicle.key === key)) context.picks.delete(key);
                simSetText(count, String(chosen.length));
                const missingAfter = plan.open.filter(entry => entry.afterSelection > 0).map(entry => `${entry.afterSelection} ${entry.label}`);
                after.hidden = !model.needs.length;
                simSetText(after.lastElementChild, missingAfter.join(' · ') || texts.nothingMissing);
                after.title = `${texts.after}: ${missingAfter.join(' · ') || texts.nothingMissing}`;
                after.lastElementChild.className = missingAfter.length ? 'sm-miss' : 'sm-ok';
                dispatch.disabled = !chosen.length || !model.controls.alarm;
                dispatchAura.toggleAttribute('data-live', chosen.length > 0);
                next.disabled = !chosen.length;
                next.hidden = !model.controls.alarmNext;
                share.disabled = !chosen.length;
                share.hidden = !model.controls.shareNext;
                suggest.disabled = !model.needs.some(need => need.kind === 'vehicles') && !context.picks.size;
                // With a suggestion standing and more fitting vehicles loaded, the press completes it instead of taking
                // it back. The button looks the same; only its toggle state leaves, so it never claims an undo.
                const completes = context.picks.size > 0 && plan.picks.length > 0;
                if (completes) suggest.removeAttribute('aria-pressed');
                else suggest.setAttribute('aria-pressed', String(context.picks.size > 0));
                clear.disabled = !chosen.length;

                // Dispatch rules.
                rules.hidden = !model.aao.length;
                if (!model.aaoPending && !rulesReady) {
                    rulesReady = true;
                    fitted = '';
                }
                if (rulesReady) rules.removeAttribute('aria-busy');
                else rules.setAttribute('aria-busy', 'true');
                simSetText(rulesLoading, rulesReady ? '' : `${texts.rules}: ${texts.loadingRules}`);
                ruleInput.disabled = !rulesReady;
                aaoByKey.clear();
                for (const rule of model.aao) aaoByKey.set(rule.key, rule);
                const tabsList = [
                    { key: 'matching', label: texts.matching, rules: model.aao.filter(rule => rule.available === 'ok') },
                    ...model.aaoCategories.map(category => ({ key: category.id, label: category.label, rules: model.aao.filter(rule => rule.category === category.id) })),
                    { key: 'all', label: texts.all, rules: model.aao },
                ].filter(tab => tab.key === 'all' || tab.rules.length || tab.key === 'matching');
                if (!tabsList.some(tab => tab.key === ruleTab)) ruleTab = tabsList.some(tab => tab.key === 'matching' && tab.rules.length) ? 'matching' : 'all';
                simSync(ruleTabs, tabsList, tab => tab.key, () => h('button', 'sm-at', h('span'), h('small'), h('i', 'sm-spin')), (button, tab) => {
                    const [label, number, spin] = button.children;
                    button.dataset.ruleTab = tab.key;
                    simSetText(label, tab.label);
                    simSetText(number, String(tab.rules.length));
                    number.hidden = !rulesReady;
                    spin.hidden = rulesReady;
                    button.setAttribute('aria-pressed', String(tab.key === ruleTab));
                });
                const term = ruleInput.value.trim().toLowerCase();
                const shown = (tabsList.find(tab => tab.key === ruleTab)?.rules ?? []).filter(rule => !term || rule.name.toLowerCase().includes(term));
                const items = !rulesReady ? [{ key: 'loading' }, ...model.aao.map(rule => ({ key: rule.key, rule }))]
                    : shown.length ? shown.map(rule => ({ key: rule.key, rule })) : [{ key: 'empty' }];
                if (rulesReady && shown.length && !term) items.push({ key: 'more' });
                simSetText(ruleEmpty, term ? texts.noRulesFound : texts.noMatchingRules);
                simSync(ruleBox, items, item => item.key, item => {
                    if (item.key === 'loading') return ruleSkeleton;
                    if (item.key === 'empty') return ruleEmpty;
                    if (!item.rule) return moreRules;
                    const chip = h('button', 'sm-ab1', h('i', 'sm-dot'), h('span', 'sm-nm'), h('kbd'));
                    chip.dataset.aao = item.key;
                    return chip;
                }, (chip, item) => {
                    if (item.key === 'loading' || item.key === 'empty') return;
                    if (!item.rule) {
                        if (rulesOpen) simSetText(chip.lastElementChild, texts.less);
                        chip.setAttribute('aria-expanded', String(rulesOpen));
                        chip.firstElementChild.replaceWith(icon(rulesOpen ? 'caret-up' : 'caret-down'));
                        return;
                    }
                    const { rule } = item;
                    const [dot, name, key] = chip.children;
                    dot.dataset.a = rule.available;
                    simSetText(name, rule.name);
                    chip.title = rule.name;
                    chip.style.backgroundColor = rule.background;
                    chip.style.color = rule.color;
                    key.hidden = !rule.accesskey;
                    simSetText(key, rule.accesskey.toUpperCase());
                    if (rule.accesskey) chip.setAttribute('accesskey', rule.accesskey);
                    else chip.removeAttribute('accesskey');
                    chip.toggleAttribute('data-na', rule.available === 'no');
                });
                fitRules();

                // The selection, then the gaps the suggestion could not fill.
                const needOf = new Map(plan.picks.map(pick => [pick.vehicle.key, pick.label]));
                vehicleByKey.clear();
                simSync(picked, chosen.map(vehicle => ({ vehicle, mode: 'picked', need: needOf.get(vehicle.key) })), item => item.vehicle.key, createVehicle, updateVehicle);
                const gapItems = context.suggested ? plan.open.filter(entry => entry.afterSelection > 0 && !entry.unknown) : [];
                simSync(gaps, gapItems, entry => entry.label, () => {
                    const row = h('div', 'sm-u sm-gap', h('span', 'sm-s', '–'), h('div', 'sm-n', h('b'), h('small', '', texts.notLoaded)), h('div'), h('div', 'sm-e'), h('div'));
                    const load = h('button', 'sm-btn', icon('arrow-clockwise'), texts.loadMore);
                    load.style.height = '24px';
                    load.addEventListener('click', act(() => readSimModel().controls.loadMore));
                    simKeyHint(load, simGameKeys().loadMore);
                    row.children[3].append(load);
                    return row;
                }, (row, entry) => {
                    simSetText(row.querySelector('b'), `${entry.afterSelection} ${entry.label}`);
                    /** @type {HTMLElement} */ (row.querySelector('.sm-btn')).hidden = !model.controls.loadMore;
                });

                // Free vehicles: the filter chips, grouped by station in the game's distance order.
                const fitTypes = new Set(plan.types.flatMap(entry => entry.types ?? []));
                const chipList = [
                    ...(fitTypes.size ? [{ key: 'fits', label: texts.fits }] : []),
                    { key: 'all', label: model.vehicleTabs.find(tab => tab.key === 'all')?.label || texts.all },
                    ...model.vehicleTabs.filter(tab => tab.key !== 'all' && tab.key !== 'occupied'
                        && model.vehicles.some(vehicle => vehicle.tabs.includes(tab.key))).map(tab => ({ key: tab.key, label: tab.label })),
                ];
                if (!chipList.some(chip => chip.key === vehicleFilter)) vehicleFilter = chipList[0].key;
                simSync(chips, chipList, chip => chip.key, () => h('button', 'sm-chip'), (button, chip) => {
                    button.dataset.filter = chip.key;
                    simSetText(button, chip.label);
                    button.setAttribute('aria-pressed', String(chip.key === vehicleFilter));
                });
                const term2 = searchInput.value.trim().toLowerCase();
                const free = model.vehicles.filter(vehicle => !vehicle.checked
                    && (vehicleFilter === 'all' || (vehicleFilter === 'fits' ? fitTypes.has(vehicle.typeId) : vehicle.tabs.includes(vehicleFilter)))
                    && (!term2 || `${vehicle.name} ${vehicle.type} ${vehicle.station}`.toLowerCase().includes(term2)));
                const rowsList = [];
                let lastStation;
                for (const vehicle of free) {
                    if (vehicle.station !== lastStation) {
                        lastStation = vehicle.station;
                        rowsList.push({ key: `g-${vehicle.stationId || vehicle.station}-${rowsList.length}`, need: `${vehicle.station}${Number.isFinite(vehicle.distance) ? ` · ${vehicle.distance.toLocaleString(gameTextLanguage())} km` : ''}` });
                    }
                    rowsList.push({ key: vehicle.key, vehicle, mode: 'free', fit: fitTypes.has(vehicle.typeId) });
                }
                simSync(listRows, rowsList, item => (item.vehicle ? `v-${item.key}` : item.key), item => (item.vehicle ? createVehicle() : h('div', 'sm-grp')), updateVehicle);
                list.hidden = !free.length;
                noVehicles.hidden = free.length > 0 || !model.vehicles.length;
                filter.hidden = !model.vehicles.length;
                more.hidden = !model.controls.loadMore;
                simSetText(more.children[1], `${texts.limited} · ${texts.loaded(model.vehicles.length)}`);
            },
        };
    }

    /** The Patients tab: patients with treatment and needs, then the affected people and their care. */
    function simPatientsView(context) {
        const { texts, h, icon } = context;
        const bar = h('div', 'sm-bar', h('span', 'sm-t', texts.patientsTitle));
        const summary = h('span', 'sm-m');
        bar.append(summary);
        const scroll = h('div', 'sm-scroll');
        const patientsGroup = h('div', 'sm-mgrp');
        const manv = h('div', 'sm-manv', icon('warning'), h('b'), h('span'));
        manv.lastElementChild.style.color = 'var(--sm-mut)';
        const stats = h('div', 'sm-pstat');
        const modes = h('div', 'sm-filt');
        modes.style.borderTop = '0';
        const grouped = h('button', 'sm-chip', texts.grouped);
        const single = h('button', 'sm-chip', texts.single);
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.searchPatient;
        searchInput.setAttribute('aria-label', texts.searchPatient);
        search.append(searchInput);
        search.style.flex = '0 1 220px';
        search.style.marginLeft = 'auto';
        modes.append(grouped, single, search);
        let groupMode = context.session.get('patients-grouped', '');
        grouped.addEventListener('click', () => { groupMode = '1'; context.session.set('patients-grouped', '1'); context.refresh(); });
        single.addEventListener('click', () => { groupMode = '0'; context.session.set('patients-grouped', '0'); context.refresh(); });
        searchInput.addEventListener('input', () => context.refresh());
        const grid = h('div', 'sm-grid');
        const head = h('div', 'sm-ph2', h('span'), h('span', '', texts.name), h('span', '', texts.treatment), h('span', '', texts.weNeed));
        const rows = h('div');
        grid.append(head, rows);
        const affectedGroup = h('div', 'sm-mgrp');
        const care = h('div', 'sm-bt');
        const kpis = h('div', 'sm-btk');
        const careRows = h('div');
        care.append(kpis, careRows);
        scroll.append(patientsGroup, stats, manv, modes, grid, affectedGroup, care);
        const open = new Set();
        rows.addEventListener('click', event => {
            const pick = event.target instanceof Element ? event.target.closest('.sm-pgv') : null;
            if (pick instanceof HTMLElement && event.isTrusted) {
                const model = readSimModel();
                const plan = planSimVehicles(model, JSON.parse(pick.dataset.wanted || '[]'));
                for (const { vehicle } of plan.picks) {
                    vehicle.box.click();
                    if (vehicle.box.checked) context.picks.add(vehicle.key);
                }
                context.suggested = context.picks.size > 0;
                context.select('vehicles', true);
                return;
            }
            const button = event.target instanceof Element ? event.target.closest('.sm-pg') : null;
            if (!(button instanceof HTMLElement)) return;
            const key = button.dataset.group;
            if (open.has(key)) open.delete(key);
            else open.add(key);
            context.refresh();
        });

        // Open: the game names a need or the treatment has not started. Running treatment is green, stopped yellow.
        const waiting = patient => patient.needs.length > 0 || (!patient.running && patient.tone === 'r');
        const tone = patient => (waiting(patient) ? 'var(--sm-error)' : patient.running ? 'var(--sm-success)' : 'var(--sm-warning)');
        const createPatient = item => {
            if (item.group) {
                const button = h('button', 'sm-pg', h('span'), h('span', 'sm-pgs'), h('b'), h('span'), h('span', 'sm-nd'));
                const suggestion = h('button', 'sm-btn sm-pgv', icon('magic-wand'), h('span'));
                suggestion.title = texts.suggestTitle;
                return h('div', 'sm-pgr', button, suggestion);
            }
            if (item.more) return h('div', 'sm-pmore');
            const row = h('div', 'sm-pr', h('span', 'sm-pst'), h('div', 'sm-nm', h('span'), h('small')),
                h('div', '', h('div', 'sm-pb', h('i')), h('div', 'sm-pbl')), h('div', 'sm-nd'));
            return row;
        };
        const needChips = (box, needs) => simSync(box, needs.length ? needs : ['✓'], need => need, need => h('span', need === '✓' ? 'sm-ok' : need === '–' ? 'sm-none' : ''), (chip, need) => simSetText(chip, need === '✓' ? texts.cared : need));
        const updatePatient = (node, item) => {
            if (item.group) {
                const [toggle, suggestion] = node.children;
                const [caret, stripe, amount, label, needs] = toggle.children;
                // "Suggest: 11 NEF" ticks free vehicles for the group's patients, as the Vehicles tab's suggestion does.
                const wanted = item.key.startsWith('w-') ? item.needs.map(need => ({ label: need, amount: item.count })) : [];
                // Kept in place without a need, so the need chips of all groups line up.
                suggestion.classList.toggle('sm-off', !wanted.length);
                suggestion.dataset.wanted = JSON.stringify(wanted);
                simSetText(suggestion.lastElementChild, `${texts.suggest}: ${wanted.map(need => `${need.amount} ${need.label}`).join(' · ')}`);
                toggle.dataset.group = item.key;
                toggle.setAttribute('aria-expanded', String(open.has(item.key)));
                caret.replaceChildren(icon(open.has(item.key) ? 'caret-down' : 'caret-right'));
                stripe.style.background = item.color;
                simSetText(amount, `${item.count}×`);
                simSetText(label, item.label);
                // As in a single row: a waiting group without a named need shows a dash, not "cared for".
                needChips(needs, item.needs.length || !item.key.startsWith('w-') ? item.needs : ['–']);
                return;
            }
            if (item.more) return simSetText(node, texts.moreInGroup(item.more));
            const { patient } = item;
            const [stripe, name, progress, needs] = node.children;
            stripe.style.background = tone(patient);
            simSetText(name.firstElementChild, patient.name);
            simSetText(name.lastElementChild, waiting(patient) ? texts.waiting : patient.running ? texts.inTreatment : texts.stopped);
            name.lastElementChild.title = patient.details;
            const fill = progress.querySelector('i');
            fill.style.width = `${patient.percent}%`;
            fill.style.background = patient.tone === 'g' ? 'var(--sm-success)' : patient.tone === 'y' ? 'var(--sm-warning)' : 'var(--sm-error)';
            simSetText(progress.lastElementChild, `${Math.round(patient.percent)} % · ${patient.running ? texts.running : waiting(patient) ? texts.waiting : texts.stopped}`);
            needChips(needs, patient.needs.length || !waiting(patient) ? patient.needs : ['–']);
        };

        return {
            nodes: [bar, scroll],
            hidden: model => !model.patients.length && !model.care.shown,
            counts(model) {
                const openNeeds = model.patients.filter(patient => patient.needs.length || (!patient.running && patient.tone === 'r')).length;
                return [{ text: openNeeds ? String(openNeeds) : model.patients.length ? String(model.patients.length) : '', tone: openNeeds ? 'e' : '', label: texts.openNeeds }];
            },
            update(model) {
                const { patients } = model;
                const affected = model.care.numbers[0];
                const responders = model.care.numbers[1];
                simSetText(summary, [patients.length ? `${patients.length} ${texts.patients}` : '', model.care.shown ? model.care.text.split(/\.(?!\d)/u)[0] : ''].filter(Boolean).join(' · '));
                patientsGroup.hidden = !patients.length;
                simSetText(patientsGroup, texts.patientsGroup(patients.length));
                // Needs across all patients: "3× Wir benötigen: NEF · 1× RTW".
                const tally = new Map();
                for (const patient of patients) for (const need of patient.needs) tally.set(need, (tally.get(need) ?? 0) + 1);
                const sorted = [...tally].sort((a, b) => b[1] - a[1]);
                manv.hidden = !sorted.length;
                if (sorted.length) {
                    simSetText(manv.children[1], `${sorted[0][1]}× ${texts.weNeed}: ${sorted[0][0]}`);
                    simSetText(manv.children[2], sorted.slice(1).map(([need, amount]) => `· ${amount}× ${need}`).join(' ') || model.patientMissing);
                }
                const many = patients.length > 30;
                const useGroups = groupMode ? groupMode === '1' : many;
                modes.hidden = patients.length < 2;
                grouped.setAttribute('aria-pressed', String(useGroups));
                single.setAttribute('aria-pressed', String(!useGroups));
                stats.hidden = !many;
                if (many) {
                    const waitingCount = patients.filter(waiting).length;
                    const running = patients.filter(patient => !waiting(patient) && patient.running).length;
                    const stopped = patients.length - waitingCount - running;
                    simSync(stats, [
                        { key: 'w', tone: 'r', value: waitingCount, label: texts.openNeeds },
                        { key: 's', tone: 'y', value: stopped, label: `${texts.treatment} ${texts.stopped}` },
                        { key: 'r', tone: 'g', value: running, label: texts.inTreatment },
                        { key: 't', tone: '', value: patients.length, label: texts.total },
                        { key: 'bar' },
                    ], item => item.key, item => (item.key === 'bar' ? h('div', 'sm-psbar', h('i'), h('i'), h('i')) : h('div', `sm-ps${item.tone ? ` sm-${item.tone}` : ''}`, h('b'), h('span'))), (box, item) => {
                        if (item.key === 'bar') {
                            const [a, b, c] = box.children;
                            a.style.cssText = `width:${(waitingCount / patients.length) * 100}%;background:var(--sm-error)`;
                            b.style.cssText = `width:${(stopped / patients.length) * 100}%;background:var(--sm-warning)`;
                            c.style.cssText = `width:${(running / patients.length) * 100}%;background:var(--sm-success)`;
                            return;
                        }
                        simSetText(box.firstElementChild, String(item.value));
                        simSetText(box.lastElementChild, item.label);
                    });
                }
                const term = searchInput.value.trim().toLowerCase();
                const visible = patients.filter(patient => !term || `${patient.name} ${patient.needs.join(' ')}`.toLowerCase().includes(term));
                let items;
                if (useGroups && !term) {
                    const groups = new Map();
                    for (const patient of visible) {
                        const key = waiting(patient) ? `w-${patient.needs.join('+')}` : patient.running ? 'r' : 's';
                        const group = groups.get(key) ?? { key, patients: [], needs: patient.needs, color: tone(patient),
                            label: waiting(patient) ? (patient.needs.length ? texts.waitsFor : texts.waiting) : patient.running ? texts.inTreatment : `${texts.treatment} ${texts.stopped}` };
                        group.patients.push(patient);
                        groups.set(key, group);
                    }
                    items = [];
                    for (const group of groups.values()) {
                        items.push({ ...group, group: true, count: group.patients.length });
                        if (open.has(group.key)) {
                            for (const patient of group.patients.slice(0, 3)) items.push({ key: `p-${patient.key}`, patient });
                            if (group.patients.length > 3) items.push({ key: `m-${group.key}`, more: group.patients.length - 3 });
                        }
                    }
                } else items = visible.map(patient => ({ key: `p-${patient.key}`, patient }));
                head.hidden = !patients.length || (useGroups && !term);
                grid.hidden = !patients.length;
                simSync(rows, items, item => (item.group ? `g-${item.key}` : item.key), createPatient, updatePatient);

                // Affected people.
                affectedGroup.hidden = !model.care.shown;
                care.hidden = !model.care.shown;
                if (model.care.shown) {
                    simSetText(affectedGroup, texts.affectedGroup(affected ?? 0));
                    const values = [
                        { key: 'a', value: affected, label: texts.affected },
                        { key: 'r', value: responders, label: texts.responders },
                        { key: 't', value: (affected ?? 0) + (responders ?? 0), label: texts.toCare },
                    ].filter(item => Number.isFinite(item.value));
                    simSync(kpis, values, item => item.key, () => h('div', 'sm-kpi', h('b'), h('span')), (box, item) => {
                        simSetText(box.firstElementChild, item.value.toLocaleString(gameTextLanguage()));
                        simSetText(box.lastElementChild, item.label);
                    });
                    simSync(careRows, simCareRows(model), need => need.label, () => h('div', 'sm-btr', h('span'), h('div', 'sm-pb', h('i')), h('b')), (row, need) => {
                        simSetText(row.children[0], need.label);
                        const fill = row.children[1].firstElementChild;
                        fill.style.width = `${need.amount ? (need.have / need.amount) * 100 : 100}%`;
                        fill.style.background = need.missing ? 'var(--sm-error)' : 'var(--sm-success)';
                        simSetText(row.children[2], `${need.have} / ${need.amount}`);
                        row.children[2].className = need.missing ? 'sm-miss' : 'sm-ok';
                    });
                }
            },
        };
    }

    /** The Actions tab: every action of the window in one searchable list, by category. */
    function simActionsView(context) {
        const { texts, h, icon, act } = context;
        const box = h('div', 'sm-mx');
        const rail = h('div', 'sm-rail');
        const list = h('div', 'sm-ml');
        const tool = h('div', 'sm-mtool');
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.searchActions;
        searchInput.setAttribute('aria-label', texts.searchActions);
        search.append(searchInput);
        // Filters as in the mockup: actions that cannot run now, and actions already done.
        let onlyAvailable = context.session.get('actions-available', '1') === '1';
        let showDone = context.session.get('actions-done', '1') === '1';
        const availableToggle = h('button', 'sm-btn sm-ftg', texts.onlyAvailable);
        const doneToggle = h('button', 'sm-tlink sm-ftg', icon('check'), texts.showDone);
        availableToggle.addEventListener('click', () => {
            onlyAvailable = !onlyAvailable;
            context.session.set('actions-available', onlyAvailable ? '1' : '0');
            context.refresh();
        });
        doneToggle.addEventListener('click', () => {
            showDone = !showDone;
            context.session.set('actions-done', showDone ? '1' : '0');
            context.refresh();
        });
        tool.append(search, availableToggle, doneToggle);
        let distanceOpen = false;
        const items = h('div');
        const empty = h('p', 'sm-empty', texts.noActions);
        list.append(tool, items, empty);
        box.append(rail, list);
        let category = context.session.get('actions', 'all');
        rail.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('[data-category]') : null;
            if (!(button instanceof HTMLElement)) return;
            category = button.dataset.category;
            context.session.set('actions', category);
            context.refresh();
        });
        searchInput.addEventListener('input', () => context.refresh());

        const button = (iconName, label, find, tone) => {
            const node = h('button', `sm-btn${tone ? ` sm-${tone}` : ''}`, icon(iconName), label);
            node.addEventListener('click', act(find));
            return node;
        };
        const build = model => {
            const entries = [];
            const add = (group, key, iconName, title, sub, status, control, extra = {}) => entries.push({ group, key, iconName, title, sub, status, control, ...extra });
            for (const vehicle of model.assigned.filter(item => item.fms === '5')) {
                add('open', `speak-${vehicle.key}`, 'chat-circle-dots', `${texts.speakRequest}: ${vehicle.name}`, vehicle.type, texts.since,
                    () => button('chat-circle-dots', texts.speak, () => readSimModel().assigned.find(item => item.key === vehicle.key)?.link, 'r'), { must: true, also: 'speak' });
            }
            for (const [index, link] of model.controls.recallAll.entries()) {
                const label = simText(link);
                add('recall', `recall-${index}`, /driv|anfahrt|abbrech|cancel/iu.test(label + link.getAttribute('href')) ? 'x-circle' : 'arrow-u-up-left', label, '', texts.availableState,
                    () => button('arrow-u-up-left', label, () => readSimModel().controls.recallAll[index]));
            }
            const own = model.assigned.filter(vehicle => vehicle.recall);
            for (const vehicle of own) {
                add('recall', `recall-${vehicle.key}`, 'arrow-u-up-left', texts.recall(vehicle.name), `${vehicle.type} · ${vehicle.station}`, vehicle.driving ? texts.enRoute : texts.onScene,
                    () => button('arrow-u-up-left', texts.recallGroup, () => readSimModel().assigned.find(item => item.key === vehicle.key)?.recall));
            }
            if (model.controls.distance.length) {
                // The current limit and “Change”, which unfolds the game's choices; each choice is one game action.
                const current = model.controls.distance.find(link => link.classList.contains('btn-success') || link.classList.contains('active'));
                add('vehicles', 'distance', 'ruler', texts.maxDistance, texts.distanceHint, simText(current), () => {
                    const box = h('span', 'sm-dist');
                    const change = h('button', 'sm-btn', texts.change);
                    change.setAttribute('aria-expanded', String(distanceOpen));
                    change.addEventListener('click', () => {
                        distanceOpen = !distanceOpen;
                        context.refresh();
                    });
                    if (!distanceOpen) {
                        box.append(change);
                        return box;
                    }
                    for (const [index, link] of model.controls.distance.entries()) {
                        const choice = h('button', 'sm-btn', simText(link));
                        if (link === current) choice.setAttribute('aria-current', 'true');
                        choice.addEventListener('click', act(() => readSimModel().controls.distance[index], () => { distanceOpen = false; }));
                        box.append(choice);
                    }
                    box.append(change);
                    return box;
                }, { refreshKey: `${model.controls.distance.map(link => link.className).join()}|${distanceOpen}` });
            }
            if (model.controls.loadMore) {
                add('vehicles', 'load', 'arrow-clockwise', texts.loadMoreVehicles, texts.loadMoreHint, texts.availableState,
                    () => button('arrow-clockwise', texts.loadMoreVehicles, () => readSimModel().controls.loadMore));
            }
            if (model.controls.share || model.shared) {
                add('alliance', 'share', 'share-network', texts.share, model.shared ? texts.sharedHint : texts.shareHint, model.shared ? texts.done : texts.availableState,
                    () => {
                        const node = button('share-network', model.shared ? texts.shared : texts.share, () => readSimModel().controls.share);
                        node.disabled = model.shared;
                        return node;
                    }, { done: model.shared, refreshKey: String(model.shared) });
            }
            if (model.controls.reload) {
                add('mission', 'reload', 'arrow-clockwise', texts.reload, '', '', () => button('arrow-clockwise', texts.reloadButton, () => readSimModel().controls.reload), { must: true });
            }
            add('mission', 'finish', 'flag-checkered', texts.finish, texts.finishHint, model.controls.finish ? texts.paid : texts.finishNo, () => {
                const node = button('flag-checkered', texts.finish, () => document.getElementById('mission_finish_now_btn'));
                node.append(h('span', 'sm-coin', icon('coins-fill'), texts.coins));
                node.disabled = !model.controls.finish;
                return node;
            }, { refreshKey: String(Boolean(model.controls.finish)), unavailable: !model.controls.finish });
            if (model.controls.help) add('mission', 'help', 'question', texts.help, texts.helpHint, '', () => button('question', texts.openHelp, () => readSimModel().controls.help));
            add('mission', 'standard', 'app-window', texts.standard, texts.standardHint, '', () => {
                const node = h('button', 'sm-btn', icon('app-window'), texts.standard);
                node.addEventListener('click', context.leave);
                return node;
            });
            return entries;
        };
        const groups = [
            ['all', texts.allActions], ['open', texts.open], ['speak', texts.speakRequests], ['recall', texts.recallGroup],
            ['vehicles', texts.vehicleGroup], ['alliance', texts.allianceGroup], ['mission', texts.missionGroup],
        ];
        const groupInfo = {
            open: ['warning-circle', texts.mustDo], recall: ['arrow-u-up-left', texts.oneAction], vehicles: ['truck', texts.forDispatch],
            alliance: ['users-three', ''], mission: ['flag-checkered', ''],
        };
        let lastEntries = [];
        return {
            nodes: [box],
            counts() {
                const open = lastEntries.filter(entry => entry.must).length;
                return [{ text: open ? String(open) : '', tone: 'e', label: texts.open }];
            },
            update(model) {
                const entries = build(model);
                lastEntries = entries;
                const counts = {
                    all: entries.length, open: entries.filter(entry => entry.must).length, speak: entries.filter(entry => entry.also === 'speak').length,
                };
                for (const [key] of groups.slice(3)) counts[key] = entries.filter(entry => entry.group === key).length;
                simSync(rail, groups.filter(([key]) => key === 'all' || counts[key]), ([key]) => key, () => h('button', '', h('span'), h('span', 'sm-cnt')), (node, [key, label]) => {
                    node.dataset.category = key;
                    simSetText(node.firstElementChild, label);
                    simSetText(node.lastElementChild, String(counts[key] ?? 0));
                    node.lastElementChild.className = `sm-cnt${key === 'open' && counts.open ? ' sm-e' : ''}`;
                    node.setAttribute('aria-pressed', String(key === category));
                });
                if (category !== 'all' && !counts[category]) category = 'all';
                const term = searchInput.value.trim().toLowerCase();
                availableToggle.setAttribute('aria-pressed', String(onlyAvailable));
                doneToggle.setAttribute('aria-pressed', String(showDone));
                doneToggle.firstElementChild?.toggleAttribute('hidden', !showDone);
                const visible = entries.filter(entry => (category === 'all' || entry.group === category || entry.also === category)
                    && (!onlyAvailable || !entry.unavailable) && (showDone || !entry.done)
                    && (!term || `${entry.title} ${entry.sub}`.toLowerCase().includes(term)));
                const rows = [];
                for (const [key] of groups.slice(1)) {
                    const inGroup = visible.filter(entry => (key === 'speak' ? false : entry.group === key));
                    if (!inGroup.length) continue;
                    rows.push({ key: `g-${key}`, header: key });
                    rows.push(...inGroup);
                }
                simSync(items, rows, row => row.key, row => {
                    if (row.header) {
                        const [iconName, hint] = groupInfo[row.header] ?? ['list-checks', ''];
                        const label = groups.find(([key]) => key === row.header)?.[1] ?? '';
                        return h('div', 'sm-mg', icon(iconName), hint ? `${label} · ${hint}` : label);
                    }
                    return h('div', 'sm-mi', icon(row.iconName), h('div', '', h('b'), h('small')), h('div', 'sm-st2'), h('div', 'sm-act'));
                }, (node, row) => {
                    if (row.header) return;
                    node.className = `sm-mi${row.must ? ' sm-must' : ''}${row.done ? ' sm-done' : ''}`;
                    const [, textBox, status, action] = node.children;
                    simSetText(textBox.firstElementChild, row.title);
                    simSetText(textBox.lastElementChild, row.sub);
                    textBox.lastElementChild.hidden = !row.sub;
                    simSetText(status, row.status);
                    const actionKey = `${row.key}|${row.refreshKey ?? ''}`;
                    if (action.dataset.key !== actionKey) {
                        action.dataset.key = actionKey;
                        action.replaceChildren(row.control());
                    }
                });
                empty.hidden = rows.length > 0;
            },
        };
    }

    /** The Log tab: replies with mention buttons, the composer with alliance chat and templates. */
    function simLogView(context) {
        const { texts, h, icon } = context;
        const pane = h('div', 'sm-docpane');
        const doc = h('div', 'sm-doc');
        doc.setAttribute('role', 'log');
        doc.setAttribute('aria-label', texts.log);
        const messages = h('div');
        messages.style.display = 'contents';
        const empty = h('p', 'sm-empty');
        doc.append(messages, empty);
        const compose = h('div', 'sm-compose');
        const templatesBox = h('div', 'sm-tplm');
        templatesBox.id = 'lssw-sim-templates';
        templatesBox.hidden = true;
        const area = h('textarea', 'sm-ta');
        area.placeholder = texts.write;
        area.setAttribute('aria-label', texts.write);
        area.rows = 3;
        const row = h('div', 'sm-cr');
        const allianceToggle = h('button', 'sm-tgl', h('span', 'sm-sw2'), icon('chats-circle'), texts.allianceChat);
        allianceToggle.setAttribute('role', 'switch');
        const templatesButton = h('button', 'sm-btn', icon('note'), texts.templates, h('span'));
        templatesButton.setAttribute('aria-expanded', 'false');
        templatesButton.setAttribute('aria-controls', templatesBox.id);
        const sendKey = h('span', '', texts.sendKey);
        const send = h('button', 'sm-btn sm-b', icon('paper-plane-tilt'), h('span'));
        const sendAura = h('span', 'sm-aura', send);
        // Reply templates are a feature of their own (issue #132); without them the composer has no templates button.
        row.append(allianceToggle, ...optionOn('replyTemplates') ? [templatesButton] : [], sendKey, sendAura);
        compose.append(templatesBox, area, row);
        pane.append(doc, compose);

        const field = () => /** @type {HTMLInputElement | null} */ (document.getElementById('mission_reply_content'));
        // The composer mirrors the game's reply field, so the game's own form sends exactly what the player wrote.
        area.addEventListener('input', () => {
            const native = field();
            if (native) native.value = area.value.replace(/\s*\n\s*/gu, ' ');
        });
        const insert = text => {
            const value = area.value.trim();
            area.value = value ? `${value} ${text}` : text;
            area.dispatchEvent(new Event('input'));
            area.focus();
            area.setSelectionRange(area.value.length, area.value.length);
        };
        const submit = event => {
            if (!event.isTrusted) return;
            const native = field();
            const model = readSimModel();
            if (!native || !model.controls.replySubmit || !area.value.trim()) return;
            native.value = area.value.replace(/\s*\n\s*/gu, ' ').trim();
            model.controls.replySubmit.click();
            area.value = '';
            context.refresh();
        };
        send.addEventListener('click', submit);
        area.addEventListener('keydown', event => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                submit(event);
            }
        });
        allianceToggle.addEventListener('click', context.act(() => readSimModel().controls.replyAlliance));
        messages.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('.sm-rep') : null;
            if (!(button instanceof HTMLElement)) return;
            const mention = `@${button.dataset.name}`;
            if (!area.value.includes(mention)) area.value = area.value.trim() ? `${mention} ${area.value.trim()}` : `${mention} `;
            area.dispatchEvent(new Event('input'));
            area.focus();
            area.setSelectionRange(area.value.length, area.value.length);
        });

        // Templates: names and texts with variables, kept per game address. A press only fills the composer.
        const storable = missionLayoutSetting;
        const readTemplates = () => {
            const saved = storable ? getSetting(simTemplatesKey, null) : null;
            // Nothing saved, or an empty list as the installer stores it by default, starts with the examples.
            return validSimTemplates(saved) && saved.length ? saved : texts.defaultTemplates;
        };
        let editing = false;
        const head = h('div', 'sm-tplh', h('b', '', texts.templates), h('span', '', texts.templatesHint));
        const edit = h('button', 'sm-tlink');
        edit.style.marginLeft = 'auto';
        head.append(edit);
        const templateList = h('div');
        const form = h('div', 'sm-tpln');
        const nameInput = h('input');
        nameInput.placeholder = texts.templateName;
        nameInput.setAttribute('aria-label', texts.templateName);
        nameInput.maxLength = 60;
        const textInput = h('input');
        textInput.placeholder = texts.templateText;
        textInput.setAttribute('aria-label', texts.templateText);
        textInput.maxLength = 500;
        const save = h('button', 'sm-btn sm-b', texts.saveTemplate);
        form.append(nameInput, textInput, save);
        const variables = h('div', 'sm-tplv', `${texts.variables}: `, h('code', '', texts.variableList));
        templatesBox.append(head, templateList, form, variables);
        const renderTemplates = () => {
            const templates = readTemplates();
            const model = context.model();
            simSetText(edit, editing ? texts.doneEditing : texts.editTemplates);
            edit.hidden = !storable;
            form.hidden = !editing;
            variables.hidden = !editing;
            templateList.replaceChildren(...templates.map(template => {
                const use = h('button', '', h('b', '', template.name), h('code', '', template.text), h('small', '', `→ ${fillSimTemplate(template.text, model)}`));
                use.addEventListener('click', () => {
                    insert(fillSimTemplate(template.text, readSimModel()));
                    toggleTemplates(false);
                });
                const item = h('div', 'sm-tpli', use);
                if (editing) {
                    const remove = h('button', 'sm-x', icon('x'));
                    remove.title = texts.deleteTemplate(template.name);
                    remove.setAttribute('aria-label', texts.deleteTemplate(template.name));
                    remove.addEventListener('click', () => {
                        setSetting(simTemplatesKey, readTemplates().filter(other => other.name !== template.name));
                        renderTemplates();
                        edit.focus();
                    });
                    item.append(remove);
                }
                return item;
            }));
            if (!templates.length) templateList.append(h('p', 'sm-empty', texts.noTemplates));
        };
        const toggleTemplates = open => {
            templatesBox.hidden = !open;
            templatesButton.setAttribute('aria-expanded', String(open));
            templatesButton.classList.toggle('sm-on2', open);
            templatesButton.lastElementChild.replaceChildren(icon(open ? 'caret-down' : 'caret-up'));
            if (open) renderTemplates();
        };
        templatesButton.addEventListener('click', () => toggleTemplates(templatesBox.hidden));
        toggleTemplates(false);
        edit.addEventListener('click', () => {
            editing = !editing;
            renderTemplates();
        });
        save.addEventListener('click', () => {
            const name = nameInput.value.trim().slice(0, 60);
            const text = textInput.value.trim().slice(0, 500);
            const templates = readTemplates().filter(template => template.name !== name);
            if (!name || !text || templates.length >= 20) return;
            setSetting(simTemplatesKey, [...templates, { name, text }]);
            nameInput.value = '';
            textInput.value = '';
            renderTemplates();
        });
        compose.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !templatesBox.hidden) {
                toggleTemplates(false);
                templatesButton.focus();
            }
        });
        // Another tab may change the templates. A listener cannot be removed, so it stops once the window is gone.
        if (storable) addValueChangeListener(settingKey(simTemplatesKey), () => { if (templatesBox.isConnected && !templatesBox.hidden) renderTemplates(); });

        const self = (simText(document.querySelector('#navbar-main-collapse .dropdown-toggle, #navbar_profile_link')) || '').trim();
        return {
            nodes: [pane],
            counts(model) {
                return [{ text: model.replies.length ? String(model.replies.length) : '' }];
            },
            update(model) {
                const allowed = Boolean(model.controls.replyField);
                compose.hidden = !allowed;
                simSetText(empty, allowed ? texts.noReplies : texts.notSharedLog);
                empty.hidden = model.replies.length > 0;
                simSync(messages, model.replies, reply => reply.key, () => {
                    const author = h('a', 'sm-ulink');
                    author.title = texts.profile;
                    const reply = h('button', 'sm-btn sm-rep', icon('at'), texts.reply);
                    const time = h('span');
                    return h('div', 'sm-msg', h('div', 'sm-h', h('span', '', author), h('span', 'sm-mr2', reply, time)), h('div'));
                }, (node, reply) => {
                    const author = node.querySelector('.sm-ulink');
                    const replyButton = node.querySelector('.sm-rep');
                    const [time] = node.querySelector('.sm-mr2').children.length ? [node.querySelector('.sm-mr2').lastElementChild] : [];
                    simSetText(author, reply.author || texts.you);
                    if (reply.authorLink) author.href = reply.authorLink;
                    else author.removeAttribute('href');
                    replyButton.dataset.name = reply.author;
                    replyButton.hidden = !reply.author || !allowed;
                    replyButton.title = texts.replyTo(reply.author);
                    replyButton.setAttribute('aria-label', texts.replyTo(reply.author));
                    simSetText(time, reply.time);
                    simSetText(node.lastElementChild, reply.text);
                    node.className = `sm-msg${reply.author && reply.author === self ? ' sm-me' : ''}`;
                });
                const checkbox = model.controls.replyAlliance;
                const ally = Boolean(checkbox && /** @type {HTMLInputElement} */ (checkbox).checked);
                allianceToggle.hidden = !checkbox;
                allianceToggle.setAttribute('aria-checked', String(ally));
                area.classList.toggle('sm-ally', ally);
                send.className = `sm-btn ${ally ? 'sm-g' : 'sm-b'}`;
                sendAura.style.color = ally ? 'var(--sm-success)' : 'var(--sm-primary)';
                simSetText(send.lastElementChild, ally ? texts.sendAlliance : texts.send);
                send.disabled = !model.controls.replySubmit;
                const native = field();
                if (native && document.activeElement !== area && native.value !== area.value.replace(/\s*\n\s*/gu, ' ')) area.value = native.value;
            },
        };
    }
}

// Dieses Ende wird mit dem Layout zu einer einzigen Browser-Moduldatei gebaut.
(() => {
    const target = document.getElementById('lss-redesign-pages-runtime');
    if (!target?.dataset.lsswConfig) return;
    const config = JSON.parse(target.dataset.lsswConfig);

    function call(...args) {
        delete target.dataset.lsswReply;
        target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
        const reply = target.dataset.lsswReply;
        delete target.dataset.lsswReply;
        return reply ? JSON.parse(reply) : undefined;
    }

    function addStyle(css) {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.append(style);
        return style;
    }

    const styleProbe = addStyle('.lssw-pages-style-probe {}');
    const stylesAllowed = Boolean(styleProbe.sheet);
    styleProbe.remove();
    if (!stylesAllowed || call('activate') !== true) return;

    const listeners = new Map();
    const menu = new Map();
    target.addEventListener('lssw-pages-change', event => {
        for (const listener of listeners.get(/** @type {CustomEvent} */ (event).detail) ?? []) listener();
    });
    target.addEventListener('lssw-pages-menu', event => menu.get(/** @type {CustomEvent} */ (event).detail)?.());

    let updateRequestId = 0;
    lssRedesignStart(config.installerVersion, {
        packageVersion: config.packageVersion,
        url: config.updateUrl,
        onLayoutRelease(listener) {
            target.addEventListener('lssw-pages-layout-release', event => listener(/** @type {CustomEvent} */ (event).detail));
            call('watch-layout-release');
        },
        request(details) {
            const id = ++updateRequestId;
            function listener(event) {
                const result = JSON.parse(event.detail);
                if (result.id !== id) return;
                abort();
                if (result.response) details.onload(result.response);
                else details.onerror();
            }
            function abort() {
                target.removeEventListener('lssw-pages-update', listener);
            }
            target.addEventListener('lssw-pages-update', listener);
            if (call('check-update', id, details.checkLayout === true) !== true) {
                abort();
                details.onerror();
            }
            return { abort };
        },
    }, {
        addStyle,
        featureSettings: config.featureSettings === true,
        languageSetting: config.languageSetting === true,
        firstResponderSettings: config.firstResponderSettings === true,
        optionSettings: config.optionSettings === true,
        missionLayoutSetting: config.missionLayoutSetting === true,
        getValue: (key, fallback) => call('get', key) ?? fallback,
        setValue: (key, value) => call('set', key, value),
        addValueChangeListener(key, listener) {
            if (!listeners.has(key)) listeners.set(key, []);
            listeners.get(key).push(listener);
            call('watch', key);
        },
        // The installer names the command and updates its label on a language change.
        registerMenuCommand(label, listener, mode) {
            const known = menu.has(mode);
            menu.set(mode, listener);
            if (!known) call('menu', mode);
        },
        getMap: () => window.map,
    });
})();
