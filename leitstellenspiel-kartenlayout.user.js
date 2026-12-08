// ==UserScript==
// Tampermonkey uses the base name and namespace to match direct installer updates.
// @name         Leitstellenspiel – Kartenlayout
// @namespace    lss-kartenlayout
// @version      1.8.18
// Display name for the languages used by Tampermonkey, Chromium and Firefox.
// @name:ach     LSS-Redesign
// @name:af      LSS-Redesign
// @name:am      LSS-Redesign
// @name:an      LSS-Redesign
// @name:ar      LSS-Redesign
// @name:ast     LSS-Redesign
// @name:az      LSS-Redesign
// @name:be      LSS-Redesign
// @name:bg      LSS-Redesign
// @name:bn      LSS-Redesign
// @name:br      LSS-Redesign
// @name:bs      LSS-Redesign
// @name:ca      LSS-Redesign
// @name:cak     LSS-Redesign
// @name:cs      LSS-Redesign
// @name:cy      LSS-Redesign
// @name:da      LSS-Redesign
// @name:de      LSS-Redesign
// @name:dsb     LSS-Redesign
// @name:el      LSS-Redesign
// @name:en      LSS-Redesign
// @name:eo      LSS-Redesign
// @name:es      LSS-Redesign
// @name:et      LSS-Redesign
// @name:eu      LSS-Redesign
// @name:fa      LSS-Redesign
// @name:ff      LSS-Redesign
// @name:fi      LSS-Redesign
// @name:fil     LSS-Redesign
// @name:fr      LSS-Redesign
// @name:fur     LSS-Redesign
// @name:fy      LSS-Redesign
// @name:ga      LSS-Redesign
// @name:gd      LSS-Redesign
// @name:gl      LSS-Redesign
// @name:gn      LSS-Redesign
// @name:gu      LSS-Redesign
// @name:he      LSS-Redesign
// @name:hi      LSS-Redesign
// @name:hr      LSS-Redesign
// @name:hsb     LSS-Redesign
// @name:hu      LSS-Redesign
// @name:hy      LSS-Redesign
// @name:ia      LSS-Redesign
// @name:id      LSS-Redesign
// @name:in      LSS-Redesign
// @name:is      LSS-Redesign
// @name:it      LSS-Redesign
// @name:iw      LSS-Redesign
// @name:ja      LSS-Redesign
// @name:ka      LSS-Redesign
// @name:kab     LSS-Redesign
// @name:kk      LSS-Redesign
// @name:km      LSS-Redesign
// @name:kn      LSS-Redesign
// @name:ko      LSS-Redesign
// @name:lij     LSS-Redesign
// @name:lt      LSS-Redesign
// @name:lv      LSS-Redesign
// @name:mk      LSS-Redesign
// @name:ml      LSS-Redesign
// @name:mr      LSS-Redesign
// @name:ms      LSS-Redesign
// @name:my      LSS-Redesign
// @name:nb      LSS-Redesign
// @name:ne      LSS-Redesign
// @name:nl      LSS-Redesign
// @name:nn      LSS-Redesign
// @name:no      LSS-Redesign
// @name:oc      LSS-Redesign
// @name:pa      LSS-Redesign
// @name:pl      LSS-Redesign
// @name:pt      LSS-Redesign
// @name:rm      LSS-Redesign
// @name:ro      LSS-Redesign
// @name:ru      LSS-Redesign
// @name:sat     LSS-Redesign
// @name:sc      LSS-Redesign
// @name:sco     LSS-Redesign
// @name:sh      LSS-Redesign
// @name:si      LSS-Redesign
// @name:sk      LSS-Redesign
// @name:skr     LSS-Redesign
// @name:sl      LSS-Redesign
// @name:son     LSS-Redesign
// @name:sq      LSS-Redesign
// @name:sr      LSS-Redesign
// @name:sv      LSS-Redesign
// @name:sw      LSS-Redesign
// @name:szl     LSS-Redesign
// @name:ta      LSS-Redesign
// @name:te      LSS-Redesign
// @name:tg      LSS-Redesign
// @name:th      LSS-Redesign
// @name:tl      LSS-Redesign
// @name:tr      LSS-Redesign
// @name:trs     LSS-Redesign
// @name:uk      LSS-Redesign
// @name:ur      LSS-Redesign
// @name:uz      LSS-Redesign
// @name:vi      LSS-Redesign
// @name:xh      LSS-Redesign
// @name:zh      LSS-Redesign
// @description  LSS-Redesign für Leitstellenspiel. Karte und wechselbare Seitenleiste mit Einsätzen, Gebäuden, Chat und Funk.
// @description:en LSS-Redesign. A map and tabbed sidebar for missions, buildings, chat and radio.
// @description:nl LSS-Redesign. Kaart met tabbladen voor inzetten, gebouwen, chat en radio.
// @icon         https://jansuerth.github.io/LSS-Redesign/icon.png
// @match        https://www.operacni-stredisko.cz/*
// @match        https://policie.operacni-stredisko.cz/*
// @match        https://www.alarmcentral-spil.dk/*
// @match        https://politi.alarmcentral-spil.dk/*
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @match        https://www.missionchief-australia.com/*
// @match        https://police.missionchief-australia.com/*
// @match        https://www.missionchief.co.uk/*
// @match        https://police.missionchief.co.uk/*
// @match        https://www.missionchief.com/*
// @match        https://police.missionchief.com/*
// @match        https://www.centro-de-mando.es/*
// @match        https://www.centro-de-mando-americas.com/*
// @match        https://www.hatakeskuspeli.com/*
// @match        https://poliisi.hatakeskuspeli.com/*
// @match        https://www.operateur112.fr/*
// @match        https://police.operateur112.fr/*
// @match        https://www.operatore112.it/*
// @match        https://polizia.operatore112.it/*
// @match        https://www.missionchief-japan.com/*
// @match        https://www.missionchief-korea.com/*
// @match        https://www.nodsentralspillet.com/*
// @match        https://politiet.nodsentralspillet.com/*
// @match        https://www.meldkamerspel.com/*
// @match        https://politie.meldkamerspel.com/*
// @match        https://www.operatorratunkowy.pl/*
// @match        https://policja.operatorratunkowy.pl/*
// @match        https://www.operador193.com/*
// @match        https://www.jogo-operador112.com/*
// @match        https://policia.jogo-operador112.com/*
// @match        https://www.jocdispecerat112.com/*
// @match        https://www.dispetcher-112.com/*
// @match        https://www.dispecerske-centrum.com/*
// @match        https://www.larmcentralen-spelet.se/*
// @match        https://polis.larmcentralen-spelet.se/*
// @match        https://www.112-merkez.com/*
// @match        https://www.dyspetcher101-game.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// @connect      jansuerth.github.io
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/8ff1002bc1ee1b102c57cabdae4a7eef5e9c9efa/src/kartenlayout.js#sha256=a121826b729389c5e2d13d4fef4bbcfeb4f452cf18c3c557c1dc04463cabfeff
// ==/UserScript==

