import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test('compact times follow native text, preserve controls and leave no formatting in Native', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&distance&gameFrame');
    const cell = page.locator('.alarm_distance_0_1');
    const native = await cell.elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    await expect(cell).toHaveAttribute('data-mw-time', '0:10');
    await expect(cell).toHaveText('00 minutes 10 seconds');
    await expect(cell).toHaveCSS('font-size', '0px');
    await expect(page.locator('.alarm_distance_7_1')).toHaveAttribute('data-mw-time', '1:04:12');
    await cell.evaluate(td => { td.firstChild!.nodeValue = '3 Minuten 42 Sekunden'; });
    await expect(cell).toHaveAttribute('data-mw-time', '3:42');
    await cell.evaluate(td => { td.textContent = '0.5 km'; });
    await expect(cell).not.toHaveAttribute('data-mw-time');
    await cell.evaluate(td => { td.innerHTML = '<a href="#">2:00</a>'; });
    await expect(cell.locator('a')).toBeVisible();
    await cell.evaluate(td => { td.textContent = '02:00'; });
    await expect(cell).toHaveAttribute('data-mw-time', '2:00');
    await page.selectOption('#mw-layout', 'native');
    await expect(cell).not.toHaveAttribute('data-mw-time');
    await expect(cell).not.toHaveCSS('font-size', '0px');
    expect(await cell.evaluate((td, original) => td === original, native)).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('small Native windows fit three vehicle choices and restore full times on resize', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    await page.setViewportSize({ width: 828, height: 600 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&distance&liveBar&gameFrame');
    const cell = page.locator('.alarm_distance_0_1');
    await expect(cell).toHaveAttribute('data-mw-time', '0:10');
    await expect(cell).toHaveText('00 minutes 10 seconds');
    const boxes = page.locator('#mission-form .vehicle_checkbox');
    await expect.poll(() => boxes.evaluateAll(nodes => nodes.filter(node => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return width && height && node.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }).length)).toBeGreaterThanOrEqual(3);
    await boxes.first().check();
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(cell).not.toHaveAttribute('data-mw-time');
    await expect(boxes.first()).toBeChecked();
    await page.setViewportSize({ width: 828, height: 600 });
    await expect(cell).toHaveAttribute('data-mw-time', '0:10');
    await cell.evaluate(td => { td.innerHTML = '<a href="#">2:00</a>'; });
    await expect(cell).not.toHaveAttribute('data-mw-time');
    await expect(cell.locator('a')).toBeVisible();
});
