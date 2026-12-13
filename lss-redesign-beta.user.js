// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @namespace    lss-kartenlayout
// @version      2.0.5
// @name:ach     LSS-Redesign (Beta)
// @name:af      LSS-Redesign (Beta)
// @name:am      LSS-Redesign (Beta)
// @name:an      LSS-Redesign (Beta)
// @name:ar      LSS-Redesign (Beta)
// @name:ast     LSS-Redesign (Beta)
// @name:az      LSS-Redesign (Beta)
// @name:be      LSS-Redesign (Beta)
// @name:bg      LSS-Redesign (Beta)
// @name:bn      LSS-Redesign (Beta)
// @name:br      LSS-Redesign (Beta)
// @name:bs      LSS-Redesign (Beta)
// @name:ca      LSS-Redesign (Beta)
// @name:cak     LSS-Redesign (Beta)
// @name:cs      LSS-Redesign (Beta)
// @name:cy      LSS-Redesign (Beta)
// @name:da      LSS-Redesign (Beta)
// @name:de      LSS-Redesign (Beta)
// @name:dsb     LSS-Redesign (Beta)
// @name:el      LSS-Redesign (Beta)
// @name:en      LSS-Redesign (Beta)
// @name:eo      LSS-Redesign (Beta)
// @name:es      LSS-Redesign (Beta)
// @name:et      LSS-Redesign (Beta)
// @name:eu      LSS-Redesign (Beta)
// @name:fa      LSS-Redesign (Beta)
// @name:ff      LSS-Redesign (Beta)
// @name:fi      LSS-Redesign (Beta)
// @name:fil     LSS-Redesign (Beta)
// @name:fr      LSS-Redesign (Beta)
// @name:fur     LSS-Redesign (Beta)
// @name:fy      LSS-Redesign (Beta)
// @name:ga      LSS-Redesign (Beta)
// @name:gd      LSS-Redesign (Beta)
// @name:gl      LSS-Redesign (Beta)
// @name:gn      LSS-Redesign (Beta)
// @name:gu      LSS-Redesign (Beta)
// @name:he      LSS-Redesign (Beta)
// @name:hi      LSS-Redesign (Beta)
// @name:hr      LSS-Redesign (Beta)
// @name:hsb     LSS-Redesign (Beta)
// @name:hu      LSS-Redesign (Beta)
// @name:hy      LSS-Redesign (Beta)
// @name:ia      LSS-Redesign (Beta)
// @name:id      LSS-Redesign (Beta)
// @name:in      LSS-Redesign (Beta)
// @name:is      LSS-Redesign (Beta)
// @name:it      LSS-Redesign (Beta)
// @name:iw      LSS-Redesign (Beta)
// @name:ja      LSS-Redesign (Beta)
// @name:ka      LSS-Redesign (Beta)
// @name:kab     LSS-Redesign (Beta)
// @name:kk      LSS-Redesign (Beta)
// @name:km      LSS-Redesign (Beta)
// @name:kn      LSS-Redesign (Beta)
// @name:ko      LSS-Redesign (Beta)
// @name:lij     LSS-Redesign (Beta)
// @name:lt      LSS-Redesign (Beta)
// @name:lv      LSS-Redesign (Beta)
// @name:mk      LSS-Redesign (Beta)
// @name:ml      LSS-Redesign (Beta)
// @name:mr      LSS-Redesign (Beta)
// @name:ms      LSS-Redesign (Beta)
// @name:my      LSS-Redesign (Beta)
// @name:nb      LSS-Redesign (Beta)
// @name:ne      LSS-Redesign (Beta)
// @name:nl      LSS-Redesign (Beta)
// @name:nn      LSS-Redesign (Beta)
// @name:no      LSS-Redesign (Beta)
// @name:oc      LSS-Redesign (Beta)
// @name:pa      LSS-Redesign (Beta)
// @name:pl      LSS-Redesign (Beta)
// @name:pt      LSS-Redesign (Beta)
// @name:rm      LSS-Redesign (Beta)
// @name:ro      LSS-Redesign (Beta)
// @name:ru      LSS-Redesign (Beta)
// @name:sat     LSS-Redesign (Beta)
// @name:sc      LSS-Redesign (Beta)
// @name:sco     LSS-Redesign (Beta)
// @name:sh      LSS-Redesign (Beta)
// @name:si      LSS-Redesign (Beta)
// @name:sk      LSS-Redesign (Beta)
// @name:skr     LSS-Redesign (Beta)
// @name:sl      LSS-Redesign (Beta)
// @name:son     LSS-Redesign (Beta)
// @name:sq      LSS-Redesign (Beta)
// @name:sr      LSS-Redesign (Beta)
// @name:sv      LSS-Redesign (Beta)
// @name:sw      LSS-Redesign (Beta)
// @name:szl     LSS-Redesign (Beta)
// @name:ta      LSS-Redesign (Beta)
// @name:te      LSS-Redesign (Beta)
// @name:tg      LSS-Redesign (Beta)
// @name:th      LSS-Redesign (Beta)
// @name:tl      LSS-Redesign (Beta)
// @name:tr      LSS-Redesign (Beta)
// @name:trs     LSS-Redesign (Beta)
// @name:uk      LSS-Redesign (Beta)
// @name:ur      LSS-Redesign (Beta)
// @name:uz      LSS-Redesign (Beta)
// @name:vi      LSS-Redesign (Beta)
// @name:xh      LSS-Redesign (Beta)
// @name:zh      LSS-Redesign (Beta)
// @description  LSS-Redesign für Leitstellenspiel. Karte und wechselbare Seitenleiste mit Einsätzen, Gebäuden, Chat und Funk.
// @description:en LSS-Redesign. A map and tabbed sidebar for missions, buildings, chat and radio.
// @description:nl LSS-Redesign. Kaart met tabbladen voor inzetten, gebouwen, chat en radio.
// @icon         https://jansuerth.github.io/LSS-Redesign/icon.png
// @sandbox      DOM
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/lss-redesign-beta.user.js
// @connect      github.com
// @connect      release-assets.githubusercontent.com
// @grant        GM_xmlhttpRequest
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
// @grant        unsafeWindow
// ==/UserScript==

