import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

// The mission's own tables of vehicles en route and at the mission, built like the game's (synthetic names).
const open = async (context, page, { theme = 'light', width = 1280 } = {}) => {
    const harness = await prepare(context);
    await defineOneLine(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`https://game.test/missions/1?kind=own&lang=en&theme=${theme}&unitTables`);
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    return harness;
};
const tables = '#mission_vehicle_driving, #mission_vehicle_at_mission';
// True when an element's text takes one line: its height stays under one and a half line heights.
const defineOneLine = page => page.addInitScript(() => {
    window.oneLine = cell => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return range.getBoundingClientRect().height < 1.5 * (parseFloat(getComputedStyle(cell).lineHeight) || 20);
    };
});

for (const width of [390, 1280]) {
    test(`vehicles en route and at the mission keep one line with a status tile (${width}px window)`, async ({ context, page }) => {
        const harness = await open(context, page, { width });
        const tiles = await page.locator(`:is(${tables}) .building_list_fms`).evaluateAll(list => list.map(tile => {
            const cell = tile.closest('td').getBoundingClientRect();
            const box = tile.getBoundingClientRect();
            return { fills: Math.abs(box.height - cell.height) <= 1 && Math.abs(box.width - cell.width) <= 1,
                size: parseFloat(getComputedStyle(tile).fontSize), background: getComputedStyle(tile).backgroundColor };
        }));
        expect(tiles).toHaveLength(5);
        expect(tiles.every(tile => tile.fills && tile.size >= 19)).toBe(true);
        expect(new Set(tiles.map(tile => tile.background)).size).toBe(3);
        // Countdown, crew, station and owner stay on one line; headings keep their words whole.
        const lines = await page.locator(`:is(${tables}) > tbody > tr > td:is([sortvalue], .hidden-xs)`).evaluateAll(cells => cells
            .filter(cell => cell.getClientRects().length && cell.textContent.trim())
            .map(cell => window.oneLine(cell)));
        expect(lines.every(Boolean)).toBe(true);
        const headings = await page.locator(`:is(${tables}) > thead th`).evaluateAll(cells => cells
            .filter(cell => cell.textContent.trim()).map(cell => window.oneLine(cell)));
        expect(headings).toEqual([true, true, true, true, true, true, true].slice(0, headings.length));
        // Nothing reaches past the column.
        const overflow = await page.locator('#mission_vehicle_driving').evaluate(table => table.getBoundingClientRect().right - table.parentElement.getBoundingClientRect().right);
        expect(overflow).toBeLessThanOrEqual(1);
        expect(harness.errors).toEqual([]);
    });
}

test('the arrival countdown reads short and keeps ticking, while the game\'s text stays', async ({ context, page }) => {
    const harness = await open(context, page);
    const cells = page.locator('#mission_vehicle_driving td[id^="vehicle_drive_"]');
    const shown = () => cells.evaluateAll(list => list.map(cell => getComputedStyle(cell, '::after').content));
    await expect.poll(async () => (await shown()).every(text => /^"\d+:\d{2}(:\d{2})?" \/ ""$/u.test(text))).toBe(true);
    await expect(cells.nth(2)).toHaveText(/^01:0\d:\d{2}$/u);
    await expect.poll(() => cells.nth(2).evaluate(cell => cell.dataset.lsswTime)).toMatch(/^1:0\d:\d{2}$/u);
    const first = await cells.first().evaluate(cell => cell.dataset.lsswTime);
    expect(first).toMatch(/^7:5\d$/u);
    await expect.poll(() => cells.first().evaluate(cell => cell.dataset.lsswTime), { timeout: 3000 }).not.toBe(first);
    await expect(cells.first()).toHaveCSS('text-align', 'end');
    // Switching the style off returns the game's text.
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('[data-lssw-time]')).toHaveCount(0);
    await expect(cells.first()).not.toHaveCSS('font-size', '0px');
    expect(harness.errors).toEqual([]);
});

test('the jump row reads as the situation and follows the game\'s tables', async ({ context, page }) => {
    const harness = await open(context, page);
    const row = page.getByRole('group', { name: 'Jump to mission section' });
    const driving = row.locator('.lssw-situation-driving');
    const arrived = row.locator('.lssw-situation-arrived');
    const radio = row.locator('.lssw-situation-radio');
    await expect(driving).toHaveText(/^En route3next in 7:5\d$/u);
    await expect(arrived).toHaveText('At the mission2');
    await expect(radio).toHaveText('Radio request1');
    // The next arrival counts down with the game's countdown.
    const before = await driving.textContent();
    await expect.poll(() => driving.textContent(), { timeout: 3000 }).not.toBe(before);
    // A vehicle that arrives leaves the count; the radio request goes once the status changes.
    await page.locator('#mission_vehicle_driving tbody tr').first().evaluate(vehicle => vehicle.remove());
    await expect(driving).toHaveText(/^En route2next in 1(8|9):\d{2}$/u);
    // A radio request marks its row with the "pause" tint and a bar that does not depend on colour.
    const request = page.locator('#mission_vehicle_at_mission tbody tr').nth(1);
    await expect(request.locator('td').nth(1)).toHaveCSS('box-shadow', /inset/u);
    // Each one jumps: the tables by their heading, a radio request to its vehicle link.
    await radio.click();
    await expect(request.locator('a[href*="/vehicles/"]')).toBeFocused();
    await arrived.click();
    await expect(page.locator('#mission_vehicle_at_mission')).toBeInViewport();
    await driving.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#h2_vehicle_driving')).toBeFocused();
    await request.locator('.building_list_fms').evaluate(status => {
        status.className = 'building_list_fms building_list_fms_4';
        status.textContent = '4';
    });
    await expect(radio).toBeHidden();
    // Without vehicles en route the button goes; switching the style off removes the row.
    await page.locator('#mission_vehicle_driving tbody').evaluate(body => body.replaceChildren());
    await expect(driving).toBeHidden();
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('.lssw-mission-jumps')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
});

test('the situation uses the game\'s language', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=de&unitTables');
    const row = page.getByRole('group', { name: 'Zum Einsatzbereich' });
    await expect(row.locator('.lssw-situation-driving')).toHaveText(/^Auf Anfahrt3nächstes in 7:5\d$/u);
    await expect(row.locator('.lssw-situation-arrived')).toHaveText('Vor Ort2');
    await expect(row.locator('.lssw-situation-radio')).toHaveText('Sprechwunsch1');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: vehicles en route and at the mission, ${theme}, ${width}px have no WCAG A/AA violations`, async ({ context, page }) => {
        const harness = await open(context, page, { theme, width });
        const results = await new AxeBuilder({ page }).include('#mission_vehicle_driving').include('#mission_vehicle_at_mission')
            .include('.lssw-mission-jumps')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}
