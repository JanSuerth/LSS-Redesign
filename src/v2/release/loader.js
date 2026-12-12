// Serialized into the installer by build-v2-release.mjs. Keep this function self-contained.
export async function loadRelease({ channel, version, publicKey }) {
    const base = 'https://github.com/JanSuerth/LSS-Redesign/releases/' +
        (channel === 'stable' ? 'latest/download/' : 'download/beta/');
    const cache = 'lssr2:release:' + channel;
    const checked = cache + ':checked';
    const encoder = new TextEncoder();
    const newer = (a, b) => {
        const left = a.split('.').map(Number);
        const right = b.split('.').map(Number);
        return (left[0] - right[0] || left[1] - right[1] || left[2] - right[2]) > 0;
    };

    /** @returns {Promise<string>} */
    function download(file) {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('Release unavailable'));
            GM_xmlhttpRequest({
                method: 'GET', url: base + file, anonymous: true, timeout: 10000, overrideMimeType: 'text/plain; charset=utf-8',
                onload: response => response.status === 200 ? resolve(response.responseText) : fail(),
                onerror: fail, ontimeout: fail, onabort: fail,
            });
        });
    }

    async function authentic(manifest) {
        if (manifest?.schema !== 1 || manifest.channel !== channel ||
            typeof manifest.version !== 'string' || !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(manifest.version) ||
            newer(version, manifest.version) || typeof manifest.sha256 !== 'string' ||
            !/^[a-f0-9]{64}$/u.test(manifest.sha256) || typeof manifest.signature !== 'string' ||
            !/^[A-Za-z0-9+/]{86}==$/u.test(manifest.signature)) return false;
        const key = await crypto.subtle.importKey('jwk', publicKey,
            { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        const signature = Uint8Array.from(atob(manifest.signature), c => c.charCodeAt(0));
        const message = JSON.stringify(['lssr-v2', 1, channel, manifest.version, manifest.sha256]);
        return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, encoder.encode(message));
    }

    async function matches(source, manifest) {
        if (typeof source !== 'string') return false;
        const hash = await crypto.subtle.digest('SHA-256', encoder.encode(source));
        return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') === manifest.sha256;
    }

    function run(source) {
        // Function has no access to the installer's lexical grants. Pass only the ones the v2 bundle uses.
        const start = new Function('GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_addStyle',
            'unsafeWindow', source);
        start(GM_getValue, GM_setValue,
            typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : undefined,
            typeof GM_addStyle === 'function' ? GM_addStyle : undefined,
            typeof unsafeWindow === 'undefined' ? window : unsafeWindow);
    }

    try {
        const previous = GM_getValue(cache);
        const trusted = await authentic(previous?.manifest);
        const running = trusted && await matches(previous.source, previous.manifest);
        if (running) {
            run(previous.source);
            const age = Date.now() - GM_getValue(checked, 0);
            if (age >= 0 && age < 300000) return;
            GM_setValue(checked, Date.now());
        }
        const manifest = JSON.parse(await download('manifest.json'));
        if (!await authentic(manifest)) return;
        if (trusted && (newer(previous.manifest.version, manifest.version) ||
            (running && previous.manifest.version === manifest.version))) return;
        const source = await download('module.js');
        if (!await matches(source, manifest)) return;

        // A slower request from another tab must not overwrite an upgrade.
        const current = GM_getValue(cache);
        if (current?.manifest?.version !== previous?.manifest?.version &&
            await authentic(current?.manifest) && newer(current.manifest.version, manifest.version)) return;
        GM_setValue(cache, { manifest, source });
        GM_setValue(checked, Date.now());
        if (!running) run(source);
    } catch {
        // No network, invalid JSON or unavailable storage: keep the current page and never log response data.
        console.warn('LSS-Redesign v2: release unavailable.');
    }
}
