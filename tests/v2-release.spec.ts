import type { Page } from '@playwright/test';
import { generateKeyPairSync } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { signRelease } from '../scripts/sign-v2.mts';
import { buildRelease } from '../scripts/build-v2-release.mts';

type Release = { source: string; manifest: ReturnType<typeof signRelease>; loader?: string };

const downloads = 'https://github.com/JanSuerth/LSS-Redesign/releases/';
const stable = downloads + 'latest/download/';
let first: Release, next: Release, other: Release, broken: Release;

test.beforeAll(async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const sign = (channel: 'stable' | 'nightly', version: string) => buildRelease({ channel, version, privateKey, publicKey: publicKey.export({ format: 'jwk' }) });
    [first, next, other] = await Promise.all([sign('stable', '2.0.1'), sign('stable', '2.0.2'), sign('nightly', '2.0.2')]);
    const source = '// LSS-Redesign v2.0.1\nthrow new Error("Synthetic startup failure");';
    broken = { source, manifest: signRelease({
        channel: 'stable', version: '2.0.1', source, privateKey, publicKey: publicKey.export({ format: 'jwk' }),
    }) };
});

test.beforeEach(async ({ page }) => {
    await page.route('**/*', route => route.request().url() === 'https://game.test/tasks/index'
        ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Tasks</title></html>' })
        : route.abort());
});

// Each visit has fresh globals. Only the synthetic GM storage survives navigation.
// Await the loader itself so a rejected download cannot pass a negative assertion before verification finishes.
async function visit(page: Page, release: Release | null, { installer = first, age = 0, corrupt = false } = {}) {
    await page.goto('https://game.test/tasks/index');
    return page.evaluate(async ({ loader, channel, release, age, corrupt }) => {
        const key = 'lssr2:release:' + channel;
        const checked = key + ':checked';
        const requests: string[] = [];
        window.unsafeWindow = window;
        window.GM_getValue = (name, fallback) => localStorage.getItem(name) === null
            ? fallback : JSON.parse(localStorage.getItem(name)!);
        window.GM_setValue = (name, value) => localStorage.setItem(name, JSON.stringify(value));
        if (age) {
            GM_setValue(checked, Date.now() - age);
            GM_setValue(key + ':retry', Date.now() - age);
        }
        if (corrupt) {
            const cache = GM_getValue(key) as Release;
            cache.source += '\nwindow.corruptRan = true;';
            GM_setValue(key, cache);
        }
        window.GM_xmlhttpRequest = ({ url, onload, onerror }) => {
            requests.push(url);
            queueMicrotask(() => {
                if (!release) return onerror({ status: 0 });
                const responseText = url.endsWith('/manifest.json') ? JSON.stringify(release.manifest) : release.source;
                onload({ status: 200, responseText });
            });
        };
        await (0, eval)(loader);
        const { lssrV2, lssrVersion, lssrChannel } = document.documentElement.dataset;
        return {
            requests, page: lssrV2, version: lssrVersion, channel: lssrChannel,
            cached: (GM_getValue(key) as Release | undefined)?.manifest?.version, corruptRan: Boolean(window.corruptRan),
        };
    }, {
        loader: installer.loader!, channel: installer.manifest.channel, age, corrupt,
        release: release && { manifest: release.manifest, source: release.source },
    });
}

const expired = 301_000;

test('first install runs the signed module, throttles checks and starts offline from cache', async ({ page }) => {
    expect(await visit(page, first)).toMatchObject({
        requests: [stable + 'manifest.json', stable + 'module.js'],
        page: 'window', channel: 'stable', version: '2.0.1', cached: '2.0.1',
    });
    expect(await visit(page, next)).toMatchObject({ requests: [], version: '2.0.1' });
    expect(await visit(page, next, { age: 290_000 })).toMatchObject({ requests: [], version: '2.0.1' });
    expect(await visit(page, null, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json'], page: 'window', version: '2.0.1', cached: '2.0.1',
    });
});

