import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test('SimModus uses a live state, original title and keyboard-accessible information rail', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&unitTables&vehicleNeeds&gameFrame');
    const title = await page.locator('#missionH1').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    await expect(page.locator('.mw-sim-left #missionH1')).toBeVisible();
    await expect(page.locator('.mw-sim-state')).toHaveText('In Bearbeitung');
    await page.locator('#mission_general_info').evaluate(el => {
        el.querySelector('#missionH1')!.setAttribute('title', 'Heute 13:06');
        el.append(Object.assign(document.createElement('a'), { href: '/profile/2', textContent: 'Testteam' }));
    });
    await expect(page.locator('.mw-sim-meta')).toHaveText('13:06 · Testteam');
    await page.locator('#missing_text').evaluate(node => { node.setAttribute('hidden', ''); });
    await expect(page.locator('.mw-sim-state')).toHaveText('Bedarf erfüllt');
    await page.setViewportSize({ width: 828, height: 637 });
    const opener = page.locator('.mw-sim-rail button').first();
    await expect(opener).toBeVisible();
    await expect(page.locator('.mw-sim-left')).toBeHidden();
    await opener.press('Enter');
    await expect(page.locator('.mw-sim-left #missionH1')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(page.locator('.mw-sim-left')).toBeHidden();
    await page.selectOption('#mw-layout', 'native');
    expect(await page.locator('.mission_header_info #missionH1').evaluate((node, source) => node === source, title)).toBe(true);
    await expect(page.locator('.mw-sim-state')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus follows game metadata, keeps the profile and offers a safe station link', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&vehicleNeeds&missionMeta&missionType=1&overlays=abc&shared&liveBar');
    const general = page.locator('#mission_general_info');
    await general.evaluate(el => {
        el.setAttribute('data-generating-building-id', '3');
        el.append(Object.assign(document.createElement('a'), { href: '/profile/2', textContent: 'Testteam' }));
    });
    const author = await general.locator('a[href^="/profile/"]').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const info = page.locator('.mw-sim-left .mw-live[data-panel=info]');
    await expect(page.locator('.mw-sim-number')).toHaveText('#1');
    await expect(page.locator('.mw-sim-meta')).toHaveText('20:59 · Testteam');
    await expect(info.locator('[data-field=sharing]')).toHaveText('Freigegeben');
    await expect(info.locator('[data-field=origin] a')).toHaveAttribute('href', '/buildings/3');
    await expect(info.locator('[data-field=overlay]')).toHaveText('Aktiv');
    await expect(info.locator('[data-field=overlay]')).toHaveAttribute('title', 'ABC');
    await general.evaluate(el => el.setAttribute('data-additive-overlays', 'xyz'));
    await expect(info.locator('[data-field=overlay]')).toHaveAttribute('title', 'XYZ');
    await page.locator('#missionH1').evaluate(el => el.setAttribute('data-original-title', 'Heute 21:03'));
    await expect(page.locator('.mw-sim-meta')).toHaveText('21:03 · Testteam');
    await page.setViewportSize({ width: 760, height: 680 });
    await expect(page.locator('#dispatch_buttons')).toBeVisible();
    expect((await page.locator('.mw-stage > .mission_header_info').boundingBox())!.height).toBeLessThan(50);
    const tabs = await page.locator('#mission-form #tabs').boundingBox();
    const buttons = await page.locator('#dispatch_buttons').boundingBox();
    expect(buttons!.y + buttons!.height).toBeLessThanOrEqual(tabs!.y + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.selectOption('#mw-layout', 'native');
    await expect(page.locator('.mw-sim-meta,.mw-sim-number')).toHaveCount(0);
    expect(await author!.evaluate(node => node.isConnected)).toBe(true);
    await general.evaluate(el => el.setAttribute('data-generating-building-id', '../invalid'));
    await page.selectOption('#mw-layout', 'sim');
    await expect(info.locator('[data-field=origin]')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus keeps native navigation counts and planned times readable at laptop widths', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    const header = page.locator('.mw-stage > .mission_header_info');
    for (const planned of [false, true]) {
        await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&missionMeta&liveBar&shared'
            + (planned ? '&scheduled&theme=dark' : ''));
        await page.selectOption('#mw-layout', 'sim');
        // Standalone game pages replace the navigation with links containing only arrows and counters.
        await header.evaluate(el => {
            el.querySelector('.mw-sim-number')!.textContent = '#1234567890';
            const progress = el.querySelector('#mission_progress_info')!;
            if (!progress.classList.contains('mw-waiting')) {
                progress.append(Object.assign(document.createElement('span'), { id: 'mission_countdown_sample', textContent: '00:12:34' }));
            }
            const nav = el.querySelector('.mw-navigation')!;
            nav.replaceChildren(...['previous', 'next'].map(direction => {
                const link = document.createElement('a');
                link.id = 'mission_' + direction + '_mission_btn';
                link.href = '#';
                link.append(Object.assign(document.createElement('span'), { className: 'badge', textContent: '124' }));
                return link;
            }));
        });
        for (const width of [1280, 1024, 960, 760]) {
            await page.setViewportSize({ width, height: 800 });
            await expect(header.locator('.mw-navigation .badge:visible')).toHaveCount(2);
            await expect(header.locator('#mw-layout')).toBeVisible();
            await expect(header.locator('#mw-edit')).toBeVisible();
            expect((await header.boundingBox())!.height, String(width)).toBeLessThan(planned && width === 760 ? 65 : 42);
            expect(await header.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
            const progress = header.locator('#mission_progress_info');
            expect(await progress.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
            if (planned) expect((await progress.locator('.mw-planned').boundingBox())!.height).toBeLessThan(25);
            else await expect(progress.locator('#mission_countdown_sample')).toBeVisible();
        }
    }
});
