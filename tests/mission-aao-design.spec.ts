import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test('compact AAO keeps the filter toolbar and native shortcuts reachable at laptop widths', async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
    for (const [width, height] of [[1280, 800], [828, 637]]) {
        await page.setViewportSize({ width, height });
        await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&gameFrame&theme=dark');
        for (const id of ['native', 'sim', 'compact', 'overview']) {
            await page.selectOption('#mw-layout', id);
            const panel = page.locator('.mw-panel[data-panel=aao]');
            await expect(panel.locator('[data-filter=search]')).toBeInViewport({ ratio: 1 });
            await expect(panel.locator('[data-filter=match]')).toBeInViewport({ ratio: 1 });
            await expect(panel.locator('.aao_btn').first()).toBeInViewport({ ratio: 1 });
            if (id === 'sim') await panel.locator('[data-filter=all]').click();
            const last = panel.locator('[accesskey=k]');
            await expect(last).toBeVisible();
            await last.focus();
            await expect(last).toBeInViewport({ ratio: 1 });
            await panel.locator('.mw-filters button[aria-label]').click();
            await expect(panel.locator('#mission-aao-group')).toBeHidden();
            await panel.locator('.mw-filters button[aria-label]').click();
            await expect(panel.locator('#mission-aao-group')).toBeVisible();
        }
    }
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
