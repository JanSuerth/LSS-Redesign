import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

for (const theme of ['light', 'dark']) {
    test(`shared mission keeps its native attribution in mission information, ${theme}`, async ({ page }) => {
        const notice = '<div class="alert alert-info">Shared by <a href="/profile/1">Synthetic player</a></div>';
        const html = readFixture('mission.html').replace('<div id="col_left" class="col-lg-6">', '$&' + notice);
        await page.route('https://game.test/**', route => {
            const path = new URL(route.request().url()).pathname;
            return path === '/missions/1' ? route.fulfill({ contentType: 'text/html', body: html })
                : fulfillFixture(route, path, {});
        });
        await page.setViewportSize({ width: theme === 'dark' ? 960 : 1280, height: 800 });
        await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=' + theme);
        const link = await page.locator('#col_left > .alert-info a').elementHandle();
        await page.evaluate(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
        for (const layout of ['native', 'sim', 'native']) {
            await page.selectOption('#mw-layout', layout);
            const drawer = page.getByRole('button', { name: 'Mission information', exact: true });
            if (layout === 'sim' && await drawer.isVisible()) await drawer.click();
            const sharing = page.locator('[data-panel=info] [data-field=sharing]');
            await expect(sharing).toHaveText('Shared by Synthetic player');
            await expect(sharing.locator('a')).toBeVisible();
            expect(await sharing.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
            expect(await sharing.evaluate((node, original) => node.contains(original), link)).toBe(true);
            await expect(page.locator('#col_left > .alert-info')).toHaveCount(0);
        }
    });
}
