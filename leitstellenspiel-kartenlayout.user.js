// ==UserScript==
// Tampermonkey uses the base name and namespace to match direct installer updates.
// @name         Leitstellenspiel – Kartenlayout
// @namespace    lss-kartenlayout
// @version      1.8.13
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
// @require      https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/2aaa937fd18065652a652b221cd352d3cb33ab3e/src/kartenlayout.js#sha256=13d3dfad6c51cfd45e5d4ad8cade1cf2a6057ae87323ca37b901f1c2971152a1
// ==/UserScript==

// Kept in the installer so immutable older layouts cannot remove recovery access.
function lssRedesignVersionPicker({ getState, loadCatalog, apply }) {
    const translations = {
        de: {
            title: 'Layout-Version', auto: 'Automatisch – neueste Version', apply: 'Übernehmen und neu laden',
            close: 'Schließen', refresh: 'Versionsliste aktualisieren', loading: 'Versionsliste wird geladen …',
            offline: 'Online-Liste nicht verfügbar. Geprüfte gespeicherte Versionen bleiben auswählbar.',
            failed: 'Die gewählte Version konnte nicht geladen werden. Die mitgelieferte Version läuft.',
            active: 'Aktiv', selected: 'Gespeicherte Auswahl', bundled: 'Mitgeliefert', pending: 'Wird beim nächsten Laden angewendet.',
            hint: 'Die Auswahl gilt für diese Spieladresse. Ältere Versionen bleiben fest ausgewählt; Installer-Updates laufen weiter.',
            error: 'Die Auswahl konnte nicht übernommen werden.', invalid: 'Ungültige Auswahl',
        },
        en: {
            title: 'Layout version', auto: 'Automatic – latest version', apply: 'Apply and reload',
            close: 'Close', refresh: 'Refresh version list', loading: 'Loading version list …',
            offline: 'Online list unavailable. Verified saved versions remain available.',
            failed: 'The selected version could not load. The bundled version is running.',
            active: 'Active', selected: 'Saved selection', bundled: 'Bundled', pending: 'Applies on the next page load.',
            hint: 'Selection applies to this game address. Older versions stay pinned; installer updates continue.',
            error: 'Could not apply the selection.', invalid: 'Invalid selection',
        },
        nl: {
            title: 'Lay-outversie', auto: 'Automatisch – nieuwste versie', apply: 'Toepassen en herladen',
            close: 'Sluiten', refresh: 'Versielijst vernieuwen', loading: 'Versielijst laden …',
            offline: 'Online lijst niet beschikbaar. Gecontroleerde opgeslagen versies blijven beschikbaar.',
            failed: 'De gekozen versie kon niet laden. De meegeleverde versie is actief.',
            active: 'Actief', selected: 'Opgeslagen keuze', bundled: 'Meegeleverd', pending: 'Wordt bij de volgende paginalading toegepast.',
            hint: 'De keuze geldt voor dit speladres. Oudere versies blijven vastgezet; installerupdates gaan door.',
            error: 'De keuze kon niet worden toegepast.', invalid: 'Ongeldige keuze',
        },
    };
    const language = (navigator.languages?.length ? navigator.languages : [navigator.language])
        .map(tag => tag.split('-')[0].toLowerCase()).find(code => Object.hasOwn(translations, code)) ?? 'en';
    const text = translations[language];
    GM_addStyle(`
        #lssw-version-picker { margin: 6px 4px; padding: 8px; border: 1px solid currentColor; border-radius: 6px; font: 12px/1.5 system-ui; }
        #lssw-version-picker label { display: block; font-weight: 600; }
        #lssw-version-picker select { display: block; width: 100%; max-width: 100%; margin: 5px 0; padding: 5px; background: var(--lssw-surface, #fff); color: var(--lssw-text, #18181b); }
        #lssw-version-picker p { margin: 6px 0; overflow-wrap: anywhere; }
        #lssw-version-picker button { display: block; width: 100%; margin-top: 5px; padding: 7px; cursor: pointer; }
        #lssw-version-picker :focus-visible { outline: 2px solid #2563a6; outline-offset: 2px; }
        #lssw-version-dialog { width: min(440px, calc(100vw - 28px)); max-height: 85vh; overflow: auto; border: 1px solid #777; border-radius: 8px; color: #18181b; background: #fff; }
        #lssw-version-dialog::backdrop { background: #0006; }
        body.dark:not(.bright) #lssw-version-dialog { --lssw-surface: #242c37; --lssw-text: #e9edf3; background: var(--lssw-surface); color: var(--lssw-text); color-scheme: dark; }
    `);
    const section = document.createElement('section');
    section.id = 'lssw-version-picker';
    const label = document.createElement('label');
    label.htmlFor = 'lssw-version-select';
    label.textContent = text.title;
    const select = document.createElement('select');
    select.id = label.htmlFor;
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    const warning = document.createElement('p');
    const hint = document.createElement('p');
    hint.textContent = text.hint;
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = text.apply;
    const reloadList = document.createElement('button');
    reloadList.type = 'button';
    reloadList.textContent = text.refresh;
    section.append(label, select, status, warning, hint, save, reloadList);
    const dialog = document.createElement('dialog');
    dialog.id = 'lssw-version-dialog';
    dialog.setAttribute('aria-label', text.title);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = text.close;
    close.addEventListener('click', () => dialog.close());
    dialog.append(section, close);
    document.body.append(dialog);
    let releases = [];
    let fetching = false;
    let catalogRequested = false;
    let applying = false;
    let dirty = false;
    let listMessage = '';
    let previousFocus;
    let placement;
    const initialSelection = getState().selected;

    function refresh() {
        const state = getState();
        const chosen = dirty ? select.value : state.selected;
        const automatic = new Option(text.auto, 'auto');
        select.replaceChildren(automatic, ...releases.map(release => new Option(release.version, release.version)));
        if (chosen !== 'auto' && !releases.some(release => release.version === chosen)) {
            const missing = new Option(chosen === 'invalid' ? text.invalid : chosen, chosen);
            missing.disabled = true;
            select.append(missing);
        }
        select.value = chosen;
        const selection = state.selected === 'auto' ? text.auto : state.selected === 'invalid' ? text.invalid : state.selected;
        const source = state.activeSource === 'pages' ? 'GitHub Pages' : text.bundled;
        status.textContent = `${text.selected}: ${selection}. ${text.active}: ${state.activeVersion ?? '…'} (${source}).`;
        if (state.selected !== initialSelection) status.textContent += ` ${text.pending}`;
        warning.textContent = state.loadFailed ? text.failed : listMessage;
        save.disabled = applying || select.value !== 'auto' && !releases.some(release => release.version === select.value);
        reloadList.disabled = fetching || applying;
    }
    async function updateList() {
        if (fetching) return;
        fetching = true;
        catalogRequested = true;
        listMessage = text.loading;
        refresh();
        try {
            const result = await loadCatalog();
            releases = result.releases;
            listMessage = result.offline ? text.offline : '';
        } catch { listMessage = text.offline; }
        finally { fetching = false; refresh(); }
    }
    select.addEventListener('change', () => { dirty = true; refresh(); });
    save.addEventListener('click', async () => {
        if (applying) return;
        const release = select.value === 'auto' ? null : releases.find(item => item.version === select.value);
        if (release === undefined) return;
        applying = true;
        refresh();
        try { await apply(release); }
        catch { applying = false; listMessage = text.error; refresh(); }
    });
    reloadList.addEventListener('click', updateList);
    function loadListOnFirstOpen() {
        if (!catalogRequested) updateList();
    }
    function onViewToggle(event) {
        if (event.currentTarget.open) loadListOnFirstOpen();
    }
    function attach() {
        const target = document.querySelector('.lssw-choices');
        if (!dialog.open && target) {
            if (section.parentElement !== target) target.append(section);
            placement?.disconnect();
            const view = target.closest('details.lssw-view');
            view?.addEventListener('toggle', onViewToggle);
            if (view?.open) loadListOnFirstOpen();
        }
    }
    dialog.addEventListener('close', () => { attach(); previousFocus?.focus?.({ preventScroll: true }); });
    GM_registerMenuCommand(`LSS-Redesign · ${text.title}`, () => {
        previousFocus = document.activeElement;
        dialog.prepend(section);
        if (!dialog.open) dialog.showModal();
        select.focus();
        loadListOnFirstOpen();
    });
    if (!document.getElementById('missionH1')) {
        placement = new MutationObserver(attach);
        placement.observe(document.body, { childList: true, subtree: true });
    }
    attach();
    refresh();
    return { refresh };
}


