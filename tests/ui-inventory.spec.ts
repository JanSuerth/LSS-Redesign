import { stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

const inspect = stripTypeScriptTypes(readFileSync(new URL('../scripts/inspect-ui.mts', import.meta.url), 'utf8'));

test('UI inventory distinguishes the overview above and below the sidebar breakpoint', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 992, height: 800 });
    await page.goto('https://game.test/');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    expect(await page.evaluate(inspect)).toMatchObject({
        page: 'overview',
        viewport: { width: 992 },
        overview: { restyled: true, sidebarTabs: 5, selectedSidebarTabs: 1 },
    });

    await page.setViewportSize({ width: 991, height: 800 });
    await expect(page.locator('.lssw-workspace')).toHaveCount(0);
    expect(await page.evaluate(inspect)).toMatchObject({
        page: 'overview',
        viewport: { width: 991 },
        overview: { restyled: true, sidebarTabs: 0, selectedSidebarTabs: 0 },
    });
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
    expect(harness.unexpected).toEqual([]);
});

test('UI inventory identifies a framed mission without copying page content', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/frame');
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('.lssw-scheduled-facts')).toBeVisible();
    await frame.locator('#missionH1').evaluate(node => { node.textContent = 'SYNTHETIC_PRIVATE_TEXT'; });

    const result = await page.evaluate(inspect);
    expect(result).toMatchObject({
        framedMission: {
            title: true,
            restyled: true,
            facts: true,
            scheduledCountdown: true,
            dispatchRules: true,
            vehicleList: true,
            allianceReplies: false,
            nativeActionBar: true,
            frameOutsideViewport: false,
        },
    });
    expect(JSON.stringify(result)).not.toMatch(/SYNTHETIC_PRIVATE_TEXT|game\.test|\/missions\//);
    await page.locator('iframe').evaluate(node => { node.style.width = '1400px'; });
    expect(await page.evaluate(inspect)).toMatchObject({ framedMission: {
        frameOutsideViewport: true,
        frameClipping: { horizontal: true, vertical: false },
    } });
    await page.locator('iframe').evaluate(node => { node.style.cssText = 'height: 1100px'; });
    expect(await page.evaluate(inspect)).toMatchObject({ framedMission: {
        frameOutsideViewport: true,
        frameClipping: { horizontal: false, vertical: true },
    } });
    expect(await frame.locator('body').evaluate(() => window.__nativeActions ?? 0)).toBe(0);
    expect(harness.unexpected).toEqual([]);
});
