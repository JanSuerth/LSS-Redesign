import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

// Issue #112: the settings page with 24 px checkbox rows and a save button that no longer spans a coloured bar.
// The tests never submit or change a setting.
for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`settings page, ${theme}, ${width}px: checkbox rows are 24 px targets and the save button floats`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 700 });
        await page.goto(`https://game.test/settings/index?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const rows = page.locator('#tab_gameplay .check-box-label');
        await expect(rows).toHaveCount(3);
        const boxes = await rows.evaluateAll(nodes => nodes.map(node => {
            const row = node.getBoundingClientRect();
            const box = node.querySelector('input[type="checkbox"]')!.getBoundingClientRect();
            return { row: row.height, box: box.width, top: row.top, bottom: row.bottom };
        }));
        for (const [index, { row, box, top }] of boxes.entries()) {
            expect(row).toBeGreaterThanOrEqual(24);
            expect(box).toBe(18);
            if (index) expect(top - boxes[index - 1].bottom).toBeGreaterThanOrEqual(4);
        }
        // The bar keeps no colour of its own and lets clicks through beside the button.
        const bar = page.locator('#tab_gameplay .navbar-fixed-bottom');
        await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(bar).toHaveCSS('pointer-events', 'none');
        const save = bar.locator('[type="submit"]');
        await expect(save).toBeVisible();
        await expect(save).toHaveCSS('pointer-events', 'auto');
        const saveBox = (await save.boundingBox())!;
        expect(saveBox.x + saveBox.width).toBeLessThanOrEqual(width - 16 + 1);
        // Clicking a row label still toggles its native checkbox.
        await rows.first().click();
        await expect(page.locator('#user_audio')).toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const scan = await new AxeBuilder({ page }).include('#form_settings').withRules(['target-size', 'color-contrast']).analyze();
        expect(scan.violations.flatMap(violation => violation.nodes.map(node => node.target.join(' ')))).toEqual([]);
        expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('settings page keeps the game layout with game button styling off', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:spielbuttonsOptik'] = false;
    await page.goto('https://game.test/settings/index?lang=en&theme=light');
    await expect(page.locator('#tab_gameplay .navbar-fixed-bottom')).toHaveCSS('background-color', 'rgb(201, 48, 44)');
    expect(harness.errors).toEqual([]);
});
