import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';

// The LSSR window (#171) on the synthetic overview: header item, tabs, and the Layout tab driving the panel desktop.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/': ['tests/fixtures/overview.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

const open = async page => {
    await page.getByRole('button', { name: 'LSSR' }).click();
    return page.getByRole('dialog', { name: 'LSS-Redesign' });
};

test('the header item opens the LSSR window with its four tabs, and Escape closes it', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const item = page.getByRole('button', { name: 'LSSR' });
    await expect(item).toHaveAttribute('aria-expanded', 'false');
    const window = await open(page);
    await expect(window).toBeVisible();
    await expect(item).toHaveAttribute('aria-expanded', 'true');
    await expect(window.getByRole('tab')).toHaveText(['Layout', 'Redesign', 'Features', 'Backup']);
    await expect(window.getByRole('tab', { name: 'Layout' })).toBeFocused();
    // Arrow keys move between the tabs.
    await page.keyboard.press('ArrowRight');
    await expect(window.getByRole('tab', { name: 'Redesign' })).toHaveAttribute('aria-selected', 'true');
    await expect(window.getByRole('tabpanel')).toContainText('choose the look');
    // No backdrop: the desktop beside it stays usable.
    expect(await page.evaluate(() => document.elementFromPoint(20, 400)?.closest('#lssr-desktop') !== null)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(window).toBeHidden();
    await expect(item).toBeFocused();
    await expect(item).toHaveAttribute('aria-expanded', 'false');
});

test('the Layout tab shows and hides panels and restores the default layout', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    const boxes = window.getByRole('checkbox');
    await expect(boxes).toHaveCount(5);
    for (const box of await boxes.all()) await expect(box).toBeChecked();

    await window.getByRole('checkbox', { name: 'Chat' }).uncheck();
    await expect(page.getByRole('tab', { name: 'Chat', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('lssr2:game.test:desktop.layout')).tree)))
        .not.toContain('chat');
    await window.getByRole('checkbox', { name: 'Map' }).uncheck();
    await expect(page.locator('#lssr-desktop #lssr-tile-map')).toHaveCount(0);

    // Removing a panel by its grip updates the tab too.
    await page.getByRole('button', { name: 'Move Missions or open its menu' }).click();
    await page.getByRole('menuitem', { name: 'Remove Missions' }).click();
    await expect(window.getByRole('checkbox', { name: 'Missions' })).not.toBeChecked();

    await window.getByRole('checkbox', { name: 'Chat' }).check();
    await expect(page.locator('#lssr-desktop #lssr-tile-chat')).toBeAttached();
    await window.getByRole('button', { name: 'Restore the default layout' }).click();
    for (const box of await boxes.all()) await expect(box).toBeChecked();
    await expect(window.getByRole('status')).toHaveText('Default layout restored.');
    await expect(page.locator('#lssr-tile-map > #map_outer')).toBeVisible();
});

test('the LSSR window moves and resizes like a game window and opens where it was left', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    let window = await open(page);
    const before = await window.boundingBox();
    // By default beside the right edge, below the header.
    expect(Math.round(before.x + before.width)).toBe(1440 - 35);
    const title = await window.getByRole('heading', { name: 'LSS-Redesign' }).boundingBox();
    await page.mouse.move(title.x + 40, title.y + 10);
    await page.mouse.down();
    await page.mouse.move(title.x - 300, title.y + 90, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => { const box = await window.boundingBox(); return [Math.round(box.x - before.x), Math.round(box.y - before.y)]; })
        .toEqual([-340, 80]);
    const left = await window.locator('[data-edge="w"]').boundingBox();
    await page.mouse.move(left.x + 4, left.y + left.height / 2);
    await page.mouse.down();
    await page.mouse.move(left.x - 96, left.y + left.height / 2, { steps: 6 });
    await page.mouse.up();
    const moved = await window.boundingBox();
    expect(Math.round(moved.width)).toBe(Math.round(before.width + 100));

    await page.reload();
    window = await open(page);
    await expect.poll(async () => { const box = await window.boundingBox(); return [box.x, box.y, box.width].map(Math.round); })
        .toEqual([moved.x, moved.y, moved.width].map(Math.round));
});

for (const theme of ['light', 'dark']) {
    test(`the LSSR window and header item pass axe in the ${theme} theme`, async ({ page }) => {
        await page.goto(`https://game.test/?lang=de${theme === 'dark' ? '&theme=dark' : ''}`);
        await page.getByRole('button', { name: 'LSSR' }).click();
        await expect(page.getByRole('dialog', { name: 'LSS-Redesign' })).toBeVisible();
        const results = await new AxeBuilder({ page }).include('#lssr-window').include('#lssr-menu-item').analyze();
        expect(results.violations).toEqual([]);
    });
}
