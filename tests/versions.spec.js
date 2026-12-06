import { test, expect } from '@playwright/test';
import { prepare, version as layoutVersion } from './harness.js';

async function openPicker(page) {
    await page.locator('.lssw-view > summary').click();
    await expect(page.locator('#lssw-version-select option[value="1.8.4"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Refresh version list', exact: true })).toBeEnabled();
}
async function choose(page, value) {
    await page.locator('#lssw-version-select').selectOption(value);
    await Promise.all([
        page.waitForEvent('load'),
        page.getByRole('button', { name: 'Apply and reload', exact: true }).click(),
    ]);
    await expect(page.locator('.lssw-workspace')).toBeVisible();
}

test('catalog requests wait for the version picker to open', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const catalogRequests = () => harness.requests.filter(request => request.path === '/layout-catalog.json');
    const mission = await context.newPage();
    await mission.goto('https://game.test/frame');
    const frame = mission.frameLocator('iframe');
    await expect(frame.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await page.goto('https://game.test/');
    await expect(page.locator('.lssw-choices #lssw-version-picker')).toBeAttached();
    expect(await page.evaluate(() => window.__transportRequests.some(({ url }) => url.endsWith('/layout-catalog.json')))).toBe(false);
    expect(await frame.locator('html').evaluate(() =>
        window.__transportRequests.some(({ url }) => url.endsWith('/layout-catalog.json')))).toBe(false);
    await openPicker(page);
    expect(catalogRequests()).toHaveLength(1);
    await frame.locator('html').evaluate(() => window.__menuCommands.get('LSS-Redesign · Layout version')());
    await expect(frame.getByRole('dialog')).toBeVisible();
    await expect(frame.locator('#lssw-version-select option[value="1.8.4"]')).toHaveCount(1);
    expect(catalogRequests()).toHaveLength(2);
    await page.getByRole('button', { name: 'Refresh version list', exact: true }).click();
    await expect.poll(() => catalogRequests().length).toBe(3);
    expect(harness.unexpected).toEqual([]);
});

for (const version of ['1.8.4', '1.8.5']) {
    test(`select actual ${version}, persist, load missions and return to automatic`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto('https://game.test/');
        await openPicker(page);
        await choose(page, version);
        await openPicker(page);
        await expect(page.locator('#lssw-version-picker [role="status"]')).toContainText(`Active: ${version} (GitHub Pages)`);
        await expect(page.locator('.lssw-versions dd').first()).toHaveText(version);
        await page.reload();
        await openPicker(page);
        await expect(page.locator('#lssw-version-select')).toHaveValue(version);
        harness.upgradeInstaller('1.8.7');
        await page.reload();
        await openPicker(page);
        await expect(page.locator('#lssw-version-select')).toHaveValue(version);
        await expect(page.locator('.lssw-versions dd').first()).toHaveText(version);
        const mission = await context.newPage();
        await mission.goto('https://game.test/frame');
        await expect(mission.frameLocator('iframe').locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toBeVisible();
        await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
        await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
        await page.locator('.lssw-view > summary').click();
        await choose(page, 'auto');
        await openPicker(page);
        await expect(page.locator('#lssw-version-select')).toHaveValue('auto');
        await expect(page.locator('.lssw-versions dd').first()).toHaveText(layoutVersion);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('selection is per origin, notifies existing tabs, and never reloads them', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const second = await context.newPage(), other = await context.newPage();
    await Promise.all([page.goto('https://game.test/'), second.goto('https://game.test/'), other.goto('https://other-game.test/')]);
    await expect(second.locator('.lssw-workspace')).toBeVisible();
    await openPicker(page);
    await choose(page, '1.8.4');
    await openPicker(second);
    await expect(second.locator('#lssw-version-picker [role="status"]')).toContainText('Applies on the next page load');
    await expect(second.locator('.lssw-versions dd').first()).toHaveText(layoutVersion);
    await second.reload();
    await openPicker(second);
    await expect(second.locator('.lssw-versions dd').first()).toHaveText('1.8.4');
    await openPicker(other);
    await expect(other.locator('#lssw-version-select')).toHaveValue('auto');
    expect(harness.unexpected).toEqual([]);
});

for (const failure of ['catalogFailure', 'tamperCatalog']) {
    test(`${failure}: only verified embedded choices remain usable`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, [failure]: true });
        await page.goto('https://game.test/');
        await openPicker(page);
        await expect(page.locator('#lssw-version-picker')).toContainText('Online list unavailable');
        await expect(page.locator('#lssw-version-select option[value="9.9.9"]')).toHaveCount(0);
        await choose(page, '1.8.4');
        await expect(page.locator('.lssw-versions dd').first()).toHaveText('1.8.4');
        expect(harness.unexpected).toEqual([]);
    });
}