(async function loadRelease({ channel: initial, version, publicKey }) {
    const preference = 'lssr2:release:channel';
    const valid = value => value === 'stable' || value === 'beta';
    function selected() {
        try {
            const saved = GM_getValue(preference);
            return valid(saved) ? saved : initial;
        } catch {
            return initial;
        }
    }
    function watch(listener) {
        if (typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(preference, (_key, _old, _next, remote) => {
                if (remote) listener();
            });
        }
    }
    const channel = selected();
    const cacheKey = target => 'lssr2:release:' + target;
    const cache = cacheKey(channel);
    const base = target => 'https://github.com/JanSuerth/LSS-Redesign/releases/' +
        (target === 'stable' ? 'latest/download/' : 'download/beta/');
    const checked = cache + ':checked';
    const retry = cache + ':retry';
    const encoder = new TextEncoder();
    const newer = (a, b) => {
        const left = a.split('.').map(Number);
        const right = b.split('.').map(Number);
        return (left[0] - right[0] || left[1] - right[1] || left[2] - right[2]) > 0;
    };

    /** @returns {Promise<string>} */
    function download(target, file) {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('Release unavailable'));
            GM_xmlhttpRequest({
                method: 'GET', url: base(target) + file, anonymous: true, timeout: 10000, overrideMimeType: 'text/plain; charset=utf-8',
                onload: response => response.status === 200 ? resolve(response.responseText) : fail(),
                onerror: fail, ontimeout: fail, onabort: fail,
            });
        });
    }

    async function authentic(manifest, target) {
        if (manifest?.schema !== 1 || manifest.channel !== target ||
            typeof manifest.version !== 'string' || !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(manifest.version) ||
            (target === initial && newer(version, manifest.version)) || typeof manifest.sha256 !== 'string' ||
            !/^[a-f0-9]{64}$/u.test(manifest.sha256) || typeof manifest.signature !== 'string' ||
            !/^[A-Za-z0-9+/]{86}==$/u.test(manifest.signature)) return false;
        const key = await crypto.subtle.importKey('jwk', publicKey,
            { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        const signature = Uint8Array.from(atob(manifest.signature), c => c.charCodeAt(0));
        const message = JSON.stringify(['lssr-v2', 1, target, manifest.version, manifest.sha256]);
        return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, encoder.encode(message));
    }

    async function matches(source, manifest) {
        if (typeof source !== 'string') return false;
        const hash = await crypto.subtle.digest('SHA-256', encoder.encode(source));
        return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') === manifest.sha256;
    }

    // Switches and background updates share the same fixed URLs, verification and downgrade checks.
    async function stage(target, previous, trusted, cached) {
        const key = cacheKey(target);
        const manifest = JSON.parse(await download(target, 'manifest.json'));
        if (!await authentic(manifest, target)) return;
        if (trusted && newer(previous.manifest.version, manifest.version)) return;
        if (cached && previous.manifest.version === manifest.version) {
            return previous.manifest.sha256 === manifest.sha256 ? previous.source : undefined;
        }
        const source = await download(target, 'module.js');
        if (!await matches(source, manifest)) return;
        const current = GM_getValue(key);
        if (current?.manifest?.version !== previous?.manifest?.version &&
            await authentic(current?.manifest, target) && newer(current.manifest.version, manifest.version)) return;
        GM_setValue(key, { manifest, source });
        GM_setValue(key + ':checked', Date.now());
        return source;
    }

    async function choose(target) {
        if (!valid(target)) return false;
        const previous = GM_getValue(cacheKey(target));
        const trusted = await authentic(previous?.manifest, target);
        const cached = trusted && await matches(previous.source, previous.manifest);
        // Cancelling a pending switch needs no network. Never run a second bundle on this page.
        if (!(target === channel && cached) && !await stage(target, previous, trusted, cached)) return false;
        GM_setValue(preference, target);
        return true;
    }

    function run(source) {
        // Function has no access to the installer's lexical grants. Pass only the ones the v2 bundle uses.
        const start = new Function('GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_addStyle',
            'unsafeWindow', 'LSSR_CHANNELS', source);
        start(GM_getValue, GM_setValue,
            typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : undefined,
            typeof GM_addStyle === 'function' ? GM_addStyle : undefined,
            typeof unsafeWindow === 'undefined' ? window : unsafeWindow, { selected, choose, watch });
    }

    let coldPending = false;
    try {
        const previous = GM_getValue(cache);
        const trusted = await authentic(previous?.manifest, channel);
        const cached = trusted && await matches(previous.source, previous.manifest);
        if (cached) {
            try {
                run(previous.source);
            } catch {
                // A partially started release must not run twice or prevent a later fix reaching the cache.
                console.warn('LSS-Redesign v2: cached release failed to start.');
            }
        }
        // Keep cold-start retries separate so a recent successful check never delays cache repair.
        const age = Date.now() - GM_getValue(cached ? checked : retry, 0);
        if (age >= 0 && age < (cached ? 300000 : 30000)) return;
        if (cached) GM_setValue(checked, Date.now());
        // A frame opening during the first download still needs its own startup.
        coldPending = !cached;
        const source = await stage(channel, previous, trusted, cached);
        if (!cached && source) {
            coldPending = false;
            run(source);
        }
    } catch {
        // No network, invalid JSON or unavailable storage: keep the current page and never log response data.
        console.warn('LSS-Redesign v2: release unavailable.');
    } finally {
        if (coldPending) {
            try { GM_setValue(retry, Date.now()); } catch { /* Storage is unavailable. */ }
        }
    }
})({"channel":"beta","version":"2.0.5","publicKey":{"kty":"EC","crv":"P-256","x":"pTcfeP4HhRDqW0vxzfZ9_zpQPD7ooFKlmIGzcQ9lQ7E","y":"9arF5vwOzEj8FaCRz4uIU_sphXgCTbykSZqqOjSH0Sw"}});
