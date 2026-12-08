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