test('a verified upgrade takes effect on the next visit and an older release cannot roll it back', async ({ page }) => {
    await visit(page, first);
    expect(await visit(page, next, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json', stable + 'module.js'], version: '2.0.1', cached: '2.0.2',
    });
    expect(await visit(page, null)).toMatchObject({ requests: [], version: '2.0.2' });
    expect(await visit(page, first, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json'], version: '2.0.2', cached: '2.0.2',
    });
});

test('a signed Nightly cannot start on the default Stable channel', async ({ page }) => {
    expect(await visit(page, other)).toMatchObject({ page: undefined, cached: undefined });
    expect(await visit(page, first, { age: expired })).toMatchObject({ channel: 'stable', version: '2.0.1' });
});

test('a signature from another version cannot authenticate an otherwise intact release', async ({ page }) => {
    const forged = { ...first, manifest: { ...first.manifest, signature: next.manifest.signature } };
    expect(await visit(page, forged)).toMatchObject({ page: undefined, cached: undefined });
});

test('modified downloads neither execute nor replace a good cache', async ({ page }) => {
    const modified = { ...next, source: next.source + '\nwindow.corruptRan = true;' };
    expect(await visit(page, modified)).toMatchObject({ page: undefined, cached: undefined, corruptRan: false });
    await visit(page, first, { age: expired });
    expect(await visit(page, modified, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json', stable + 'module.js'],
        version: '2.0.1', cached: '2.0.1', corruptRan: false,
    });
});

test('even offline the cached module must still match its signed digest', async ({ page }) => {
    await visit(page, first);
    expect(await visit(page, null, { corrupt: true })).toMatchObject({ page: undefined, corruptRan: false });
});

test('a fresh loader rejects older signed builds and a relabelled release', async ({ page }) => {
    expect(await visit(page, first, { installer: next })).toMatchObject({
        requests: [stable + 'manifest.json'], page: undefined, cached: undefined,
    });
    const relabelled = { ...other, manifest: { ...other.manifest, channel: 'stable' as const } };
    expect(await visit(page, relabelled, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json'], page: undefined, cached: undefined,
    });
});

test('release builds reject unknown channels, malformed versions and mismatched signing keys', async () => {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const options = { channel: 'stable', version: '2.0.1', privateKey, publicKey: publicKey.export({ format: 'jwk' }) };
    await expect(buildRelease({ ...options, channel: 'preview' })).rejects.toThrow('Invalid v2 release');
    await expect(buildRelease({ ...options, version: '2.0.01' })).rejects.toThrow('Invalid v2 release');
    await expect(buildRelease(options)).rejects.toThrow('Signing key does not match');
});

test('a signed but broken cached build still stages a fix for the next navigation', async ({ page }) => {
    expect(await visit(page, broken)).toMatchObject({ cached: '2.0.1', page: undefined });
    expect(await visit(page, next, { age: expired })).toMatchObject({
        requests: [stable + 'manifest.json', stable + 'module.js'], cached: '2.0.2', page: undefined,
    });
    expect(await visit(page, null)).toMatchObject({ requests: [], version: '2.0.2', page: 'window' });
});

test('failed cold starts back off briefly and recover without a five-minute wait', async ({ page }) => {
    expect(await visit(page, null)).toMatchObject({ requests: [stable + 'manifest.json'] });
    expect(await visit(page, null)).toMatchObject({ requests: [] });
    expect(await visit(page, first, { age: 31000 })).toMatchObject({ page: 'window', cached: '2.0.1' });
});

test('disabling background checks retains the verified cache and still permits cold-start repair', async ({ page }) => {
    await visit(page, first);
    await page.evaluate(() => localStorage.setItem('lssr2:release:automatic', 'false'));
    expect(await visit(page, next, { age: expired })).toMatchObject({ requests: [], version: '2.0.1' });
    expect(await visit(page, next, { corrupt: true })).toMatchObject({ version: '2.0.2', corruptRan: false });
});
