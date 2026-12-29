import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });

for (const original of [false, true]) {
    test(`dark assigned tables keep links readable and reserve sorting space in the ${original ? 'original' : 'default'} window`, async ({ context, page }) => {
        await context.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
        await context.addInitScript(({ source, original }) => {
            if (original) localStorage.setItem('lssr2:game.test:mission.original', 'true');
            window.unsafeWindow = window;
            new Function(source)();
        }, { source: script, original });
        await page.goto('https://game.test/missions/1?kind=alliance&lang=en&unitTables&theme=dark');
        await expect(page.locator('#mw-area')).toHaveCount(original ? 0 : 1);
        const scan = await new AxeBuilder({ page }).include('#mission_vehicle_driving').include('#mission_vehicle_at_mission')
            .withRules(['color-contrast']).analyze();
        expect(scan.violations.flatMap(rule => rule.nodes.map(node => node.target))).toEqual([]);
        const header = page.locator('#mission_vehicle_driving th.tablesorter-header:not(.sorter-false)').first();
        expect(await header.evaluate(node => parseFloat(getComputedStyle(node).paddingInlineEnd))).toBeGreaterThanOrEqual(20);
    });
}

for (const framed of [false, true]) {
    test(`SimModus keeps assigned vehicles and live arrivals native ${framed ? 'in a frame' : 'standalone'}`, async ({ context, page }) => {
        const path = '/missions/1?kind=own&lang=en&unitTables&theme=' + (framed ? 'dark' : 'light');
        await context.route('**/*', route => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/host') return route.fulfill({
                contentType: 'text/html', body: `<iframe width="580" height="800" src="${path}"></iframe>`,
            });
            return fulfillFixture(route, pathname, { '/missions/1': 'mission.html' });
        });
        await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
        await page.goto('https://game.test' + (framed ? '/host' : path));
        const mission = framed ? page.frameLocator('iframe') : page;
        const driving = mission.locator('#mission_vehicle_driving');
        const onScene = mission.locator('#mission_vehicle_at_mission');
        for (const table of [driving, onScene]) {
            await expect(table).toBeVisible();
            expect(await table.evaluate(node => node.scrollWidth - node.parentElement!.clientWidth)).toBeLessThanOrEqual(0);
        }
        const eta = driving.locator('td[id^="vehicle_drive_"]').first();
        await expect(eta).toHaveCSS('white-space', 'nowrap');
        const cell = await eta.elementHandle();
        const initial = await cell.textContent();
        await expect.poll(() => cell.textContent()).not.toBe(initial);
        expect(await cell.evaluate(node => node.isConnected)).toBe(true);

        const status = onScene.locator('.building_list_fms').last();
        await expect(status).toHaveCSS('outline-style', 'solid');
        await status.evaluate(node => {
            node.classList.replace('building_list_fms_5', 'building_list_fms_4');
            node.textContent = '4';
        });
        await expect(status).toHaveCSS('outline-style', 'none');
        await mission.locator('body').evaluate(body => { body.dataset.lssrSkin = 'game'; });
        await expect(eta).toHaveCSS('white-space', 'normal');
        expect(await cell.evaluate(node => node.isConnected && window.__nativeActions === 0)).toBe(true);
    });
}
