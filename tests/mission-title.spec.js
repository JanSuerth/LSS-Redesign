import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

// Issue #22: the mission title in mixed case and a smaller size, so a long name usually fits one line.
test('the mission title reads in mixed case and returns to the game style when off', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1208, height: 798 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&theme=light');
    const title = page.locator('#missionH1');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await title.evaluate(node => { node.textContent = '[Verband] Massenanfall durch Lebkuchenverzehr (groß)'; });
    await expect(title).toHaveCSS('text-transform', 'none');
    expect(parseFloat(await title.evaluate(node => getComputedStyle(node).fontSize))).toBeLessThanOrEqual(19);
    const lines = () => title.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
    });
    const styled = await lines();
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(title).toHaveCSS('text-transform', 'uppercase');
    // Fonts differ between systems, so the styled title is compared with the game's own rather than a fixed count.
    expect(styled).toBeLessThan(await lines());
    expect(harness.errors).toEqual([]);
});
