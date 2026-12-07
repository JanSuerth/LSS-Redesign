import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

// Issue #111: the alliance sub-navigation as one compact wrapping row and 24 px links in tables.
for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`alliance pages, ${theme}, ${width}px: compact sub-navigation and 24 px table links`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`https://game.test/verband/mitglieder?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const links = page.locator('#bs-example-navbar-collapse-alliance .navbar-nav > li > a');
        await expect(links).toHaveCount(11);
        const boxes = await links.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
        for (const box of boxes) {
            expect(box.height).toBeGreaterThanOrEqual(32);
            expect(box.height).toBeLessThan(40);
        }
        // Rows of links follow each other without the game's 50 px rows.
        const rows = [...new Set(boxes.map(box => Math.round(box.top)))].sort((a, b) => a - b);
        for (let index = 1; index < rows.length; index++) expect(rows[index] - rows[index - 1]).toBeLessThanOrEqual(40);
        for (const height of await page.locator('.table td a').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height))) {
            expect(height).toBeGreaterThanOrEqual(24);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const scan = await new AxeBuilder({ page }).include('#iframe-inside-container').withRules(['target-size', 'color-contrast']).analyze();
        expect(scan.violations.flatMap(violation => violation.nodes.map(node => node.target.join(' ')))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

test('alliance pages keep the game layout with game button styling off', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:spielbuttonsOptik'] = false;
    await page.goto('https://game.test/verband/mitglieder?lang=en&theme=light');
    await expect(page.locator('#bs-example-navbar-collapse-alliance .navbar-nav')).toHaveCSS('display', 'block');
    expect(harness.errors).toEqual([]);
});
