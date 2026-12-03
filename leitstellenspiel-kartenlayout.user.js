// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @name:en      MissionChief – Map layout
// @name:nl      Meldkamerspel – Kaartindeling
// @namespace    lss-kartenlayout
// @version      1.8.0
// @description  LSS-Redesign für Leitstellenspiel. Karte und wechselbare Seitenleiste mit Einsätzen, Gebäuden, Chat und Funk.
// @description:en LSS-Redesign. A map and tabbed sidebar for missions, buildings, chat and radio.
// @description:nl LSS-Redesign. Kaart met tabbladen voor inzetten, gebouwen, chat en radio.
// @match        https://www.leitstellenspiel.de/*
// @match        https://www.missionchief.com/*
// @match        https://www.missionchief.co.uk/*
// @match        https://www.missionchief-australia.com/*
// @match        https://www.meldkamerspel.com/*
// @run-at       document-idle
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
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/c71844faedc40527ea1cd552a5a182d38d59a67b/src/kartenlayout.js#sha256=8db7d48a387d8ab7e153f939b9cbdb67654fd5c814826608aabf6e475e11d354
// ==/UserScript==

(() => {
    'use strict';

    const missionPage = /^\/missions\/\d+\/?$/.test(location.pathname);
    if (missionPage) {
        if (!document.getElementById('missionH1')) return;
        try {
            if (window.top.location.origin !== location.origin) return;
        } catch {
            return;
        }
    } else if (window !== window.top || location.pathname !== '/' ||
        new URLSearchParams(location.search).has('mapview') || !document.querySelector('#map_outer #map')) {
        return;
    }

    const installerVersion = '1.8.0';
    const packageVersion = '1.8.0';
    const fallbackVersion = '1.8.0';
    const pages = 'https://jansuerth.github.io/LSS-Redesign';
    const publicKey = {"kty":"EC","crv":"P-256","x":"pTcfeP4HhRDqW0vxzfZ9_zpQPD7ooFKlmIGzcQ9lQ7E","y":"9arF5vwOzEj8FaCRz4uIU_sphXgCTbykSZqqOjSH0Sw"};
    const updateUrl = 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js';
    const releaseKey = 'lssw-pages-release-v1';
    const checkedKey = 'lssw-pages-checked-v1';
    const failedKey = `lssw-pages-load-failure-v1:${location.origin}`;
    const interval = 15 * 60 * 1000;
    const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;

    function compare(a, b) {
        const right = b.split('.').map(Number);
        for (const [i, part] of a.split('.').map(Number).entries()) {
            if (part !== right[i]) return part - right[i];
        }
        return 0;
    }

    async function verify(release) {
        if (release?.schema !== 1 || typeof release.version !== 'string' ||
            !versionPattern.test(release.version) || compare(release.version, fallbackVersion) < 0 ||
            typeof release.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(release.sha256) ||
            typeof release.signature !== 'string' || !/^[A-Za-z0-9+/]{86}==$/.test(release.signature)) return null;
        try {
            const key = await crypto.subtle.importKey('jwk', publicKey,
                { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
            const data = new TextEncoder().encode(JSON.stringify([1, release.version, release.sha256]));
            const signature = Uint8Array.from(atob(release.signature), char => char.charCodeAt(0));
            const verified = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, data);
            return verified ? release : null;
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

    function checkForRelease() {
        if (document.hidden) return;
        const now = Date.now();
        const checked = GM_getValue(checkedKey, 0);
        if (Number.isFinite(checked) && checked <= now && now - checked < interval) return;
        GM_setValue(checkedKey, now);
        requestText(`${pages}/layout-release.json`, 2048, async response => {
            if (!response) return;
            let release;
            try {
                release = await verify(JSON.parse(response.responseText));
            } catch {
                return;
            }
            if (!release) return;
            const saved = await verify(GM_getValue(releaseKey, null));
            if (!saved || compare(release.version, saved.version) > 0) GM_setValue(releaseKey, release);
        });
    }

    function startFallback() {
        document.documentElement.dataset.lsswRuntime = 'bundled';
        lssRedesignStart(installerVersion, {
            packageVersion, url: updateUrl,
            request: details => requestText(updateUrl, 65536, response => {
                if (response) details.onload(response);
                else details.onerror();
            }),
        });
    }

    function startModule(release) {
        const script = document.createElement('script');
        script.id = 'lss-redesign-pages-runtime';
        script.type = 'module';
        script.crossOrigin = 'anonymous';
        script.referrerPolicy = 'no-referrer';
        const digest = String.fromCharCode(...release.sha256.match(/.{2}/g).map(byte => Number.parseInt(byte, 16)));
        script.integrity = 'sha256-' + btoa(digest);
        script.dataset.lsswConfig = JSON.stringify({ installerVersion, packageVersion, updateUrl });
        script.src = `${pages}/layouts/${release.version}-${release.sha256}.js`;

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
        writable.set('lssw-update-notice-v1', validVersion);
        writable.set('lssw-update-check-v1', value => value !== null && typeof value === 'object' &&
            Number.isFinite(value.checkedAt) && value.checkedAt >= 0 && value.checkedAt <= Date.now() + 60000 &&
            (value.version === undefined || validVersion(value.version)) &&
            Object.keys(value).every(key => key === 'checkedAt' || key === 'version'));
        for (const [key, validate] of writable) readable.set(key, validate);
        const watchable = [scoped('ansichtsmodus'), scoped('einsatzfensterOptik')];
        const watches = new Set();
        const menu = new Set();
        const labels = {
            de: ['Ansicht', 'Kartenlayout', 'Nur Optik', 'Originalansicht'],
            en: ['View', 'Map layout', 'Restyle only', 'Original view'],
            nl: ['Weergave', 'Kaartindeling', 'Alleen stijl', 'Oorspronkelijke weergave'],
        };
        const lang = (navigator.languages.length ? navigator.languages : [navigator.language])
            .map(tag => tag.split('-')[0].toLowerCase()).find(code => Object.hasOwn(labels, code)) ?? 'en';
        let active = false;
        let finished = false;
        let lastRequest = 0;
        const timer = setTimeout(fallback, 650);
        const reply = value => { script.dataset.lsswReply = JSON.stringify(value); };
        const signal = (name, detail) => script.dispatchEvent(new CustomEvent(`lssw-pages-${name}`, { detail }));

        function fallback() {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            script.removeEventListener('lssw-pages-request', serve);
            script.remove();
            GM_setValue(failedKey, { version: release.version, at: Date.now() });
            startFallback();
        }

        // Die Spielseite kann diese Ereignisse auslösen. Der Installer erlaubt nur die hier geprüften Operationen.
        function serve(event) {
            if (typeof event.detail !== 'string' || event.detail.length > 512) return;
            let input;
            try { input = JSON.parse(event.detail); } catch { return; }
            if (!Array.isArray(input)) return;
            const [action, key, value] = input;
            if (action === 'activate' && !finished && script.isConnected) {
                finished = true;
                active = true;
                clearTimeout(timer);
                delete script.dataset.lsswConfig;
                document.documentElement.dataset.lsswRuntime = 'pages';
                reply(true);
                return;
            }
            if (!active) return;
            if (action === 'get' && readable.has(key)) {
                const saved = GM_getValue(key, null);
                reply(readable.get(key)(saved) ? saved : null);
            } else if (action === 'set' && writable.get(key)?.(value)) {
                GM_setValue(key, value);
            } else if (action === 'watch' && watchable.includes(key) && !watches.has(key)) {
                watches.add(key);
                GM_addValueChangeListener(key, () => signal('change', key));
            } else if (action === 'menu' && !missionPage && modes.includes(key) && !menu.has(key)) {
                menu.add(key);
                GM_registerMenuCommand(`${labels[lang][0]} · ${labels[lang][modes.indexOf(key) + 1]}`, () => signal('menu', key));
            } else if (action === 'check-update' && !missionPage && Number.isSafeInteger(key) && key > 0 && Date.now() - lastRequest > 1000) {
                lastRequest = Date.now();
                reply(true);
                requestText(updateUrl, 65536, response => signal('update', JSON.stringify({ id: key, response })));
            }
        }

        script.addEventListener('lssw-pages-request', serve);
        script.addEventListener('error', fallback, { once: true });
        script.addEventListener('load', () => { if (!active) fallback(); }, { once: true });
        document.head.append(script);
    }

    verify(GM_getValue(releaseKey, null)).then(release => {
        const failure = GM_getValue(failedKey, null);
        const elapsed = Date.now() - failure?.at;
        const retryLater = failure?.version === release?.version && elapsed >= 0 && elapsed < 5 * 60 * 1000;
        if (release && !retryLater) startModule(release);
        else startFallback();
        checkForRelease();
    });
    document.addEventListener('visibilitychange', checkForRelease);
})();