test('failed pinned module reports actual fallback and menu can restore automatic', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, initialSelection: '1.8.4', badPinnedModule: true });
    await page.goto('https://game.test/');
    await openPicker(page);
    await expect(page.locator('#lssw-version-picker')).toContainText('selected version could not load');
    await expect(page.locator('#lssw-version-picker [role="status"]')).toContainText(`Active: ${layoutVersion} (Bundled)`);
    // Recovery must not depend on the layout's own View menu.
    await page.evaluate(() => {
        document.querySelector('.lssw-view').remove();
        window.__menuCommands.get('LSS-Redesign · Layout version')();
    });
    await expect(page.getByRole('dialog')).toBeVisible();
    await choose(page, 'auto');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    expect(harness.unexpected).toEqual([]);
});

test('tampered stored selection cannot load a downgrade', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, invalidSelection: true });
    await page.goto('https://game.test/');
    await openPicker(page);
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'bundled');
    expect(harness.requests.some(request => request.path.startsWith('/layouts/'))).toBe(false);
    await expect(page.locator('#lssw-version-picker')).toContainText('selected version could not load');
});

test('installer updates remain available while an older layout is pinned', async ({ context, page }) => {
    await prepare(context, { bridge: true, initialSelection: '1.8.4', packageAvailable: true });
    await page.goto('https://game.test/');
    await expect(page.locator('.lssw-update-notice a')).toBeVisible();
    await expect(page.locator('.lssw-versions dd').first()).toHaveText('1.8.4');
});

for (const badModule of [false, true]) {
    test(`installer update notice is shown once per origin (${badModule ? 'bundled' : 'Pages'})`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, badModule, packageAvailable: true });
        const runtime = badModule ? 'bundled' : 'pages';
        for (const origin of ['https://game.test', 'https://other-game.test']) {
            harness.saved[`${origin}:changelogVersion`] = layoutVersion;
        }

        await page.goto('https://game.test/');
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', runtime);
        await expect(page.getByRole('link', { name: 'Open update in Tampermonkey' })).toBeVisible();
        await page.reload();
        await expect(page.locator('.lssw-choices button').filter({ hasText: 'Update available' })).toBeAttached();
        await expect(page.locator('#lssw-changelog')).toBeHidden();

        const other = await context.newPage();
        await other.goto('https://other-game.test/');
        await expect(other.locator('html')).toHaveAttribute('data-lssw-runtime', runtime);
        await expect(other.getByRole('link', { name: 'Open update in Tampermonkey' })).toBeVisible();
        expect(harness.requests.filter(request => request.path === '/installer.user.js')).toHaveLength(1);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('manual update check accepts a valid Pages release older than the bundled layout', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, pagesReleaseVersion: '1.8.5' });
    await page.goto('https://game.test/');
    await page.locator('.lssw-view > summary').click();
    await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
    await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('manual update checks preserve the pinned module failure cooldown', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, initialSelection: '1.8.4', badPinnedModule: true });
    await page.goto('https://game.test/');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    const pinnedRequests = () => harness.requests.filter(request => request.path.startsWith('/layouts/1.8.4-'));
    const attemptsBeforeCheck = pinnedRequests().length;
    await page.locator('.lssw-view > summary').click();
    await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
    await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
    await page.reload();
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    expect(pinnedRequests()).toHaveLength(attemptsBeforeCheck);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Pages bridge validates and watches the per-origin UI language', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const result = await page.evaluate(() => {
        const key = `${location.origin}:oberflaechenSprache`;
        const target = document.getElementById('lss-redesign-pages-runtime');
        const changes = [];
        target.addEventListener('lssw-pages-change', event => {
            if (event.detail === key) changes.push(event.detail);
        });
        function call(...args) {
            delete target.dataset.lsswReply;
            target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
            return JSON.parse(target.dataset.lsswReply ?? 'null');
        }
        call('watch', key);
        const valid = ['auto', 'de', 'en', 'nl'].map(value => {
            call('set', key, value);
            return call('get', key);
        });
        const afterInvalid = ['fr', 'DE', 'nl-NL', true, null, ['nl']].map(value => {
            call('set', key, value);
            return call('get', key);
        });
        call('set', 'oberflaechenSprache', 'de');
        call('set', 'https://other-game.test:oberflaechenSprache', 'de');
        return { valid, afterInvalid, changes };
    });
    const key = 'https://game.test:oberflaechenSprache';
    expect(result.valid).toEqual(['auto', 'de', 'en', 'nl']);
    expect(result.afterInvalid).toEqual(Array(6).fill('nl'));
    expect(result.changes).toEqual(Array(4).fill(key));
    await expect.poll(() => harness.saved[key]).toBe('nl');
    expect(harness.saved.oberflaechenSprache).toBeUndefined();
    expect(harness.saved['https://other-game.test:oberflaechenSprache']).toBeUndefined();
});

