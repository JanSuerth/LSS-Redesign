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
