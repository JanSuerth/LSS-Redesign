    'use strict';

    const releaseVersion = '1.15.0';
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

