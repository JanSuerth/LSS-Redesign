import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildRelease } from '../scripts/build-v2-release.mjs';

let beta, stable;
test.beforeAll(async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const sign = (channel, version) => buildRelease({ channel, version, privateKey, publicKey: publicKey.export({ format: 'jwk' }) });
    // Stable can legitimately be older than the installed beta.
    beta = await sign('beta', '2.0.4');
    stable = await sign('stable', '2.0.3');
});

async function setup(page, stableBuild, legacy = false) {
    await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname;
        const file = { '/': 'overview.html', '/fixture/native.js': 'native.js', '/fixture/native.css': 'native.css' }[path];
        if (!file) return route.fulfill({ status: 404 });
        return route.fulfill({ path: 'tests/fixtures/' + file });
    });
    await page.addInitScript(({ beta, stable, legacy }) => {
        window.GM_getValue = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
        window.GM_setValue = (key, value) => localStorage.setItem(key, JSON.stringify(value));
        window.GM_addValueChangeListener = (key, listener) => {
            window.addEventListener('storage', event => {
                if (event.key === key) listener(key, JSON.parse(event.oldValue), JSON.parse(event.newValue), true);
            });
        };
        window.GM_xmlhttpRequest = ({ url, onload }) => {
            const build = url.includes('/download/beta/') ? beta : stable;
            const responseText = url.endsWith('manifest.json') ? JSON.stringify(build?.manifest) : build?.source;
            queueMicrotask(() => onload({ status: build ? 200 : 404, responseText }));
        };
        if (legacy) {
            new Function('GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_addStyle', 'unsafeWindow',
                beta.source)(GM_getValue, GM_setValue, GM_addValueChangeListener, undefined, window);
        } else new Function(beta.loader)();
    }, { beta, stable: stableBuild, legacy });
}

async function settings(page) {
    await page.locator('#lssr-menu-link').click();
    await page.locator('#lssr-wtab-redesign').click();
    return page.locator('#lssr-channel');
}

test('Stable and Beta share an identity but have distinct labels and installer update URLs', () => {
    const listing = text => text.split('\n').filter(line => /^\/\/ @((name|description)(:\S+)?|namespace|icon)\s/u.test(line));
    const published = readFileSync('leitstellenspiel-kartenlayout.user.js', 'utf8');
    const old = listing(published);
    const urls = script => script.match(/^\/\/ @(update|download)URL .+$/gmu);
    expect(urls(stable.loader)).toEqual(urls(published));
    if (/^\/\/ @version +1\./m.test(published)) {
        const version = published.match(/^\/\/ @version +(\S+)/m)[1];
        expect(stable.manifest.version.localeCompare(version, 'en', { numeric: true })).toBeGreaterThan(0);
    }
    expect(old).toContain('// @name:de      LSS-Redesign');
    expect(old.some(line => line.startsWith('// @icon '))).toBe(true);
    for (const build of [stable, beta]) {
        const file = build === stable ? 'leitstellenspiel-kartenlayout.user.js' : 'lss-redesign-beta.user.js';
        const url = 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/' + file;
        expect(urls(build.loader)).toEqual([
            '// @updateURL    ' + url, '// @downloadURL  ' + url,
        ]);
        expect(listing(build.loader)).toEqual(old.map(line =>
            build === beta && line.startsWith('// @name:') ? line + ' (Beta)' : line));
        expect(build.loader.match(/^\/\/ @version .+$/gmu)).toEqual([`// @version      ${build.manifest.version}`]);
    }
    const header = build => build.loader.split('// ==/UserScript==')[0]
        .replace(/^\/\/ @(name:\S+|version|updateURL|downloadURL) .+$/gmu, '');
    expect(header(stable)).toBe(header(beta));
});

test('one installer switches both ways on reload and keeps settings', async ({ page }) => {
    await setup(page, stable);
    await page.goto('https://game.test/?lang=de');
    const select = await settings(page);
    const apply = page.getByRole('button', { name: 'Übernehmen', exact: true });
    const html = page.locator('html');
    await expect(select).toHaveValue('beta');
    await page.locator('#lssr-skin-game').check();
    await select.focus();
    await select.selectOption('stable');
    await page.keyboard.press('Tab');
    await expect(apply).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Stable ist bereit.', { exact: false })).toBeVisible();
    await expect(html).toHaveAttribute('data-lssr-channel', 'beta');
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-channel', 'stable');
    await expect(html).toHaveAttribute('data-lssr-version', '2.0.3');
    await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
    await settings(page);
    await select.selectOption('beta');
    await apply.click();
    await expect(page.getByText('Beta ist bereit.', { exact: false })).toBeVisible();
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-channel', 'beta');
});

for (const [theme, width, fault] of [['light', 1280, 'missing'], ['dark', 900, 'invalid'], ['auto', 900, 'wrong channel']]) {
    test(`unavailable stable stays on beta: ${fault}, ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await setup(page, fault === 'missing' ? null : fault === 'invalid' ? { ...stable, source: stable.source + '!' } : beta);
        await page.goto(`https://game.test/?lang=de&theme=${theme}`);
        const select = await settings(page);
        await select.selectOption('stable');
        await page.getByRole('button', { name: 'Übernehmen', exact: true }).click();
        await expect(page.getByText(/Beta bleibt ausgewählt/)).toBeVisible();
        await expect(select).toHaveValue('beta');
        expect(await page.evaluate(() => localStorage.getItem('lssr2:release:channel'))).toBeNull();
        expect(await page.locator('#lssr-wpanel-redesign').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
        const scan = await new AxeBuilder({ page }).include('#lssr-window').analyze();
        expect(scan.violations.map(v => v.id)).toEqual([]);
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'beta');
    });
}

test('standalone beta users see the migration instructions instead of an unusable selector', async ({ page }) => {
    await setup(page, null, true);
    await page.goto('https://game.test/?lang=de');
    await expect(await settings(page)).toHaveCount(0);
    await expect(page.getByText(/Du nutzt die separate Beta/)).toBeVisible();
});

test('other tabs follow the saved choice and draft edits clear stale messages', async ({ page, context }) => {
    const second = await context.newPage();
    for (const tab of [page, second]) {
        await setup(tab, stable);
        await tab.goto('https://game.test/?lang=de');
        await settings(tab);
    }
    await page.locator('#lssr-channel').selectOption('stable');
    await page.getByRole('button', { name: 'Übernehmen', exact: true }).click();
    const select = second.locator('#lssr-channel');
    const status = second.locator('#lssr-wpanel-redesign section [role=status]');
    await expect(select).toHaveValue('stable');
    await expect(status).toContainText('Stable ist bereit');
    await select.selectOption('beta');
    await expect(status).toBeEmpty();
    await select.selectOption('stable');
    await expect(status).toContainText('Stable ist bereit');
    await expect(second.locator('html')).toHaveAttribute('data-lssr-channel', 'beta');
});

test('storage failure during startup leaves the native page usable without rejecting', async ({ page }) => {
    await page.evaluate(async loader => {
        window.GM_getValue = () => { throw new Error('Storage disabled'); };
        await (0, eval)(loader);
    }, beta.loader);
    await expect(page.locator('html')).not.toHaveAttribute('data-lssr-v2', /.+/);
});
