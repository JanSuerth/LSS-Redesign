type Channel = 'stable' | 'nightly';

interface LoaderOptions {
    channel: Channel;
    version: string;
    publicKey: JsonWebKey;
}

interface Manifest {
    schema: 1;
    channel: Channel;
    version: string;
    sha256: string;
    signature: string;
}

interface UnverifiedEntry {
    manifest?: unknown;
    source?: unknown;
}

interface Release {
    manifest: Manifest;
    source: string;
}

type CachedEntry = { manifest: Manifest; source: string | undefined };
type Candidate = CachedEntry | null | undefined;

interface CachedReleases {
    stable: Candidate;
    nightly: Candidate;
    best: Release | undefined;
}

// The installer entry point bundled by build-v2-release.mjs.
export async function loadRelease({ channel: initial, version, publicKey }: LoaderOptions) {
    const automatic = 'lssr2:release:automatic';
    const autoCheck = () => GM_getValue(automatic) !== false;
    const setAutoCheck = (enabled: boolean) => GM_setValue(automatic, enabled === true);
    const preference = 'lssr2:release:channel';
    const valid = (value: unknown): value is Channel => value === 'stable' || value === 'nightly';
    function selected() {
        try {
            const saved = GM_getValue(preference);
            if (saved === 'beta') return 'nightly';
            return valid(saved) ? saved : initial;
        } catch {
            return initial;
        }
    }
    function watch(listener: () => void) {
        if (typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(preference, (_key, _old, _next, remote) => {
                if (remote) listener();
            });
        }
    }
    const channel = selected();
    const cacheKey = (target: Channel) => 'lssr2:release:' + target;
    const cache = cacheKey(channel);
    const releases = 'https://github.com/JanSuerth/LSS-Redesign/releases/';
    const index = 'https://api.github.com/repos/JanSuerth/LSS-Redesign/releases?per_page=30';
    const checked = cache + ':checked';
    const retry = cache + ':retry';
    const encoder = new TextEncoder();
    const newer = (a: string, b: string) => {
        const left = a.split('.').map(Number);
        const right = b.split('.').map(Number);
        return (left[0] - right[0] || left[1] - right[1] || left[2] - right[2]) > 0;
    };

    function download(url: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('Release unavailable'));
            GM_xmlhttpRequest({
                method: 'GET', url, anonymous: true, timeout: 10000, overrideMimeType: 'text/plain; charset=utf-8',
                onload: response => response.status === 200 ? resolve(response.responseText) : fail(),
                onerror: fail, ontimeout: fail, onabort: fail,
            });
        });
    }

    async function verifyManifest(value: unknown, target: Channel): Promise<Manifest | undefined> {
        if (!value || typeof value !== 'object') return;
        const manifest = value as Partial<Record<keyof Manifest, unknown>>;
        if (manifest?.schema !== 1 || manifest.channel !== target ||
            typeof manifest.version !== 'string' || !/^2\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/u.test(manifest.version) ||
            newer(version, manifest.version) || typeof manifest.sha256 !== 'string' ||
            !/^[a-f0-9]{64}$/u.test(manifest.sha256) || typeof manifest.signature !== 'string' ||
            !/^[A-Za-z0-9+/]{86}==$/u.test(manifest.signature)) return;
        const key = await crypto.subtle.importKey('jwk', publicKey,
            { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        const signature = Uint8Array.from(atob(manifest.signature), c => c.charCodeAt(0));
        const message = JSON.stringify(['lssr-v2', 1, target, manifest.version, manifest.sha256]);
        if (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, encoder.encode(message))) {
            return manifest as Manifest;
        }
    }

    async function matches(source: string, manifest: Manifest) {
        const hash = await crypto.subtle.digest('SHA-256', encoder.encode(source));
        return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') === manifest.sha256;
    }

    // An opt-in to previews still includes Stable. Compare only verified releases.
    let invalidNightly: string | undefined;
    async function readCache(target: Channel): Promise<CachedEntry | undefined> {
        const entry = GM_getValue<UnverifiedEntry | undefined>(cacheKey(target));
        const manifest = await verifyManifest(entry?.manifest, target);
        if (!manifest) return;
        const bytes = entry?.source;
        const source = typeof bytes === 'string' && await matches(bytes, manifest) ? bytes : undefined;
        if (target === 'nightly') invalidNightly = source ? undefined : manifest.version;
        return { manifest, source };
    }

    function runnable(entry: Candidate): entry is Release {
        return Boolean(entry?.source);
    }

    function latest(stable: Candidate, nightly: Candidate): Release | undefined {
        // Keep signed version floors for repair, but only run bytes that passed the digest check.
        if (!runnable(stable)) return runnable(nightly) ? nightly : undefined;
        return runnable(nightly) && newer(nightly.manifest.version, stable.manifest.version) ? nightly : stable;
    }

    async function newestNightly(manual: boolean) {
        // GitHub's anonymous API quota is shared by browsers on the same network.
        const key = cacheKey('nightly') + ':index';
        const saved = GM_getValue<{ installer?: unknown; time?: number; tag?: unknown } | undefined>(key);
        const age = saved?.time === undefined ? Number.NaN : Date.now() - saved.time;
        const pattern = /^v(2\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7}))-nightly$/u;
        if (!manual && saved?.installer === version && age >= 0 && age < 3600000) {
            if (saved.tag === null) return;
            const cached = typeof saved.tag === 'string' && pattern.exec(saved.tag)?.[1];
            if (cached) return cached;
        }
        const list = JSON.parse(await download(index)) as { prerelease?: unknown; draft?: unknown; tag_name?: unknown }[];
        let best: string | undefined;
        for (const item of list) {
            if (!item.prerelease || item.draft || typeof item.tag_name !== 'string') continue;
            const candidate = pattern.exec(item.tag_name)?.[1];
            if (candidate && (!best || newer(candidate, best))) best = candidate;
        }
        GM_setValue(key, { installer: version, time: Date.now(), tag: best ? 'v' + best + '-nightly' : null });
        return best;
    }

    async function refresh(target: Channel, previous: Candidate, manual: boolean): Promise<Candidate> {
        const key = cacheKey(target);
        const preview = target === 'nightly' ? await newestNightly(manual) : undefined;
        if (target === 'nightly' && (!preview || newer(version, preview))) return null;
        const base = releases + (preview ? 'download/v' + preview + '-nightly/' : 'latest/download/');
        const payload: unknown = JSON.parse(await download(base + 'manifest.json'));
        if (preview && (payload as { version?: unknown } | null)?.version !== preview) return;
        const manifest = await verifyManifest(payload, target);
        if (!manifest) return;
        if (previous && newer(previous.manifest.version, manifest.version)) return;
        if (previous?.manifest.version === manifest.version) {
            if (previous.manifest.sha256 !== manifest.sha256) return;
            if (previous.source) return previous;
        }
        const source = await download(base + 'module.js');
        if (!await matches(source, manifest)) return;
        const current = GM_getValue<{ manifest?: { version?: unknown } } | undefined>(key);
        if (current?.manifest?.version !== previous?.manifest.version) {
            const verified = await verifyManifest(current?.manifest, target);
            if (verified && newer(verified.version, manifest.version)) return;
        }
        const entry = { manifest, source };
        GM_setValue(key, entry);
        if (target === 'nightly') invalidNightly = undefined;
        return entry;
    }

    async function cachedFor(target: Channel): Promise<CachedReleases> {
        const stable = await readCache('stable');
        const nightly = target === 'nightly' ? await readCache('nightly') : undefined;
        return { stable, nightly, best: latest(stable, nightly) };
    }

    async function update(target: Channel, entries: CachedReleases, manual = false) {
        const check = async (name: Channel, previous: Candidate) => {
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

    async function choose(target: unknown) {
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
        const nightly = GM_getValue<{ manifest?: { version?: unknown } } | undefined>(cacheKey('nightly'))?.manifest?.version;
        const stable = GM_getValue<{ manifest?: { version?: string } } | undefined>(cacheKey('stable'))?.manifest?.version ?? version;
        return typeof nightly === 'string' && nightly !== invalidNightly && newer(nightly, stable);
    }

    async function check() {
        const target = selected();
        const release = await update(target, await cachedFor(target), true);
        return release?.manifest;
    }

    function run({ source, manifest }: Release) {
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
        const cached = entries.best;
        if (cached) {
            try {
                run(cached);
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
}
