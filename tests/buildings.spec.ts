import { test, expect } from '@playwright/test';
import { prepare } from './harness.ts';

test('opening the buildings tab asks the game to load the visible vehicle lists', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/?theme=light');
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();

    // The game binds its lazy vehicle loader to scroll events on this panel body.
    await page.evaluate(() => {
        window.__buildingScrolls = 0;
        document.getElementById('building_panel_body')!.addEventListener('scroll', () => { window.__buildingScrolls += 1; });
    });
    await page.locator('#lssw-tab-missions').click();
    expect(await page.evaluate(() => window.__buildingScrolls)).toBe(0);
    await page.locator('#lssw-tab-buildings').click();
    await expect(page.locator('#building_panel_body')).toBeVisible();
    expect(await page.evaluate(() => window.__buildingScrolls)).toBe(1);
    await page.locator('#lssw-tab-chat').click();
    expect(await page.evaluate(() => window.__buildingScrolls)).toBe(1);
    expect(harness.errors).toEqual([]);
});
