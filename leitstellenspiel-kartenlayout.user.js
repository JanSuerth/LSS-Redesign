// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @name:en      MissionChief – Map layout
// @name:nl      Meldkamerspel – Kaartindeling
// @namespace    lss-kartenlayout
// @version      1.7.0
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
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/c71a38037b0f05beb0e947bd5904a2a51827ac8c/src/kartenlayout.js#sha256=da2482e936b5a056fb364ac5f3fbadbed9c3b3285de8d18ed3775fa1e35a8d40
// ==/UserScript==

(async () => {
    'use strict';

    const missionPage = /^\/missions\/\d+\/?$/.test(location.pathname);
    if (missionPage) {
        if (!document.getElementById('missionH1')) return;
        try {
            if (window.top.location.origin !== location.origin) return;
        } catch {
            return;
        }
    } else if (window.top !== window.self || location.pathname !== '/' ||
        new URLSearchParams(location.search).has('mapview') || !document.getElementById('map')) {
        return;
    }

    const releaseRoot = 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign';
    const fallbackVersion = '1.7.0';
    const cacheKey = 'lssRedesignReleaseV1';
    const checkKey = 'lssRedesignLastUpdateCheckV1';
    const checkInterval = 15 * 60 * 1000;
    const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;

    function validRelease(release) {
        return release?.schema === 1 &&
            typeof release.version === 'string' && versionPattern.test(release.version) &&
            typeof release.commit === 'string' && /^[a-f0-9]{40}$/.test(release.commit) &&
            typeof release.sha256 === 'string' && /^[a-f0-9]{64}$/.test(release.sha256);
    }

    function isNewer(candidate, current) {
        const parts = candidate.split('.').map(Number);
        const installed = current.split('.').map(Number);
        const index = parts.findIndex((part, i) => part !== installed[i]);
        return index >= 0 && parts[index] > installed[index];
    }

    function readText(url) {
        return new Promise((resolve, reject) => {
            const failed = () => {
                clearTimeout(timer);
                reject(new Error('GitHub request failed'));
            };
            const timer = setTimeout(() => {
                failed();
                request?.abort();
            }, 3500);
            let request;
            try {
                request = GM_xmlhttpRequest({
                    method: 'GET',
                    url,
                    anonymous: true,
                    redirect: 'error',
                    onload(response) {
                        if (response.status !== 200 || response.finalUrl !== url ||
                            typeof response.responseText !== 'string') {
                            failed();
                            return;
                        }
                        clearTimeout(timer);
                        resolve(response.responseText);
                    },
                    onerror: failed,
                    onabort: failed,
                    ontimeout: failed,
                });
            } catch {
                failed();
            }
        });
    }

    async function prepare(release) {
        if (!validRelease(release) || typeof release.source !== 'string' ||
            !isNewer(release.version, fallbackVersion)) return null;

        const bytes = new TextEncoder().encode(release.source);
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
        if (hash !== release.sha256) return null;

        // Der geprüfte Code erhält nur die gleichen APIs wie die feste @require-Version.
        const bindings = { GM_addStyle, GM_getValue, GM_setValue, GM_addValueChangeListener,
            GM_registerMenuCommand, unsafeWindow };
        const factory = new Function(...Object.keys(bindings),
            `"use strict";\n${release.source}\nreturn lssRedesignStart;`);
        const start = factory(...Object.values(bindings));
        return typeof start === 'function' ? { version: release.version, start } : null;
    }

    async function readCached() {
        try {
            return await prepare(GM_getValue(cacheKey, null));
        } catch {
            return null;
        }
    }

    let active = await readCached();
    const now = Date.now();
    const lastCheck = GM_getValue(checkKey, 0);
    if (!Number.isFinite(lastCheck) || now < lastCheck || now - lastCheck >= checkInterval) {
        GM_setValue(checkKey, now);
        try {
            const release = JSON.parse(await readText(`${releaseRoot}/main/release.json`));
            if (validRelease(release) && isNewer(release.version, active?.version ?? fallbackVersion)) {
                const source = await readText(`${releaseRoot}/${release.commit}/src/kartenlayout.js`);
                const candidate = await prepare({ ...release, source });
                if (candidate) {
                    // Eine parallel geladene neuere Version hat Vorrang.
                    const stored = await readCached();
                    if (stored && isNewer(stored.version, candidate.version)) {
                        active = stored;
                    } else {
                        GM_setValue(cacheKey, { ...release, source });
                        active = candidate;
                    }
                }
            }
        } catch {
            // Bei Netz- oder Prüfungsfehlern bleibt der zuletzt gültige Stand nutzbar.
        }
    }
    (active?.start ?? lssRedesignStart)();
})();