(() => {
    'use strict';

    const missionPage = /^\/missions\/\d+\/?$/.test(location.pathname);
    // Building, vehicle, task and dispatch rule windows: the layout restyles their controls. They open as same-origin frames.
    const windowPage = /^\/(?:(?:buildings|vehicles)\/\d+|tasks\/index|aaos|settings\/index|verband(?:\/(?:news|mitglieder|kasse|gebauede|bereitstellungsraume))?|alliance_threads|alliance_messages|schoolings)\/?$/.test(location.pathname);
    const homePage = !missionPage && !windowPage;
    if (!homePage) {
        try {
            if (window.top.location.origin !== location.origin) return;
        } catch {
            return;
        }
    } else if (window !== window.top || location.pathname !== '/' ||
        new URLSearchParams(location.search).has('mapview')) {
        return;
    }

    const installerVersion = '1.9.0';
    const packageVersion = '1.8.18';
    const fallbackVersion = '1.12.0';
    const pages = 'https://jansuerth.github.io/LSS-Redesign';
    const publicKey = {"kty":"EC","crv":"P-256","x":"pTcfeP4HhRDqW0vxzfZ9_zpQPD7ooFKlmIGzcQ9lQ7E","y":"9arF5vwOzEj8FaCRz4uIU_sphXgCTbykSZqqOjSH0Sw"};
    const updateUrl = 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js';
    const releaseKey = 'lssw-pages-release-v1';
    const checkedKey = 'lssw-pages-checked-v1';
    // Installers up to 1.8.11 offered a per-origin layout version choice. Automatic is now the only mode.
    const retiredKeys = [`lssw-pages-load-failure-v1:${location.origin}`, `${location.origin}:lssw-layout-selection-v1`,
        'lssw-layout-catalog-v1'];
    // The oldest signed release a check may record. Loading still requires the bundled version or newer.
    const oldestSignedVersion = '1.8.4';
    const updateNoticeKey = 'lssw-update-notice-v1';
    const languageKey = `${location.origin}:oberflaechenSprache`;
    const languages = ['de', 'en', 'nl'];
    // Older signed layouts use this key without an origin. Share the package check, but scope dismissal.
    const layoutStorageKey = key => key === updateNoticeKey ? `${location.origin}:${key}` : key;
    const interval = 5 * 60 * 1000;
    const revealDelay = 650;
    const moduleTimeout = 4500;
    const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
    const domReady = document.readyState === 'loading'
        ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
        : Promise.resolve();
    const viewSetting = (key, fallback) => GM_getValue(`${location.origin}:${key}`, GM_getValue(key, fallback));
    // Hide the initial unstyled frame briefly while keeping slow or failed starts visible after the deadline.
    // The layout replaces the mission window when the Redesign area restyles it or the Layout area shows the SimModus
    // window; without a stored area the view mode decides.
    const areaSetting = area => {
        const saved = viewSetting(`area.${area}`, null);
        return typeof saved === 'boolean' ? saved : viewSetting('ansichtsmodus', 'layout') !== 'off';
    };
    const startupStyle = missionPage && ((areaSetting('redesign') && viewSetting('einsatzfensterOptik', true) !== false) ||
        (areaSetting('layout') && viewSetting('einsatzfensterModus', 'standard') === 'sim'))
        ? GM_addStyle('body:has(#missionH1):not(.lssw-mission, .lssw-sim) { visibility: hidden !important; }')
        : null;
    const startupTimer = startupStyle && setTimeout(revealMission, revealDelay);

    function uiLanguage() {
        const saved = GM_getValue(layoutStorageKey(languageKey), 'auto');
        if (languages.includes(saved)) return saved;
        const languageCode = tag => tag.toLowerCase().split(/[-_]/)[0];
        const game = languageCode(document.documentElement.lang);
        if (languages.includes(game)) return game;
        const browser = navigator.languages.length ? navigator.languages : [navigator.language];
        return browser.map(languageCode).find(code => languages.includes(code)) ?? 'en';
    }

    function revealMission() {
        clearTimeout(startupTimer);
        startupStyle?.remove();
    }

    function compare(a, b) {
        const right = b.split('.').map(Number);
        for (const [i, part] of a.split('.').map(Number).entries()) {
            if (part !== right[i]) return part - right[i];
        }
        return 0;
    }

    async function verify(release, minimum = fallbackVersion) {
        if (release?.schema !== 1 || typeof release.version !== 'string' ||
            !versionPattern.test(release.version) || compare(release.version, minimum) < 0 ||
            typeof release.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(release.sha256) ||
            typeof release.signature !== 'string' || !/^[A-Za-z0-9+/]{86}==$/.test(release.signature)) return null;
        try {
            const key = await crypto.subtle.importKey('jwk', publicKey,
                { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
            const data = new TextEncoder().encode(JSON.stringify([1, release.version, release.sha256]));
            const signature = Uint8Array.from(atob(release.signature), char => char.charCodeAt(0));
            const verified = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, data);
            return verified ? { schema: 1, version: release.version, sha256: release.sha256, signature: release.signature } : null;
        } catch {
            return null;
        }
    }

    function requestText(url, maxLength, done) {
        let pending;
        let settled = false;
        const timer = setTimeout(abort, 6000);
        function finish(response) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            done(response);
        }
        function abort() {
            finish(null);
            pending?.abort();
        }
        try {
            pending = GM_xmlhttpRequest({
                url, method: 'GET', anonymous: true, redirect: 'error',
                onload(response) {
                    const accepted = response.status === 200 && response.finalUrl === url &&
                        typeof response.responseText === 'string' && response.responseText.length <= maxLength;
                    finish(accepted ? { status: 200, finalUrl: url, responseText: response.responseText } : null);
                },
                onerror: () => finish(null), onabort: () => finish(null), ontimeout: () => finish(null),
            });
        } catch {
            finish(null);
        }
        return { abort };
    }

    let checkingRelease;
    let checkingReleaseManually = false;
    let announcedVersion;
    const releaseListeners = new Set();
    function checkForRelease(manual = false) {
        if (checkingRelease) {
            return manual && !checkingReleaseManually
                ? checkingRelease.then(() => checkForRelease(true))
                : checkingRelease;
        }
        if (!manual && document.hidden) return Promise.resolve(null);
        const now = Date.now();
        const checked = GM_getValue(checkedKey, 0);
        if (!manual && Number.isFinite(checked) && checked <= now && now - checked < interval) {
            return Promise.resolve(null);
        }
        GM_setValue(checkedKey, now);
        const cacheKey = manual ? now : Math.floor(now / interval);
        const url = `${pages}/layout-release.json?check=${cacheKey}`;
        checkingReleaseManually = manual;
        checkingRelease = new Promise(resolve => requestText(url, 2048, resolve)).then(async response => {
            if (!response) return null;
            let release;
            try {
                release = await verify(JSON.parse(response.responseText), oldestSignedVersion);
            } catch {
                return null;
            }
            if (!release) return null;
            const saved = await verify(GM_getValue(releaseKey, null));
            if (!saved || compare(release.version, saved.version) > 0) {
                GM_setValue(releaseKey, release);
                if (!manual) {
                    announcedVersion = release.version;
                    for (const listener of releaseListeners) listener(announcedVersion);
                }
            }
            return saved && compare(saved.version, release.version) > 0 ? saved : release;
        }).finally(() => { checkingRelease = null; });
        return checkingRelease;
    }

    function onLayoutRelease(listener) {
        releaseListeners.add(listener);
        if (announcedVersion) listener(announcedVersion);
    }

    function checkUpdates(manual, done) {
        const layout = manual ? checkForRelease(true) : Promise.resolve(null);
        return requestText(updateUrl, 65536, response => {
            layout.then(release => done({ ...response, layoutVersion: release?.version ?? null }));
        });
    }

    function startFallback() {
        document.documentElement.dataset.lsswRuntime = 'bundled';
        try {
            lssRedesignStart(installerVersion, {
                packageVersion, url: updateUrl,
                request: details => checkUpdates(details.checkLayout === true, details.onload),
                onLayoutRelease,
            }, {
                languageSetting: true,
                firstResponderSettings: true,
                optionSettings: true,
                missionLayoutSetting: true,
                getValue: (key, fallback) => GM_getValue(layoutStorageKey(key), fallback),
                setValue: (key, value) => GM_setValue(layoutStorageKey(key), value),
            });
        } finally {
            revealMission();
        }
    }

    function startModule(release, source) {
        const script = document.createElement('script');
        script.id = 'lss-redesign-pages-runtime';
        script.type = 'module';
        script.crossOrigin = 'anonymous';
        script.referrerPolicy = 'no-referrer';
        script.integrity = source.integrity;
        script.dataset.lsswConfig = JSON.stringify({
            installerVersion, packageVersion, updateUrl, featureSettings: true, languageSetting: true, firstResponderSettings: true,
            optionSettings: true,
            missionLayoutSetting: true,
        });
        script.src = source.url;

        const modes = ['layout', 'appearance', 'off'];
        const widths = ['narrow', 'standard', 'wide'];
        const scoped = key => `${location.origin}:${key}`;
        const validVersion = value => typeof value === 'string' && versionPattern.test(value);
        const rules = {
            ansichtsmodus: value => modes.includes(value),
            seitenleistenbreite: value => widths.includes(value),
            einsatzfensterOptik: value => typeof value === 'boolean',
            changelogVersion: validVersion,
        };
        const readable = new Map(Object.entries(rules));
        const writable = new Map(Object.entries(rules).map(([key, check]) => [scoped(key), check]));
        const featureKeys = ['einsatzEckdaten', 'einsatzFahrzeugbedarf', 'einsatzSpalten', 'einsatzkartenOptik', 'spielbuttonsOptik'];
        for (const key of featureKeys) writable.set(scoped(key), value => typeof value === 'boolean');
        const firstResponderTypesKey = scoped('firstResponderVehicleTypes');
        writable.set(firstResponderTypesKey, value => Array.isArray(value) && value.length <= 1024 &&
            value.every(id => Number.isSafeInteger(id) && id >= 0) && new Set(value).size === value.length);
        writable.set(scoped('firstResponderMode'), value => value === 'alarm' || value === 'alarmNext');
        writable.set(scoped('firstResponderHotkey'), value => typeof value === 'string' && /^[a-z0-9]?$/u.test(value));
        writable.set(languageKey, value => value === 'auto' || languages.includes(value));
        writable.set(scoped('einsatzfensterModus'), value => value === 'standard' || value === 'sim');
        const templateText = (text, max) => typeof text === 'string' && text.trim() === text && text.length > 0 && text.length <= max;
        writable.set(scoped('einsatzVorlagen'), value => Array.isArray(value) && value.length <= 20 &&
            value.every(item => item !== null && typeof item === 'object' && !Array.isArray(item) && Object.keys(item).length === 2 &&
                templateText(item.name, 60) && templateText(item.text, 500)) &&
            new Set(value.map(item => item.name)).size === value.length);
        writable.set(updateNoticeKey, validVersion);
        writable.set('lssw-update-check-v1', value => value !== null && typeof value === 'object' &&
            Number.isFinite(value.checkedAt) && value.checkedAt >= 0 && value.checkedAt <= Date.now() + 60000 &&
            (value.version === undefined || validVersion(value.version)) &&
            Object.keys(value).every(key => key === 'checkedAt' || key === 'version'));
        for (const [key, validate] of writable) readable.set(key, validate);
        const watchable = [...['ansichtsmodus', 'seitenleistenbreite', 'einsatzfensterOptik', 'einsatzfensterModus', 'einsatzVorlagen', ...featureKeys]
            .map(scoped), languageKey];
        // Settings areas and their options (area.redesign, option.mapLayout, …) share one rule, so a new switch or
        // choice needs no installer release: a scoped name and a boolean or a short lowercase word.
        const optionKey = key => typeof key === 'string' && key.startsWith(`${location.origin}:`) &&
            /^(?:area|option)\.[a-z][A-Za-z0-9]{0,39}$/u.test(key.slice(location.origin.length + 1));
        const optionValue = value => typeof value === 'boolean' || (typeof value === 'string' && /^[a-z][a-z0-9-]{0,31}$/u.test(value));
        // The game page can send these requests too, so the names stored under the shared rule are counted per
        // origin and capped, and so are the watched keys.
        const optionIndexKey = `${location.origin}:lssw-option-keys-v1`;
        const optionLimit = 64;
        function admitOption(key) {
            const saved = GM_getValue(optionIndexKey, []);
            const known = Array.isArray(saved) ? saved.filter(name => typeof name === 'string') : [];
            if (known.includes(key)) return true;
            if (known.length >= optionLimit) return false;
            GM_setValue(optionIndexKey, [...known, key]);
            return true;
        }
        const watches = new Set();
        // Mode command ids, so a language change updates the existing entries in place.
        const menu = new Map();
        let watchingRelease = false;
        const labels = {
            de: ['Ansicht', 'Kartenlayout', 'Nur Optik', 'Originalansicht'],
            en: ['View', 'Map layout', 'Restyle only', 'Original view'],
            nl: ['Weergave', 'Kaartindeling', 'Alleen stijl', 'Oorspronkelijke weergave'],
        };
        let active = false;
        let finished = false;
        let lastRequest = 0;
        let updatePending = false;
        const timer = setTimeout(fallback, moduleTimeout);
        const reply = value => { script.dataset.lsswReply = JSON.stringify(value); };
        const signal = (name, detail) => script.dispatchEvent(new CustomEvent(`lssw-pages-${name}`, { detail }));
        function registerMode(key) {
            const text = labels[uiLanguage()];
            const label = `${text[0]} · ${text[modes.indexOf(key) + 1]}`;
            const run = () => signal('menu', key);
            const id = menu.get(key);
            menu.set(key, id === undefined ? GM_registerMenuCommand(label, run) : GM_registerMenuCommand(label, run, { id }));
        }

        function fallback() {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            script.removeEventListener('lssw-pages-request', serve);
            script.remove();
            startFallback();
        }

        // Die Spielseite kann diese Ereignisse auslösen. Der Installer erlaubt nur die hier geprüften Operationen.
        function serve(event) {
            if (typeof event.detail !== 'string' || event.detail.length > 18000) return;
            let input;
            try { input = JSON.parse(event.detail); } catch { return; }
            if (!Array.isArray(input)) return;
            const [action, key, value] = input;
            // A fleet may have more type IDs than fit in a regular bridge request.
            if (event.detail.length > 512 && (action !== 'set' || key !== firstResponderTypesKey)) return;
            if (action === 'activate' && !finished && script.isConnected) {
                finished = true;
                active = true;
                clearTimeout(timer);
                delete script.dataset.lsswConfig;
                document.documentElement.dataset.lsswRuntime = 'pages';
                // The module applies the layout synchronously once the handshake returns.
                queueMicrotask(revealMission);
                reply(true);
                return;
            }
            if (!active) return;
            if (action === 'get' && (readable.has(key) || optionKey(key))) {
                const saved = GM_getValue(layoutStorageKey(key), null);
                reply((readable.get(key) ?? optionValue)(saved) ? saved : null);
            } else if (action === 'set' && !windowPage && (writable.has(key) ? writable.get(key)(value)
                : optionKey(key) && optionValue(value) && admitOption(key))) {
                GM_setValue(layoutStorageKey(key), value);
            } else if (action === 'watch' && (watchable.includes(key) || (optionKey(key) && watches.size < optionLimit * 2)) &&
                !watches.has(key)) {
                watches.add(key);
                GM_addValueChangeListener(key, () => signal('change', key));
            } else if (action === 'menu' && homePage && modes.includes(key) && !menu.has(key)) {
                if (menu.size === 0) {
                    GM_addValueChangeListener(layoutStorageKey(languageKey), () => {
                        for (const mode of menu.keys()) registerMode(mode);
                    });
                }
                registerMode(key);
            } else if (action === 'watch-layout-release' && homePage && !watchingRelease) {
                watchingRelease = true;
                onLayoutRelease(version => signal('layout-release', version));
            } else if (action === 'check-update' && homePage && Number.isSafeInteger(key) && key > 0 && !updatePending) {
                // Keep one request at most, but queue a manual follow-up inside the rate limit.
                updatePending = true;
                reply(true);
                setTimeout(() => {
                    lastRequest = Date.now();
                    checkUpdates(value === true, response => {
                        updatePending = false;
                        signal('update', JSON.stringify({ id: key, response }));
                    });
                }, Math.max(0, 1001 - (Date.now() - lastRequest)));
            }
        }

        script.addEventListener('lssw-pages-request', serve);
        script.addEventListener('error', fallback, { once: true });
        script.addEventListener('load', () => { if (!active) fallback(); }, { once: true });
        document.head.append(script);
    }

    (async () => {
        if (homePage) {
            await domReady;
            if (!document.querySelector('#map_outer #map')) return;
        }
        // A saved choice from an older installer returns to Automatic; nothing of it stays behind.
        if (homePage) for (const key of retiredKeys) if (GM_getValue(key, null) !== null) GM_setValue(key, null);
        const release = await verify(GM_getValue(releaseKey, null));
        let source;
        let preload;
        if (release) {
            const digest = String.fromCharCode(...release.sha256.match(/.{2}/g).map(byte => Number.parseInt(byte, 16)));
            source = { url: `${pages}/layouts/${release.version}-${release.sha256}.js`, integrity: 'sha256-' + btoa(digest) };
            if (missionPage && document.readyState === 'loading' && document.head) {
                const link = document.createElement('link');
                if ('integrity' in link && link.relList.supports('modulepreload')) {
                    link.rel = 'modulepreload';
                    link.crossOrigin = 'anonymous';
                    link.referrerPolicy = 'no-referrer';
                    link.integrity = source.integrity;
                    link.href = source.url;
                    document.head.append(link);
                    preload = link;
                }
            }
        }

        await domReady;
        if (missionPage && !document.getElementById('missionH1')) {
            preload?.remove();
            revealMission();
            return;
        }
        if (source) startModule(release, source);
        else startFallback();
        // Building, vehicle and task windows only restyle and leave release checks to the overview and missions.
        if (windowPage) return;
        preload?.remove();
        checkForRelease();
        document.addEventListener('visibilitychange', () => checkForRelease());
    })();
})();
