import { test, expect } from '@playwright/test';
import { openView, prepare, version as layoutVersion } from './harness.ts';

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
    await openView(page, 'news');
    await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
    await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Pages bridge validates and watches the per-origin UI language', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const result = await page.evaluate(() => {
        const key = `${location.origin}:oberflaechenSprache`;
        const target = document.getElementById('lss-redesign-pages-runtime')!;
        const changes: string[] = [];
        target.addEventListener('lssw-pages-change', event => {
            const { detail } = event as CustomEvent<string>;
            if (detail === key) changes.push(detail);
        });
        function call(...args: unknown[]) {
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

test('installer menu follows the game language on an English browser and offers no version choice', async ({ context, page }) => {
    await prepare(context, { bridge: true });
    await page.goto('https://game.test/?lang=NL_nl');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect.poll(() => page.evaluate(() => [...window.__menuCommands.keys()].sort())).toEqual([
        'Weergave · Alleen stijl', 'Weergave · Kaartindeling', 'Weergave · Oorspronkelijke weergave',
    ]);
    await expect(page.locator('#lssw-version-picker')).toHaveCount(0);
});

test('a layout version pinned by an older installer returns to Automatic', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, initialSelection: '1.8.4' });
    harness.saved['lssw-layout-catalog-v1'] = { schema: 1, releases: [] };
    harness.saved['lssw-pages-load-failure-v1:https://game.test'] = { version: '1.8.4', at: Date.now() };
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(page.locator('.lssw-versions dd').first()).toHaveText(layoutVersion);
    expect(harness.requests.some(request => request.path.startsWith('/layouts/1.8.4-'))).toBe(false);
    await expect.poll(() => harness.saved['https://game.test:lssw-layout-selection-v1']).toBeNull();
    expect(harness.saved['lssw-layout-catalog-v1']).toBeNull();
    expect(harness.saved['lssw-pages-load-failure-v1:https://game.test']).toBeNull();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('choosing a language in the view menu switches the layout and the menu without a reload', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/?lang=nl');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const close = page.locator('.lssw-changelog-header button');
    if (await close.isVisible()) await close.click();
    await openView(page, 'settings');
    await page.locator('.lssw-language-options button', { hasText: 'Deutsch' }).click();
    await expect.poll(() => harness.saved['https://game.test:oberflaechenSprache']).toBe('de');
    await expect(page.locator('#lssw-tab-view')).toHaveAccessibleName('LSSR');
    // The Tampermonkey commands are renamed in place: same count, no Dutch leftovers.
    await expect.poll(() => page.evaluate(() => [...window.__menuCommands.keys()].sort())).toEqual([
        'Ansicht · Kartenlayout', 'Ansicht · Nur Optik', 'Ansicht · Originalansicht',
    ]);
    expect(harness.unexpected).toEqual([]);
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
