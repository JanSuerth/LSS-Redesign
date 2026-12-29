import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildRelease } from '../scripts/build-v2-release.mts';

type Release = { source: string; manifest: ReturnType<typeof import('../scripts/sign-v2.mts').signRelease>; loader?: string };
let nightly: Release, stable: Release, promoted: Release;
let sign: (channel: 'stable' | 'nightly', version: string, notes?: string[]) => Promise<Release>;
test.beforeAll(async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    sign = (channel, version, notes = []) => buildRelease({ channel, version, notes, privateKey, publicKey: publicKey.export({ format: 'jwk' }) });
    // Stable can legitimately be older than the installed nightly.
    nightly = await sign('nightly', '2.0.4');
    stable = await sign('stable', '2.0.3');
    promoted = await sign('stable', '2.0.5');
});

async function setup(page: Page, stableBuild: Release | null, legacy = false, preference: string | null = 'nightly', preview: Release | null = nightly) {
    await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname;
        return fulfillFixture(route, path, { '/': 'overview.html' });
    });
    await page.addInitScript(({ nightly, stable, legacy, preference, loader }) => {
        if (preference && !localStorage.getItem('lssr2:release:channel')) {
            localStorage.setItem('lssr2:release:channel', JSON.stringify(preference));
        }
        window.GM_getValue = (key, fallback) => JSON.parse(localStorage.getItem(key)!) ?? fallback;
        window.GM_setValue = (key, value) => localStorage.setItem(key, JSON.stringify(value));
        window.GM_addValueChangeListener = (key, listener) => {
            window.addEventListener('storage', event => {
                if (event.key === key) listener(key, JSON.parse(event.oldValue!), JSON.parse(event.newValue!), true);
            });
        };
        window.GM_xmlhttpRequest = ({ url, onload }) => {
            if (localStorage.offline) return onload({ status: 503 });
            if (url.startsWith('https://api.github.com/')) {
                localStorage.indexRequests = Number(localStorage.indexRequests ?? 0) + 1;
                const list = [{ tag_name: 'v2.0.999-nightly', draft: true, prerelease: true },
                    { tag_name: 'v2.0.888-nightly', prerelease: false }, { tag_name: 'beta', prerelease: true }];
                if (nightly) list.push({ tag_name: 'v' + nightly.manifest.version + '-nightly', prerelease: true });
                return onload({ status: 200, responseText: JSON.stringify(list) });
            }
            const build = url.includes('/download/v2.0.4-nightly/') ? nightly : stable;
            const responseText = url.endsWith('manifest.json') ? JSON.stringify(build?.manifest) : build?.source;
            queueMicrotask(() => onload({ status: build ? 200 : 404, responseText }));
        };
        if (legacy) {
            new Function('GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_addStyle', 'unsafeWindow',
                nightly!.source)(GM_getValue, GM_setValue, GM_addValueChangeListener, undefined, window);
        } else new Function(loader)();
    }, { nightly: preview, stable: stableBuild, legacy, preference, loader: stable.loader! });
}

async function settings(page: Page) {
    await page.locator('#lssr-menu-link').click();
    await page.locator('#lssr-wtab-system').click();
    return page.locator('#lssr-channel');
}

test('only Stable builds the shared installer with the original identity and update URL', () => {
    const listing = (text: string) => text.split('\n').filter(line => /^\/\/ @((name|description)(:\S+)?|namespace|icon)\s/u.test(line));
    const published = readFileSync('leitstellenspiel-kartenlayout.user.js', 'utf8');
    const old = listing(published);
    const urls = (script: string) => script.match(/^\/\/ @(update|download)URL .+$/gmu);
    expect(urls(stable.loader!)).toEqual(urls(published));
    if (/^\/\/ @version +1\./m.test(published)) {
        const version = published.match(/^\/\/ @version +(\S+)/m)![1];
        expect(stable.manifest.version.localeCompare(version, 'en', { numeric: true })).toBeGreaterThan(0);
    }
    expect(old).toContain('// @name:de      LSS-Redesign');
    expect(old.some(line => line.startsWith('// @icon '))).toBe(true);
    expect(nightly.loader).toBeUndefined();
    expect(listing(stable.loader!)).toEqual(old);
    expect(stable.loader!.match(/^\/\/ @version .+$/gmu)).toEqual([`// @version      ${stable.manifest.version}`]);
});

test('Stable is the default and Nightly opt-in survives a missing preview', async ({ page }) => {
    await setup(page, stable, false, null, null);
    await page.goto('https://game.test/?lang=de');
    const select = await settings(page);
    await expect(select).toHaveValue('stable');
    await select.selectOption('nightly');
    await page.getByRole('button', { name: 'Übernehmen', exact: true }).click();
    await expect(page.getByText(/Bis eine neuere Nightly/)).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'stable');
    await expect(await settings(page)).toHaveValue('nightly');
});

