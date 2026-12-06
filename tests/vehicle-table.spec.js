import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

const open = async (context, page, { theme = 'light', width = 1680 } = {}) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`https://game.test/missions/1?kind=own&lang=en&theme=${theme}&vehicleTable`);
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    return harness;
};

for (const theme of ['light', 'dark']) {
    test(`vehicle categories are wrapping chips for any number and length of names (${theme})`, async ({ context, page }) => {
        const harness = await open(context, page, { theme });
        const list = page.locator('#tabs');
        const chips = list.locator('li > a');
        await expect(chips).toHaveCount(14);
        await expect(list).toHaveCSS('display', 'flex');
        await expect(list).toHaveCSS('flex-wrap', 'wrap');

        // Every chip stays inside the list, even a long name without spaces, and keeps a 24 px target.
        const boxes = await chips.evaluateAll(links => links.map(link => ({
            fits: link.scrollWidth <= link.clientWidth && link.getBoundingClientRect().right <= link.closest('ul').getBoundingClientRect().right + 0.5,
            height: link.getBoundingClientRect().height,
            underline: getComputedStyle(link).textDecorationLine,
        })));
        expect(boxes.every(box => box.fits)).toBe(true);
        expect(boxes.every(box => box.height >= 24)).toBe(true);
        expect(boxes.every(box => box.underline === 'none')).toBe(true);

        // The active category uses the soft "on" tint; the others stay neutral.
        const tint = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--lssw-on-surface').trim());
        const background = link => link.evaluate(node => getComputedStyle(node).backgroundColor);
        const active = chips.first();
        const other = chips.nth(3);
        const onSurface = await page.evaluate(color => {
            const probe = document.createElement('i');
            probe.style.color = color;
            document.body.append(probe);
            const value = getComputedStyle(probe).color;
            probe.remove();
            return value;
        }, tint);
        expect(await background(active)).toBe(onSurface);
        expect(await background(other)).not.toBe(onSurface);

        // The game's tab semantics and its click handler stay in charge.
        await expect(other).toHaveAttribute('role', 'tab');
        await expect(other).toHaveAttribute('aria-controls', 'category_3');
        await other.click();
        expect(await page.evaluate(() => window.__categorySwitches)).toBe(1);
        expect(await background(other)).toBe(onSurface);
        expect(await background(active)).not.toBe(onSurface);
        await other.focus();
        await page.keyboard.press('Tab');
        await expect(chips.nth(4)).toBeFocused();
        expect(harness.errors).toEqual([]);
    });
}

const measureTable = node => {
    const time = node.tHead.rows[0].cells[3];
    const widest = Math.max(...[...node.tBodies[0].rows].map(row => {
        const range = document.createRange();
        range.selectNodeContents(row.cells[3]);
        return range.getBoundingClientRect().width;
    }));
    const padding = parseFloat(getComputedStyle(time).paddingLeft) + parseFloat(getComputedStyle(time).paddingRight);
    const rows = [...node.tBodies[0].rows].map(row => {
        const station = row.cells[4].querySelector('a');
        return {
            height: row.getBoundingClientRect().height,
            vehicle: row.cells[2].querySelector('.mission_vehicle_label').textContent,
            station: station.textContent,
            shortened: station.scrollWidth > station.clientWidth,
            stationHeight: station.getBoundingClientRect().height,
            line: parseFloat(getComputedStyle(station).lineHeight),
        };
    });
    return { time: time.getBoundingClientRect().width, widest, padding, rows, overflow: node.scrollWidth - node.parentElement.clientWidth };
};

const expectCompactRows = metrics => {
    // The arrival time column is no wider than its longest time, hours included.
    expect(metrics.time).toBeLessThanOrEqual(metrics.widest + metrics.padding + 2);
    // Station names stay on one line, cut with an ellipsis like the game's own shortening.
    expect(metrics.rows.every(row => row.stationHeight <= row.line + 1)).toBe(true);
    expect(metrics.rows.find(row => row.station.startsWith('Volunteer')).shortened).toBe(true);
    // Typical vehicle names keep one row; only the deliberately long name may wrap. The table stays inside.
    const typical = metrics.rows.filter(row => !row.vehicle.startsWith('Heavy rescue'));
    expect(new Set(typical.map(row => Math.round(row.height))).size).toBe(1);
    expect(Math.round(typical[0].height)).toBeLessThanOrEqual(Math.round(typical[0].line) + 10);
    expect(metrics.overflow).toBeLessThanOrEqual(0);
};

// The mission window is an iframe 72px narrower than the browser: 1208 to 1848 are 1280, 1366, 1440, 1536 and
// 1920px browser windows. 1199/1200 is the game's switch from one column to AAO and vehicles side by side.
for (const width of [1100, 1199, 1200, 1208, 1294, 1368, 1464, 1848]) {
    test(`vehicles keep one row: short station names and a tight arrival time column (${width}px window)`, async ({ context, page }) => {
        const harness = await open(context, page, { width });
        expectCompactRows(await page.locator('#vehicle_show_table_all').evaluate(measureTable));
        expect(harness.errors).toEqual([]);
    });
}

test('in a mission frame the rows stay compact while the window is resized', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1240, height: 1000 });
    await page.goto('https://game.test/frame?kind=own&lang=en&theme=light&vehicleTable');
    const frame = page.frameLocator('iframe[title="Mission"]');
    await expect(frame.locator('body')).toHaveClass(/lssw-mission/);
    // The frame is 32px narrower than the window: two columns, then one column, then two again.
    for (const width of [1240, 1180, 1300]) {
        await page.setViewportSize({ width, height: 1000 });
        expectCompactRows(await frame.locator('#vehicle_show_table_all').evaluate(measureTable));
    }
    expect(harness.errors).toEqual([]);
});

test('a column added by another script keeps the browser widths for the shifted arrival time', async ({ context, page }) => {
    const harness = await open(context, page);
    const table = page.locator('#vehicle_show_table_all');

    // A column added by another script shifts the arrival time; the table then keeps the browser's widths.
    const fourthHeader = () => table.evaluate(node => getComputedStyle(node.tHead.rows[0].cells[3]).whiteSpace);
    expect(await fourthHeader()).toBe('nowrap');
    await table.evaluate(node => {
        for (const row of node.rows) {
            if (row.cells.length === 1) row.cells[0].colSpan = 6;
            else row.insertCell(2).textContent = row.parentElement.tagName === 'THEAD' ? 'Crew' : '3';
        }
    });
    expect(await fourthHeader()).not.toBe('nowrap');
    expect(harness.errors).toEqual([]);
});

test('switching the mission window style off returns the native tabs', async ({ context, page }) => {
    const harness = await open(context, page);
    await expect(page.locator('#tabs')).toHaveCSS('display', 'flex');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    await expect(page.locator('#tabs')).toHaveCSS('display', 'block');
    await expect(page.locator('#tabs > li').first()).toHaveCSS('float', 'left');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: mission vehicle step, ${theme}, ${width}px has no WCAG A/AA violations`, async ({ context, page }) => {
        const harness = await open(context, page, { theme, width });
        const results = await new AxeBuilder({ page }).include('#vehicle_list_step')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}
