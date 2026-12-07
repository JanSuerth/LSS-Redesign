import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

// Issue #110: the dispatch rules page as a readable list with 24 px targets. Markup as on the live German page.
for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`dispatch rules page, ${theme}, ${width}px: rules are 24 px targets in a list per column`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test/aaos?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const groups = page.locator('.aao_btn_group');
        await expect(groups).toHaveCount(9);
        const sizes = await page.locator('.aao_btn_group > .btn').evaluateAll(nodes => nodes.map(node => {
            const box = node.getBoundingClientRect();
            return [Math.round(box.width), Math.round(box.height)];
        }));
        for (const [w, h] of sizes) {
            expect(h).toBeGreaterThanOrEqual(24);
            expect(w).toBeGreaterThanOrEqual(24);
        }
        // Rules in a column do not overlap and keep the game's order and colours.
        const column = page.locator('#aao_category_1 .row > [class*="col-"]').first();
        const tops = await column.locator('.aao_btn_group').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
        for (let index = 1; index < tops.length; index++) expect(tops[index].top).toBeGreaterThanOrEqual(tops[index - 1].bottom);
        await expect(column.locator('.aao_btn_group > .btn').first()).toHaveCSS('background-color', 'rgb(167, 12, 0)');
        await expect(column.locator('.aao_btn_group > a')).toHaveText(['2 Engines', 'Battalion chief', 'Ladder truck', 'Rescue']);
        // A rule without its own colour has black text inline; it follows the theme so it stays readable.
        await expect(column.locator('.aao_btn_group > a[title="Battalion chief"]')).toHaveCSS('color', theme === 'dark' ? 'rgb(233, 237, 243)' : 'rgb(32, 44, 60)');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const scan = await new AxeBuilder({ page }).include('#mission-aao-group').withRules(['target-size', 'color-contrast']).analyze();
        expect(scan.violations.flatMap(violation => violation.nodes.map(node => node.target.join(' ')))).toEqual([]);
        expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('dispatch rules page keeps the game layout with game button styling off', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:spielbuttonsOptik'] = false;
    await page.goto('https://game.test/aaos?lang=en&theme=light');
    await expect(page.locator('#mission-aao-group .tab-pane > .row > [class*="col-"]').first()).toHaveCSS('display', 'block');
    expect(harness.errors).toEqual([]);
});