test('a newer Stable supersedes an older prerelease while keeping the Nightly preference', async ({ page }) => {
    await setup(page, promoted);
    await page.goto('https://game.test/?lang=de');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-version', '2.0.5');
    await expect(await settings(page)).toHaveValue('nightly');
    await expect(page.getByText(/Bis eine neuere Nightly/)).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'stable');
});

test('one installer switches both ways on reload and keeps settings', async ({ page }) => {
    await setup(page, stable);
    await page.goto('https://game.test/?lang=de');
    const select = await settings(page);
    const apply = page.getByRole('button', { name: 'Übernehmen', exact: true });
    const html = page.locator('html');
    await expect(select).toHaveValue('nightly');
    await page.locator('#lssr-wtab-skins').click();
    await page.locator('#lssr-skin-game').check();
    await page.locator('#lssr-wtab-system').click();
    await select.focus();
    await select.selectOption('stable');
    await page.keyboard.press('Tab');
    await expect(apply).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Stable ist bereit.', { exact: false })).toBeVisible();
    await expect(html).toHaveAttribute('data-lssr-channel', 'nightly');
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-channel', 'stable');
    await expect(html).toHaveAttribute('data-lssr-version', '2.0.3');
    await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
    await settings(page);
    await select.selectOption('nightly');
    await apply.click();
    await expect(page.getByText('Nightly ist bereit.', { exact: false })).toBeVisible();
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-channel', 'nightly');
});

for (const [theme, width, fault] of [['light', 1280, 'missing'], ['dark', 900, 'invalid'], ['auto', 900, 'wrong channel']] as const) {
    test(`unavailable stable stays on nightly: ${fault}, ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await setup(page, fault === 'missing' ? null : fault === 'invalid' ? { ...stable, source: stable.source + '!' } : nightly);
        await page.goto(`https://game.test/?lang=de&theme=${theme}`);
        const select = await settings(page);
        await select.selectOption('stable');
        await page.getByRole('button', { name: 'Übernehmen', exact: true }).click();
        await expect(page.getByText(/Nightly bleibt ausgewählt/)).toBeVisible();
        await expect(select).toHaveValue('nightly');
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lssr2:release:channel')!))).toBe('nightly');
        expect(await page.locator('#lssr-wpanel-system').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
        const scan = await new AxeBuilder({ page }).include('#lssr-window').analyze();
        expect(scan.violations.map(v => v.id)).toEqual([]);
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'nightly');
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
    const status = second.locator('#lssr-wpanel-system section [role=status]');
    await expect(select).toHaveValue('stable');
    await expect(status).toContainText('Stable ist bereit');
    await select.selectOption('nightly');
    await expect(status).toBeEmpty();
    await select.selectOption('stable');
    await expect(status).toContainText('Stable ist bereit');
    await expect(second.locator('html')).toHaveAttribute('data-lssr-channel', 'nightly');
});

test('storage failure during startup leaves the native page usable without rejecting', async ({ page }) => {
    await page.evaluate(async loader => {
        window.GM_getValue = () => { throw new Error('Storage disabled'); };
        await (0, eval)(loader!);
    }, stable.loader);
    await expect(page.locator('html')).not.toHaveAttribute('data-lssr-v2', /.+/);
});

test('legacy Beta preference maps to Nightly and manual checks use the saved channel', async ({ page }) => {
    await setup(page, stable, false, 'beta');
    await page.goto('https://game.test/?lang=de');
    await expect(await settings(page)).toHaveValue('nightly');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'nightly');
    const toggle = page.getByRole('checkbox', { name: 'Automatisch nach Modul-Updates suchen' });
    await toggle.uncheck();
    await page.reload();
    await settings(page);
    await expect(toggle).not.toBeChecked();
    await page.getByRole('button', { name: 'Nach Updates suchen' }).click();
    await expect(page.getByText('Du nutzt die aktuelle Version.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Änderungsprotokoll' })).toHaveAttribute('href',
        'https://github.com/JanSuerth/LSS-Redesign/releases');
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
});

test('offline choices use verified copies and manual checks report failure', async ({ page }) => {
    await setup(page, stable);
    await page.goto('https://game.test/?lang=de');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-lssr-channel', 'nightly');
    await page.evaluate(() => localStorage.setItem('offline', '1'));
    for (const target of ['stable', 'nightly']) {
        await (await settings(page)).selectOption(target);
        await page.getByRole('button', { name: 'Übernehmen', exact: true }).click();
        await expect(page.getByText(/ist bereit\./)).toBeVisible();
        await page.reload();
        await expect(html).toHaveAttribute('data-lssr-channel', target);
    }
    await settings(page);
    await page.getByRole('button', { name: 'Nach Updates suchen' }).click();
    await expect(page.getByText(/Nightly bleibt ausgewählt/)).toBeVisible();
});

