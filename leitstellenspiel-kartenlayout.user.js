// ==UserScript==
// @name         Leitstellenspiel – Kartenlayout
// @namespace    lss-kartenlayout
// @version      2.0.6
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
// @sandbox      DOM
// @updateURL    https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @downloadURL  https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/leitstellenspiel-kartenlayout.user.js
// @connect      github.com
// @connect      api.github.com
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
    const automatic = 'lssr2:release:automatic';
    const autoCheck = () => GM_getValue(automatic) !== false;
    const setAutoCheck = enabled => GM_setValue(automatic, enabled === true);
    const preference = 'lssr2:release:channel';
    const valid = value => value === 'stable' || value === 'nightly';
    function selected() {
        try {
            const saved = GM_getValue(preference);
            if (saved === 'beta') return 'nightly';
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
    const releases = 'https://github.com/JanSuerth/LSS-Redesign/releases/';
    const index = 'https://api.github.com/repos/JanSuerth/LSS-Redesign/releases?per_page=30';
    const checked = cache + ':checked';
    const retry = cache + ':retry';
    const encoder = new TextEncoder();
    const newer = (a, b) => {
        const left = a.split('.').map(Number);
        const right = b.split('.').map(Number);
        return (left[0] - right[0] || left[1] - right[1] || left[2] - right[2]) > 0;
    };

    /** @returns {Promise<string>} */
    function download(url) {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('Release unavailable'));
            GM_xmlhttpRequest({
                method: 'GET', url, anonymous: true, timeout: 10000, overrideMimeType: 'text/plain; charset=utf-8',
                onload: response => response.status === 200 ? resolve(response.responseText) : fail(),
                onerror: fail, ontimeout: fail, onabort: fail,
            });
        });
    }

    async function authentic(manifest, target) {
        if (manifest?.schema !== 1 || manifest.channel !== target ||
            typeof manifest.version !== 'string' || !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(manifest.version) ||
            newer(version, manifest.version) || typeof manifest.sha256 !== 'string' ||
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

    // An opt-in to previews still includes Stable. Compare only verified releases.
    let invalidNightly;
    async function readCache(target) {
        const entry = GM_getValue(cacheKey(target));
        if (!await authentic(entry?.manifest, target)) return;
        const source = await matches(entry.source, entry.manifest) ? entry.source : undefined;
        if (target === 'nightly') invalidNightly = source ? undefined : entry.manifest.version;
        return { manifest: entry.manifest, source };
    }

    function latest(stable, nightly) {
        // Keep signed version floors for repair, but only run bytes that passed the digest check.
        if (!stable?.source) return nightly?.source ? nightly : undefined;
        return nightly?.source && newer(nightly.manifest.version, stable.manifest.version) ? nightly : stable;
    }

    async function newestNightly(manual) {
        // GitHub's anonymous API quota is shared by browsers on the same network.
        const key = cacheKey('nightly') + ':index';
        const saved = GM_getValue(key);
        const age = Date.now() - saved?.time;
        const pattern = /^v(2\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7}))-nightly$/u;
        if (!manual && saved?.installer === version && age >= 0 && age < 3600000) {
            if (saved.tag === null) return;
            const cached = typeof saved.tag === 'string' && pattern.exec(saved.tag)?.[1];
            if (cached) return cached;
        }
        const list = JSON.parse(await download(index));
        let best;
        for (const item of list) {
            if (!item.prerelease || item.draft || typeof item.tag_name !== 'string') continue;
            const candidate = pattern.exec(item.tag_name)?.[1];
            if (candidate && (!best || newer(candidate, best))) best = candidate;
        }
        GM_setValue(key, { installer: version, time: Date.now(), tag: best ? 'v' + best + '-nightly' : null });
        return best;
    }

    async function refresh(target, previous, manual) {
        const key = cacheKey(target);
        const preview = target === 'nightly' ? await newestNightly(manual) : undefined;
        if (target === 'nightly' && (!preview || newer(version, preview))) return null;
        const base = releases + (preview ? 'download/v' + preview + '-nightly/' : 'latest/download/');
        const manifest = JSON.parse(await download(base + 'manifest.json'));
        if (preview && manifest.version !== preview) return;
        if (!await authentic(manifest, target)) return;
        if (previous && newer(previous.manifest.version, manifest.version)) return;
        if (previous?.manifest.version === manifest.version) {
            if (previous.manifest.sha256 !== manifest.sha256) return;
            if (previous.source) return previous;
        }
        const source = await download(base + 'module.js');
        if (!await matches(source, manifest)) return;
        const current = GM_getValue(key);
        if (current?.manifest?.version !== previous?.manifest.version &&
            await authentic(current?.manifest, target) && newer(current.manifest.version, manifest.version)) return;
        const entry = { manifest, source };
        GM_setValue(key, entry);
        if (target === 'nightly') invalidNightly = undefined;
        return entry;
    }

    async function cachedFor(target) {
        const stable = await readCache('stable');
        const nightly = target === 'nightly' ? await readCache('nightly') : undefined;
        return { stable, nightly, best: latest(stable, nightly) };
    }

    async function update(target, entries, manual = false) {
        const check = async (name, previous) => {
            try { return await refresh(name, previous, manual); } catch { return undefined; }
        };
        const [stable, nightly] = await Promise.all([
            check('stable', entries.stable),
            target === 'nightly' ? check('nightly', entries.nightly) : undefined,
        ]);
        if (manual && target === 'nightly' && nightly === undefined) return;
        const found = latest(stable, nightly);
        if (!found || (entries.best && newer(entries.best.manifest.version, found.manifest.version))) return;
        GM_setValue(cacheKey(target) + ':checked', Date.now());
        return found;
    }

    async function choose(target) {
        if (!valid(target)) return false;
        const entries = await cachedFor(target);
        if (target !== channel || !entries.best) {
            const found = await update(target, entries, true);
            if (!found && !entries[target]?.source) return false;
        }
        GM_setValue(preference, target);
        return true;
    }

    function previewReady() {
        // Only a UI hint. Execution always re-verifies the cache.
        const nightly = GM_getValue(cacheKey('nightly'))?.manifest?.version;
        const stable = GM_getValue(cacheKey('stable'))?.manifest?.version ?? version;
        return typeof nightly === 'string' && nightly !== invalidNightly && newer(nightly, stable);
    }

    async function check() {
        const target = selected();
        const release = await update(target, await cachedFor(target), true);
        return release?.manifest;
    }

    function run({ source, manifest }) {
        // Function has no access to the installer's lexical grants. Pass only the ones the v2 bundle uses.
        const start = new Function('GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_addStyle',
            'unsafeWindow', 'LSSR_CHANNELS', 'LSSR_ACTIVE_CHANNEL', source);
        start(GM_getValue, GM_setValue,
            typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : undefined,
            typeof GM_addStyle === 'function' ? GM_addStyle : undefined,
            typeof unsafeWindow === 'undefined' ? window : unsafeWindow, { selected, choose, watch, previewReady, check, autoCheck, setAutoCheck }, manifest.channel);
    }

    let coldPending = false;
    try {
        const entries = await cachedFor(channel);
        const cached = entries.best?.source;
        if (cached) {
            try {
                run(entries.best);
            } catch {
                // A partially started release must not run twice or prevent a later fix reaching the cache.
                console.warn('LSS-Redesign v2: cached release failed to start.');
            }
        }
        if (cached && !autoCheck()) return;
        // Keep cold-start retries separate so a recent successful check never delays cache repair.
        const age = Date.now() - GM_getValue(cached ? checked : retry, 0);
        if (age >= 0 && age < (cached ? 300000 : 30000)) return;
        if (cached) GM_setValue(checked, Date.now());
        // A frame opening during the first download still needs its own startup.
        coldPending = !cached;
        const release = await update(channel, entries);
        if (!cached && release) {
            coldPending = false;
            run(release);
        }
    } catch {
        // No network, invalid JSON or unavailable storage: keep the current page and never log response data.
        console.warn('LSS-Redesign v2: release unavailable.');
    } finally {
        if (coldPending) {
            try { GM_setValue(retry, Date.now()); } catch { /* Storage is unavailable. */ }
        }
    }
})({"channel":"stable","version":"2.0.6","publicKey":{"kty":"EC","crv":"P-256","x":"pTcfeP4HhRDqW0vxzfZ9_zpQPD7ooFKlmIGzcQ9lQ7E","y":"9arF5vwOzEj8FaCRz4uIU_sphXgCTbykSZqqOjSH0Sw"}});