test('picker and installer menu follow the game language on an English browser', async ({ context, page }) => {
    await prepare(context, { bridge: true });
    await page.goto('https://game.test/?lang=NL_nl');
    await page.locator('.lssw-view > summary').click();
    await expect(page.getByRole('combobox', { name: 'Lay-outversie', exact: true })).toBeVisible();
    await expect(page.locator('#lssw-version-picker')).toHaveAttribute('lang', 'nl');
    const menuLabels = await page.evaluate(() => [...window.__menuCommands.keys()]);
    expect(menuLabels).toEqual(expect.arrayContaining([
        'LSS-Redesign · Lay-outversie', 'Weergave · Kaartindeling',
        'Weergave · Alleen stijl', 'Weergave · Oorspronkelijke weergave',
    ]));
});

test('picker and installer menu use the saved UI language for its origin', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved['https://game.test:oberflaechenSprache'] = 'de';
    await page.goto('https://game.test/?lang=nl');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await page.evaluate(() => window.__menuCommands.get('LSS-Redesign · Layout-Version')());
    const dialog = page.getByRole('dialog', { name: 'Layout-Version' });
    await expect(dialog).toHaveAttribute('lang', 'de');
    await expect(dialog.getByRole('combobox', { name: 'Layout-Version', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => window.__menuCommands.has('Ansicht · Kartenlayout'))).toBe(true);

    await page.goto('https://other-game.test/?lang=nl');
    await page.locator('.lssw-view > summary').click();
    await expect(page.getByRole('combobox', { name: 'Lay-outversie', exact: true })).toBeVisible();
    await expect(page.locator('#lssw-version-picker')).toHaveAttribute('lang', 'nl');
});

test('choosing a language in the view menu switches the layout and the picker without a reload', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/?lang=nl');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const close = page.locator('.lssw-changelog-header button');
    if (await close.isVisible()) await close.click();
    await page.locator('.lssw-view > summary').click();
    await expect(page.getByRole('combobox', { name: 'Lay-outversie', exact: true })).toBeVisible();
    await page.locator('.lssw-language-options button', { hasText: 'Deutsch' }).click();
    await expect.poll(() => harness.saved['https://game.test:oberflaechenSprache']).toBe('de');
    await expect(page.locator('.lssw-view > summary')).toHaveText('Ansicht');
    await expect(page.getByRole('combobox', { name: 'Layout-Version', exact: true })).toBeVisible();
    await expect(page.locator('#lssw-version-picker')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('button', { name: 'Übernehmen und neu laden', exact: true })).toBeVisible();
    // The Tampermonkey commands are renamed in place: same count, no Dutch leftovers.
    await expect.poll(() => page.evaluate(() => [...window.__menuCommands.keys()].sort())).toEqual([
        'Ansicht · Kartenlayout', 'Ansicht · Nur Optik', 'Ansicht · Originalansicht', 'LSS-Redesign · Layout-Version',
    ]);
    expect(harness.unexpected).toEqual([]);
});

test('picker supports keyboard, narrow dark layout and German browser fallback', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 900 } });
    const harness = await prepare(context, { bridge: true });
    harness.saved['https://game.test:oberflaechenSprache'] = 'invalid';
    const page = await context.newPage();
    await page.goto('https://game.test/?lang=fr&theme=dark');
    await page.locator('.lssw-view > summary').click();
    await expect(page.getByRole('combobox', { name: 'Layout-Version', exact: true })).toBeVisible();
    await expect(page.locator('#lssw-version-picker')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('button', { name: 'Versionsliste aktualisieren', exact: true })).toBeEnabled();
    await page.getByRole('combobox', { name: 'Layout-Version', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#lssw-version-select')).toHaveCSS('background-color', 'rgb(36, 44, 55)');
    await context.close();
});

test('German changelog opens once for players who saw an older version', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'de-DE' });
    const harness = await prepare(context);
    const seenKey = 'https://game.test:changelogVersion';
    harness.saved[seenKey] = '1.8.6';
    const page = await context.newPage();
    await page.goto('https://game.test/?lang=de');

    const changelog = page.locator('.lssw-changelog');
    await expect(changelog.getByRole('heading', { name: layoutVersion, exact: true })).toBeVisible();
    await expect(changelog.locator('.lssw-changelog-notes > section li').first()).not.toBeEmpty();
    await changelog.getByText('Frühere Versionen', { exact: true }).click();
    await expect(changelog.getByRole('heading', { name: '1.8.6', exact: true })).toBeVisible();
    await expect.poll(() => harness.saved[seenKey]).toBe(layoutVersion);
    await page.reload();
    await expect(changelog).toBeHidden();
    await context.close();
});
test('a slow verified module still starts in Automatic after a previous load failure', async ({ context, page }) => {
    const gameOrigin = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, {
        bridge: true, gameOrigin, moduleDelay: 1100, recentAutomaticFailure: true,
    });
    await page.goto(`${gameOrigin}/frame?kind=own`, { waitUntil: 'domcontentloaded' });
    const mission = page.frameLocator('iframe');
    await expect(mission.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(mission.locator('#missionH1')).toBeVisible();
    expect(harness.requests.some(({ path }) => path.startsWith('/layouts/'))).toBe(true);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});