test('corrupt Nightly falls back to verified Stable offline and can be repaired', async ({ page }) => {
    await setup(page, stable);
    await page.goto('https://game.test/?lang=de');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-lssr-channel', 'nightly');
    const key = 'lssr2:release:nightly';
    await page.evaluate(key => {
        const entry = JSON.parse(localStorage[key]);
        entry.source += '!';
        localStorage[key] = JSON.stringify(entry);
        localStorage.offline = '1';
    }, key);
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-version', '2.0.3');
    await expect(await settings(page)).toHaveValue('nightly');
    await expect(page.getByText(/Bis eine neuere Nightly/)).toBeVisible();
    await page.evaluate(key => {
        localStorage.removeItem('offline');
        localStorage.removeItem(key + ':checked');
    }, key);
    await page.reload();
    await expect.poll(() => page.evaluate(key => !JSON.parse(localStorage[key]).source.endsWith('!'), key)).toBe(true);
    await page.reload();
    await expect(html).toHaveAttribute('data-lssr-channel', 'nightly');
    expect(await page.evaluate(() => localStorage.indexRequests)).toBe('1');
    await settings(page);
    await page.getByRole('button', { name: 'Nach Updates suchen' }).click();
    await expect.poll(() => page.evaluate(() => localStorage.indexRequests)).toBe('2');
});

test('the signed changelog opens once across tabs and stays available offline after promotion', async ({ context, page }) => {
    const notes = ['A change (#159).', 'Show <strong>text</strong> literally.'];
    const preview = await sign('nightly', '2.0.4', notes);
    const release = await sign('stable', '2.0.4', notes);
    const url = 'https://game.test/?lang=en&theme=dark';
    await setup(page, stable, false, 'nightly', preview);
    await page.goto(url);
    const panel = page.locator('#lssr-wpanel-changelog');
    await expect(panel).toBeVisible();
    await expect(panel.locator('li')).toHaveText(notes);
    await expect(panel.locator('strong')).toHaveCount(0);
    await expect(panel.getByRole('link')).toHaveAttribute('href', 'https://github.com/JanSuerth/LSS-Redesign/releases/tag/v2.0.4-nightly');
    await expect(page.getByRole('tab', { name: 'Changelog' })).toBeFocused();
    expect((await new AxeBuilder({ page }).include('#lssr-window').analyze()).violations.map(v => v.id)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#lssr-menu-link')).toBeFocused();
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);

    const other = await context.newPage();
    await setup(other, stable, false, 'nightly', preview);
    await other.goto(url);
    await expect(other.locator('#lssr-menu-link')).toBeVisible();
    // Queued behind the module's own request, so its decision has been made.
    await other.evaluate(() => navigator.locks.request('lssr-changelog', () => {}));
    await expect(other.locator('#lssr-window')).toHaveCount(0);
    await other.close();

    await page.evaluate(build => {
        localStorage.setItem('lssr2:release:stable', JSON.stringify(build));
        localStorage.offline = '1';
    }, { manifest: release.manifest, source: release.source });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'stable');
    await expect(page.locator('#lssr-menu-link')).toBeVisible();
    await page.evaluate(() => navigator.locks.request('lssr-changelog', () => {}));
    await expect(page.locator('#lssr-window')).toHaveCount(0);
    await page.locator('#lssr-menu-link').click();
    await page.keyboard.press('End');
    await expect(panel.locator('li')).toHaveText(notes);
    await expect(panel.getByRole('link')).toHaveAttribute('href', 'https://github.com/JanSuerth/LSS-Redesign/releases/tag/v2.0.4');

    const updated = await sign('stable', '2.0.5', [...notes, 'Another change.']);
    await page.evaluate(build => localStorage.setItem('lssr2:release:stable', JSON.stringify(build)),
        { manifest: updated.manifest, source: updated.source });
    await page.reload();
    await expect(panel).toBeVisible();
    await expect(panel.locator('li').last()).toHaveText('Another change.');
});

test('new notes wait until the overview is visible', async ({ page }) => {
    const preview = await sign('nightly', '2.0.4', ['A change.']);
    await page.addInitScript(() => {
        let hidden = true;
        Object.defineProperty(document, 'hidden', { get: () => hidden });
        addEventListener('fixture-show', () => {
            hidden = false;
            document.dispatchEvent(new Event('visibilitychange'));
        });
    });
    await setup(page, stable, false, 'nightly', preview);
    await page.goto('https://game.test/?lang=de');
    await expect(page.locator('#lssr-menu-link')).toBeVisible();
    await page.evaluate(() => navigator.locks.request('lssr-changelog', () => {}));
    await expect(page.locator('#lssr-window')).toHaveCount(0);
    await page.evaluate(() => dispatchEvent(new Event('fixture-show')));
    await expect(page.locator('#lssr-wpanel-changelog')).toBeVisible();
});

test('an empty release opens only on request', async ({ page }) => {
    await setup(page, stable, false, 'stable');
    await page.goto('https://game.test/?lang=de');
    await expect(page.locator('#lssr-menu-link')).toBeVisible();
    await expect(page.locator('#lssr-window')).toHaveCount(0);
    await page.locator('#lssr-menu-link').click();
    await page.getByRole('tab', { name: 'Änderungsprotokoll' }).click();
    await expect(page.locator('#lssr-wpanel-changelog')).toContainText('keine neuen Änderungen');
});
