import { test, expect } from '@playwright/test';
import { prepare, version as layoutVersion } from './harness.js';

const box = locator => locator.evaluate(node => node.getBoundingClientRect().toJSON());
const inside = (inner, outer) => inner.left >= outer.left && inner.right <= outer.right
    && inner.top >= outer.top && inner.bottom <= outer.bottom;
const overlaps = (first, second) => first.left < second.right && second.left < first.right
    && first.top < second.bottom && second.top < first.bottom;

test('the changelog opens over the map corner and leaves the mission list visible', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = '1.8.6';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('https://game.test/?lang=en');

    const changelog = page.locator('.lssw-changelog');
    const map = page.locator('.lssw-map-slot');
    const sidebar = page.locator('.lssw-sidebar');
    await expect(changelog.getByRole('heading', { name: layoutVersion, exact: true })).toBeVisible();
    await expect.poll(async () => inside(await box(changelog), await box(map))).toBe(true);
    expect(overlaps(await box(changelog), await box(sidebar))).toBe(false);

    // A wider sidebar moves the map edge; the notice follows it.
    await page.evaluate(() => window.GM_setValue(`${location.origin}:seitenleistenbreite`, 'wide'));
    await expect(page.locator('.lssw-workspace')).toHaveAttribute('data-width', 'wide');
    await expect.poll(async () => inside(await box(changelog), await box(map))).toBe(true);
    expect(overlaps(await box(changelog), await box(sidebar))).toBe(false);

    // Without a visible map, it returns to the lower window corner and stays inside the window.
    await page.locator('#map_outer').evaluate(node => { node.style.display = 'none'; });
    await expect(page.locator('.lssw-workspace')).toHaveClass(/lssw-map-away/);
    await expect.poll(async () => (await box(changelog)).right).toBe(1440 - 14);
    const away = await box(changelog);
    expect(away.left).toBeGreaterThanOrEqual(0);
    expect(away.bottom).toBeLessThanOrEqual(900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(harness.errors).toEqual([]);
});

test('the changelog keeps its corner above the settings dock without the map layout', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = '1.8.6';
    harness.saved['https://game.test:ansichtsmodus'] = 'appearance';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('https://game.test/?lang=en');

    const changelog = page.locator('.lssw-changelog');
    await expect(changelog).toBeVisible();
    await expect(page.locator('.lssw-workspace')).toHaveCount(0);
    const rect = await box(changelog);
    expect(rect.right).toBe(1440 - 14);
    expect(overlaps(rect, await box(page.locator('.lssw-settings-dock')))).toBe(false);
    expect(harness.errors).toEqual([]);
});