(() => {
    'use strict';

    const missionPage = /^\/missions\/\d+\/?$/.test(location.pathname);
    if (missionPage) {
        try {
            if (window.top.location.origin !== location.origin) return;
        } catch {
            return;
        }
    } else if (window !== window.top || location.pathname !== '/' ||
        new URLSearchParams(location.search).has('mapview')) {
        return;
    }

    const installerVersion = '1.8.9';
    const packageVersion = '1.8.13';
    const fallbackVersion = '1.8.11';
    const pages = 'https://jansuerth.github.io/LSS-Redesign';
    const publicKey = {"kty":"EC","crv":"P-256","x":"pTcfeP4HhRDqW0vxzfZ9_zpQPD7ooFKlmIGzcQ9lQ7E","y":"9arF5vwOzEj8FaCRz4uIU_sphXgCTbykSZqqOjSH0Sw"};
    const updateUrl = 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js';
    const releaseKey = 'lssw-pages-release-v1';
    const checkedKey = 'lssw-pages-checked-v1';
    const failedKey = `lssw-pages-load-failure-v1:${location.origin}`;
    const selectionKey = `${location.origin}:lssw-layout-selection-v1`;
    const catalogKey = 'lssw-layout-catalog-v1';
    const bundledCatalog = {"schema":1,"releases":[{"schema":1,"version":"1.8.10","sha256":"fecfc2137c0de2cad251ce6a37f5123280a67b75cbdf74ba553518f163bbe54c","signature":"1ofs5vpujyVkYdkd71qcYXCVxrLidy15bs5fXlXUgSiGRzkOyjmtKgvAKhdKaLF/hRwtl3H8tacF0BDESbxbTQ=="},{"schema":1,"version":"1.8.9","sha256":"9256c8ebe926500519196b519f572803c25dee084f61d7048b2588fefd5a17b5","signature":"S2sCh8rFECu3mLBHd2XmE4ggfU0occrtOiFY9zwMRLqVzVvFbEpska5pGDCY+7hamVNCD2HDcpY11+7uL0hVQw=="},{"schema":1,"version":"1.8.8","sha256":"8936ce623a142711dd444f4f54e781ac8ed11328d27fe060c7919c62c4a59465","signature":"OTsXB5aMCobAtjLfu3ux5QQpqlHSnl3xPiyzlqY/DvhMc/iRMTCIvk3CRk0pGhcSg3n6kpCmonDMe60qAg2xDA=="},{"schema":1,"version":"1.8.5","sha256":"c732084f8f3d98c96a7fd1d95b329ff4b8c9427162c2002edb341cf848fa5a8e","signature":"3qee89b12l9a5ZAXPNO4kU9/HSIOHyTvVMNUfuFoBDglM3/hTEo9/QKSH7Qrt49t6CDyPqqpy8KHeKD4bNF0wg=="},{"schema":1,"version":"1.8.4","sha256":"b61d27587422fdc9cd896d1615645afe4e4a25aeae05105e8d0cc4e58e316954","signature":"5SLskSicD/OXjQ0m704AYTMvgaC8Rl4+jSEfds6xNeAxIqeYDsBlvC4TCjB+Y5nKTUIruSAOU7rfAKl6F+DvUg=="}]};
    const minimumSelectableVersion = '1.8.4';
    const updateNoticeKey = 'lssw-update-notice-v1';
    // Older signed layouts use this key without an origin. Share the package check, but scope dismissal.
    const layoutStorageKey = key => key === updateNoticeKey ? `${location.origin}:${key}` : key;
    let pinnedRelease = null;
    let activeVersion = null;
    let activeSource = null;
    let loadFailed = false;
    let picker;
    const interval = 5 * 60 * 1000;
    const revealDelay = 650;
    const moduleTimeout = 4500;
    const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
    const domReady = document.readyState === 'loading'
        ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
        : Promise.resolve();
    const viewSetting = (key, fallback) => GM_getValue(`${location.origin}:${key}`, GM_getValue(key, fallback));
    // Hide the initial unstyled frame briefly while keeping slow or failed starts visible after the deadline.
    const startupStyle = missionPage && viewSetting('ansichtsmodus', 'layout') !== 'off' &&
        viewSetting('einsatzfensterOptik', true) !== false
        ? GM_addStyle('body:has(#missionH1):not(.lssw-mission) { visibility: hidden !important; }')
        : null;
    const startupTimer = startupStyle && setTimeout(revealMission, revealDelay);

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

    async function verifiedCatalog(value) {
        if (value?.schema !== 1 || !Array.isArray(value.releases) || value.releases.length > 100) return [];
        const releases = await Promise.all(value.releases.map(release => verify(release, minimumSelectableVersion)));
        return releases.filter(Boolean);
    }

    let catalogRequest;
    function loadCatalog() {
        if (catalogRequest) return catalogRequest;
        catalogRequest = (async () => {
            const local = [...await verifiedCatalog(bundledCatalog), ...await verifiedCatalog(GM_getValue(catalogKey, null))];
            const response = await new Promise(resolve => requestText(`${pages}/layout-catalog.json`, 32768, resolve));
            let remote = [];
            try { remote = await verifiedCatalog(JSON.parse(response?.responseText)); } catch { /* use verified local entries */ }
            if (remote.length) GM_setValue(catalogKey, { schema: 1, releases: remote });
            const latest = await verify(GM_getValue(releaseKey, null), minimumSelectableVersion);
            const selected = await verify(GM_getValue(selectionKey, null), minimumSelectableVersion);
            const entries = [...local, ...remote, latest, selected].filter(Boolean);
            const byVersion = new Map();
            for (const entry of entries) {
                const previous = byVersion.get(entry.version);
                if (!previous || previous.sha256 === entry.sha256) byVersion.set(entry.version, entry);
            }
            return { releases: [...byVersion.values()].sort((a, b) => compare(b.version, a.version)), offline: !remote.length };
        })().finally(() => { catalogRequest = null; });
        return catalogRequest;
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
                release = await verify(JSON.parse(response.responseText), minimumSelectableVersion);
            } catch {
                return null;
            }
            if (!release) return null;
            const saved = await verify(GM_getValue(releaseKey, null));
            if (!saved || compare(release.version, saved.version) > 0) {
                GM_setValue(releaseKey, release);
                if (!manual) {
                    announcedVersion = release.version;
                    if (!pinnedRelease) for (const listener of releaseListeners) listener(announcedVersion);
                }
            }
            return saved && compare(saved.version, release.version) > 0 ? saved : release;
        }).finally(() => { checkingRelease = null; });
        return checkingRelease;
    }

    function onLayoutRelease(listener) {
        releaseListeners.add(listener);
        if (announcedVersion && !pinnedRelease) listener(announcedVersion);
    }

    function checkUpdates(manual, done) {
        const layout = manual ? checkForRelease(true) : Promise.resolve(null);
        return requestText(updateUrl, 65536, response => {
            layout.then(release => done({ ...response, layoutVersion: pinnedRelease?.version ?? release?.version ?? null }));
        });
    }

    function startFallback() {
        activeVersion = fallbackVersion;
        activeSource = 'bundled';
        picker?.refresh();
        document.documentElement.dataset.lsswRuntime = 'bundled';
        try {
            lssRedesignStart(installerVersion, {
                packageVersion, url: updateUrl,
                request: details => checkUpdates(details.checkLayout === true, details.onload),
                onLayoutRelease,
            }, {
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
        script.dataset.lsswConfig = JSON.stringify({ installerVersion, packageVersion, updateUrl, featureSettings: true });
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
        writable.set(updateNoticeKey, validVersion);
        writable.set('lssw-update-check-v1', value => value !== null && typeof value === 'object' &&
            Number.isFinite(value.checkedAt) && value.checkedAt >= 0 && value.checkedAt <= Date.now() + 60000 &&
            (value.version === undefined || validVersion(value.version)) &&
            Object.keys(value).every(key => key === 'checkedAt' || key === 'version'));
        for (const [key, validate] of writable) readable.set(key, validate);
        const watchable = ['ansichtsmodus', 'seitenleistenbreite', 'einsatzfensterOptik', ...featureKeys].map(scoped);
        const watches = new Set();
        const menu = new Set();
        let watchingRelease = false;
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
        let updatePending = false;
        const timer = setTimeout(fallback, moduleTimeout);
        const reply = value => { script.dataset.lsswReply = JSON.stringify(value); };
        const signal = (name, detail) => script.dispatchEvent(new CustomEvent(`lssw-pages-${name}`, { detail }));

        function fallback() {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            script.removeEventListener('lssw-pages-request', serve);
            script.remove();
            if (pinnedRelease) GM_setValue(failedKey, { version: release.version, at: Date.now() });
            loadFailed = true;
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
                activeVersion = release.version;
                activeSource = 'pages';
                picker?.refresh();
                // The module applies the layout synchronously once the handshake returns.
                queueMicrotask(revealMission);
                reply(true);
                return;
            }
            if (!active) return;
            if (action === 'get' && readable.has(key)) {
                const saved = GM_getValue(layoutStorageKey(key), null);
                reply(readable.get(key)(saved) ? saved : null);
            } else if (action === 'set' && writable.get(key)?.(value)) {
                GM_setValue(layoutStorageKey(key), value);
            } else if (action === 'watch' && watchable.includes(key) && !watches.has(key)) {
                watches.add(key);
                GM_addValueChangeListener(key, () => signal('change', key));
            } else if (action === 'menu' && !missionPage && modes.includes(key) && !menu.has(key)) {
                menu.add(key);
                GM_registerMenuCommand(`${labels[lang][0]} · ${labels[lang][modes.indexOf(key) + 1]}`, () => signal('menu', key));
            } else if (action === 'watch-layout-release' && !missionPage && !watchingRelease) {
                watchingRelease = true;
                onLayoutRelease(version => signal('layout-release', version));
            } else if (action === 'check-update' && !missionPage && Number.isSafeInteger(key) && key > 0 && !updatePending) {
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
        if (!missionPage) {
            await domReady;
            if (!document.querySelector('#map_outer #map')) return;
        }
        const selected = GM_getValue(selectionKey, null);
        if (selected) pinnedRelease = await verify(selected, minimumSelectableVersion);
        const release = selected ? pinnedRelease : await verify(GM_getValue(releaseKey, null));
        const failure = GM_getValue(failedKey, null);
        const elapsed = Date.now() - failure?.at;
        const retryLater = Boolean(pinnedRelease) && failure?.version === release.version && elapsed >= 0 && elapsed < interval;
        loadFailed = Boolean(selected && !pinnedRelease || retryLater);
        let source;
        let preload;
        if (release && !retryLater) {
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
        picker = lssRedesignVersionPicker({
            getState() {
                const selection = GM_getValue(selectionKey, null);
                const selected = versionPattern.test(selection?.version ?? '') ? selection.version : selection ? 'invalid' : 'auto';
                return { selected, activeVersion, activeSource, loadFailed, pinned: Boolean(pinnedRelease) };
            },
            loadCatalog,
            async apply(release) {
                const valid = release === null ? null : await verify(release, minimumSelectableVersion);
                if (release !== null && !valid) throw new Error('Invalid release');
                GM_setValue(selectionKey, valid);
                GM_setValue(failedKey, null);
                location.reload();
            },
        });
        GM_addValueChangeListener(selectionKey, () => picker.refresh());
        if (source) startModule(release, source);
        else startFallback();
        preload?.remove();
        checkForRelease();
        document.addEventListener('visibilitychange', () => checkForRelease());
    })();
})();
