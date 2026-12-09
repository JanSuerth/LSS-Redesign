import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';

// The v2 panel desktop (#168) on the synthetic overview, built from src/v2/ for every run. v1 (/layout.js) is not served.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ page }) => {
    await page.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/': ['tests/fixtures/overview.html', 'text/html'], '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
    await page.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
});

test('the default preset tiles the native panels below the header', async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=de&theme=dark');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');

    // The game's own nodes sit in the tiles: map alone on the left, the others as tabs on the right.
    await expect(page.locator('#lssr-tile-map > #map_outer')).toBeVisible();
    await expect(page.getByRole('tab')).toHaveText(['Einsätze', 'Gebäude', 'Chat', 'Funk']);
    await expect(page.locator('#lssr-tile-missions > #missions_outer')).toBeVisible();
    for (const id of ['buildings', 'chat', 'radio']) await expect(page.locator(`#lssr-tile-${id}`)).toBeHidden();

    // No gaps: the desktop fills the window below the header, the map takes about two thirds.
    const header = await page.locator('#col_navbar_holder').boundingBox();
    const desktop = await page.locator('#lssr-desktop').boundingBox();
    expect(desktop.y).toBeCloseTo(header.y + header.height, 0);
    expect(desktop.x + desktop.width).toBe(1280);
    expect(desktop.y + desktop.height).toBe(800);
    const map = await page.locator('#lssr-tile-map').boundingBox();
    expect(map.width / desktop.width).toBeGreaterThan(0.64);
    expect(map.width / desktop.width).toBeLessThan(0.68);

    // The native mission list fills its tile and scrolls there.
    const tile = await page.locator('#lssr-tile-missions').boundingBox();
    const list = await page.locator('#missions-panel-body').boundingBox();
    // Within the native panel border.
    expect(Math.abs(tile.y + tile.height - list.y - list.height)).toBeLessThanOrEqual(2);
    await expect(page.locator('#missions-panel-body')).toHaveCSS('overflow-y', 'auto');

    // A tab shows its panel; arrow keys move between tabs.
    await page.getByRole('tab', { name: 'Funk' }).click();
    await expect(page.locator('#lssr-tile-radio')).toBeVisible();
    await expect(page.locator('#lssr-tile-missions')).toBeHidden();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Einsätze' })).toBeFocused();
    await expect(page.locator('#lssr-tile-missions')).toBeVisible();
    expect(errors).toEqual([]);
});

test('the desktop covers the rest of the page and stays where the panels were', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en&theme=dark');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    // The panels' common parent keeps them, so the game's delegated handlers there still apply.
    await expect(page.locator('#native-overview > #lssr-desktop')).toHaveCount(1);
    // The site footer moves up in the emptied page; the desktop is opaque in the page colour so it never shows through.
    const background = await page.locator('#lssr-desktop').evaluate(node => getComputedStyle(node).backgroundColor);
    expect(background).toBe(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
});

test('the map redraws after its tile changes size', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    const before = await page.evaluate(() => window.__mapResizes);
    await page.setViewportSize({ width: 1100, height: 760 });
    await expect.poll(() => page.evaluate(() => window.__mapResizes)).toBeGreaterThan(before);
});

test('a missing panel gives its space to the others', async ({ page }) => {
    await page.addInitScript(() => document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') document.getElementById('radio_outer')?.remove();
    }));
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    await expect(page.getByRole('tab')).toHaveText(['Missions', 'Buildings', 'Chat']);
});
