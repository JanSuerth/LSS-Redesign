import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';
import { fileURLToPath } from 'node:url';

for (const language of ['en', 'de']) {
    for (const framed of [false, true]) {
        for (const width of [390, 1280]) {
            test(`mission: ${language}, ${framed ? 'frame' : 'standalone'}, ${width}px`, async ({ context, page }) => {
                const harness = await prepare(context);
                await page.setViewportSize({ width, height: 900 });
                await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?lang=${language}&theme=auto&sticky=1`);
                const view = framed ? page.frameLocator('iframe') : page;
                const facts = view.locator('.lssw-scheduled-facts');
                await expect(facts).toBeVisible();
                await expect(facts.locator('dt')).toHaveText(language === 'de' ? ['Beginn in', 'Dauer', 'Verdienst'] : ['Starts in', 'Duration', 'Reward']);
                const countdown = facts.locator('span');
                const before = Number(await countdown.textContent());
                await expect.poll(async () => Number(await countdown.textContent())).toBeLessThan(before);
                const frame = framed ? page.frames().find(frame => frame.url().includes('/missions/')) : page.mainFrame();
                expect(await countdown.evaluate(node => node === window.__nativeCountdown)).toBe(true);
                await expect.poll(() => frame.evaluate(() => window.__stickyResizes)).toBeGreaterThan(0);
                await view.locator('.lssw-scheduled-mission summary').click();
                await expect(view.locator('.lssw-scheduled-requirements dd')).toHaveText('2');
                await view.getByRole('button', { name: 'Native dispatch control', exact: true }).click();
                expect(await frame.evaluate(() => window.__nativeActions)).toBe(1);
                await page.emulateMedia({ colorScheme: 'dark' });
                await expect(view.locator('body')).toHaveClass(/dark/);
                await expect(view.locator('.mission_header_info')).toHaveCSS('background-color', 'rgb(36, 44, 55)');
                await page.emulateMedia({ colorScheme: 'light' });
                await expect(view.locator('.mission_header_info')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
                expect(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
                const boxes = await view.locator('#col_left, #col_right').evaluateAll(nodes => nodes.map(node => {
                    const r = node.getBoundingClientRect(); return { x: r.x, y: r.y };
                }));
                if (width >= 1080) expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(2);
                else expect(boxes[1].y).toBeGreaterThan(boxes[0].y);
                await frame.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
                await expect(facts).toHaveCount(0);
                await expect(view.locator('#col_left > span')).toBeVisible();
                expect(await view.locator('#col_left > span').evaluate(node => node === window.__nativeCountdown)).toBe(true);
                await frame.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
                await expect(facts).toBeVisible();
                await expect(view.locator('[data-native-action]')).toHaveCount(3);
                expect(harness.errors).toEqual([]);
                expect(harness.unexpected).toEqual([]);
            });
        }
    }
}

for (const bridge of [false, true]) {
    test(`overview: native controls, keyboard tabs, resize and restore (${bridge ? 'Pages' : 'bundled'})`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge });
        await page.goto('https://game.test/');
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.getByRole('button', { name: 'Native mission control' }).click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
        await page.getByRole('tab', { name: 'Missions' }).focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.getByRole('tab', { name: 'Buildings' })).toBeFocused();
        await page.getByRole('button', { name: 'Native building control' }).click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(2);
        await expect.poll(() => page.evaluate(() => window.__mapResizes)).toBeGreaterThan(0);
        await page.setViewportSize({ width: 390, height: 900 });
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('#native-overview > #map_outer')).toBeVisible();
        await expect(page.locator('#main_container > footer')).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.locator('.lssw-view > summary').click();
        await page.getByRole('button', { name: 'Original view', exact: true }).click();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test(`preferences: tabs, reload, mission frame and origin isolation (${bridge ? 'Pages' : 'bundled'})`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge });
        const second = await context.newPage();
        const other = await context.newPage();
        const mission = await context.newPage();
        await Promise.all([page.goto('https://game.test/'), second.goto('https://game.test/'), other.goto('https://other-game.test/'), mission.goto('https://game.test/frame')]);
        await expect(second.locator('.lssw-workspace')).toBeVisible();
        await expect(other.locator('.lssw-workspace')).toBeVisible();
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toBeVisible();
        await page.locator('.lssw-view > summary').click();
        await page.getByRole('button', { name: 'Wide', exact: true }).click();
        await expect(second.locator('.lssw-workspace')).toHaveAttribute('data-width', 'wide');
        await second.locator('.lssw-view > summary').click();
        await expect(second.getByRole('button', { name: 'Wide', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await expect(other.locator('.lssw-workspace')).toHaveAttribute('data-width', 'standard');
        await page.getByLabel('Show key details in the header', { exact: true }).uncheck();
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toHaveCount(0);
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-mission')).toBeVisible();
        await page.getByRole('button', { name: 'Original view', exact: true }).click();
        await expect(second.locator('.lssw-workspace')).toHaveCount(0);
        await expect(mission.frameLocator('iframe').locator('body')).not.toHaveClass(/lssw-mission/);
        await expect(other.locator('.lssw-workspace')).toBeVisible();
        await second.reload();
        await expect(second.locator('.lssw-view')).toBeVisible();
        await expect(second.locator('.lssw-workspace')).toHaveCount(0);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('Pages bridge queues a manual follow-up and keeps request throttling', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, holdFirstUpdate: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect.poll(() => harness.requests.filter(r => r.path === '/installer.user.js').length).toBe(1);
    await page.locator('.lssw-view > summary').click();
    await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
    harness.releaseFirstUpdate();
    await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
    const updates = await page.evaluate(() => window.__transportRequests.filter(r => r.url.endsWith('/installer.user.js')));
    expect(updates).toHaveLength(2);
    expect(updates[1].at - updates[0].at).toBeGreaterThanOrEqual(1000);
    expect(harness.requests.some(r => r.path === '/layout-release.json')).toBe(true);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('invalid module integrity falls back to the bundled layout', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, badModule: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'bundled');
    await expect(page.locator('.lssw-workspace')).toHaveCount(1);
    expect(harness.unexpected).toEqual([]);
});

test('live observer reports structure without account text or game actions', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?sticky=1');
    await expect(page.locator('.lssw-scheduled-facts')).toBeVisible();
    await page.addScriptTag({ path: fileURLToPath(new URL('../src/behavior-probe.js', import.meta.url)) });
    await page.evaluate(() => window.__menuCommands.get('LSS-Redesign · Check this view')());
    const text = await page.getByRole('textbox', { name: 'Copyable behavior report' }).inputValue();
    const report = JSON.parse(text);
    expect(report.view).toBe('mission');
    expect(report.checks.find(check => check.name === 'countdown-changing').status).toBe('pass');
    expect(report.checks.find(check => check.name === 'sticky-header-spacer').status).toBe('pass');
    expect(text).not.toContain('Training exercise');
    expect(text).not.toContain('/missions/');
    expect(text).not.toContain('1,000');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.requests).toEqual([]);
    expect(harness.unexpected).toEqual([]);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('#lssw-behavior-report')).toHaveCount(0);
});

test('individual switches restore native requirements and keep unrelated features enabled', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const mission = await context.newPage();
    await page.goto('https://game.test/');
    await mission.goto('https://game.test/missions/1');
    await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
    await page.locator('.lssw-view > summary').click();
    for (const [label, target, className] of [
        ['Restyle mission cards', page, 'lssw-mission-cards'],
        ['Restyle game buttons', mission, 'lssw-game-buttons'],
        ['Rearrange dispatch rules and vehicle list', mission, 'lssw-mission-columns'],
    ]) {
        const toggle = page.getByLabel(label, { exact: true });
        await toggle.uncheck();
        await expect(target.locator('body')).not.toHaveClass(new RegExp(className));
        await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
        await toggle.check();
        await expect(target.locator('body')).toHaveClass(new RegExp(className));
    }
    await page.getByLabel('Collapsible vehicle requirements', { exact: true }).uncheck();
    await expect(mission.locator('.lssw-scheduled-mission')).toHaveCount(0);
    await expect(mission.locator('#col_left')).toContainText('Required vehicles: 2');
    await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
    await page.getByLabel('Collapsible vehicle requirements', { exact: true }).check();
    await expect(mission.locator('.lssw-scheduled-mission')).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Pages bridge rejects writes outside the current origin and malformed preferences', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await page.evaluate(() => {
        const target = document.getElementById('lss-redesign-pages-runtime');
        for (const args of [
            ['set', 'https://other-game.test:ansichtsmodus', 'off'],
            ['set', `${location.origin}:seitenleistenbreite`, 'invalid'],
            ['set', 'unrelated-setting', true],
        ]) target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
    });
    expect(harness.saved['https://other-game.test:ansichtsmodus']).toBeUndefined();
    expect(harness.saved['https://game.test:seitenleistenbreite']).toBeUndefined();
    expect(harness.saved['unrelated-setting']).toBeUndefined();
    await expect(page.locator('.lssw-workspace')).toHaveAttribute('data-width', 'standard');
});

for (const width of [390, 1280]) {
    for (const theme of ['light', 'dark', 'auto']) {
        test(`theme follows game: ${theme}, ${width}px`, async ({ context, page }) => {
            const harness = await prepare(context);
            await page.setViewportSize({ width, height: 900 });
            // Deliberately disagree with explicit game settings.
            await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
            await page.goto(`https://game.test/?theme=${theme}`);
            const changelogClose = page.locator('.lssw-changelog-header button');
            if (await changelogClose.isVisible()) await changelogClose.click();
            const card = page.locator('.missionSideBarEntry > .panel');
            const button = page.getByRole('button', { name: 'Native mission control' });
            const dark = 'rgb(36, 44, 55)';
            const light = 'rgb(255, 255, 255)';
            await expect(card).toHaveCSS('background-color', theme === 'light' ? light : dark);
            await expect(button).toHaveCSS('background-color', theme === 'light' ? light : dark);
            // Native runtime setting changes must apply without reload or replacing controls.
            await button.evaluate(node => { window.__themeControl = node; });
            await page.evaluate(() => { document.body.classList.add('bright', 'dark'); });
            await expect(card).toHaveCSS('background-color', light);
            await page.evaluate(() => document.body.classList.remove('bright'));
            await expect(card).toHaveCSS('background-color', dark);
            await expect(button).toHaveCSS('background-color', dark);
            expect(await button.evaluate(node => node === window.__themeControl)).toBe(true);
            await button.click();
            expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });
    }
}
