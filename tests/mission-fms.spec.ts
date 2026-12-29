import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test('square vehicle statuses do not squeeze other columns or stay enlarged after resizing Overview', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    const resize = (width: number) => page.setViewportSize({ width, height: 900 });
    await resize(1440);
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&unitTables&theme=dark');
    await page.selectOption('#mw-layout', 'overview');
    const tables = page.locator('#vehicle_show_table_all, #mission_vehicle_driving, #mission_vehicle_at_mission');
    await expect(tables).toHaveCount(3);
    const measure = () => tables.evaluateAll(elements => elements.map(table => {
        const badges = [...table.querySelectorAll('tbody .building_list_fms')];
        const rows = badges.map(badge => {
            const rect = badge.getBoundingClientRect();
            const row = badge.closest('tr')!;
            const height = row.getBoundingClientRect().height;
            return {
                width: badge.closest('td')!.clientWidth,
                columns: [...row.cells].map(cell => cell.clientWidth),
                fits: [...row.cells].every(cell => !cell.clientWidth || cell.scrollWidth <= cell.clientWidth + 1),
                square: height >= 32 && rect.width === 32 && rect.height === 32
                    && Math.abs(rect.top + 16 - row.getBoundingClientRect().top - height / 2) < 1,
            };
        });
        return {
            columns: rows.map(row => row.columns),
            width: Math.max(...rows.map(row => row.width)),
            fits: rows.length > 0 && rows.every(row => row.fits && row.square),
        };
    }));
    const bounded = async () => {
        await expect.poll(async () => (await measure()).every(table => table.fits && table.width <= 120)).toBe(true);
    };
    await bounded();
    const wide = await measure();
    for (const width of [980, 828, 580]) {
        await resize(width);
        await bounded();
    }
    await resize(1440);
    await expect.poll(measure).toEqual(wide);
    // The game's shortened station name must not cover the adjacent crew count.
    await page.locator('body').evaluate(body => { body.dataset.lssrSkin = 'game'; });
    await resize(900);
    await bounded();
    const assigned = page.locator('#mw-area .mw-panel[data-panel=assigned]');
    await assigned.evaluate(panel => { panel.scrollLeft = panel.scrollWidth; });
    await expect.poll(() => assigned.evaluate(panel => {
        const { left, right } = panel.getBoundingClientRect();
        const controls = panel.querySelectorAll('.mw-panel-title, .mw-unit-filter, .mw-unit-heading');
        return panel.scrollLeft > 0 && [...controls].every(control => {
            const box = control.getBoundingClientRect();
            return box.left >= left - 1 && box.right <= right + 1;
        });
    })).toBe(true);

    await resize(1280);
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar > button').first().click();
    const badges = assigned.locator('tbody .building_list_fms:visible');
    await expect.poll(() => badges.evaluateAll(nodes => nodes.length > 1 && nodes.every(node => {
        const box = node.getBoundingClientRect();
        const row = node.closest('tr')!.getBoundingClientRect();
        return box.width === 32 && box.height === 32 && Math.abs(box.top + 16 - row.top - row.height / 2) < 1;
    }))).toBe(true);
});
