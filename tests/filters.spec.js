import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

for (const width of [390, 1280]) {
    for (const theme of ['light', 'dark']) {
        test(`mission filter grid: ${theme}, ${width}px`, async ({ context, page }) => {
            await prepare(context);
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`https://game.test/?theme=${theme}`);
            const changelogClose = page.locator('.lssw-changelog-header button');
            if (await changelogClose.isVisible()) await changelogClose.click();
            const filters = page.locator('#missions-panel-main > .mission_selection');
            const widths = () => filters.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().width));
            await expect(filters).toHaveCount(5);
            const groupWidths = await page.locator('.mission-filters-row .mission_selection')
                .evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().width));
            expect(Math.max(...groupWidths) - Math.min(...groupWidths)).toBeLessThan(1);
            const categoryRows = await filters.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
            expect(Math.max(...categoryRows) - Math.min(...categoryRows)).toBeLessThan(1);
            expect(await page.locator('#missions-panel-head').evaluate(n => n.getBoundingClientRect().height)).toBeLessThan(115);
            const before = await widths();
            expect(Math.max(...before) - Math.min(...before)).toBeLessThan(1);
            await filters.first().evaluate(node => {
                window.__filterNode = node;
                node.lastChild.textContent = ' 99999/99999';
            });
            expect(await widths()).toEqual(before);
            await filters.first().click();
            expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
            const counter = page.locator('.counter').first();
            await counter.evaluate(node => { window.__filterCounter = node; node.textContent = '99999'; });
            await expect(counter).toHaveText('99999');
            await page.getByLabel('Sort missions').selectOption({ label: 'Newest' });
            await page.getByLabel('Search missions').fill('Training');
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await page.evaluate(() => { document.querySelector('#mission-filters-block').style.display = 'none'; });
            await expect(counter).toBeHidden();
            await page.evaluate(() => {
                document.querySelector('#mission-filters-block').style.display = '';
                GM_setValue(`${location.origin}:ansichtsmodus`, 'off');
            });
            expect(await filters.first().evaluate(node => node === window.__filterNode)).toBe(true);
            expect(await counter.evaluate(node => node === window.__filterCounter)).toBe(true);
            await expect(page.locator('#missions-panel-main')).not.toHaveCSS('display', 'grid');
        });
    }
}
