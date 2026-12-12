// Serialized into the installer by build-v2-release.mjs. Keep this function self-contained.
export async function loadRelease({ channel: initial, version, publicKey }) {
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
}
