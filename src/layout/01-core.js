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
        optionSettings = platform == null,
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
    const settingKey = name => `${location.origin}:${name}`;
    const getSetting = (name, fallback) => getValue(settingKey(name), getValue(name, fallback));
    const setSetting = (name, value) => setValue(settingKey(name), value);

    // Settings areas (issue #132). The player turns each area on or off separately:
    //   redesign: colours, surfaces and effects of the game's own elements,
    //   layout:   changes that move, regroup or collapse elements,
    //   features: added functions, each started by a deliberate player action.
    // Every option belongs to one area and works only while that area is on. To add an option, add an entry to
    // `settingOptions`, its name under `strings.options` in every language, and ask `optionOn(id)` where it applies.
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
     * @property {string} [requires] another option this one builds on
     * @property {() => boolean} [fallback] the value while nothing is stored, `true` otherwise
     * @property {boolean} [available] false when this installer cannot run the option at all
     */
    /** @type {SettingOption[]} */
    const settingOptions = [
        { id: 'missionCards', area: 'redesign', key: missionCardsKey, stored: featureSettings },
        { id: 'gameButtons', area: 'redesign', key: gameButtonsKey, stored: featureSettings },
        { id: 'missionStyle', area: 'redesign', key: missionStyleKey, stored: true },
        { id: 'mapLayout', area: 'layout', key: mapLayoutKey, stored: optionSettings, fallback: () => legacyMode() === 'layout' },
        // Collapsible needs and patients in the mission list. Until chosen it follows the restyled cards it came with.
        { id: 'missionCardSections', area: 'layout', key: cardSectionsKey, stored: optionSettings,
            fallback: () => optionChecked('missionCards') },
        { id: 'missionFacts', area: 'layout', key: missionFactsKey, stored: featureSettings, requires: 'missionStyle' },
        { id: 'missionNeeds', area: 'layout', key: missionNeedsKey, stored: featureSettings, requires: 'missionStyle' },
        // Older installers have no First Responder switch; there it keeps to the restyled mission window as before.
        { id: 'firstResponder', area: 'features', key: firstResponderKey, stored: optionSettings, available: firstResponderSettings,
            requires: optionSettings ? undefined : 'missionStyle' },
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
    /** Whether an option takes effect: available, its area on, its switch on and what it builds on in effect. */
    const optionOn = id => {
        const option = optionById.get(id);
        return Boolean(option) && option.available !== false && areaOn(option.area) && optionChecked(id) &&
            (!option.requires || optionOn(option.requires));
    };
    /** The stored keys whose change can switch an option, for change listeners. */
    const optionWatchKeys = id => {
        const option = optionById.get(id);
        const keys = [modeKey];
        if (optionSettings) keys.push(areaKey(option.area));
        if (option.stored) keys.push(option.key);
        return option.requires ? [...new Set([...keys, ...optionWatchKeys(option.requires)])] : keys;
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

