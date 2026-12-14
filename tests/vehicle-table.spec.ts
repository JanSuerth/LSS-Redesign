import AxeBuilder from '@axe-core/playwright';
import { test, expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

const open = async (context: BrowserContext, page: Page, { theme = 'light', width = 1680 } = {}) => {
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
            fits: link.scrollWidth <= link.clientWidth && link.getBoundingClientRect().right <= link.closest('ul')!.getBoundingClientRect().right + 0.5,
            height: link.getBoundingClientRect().height,
            underline: getComputedStyle(link).textDecorationLine,
        })));
        expect(boxes.every(box => box.fits)).toBe(true);
        expect(boxes.every(box => box.height >= 24)).toBe(true);
        expect(boxes.map(box => box.underline)).toEqual(['underline', ...Array(13).fill('none')]);

        // The active category uses the soft "on" tint; the others stay neutral.
        const tint = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--lssw-on-surface').trim());
        const background = (link: Locator) => link.evaluate(node => getComputedStyle(node).backgroundColor);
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
        await expect(other).toHaveCSS('text-decoration-line', 'underline');
        await expect(active).toHaveCSS('text-decoration-line', 'none');
        await other.focus();
        await page.keyboard.press('Tab');
        await expect(chips.nth(4)).toBeFocused();
        expect(harness.errors).toEqual([]);
    });
}

const measureTable = (node: HTMLTableElement) => {
    const time = node.tHead!.rows[0].cells[3];
    const widest = Math.max(...[...node.tBodies[0].rows].map(row => {
        // A short arrival time is generated content: measure the text that is shown.
        const short = row.cells[3].dataset.lsswTime;
        if (short) {
            const style = getComputedStyle(row.cells[3], '::after');
            const probe = document.createElement('span');
            Object.assign(probe.style, { position: 'absolute', font: style.font, fontVariantNumeric: style.fontVariantNumeric });
            probe.textContent = short;
            document.body.append(probe);
            const width = probe.getBoundingClientRect().width;
            probe.remove();
            return width;
        }
        const range = document.createRange();
        range.selectNodeContents(row.cells[3]);
        return range.getBoundingClientRect().width;
    }));
    const padding = parseFloat(getComputedStyle(time).paddingLeft) + parseFloat(getComputedStyle(time).paddingRight);
    const rows = [...node.tBodies[0].rows].map(row => {
        const station = row.cells[4].querySelector('a')!;
        return {
            height: row.getBoundingClientRect().height,
            vehicle: row.cells[2].querySelector('.mission_vehicle_label')!.textContent,
            station: station.textContent,
            shortened: station.scrollWidth > station.clientWidth,
            stationHeight: station.getBoundingClientRect().height,
            line: parseFloat(getComputedStyle(station).lineHeight),
        };
    });
    return { time: time.getBoundingClientRect().width, widest, padding, rows, overflow: node.scrollWidth - node.parentElement!.clientWidth };
};

const expectCompactRows = (metrics: ReturnType<typeof measureTable>) => {
    // The arrival time column is no wider than its longest time, hours included.
    expect(metrics.time).toBeLessThanOrEqual(metrics.widest + metrics.padding + 2);
    // Station names stay on one line: in full where they fit, otherwise cut with an ellipsis.
    expect(metrics.rows.every(row => row.stationHeight <= row.line + 1)).toBe(true);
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
        const metrics = await page.locator('#vehicle_show_table_all').evaluate(measureTable);
        expectCompactRows(metrics);
        // The longest station name is cut with an ellipsis, as the game does at 30ch.
        expect(metrics.rows.find(row => row.station.startsWith('Volunteer'))!.shortened).toBe(true);
        expect(harness.errors).toEqual([]);
    });
}

test('a larger default font in the browser does not change the vehicle list', async ({ browserName, context, page }) => {
    test.skip(browserName !== 'chromium', 'Page.setFontSizes needs a Chromium CDP session.');
    // The game sets its text in px, so only rem/em-based media queries would notice this setting.
    const cdp = await context.newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20, fixed: 16 } });
    const harness = await open(context, page, { width: 1208 });
    expectCompactRows(await page.locator('#vehicle_show_table_all').evaluate(measureTable));
    expect(harness.errors).toEqual([]);
});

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

test('the active category stays marked without color in forced colors', async ({ context, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const harness = await open(context, page);
    const chips = page.locator('#tabs > li > a');
    await expect(chips.first()).toHaveCSS('text-decoration-line', 'underline');
    await expect(chips.nth(1)).toHaveCSS('text-decoration-line', 'none');
    expect(harness.errors).toEqual([]);
});

test('narrow windows keep the table inside, with the station under the vehicle wrapping', async ({ context, page }) => {
    const harness = await open(context, page, { width: 390 });
    const fit = await page.locator('#vehicle_show_table_all').evaluate(node => ({
        table: node.scrollWidth - node.parentElement!.clientWidth,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        wraps: [...node.querySelectorAll('small.visible-xs a')].every(link => getComputedStyle(link).whiteSpace === 'normal'),
    }));
    expect(fit).toEqual({ table: expect.any(Number), page: 0, wraps: true });
    expect(fit.table).toBeLessThanOrEqual(0);
    expect(harness.errors).toEqual([]);
});

test('a column added by another script lets station names wrap so vehicle names keep their room', async ({ context, page }) => {
    const harness = await open(context, page, { width: 1208 });
    const table = page.locator('#vehicle_show_table_all');
    await table.evaluate((node: HTMLTableElement) => {
        for (const row of node.rows) {
            if (row.cells.length === 1) row.cells[0].colSpan = 6;
            else row.insertCell(4).textContent = row.parentElement!.tagName === 'THEAD' ? 'Crew' : '6 of 9 crew';
        }
    });
    // The layout marks the new column on its next frame, so the measurements are retried until it has.
    await expect(async () => {
        const result = await table.evaluate((node: HTMLTableElement) => {
            const label = [...node.querySelectorAll('.mission_vehicle_label')].find(item => item.textContent === 'Engine 12-131')!;
            const station = node.tBodies[0].rows[3].cells[5].querySelector('a')!;
            return {
                label: label.getBoundingClientRect().height,
                line: parseFloat(getComputedStyle(label).lineHeight),
                stationWraps: getComputedStyle(station).whiteSpace === 'normal',
                overflow: node.scrollWidth - node.parentElement!.clientWidth,
            };
        });
        expect(result.label).toBeLessThanOrEqual(result.line + 1);
        expect(result.stationWraps).toBe(true);
        expect(result.overflow).toBeLessThanOrEqual(0);
    }).toPass({ timeout: 3000 });
    expect(harness.errors).toEqual([]);
});

test('a long arrival time heading wraps instead of taking the vehicle names\' room', async ({ context, page }) => {
    const harness = await open(context, page, { width: 1208 });
    const table = page.locator('#vehicle_show_table_all');
    const heading = table.locator('thead > tr:first-child > th:nth-child(4)');
    await heading.evaluate(node => { node.textContent = 'Estimated arrival time for dispatched vehicle'; });
    // The heading wraps at its spaces; the column is at most as wide as its longest word or time.
    const lines = await heading.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
    });
    expect(lines).toBeGreaterThan(1);
    const word = await heading.evaluate(node => {
        const probe = document.createElement('span');
        probe.style.cssText = 'position: absolute; white-space: nowrap; font: inherit;';
        probe.textContent = 'dispatched';
        node.append(probe);
        const width = probe.getBoundingClientRect().width;
        probe.remove();
        return width;
    });
    const metrics = await table.evaluate(measureTable);
    expect(metrics.time).toBeLessThanOrEqual(Math.max(metrics.widest, word) + metrics.padding + 2);
    expectCompactRows({ ...metrics, time: Math.min(metrics.time, metrics.widest + metrics.padding) });
    expect(harness.errors).toEqual([]);
});

test('a one-word arrival time heading stays whole above short times', async ({ context, page }) => {
    const harness = await open(context, page, { width: 1280 });
    const heading = page.locator('#vehicle_show_table_all > thead > tr:first-child > th:nth-child(4)');
    await heading.evaluate(node => { node.textContent = 'Entfernung'; });
    const fits = await heading.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getClientRects().length;
    });
    expect(fits).toBe(1);
    // The game's sort mark sits in the heading's last 20px; the text stays clear of it.
    await heading.evaluate(node => node.classList.add('tablesorter-header', 'tablesorter-headerUnSorted'));
    const gap = await heading.evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return node.getBoundingClientRect().right - range.getBoundingClientRect().right;
    });
    expect(gap).toBeGreaterThanOrEqual(20);
    expect(harness.errors).toEqual([]);
});

for (const width of [390, 1280]) {
    test(`each status is a tile that fills its cell in the game's colour (${width}px window)`, async ({ context, page }) => {
        const harness = await open(context, page, { width, theme: 'dark' });
        const tiles = await page.locator('#vehicle_show_table_all tbody tr').evaluateAll(rows => rows.map(row => {
            const tile = row.querySelector('.building_list_fms')!;
            // The tile fills the cell inside its borders, which depend on the table's border model.
            const td = tile.closest('td')!;
            const cell = { width: td.clientWidth, height: td.clientHeight };
            const box = tile.getBoundingClientRect();
            const style = getComputedStyle(tile);
            return {
                text: tile.textContent,
                fills: Math.abs(box.height - cell.height) <= 1 && Math.abs(box.width - cell.width) <= 1,
                size: parseFloat(style.fontSize),
                weight: Number(style.fontWeight),
                background: style.backgroundColor,
            };
        }));
        expect(tiles.length).toBeGreaterThan(0);
        expect(tiles.every(tile => tile.text === '2' && tile.fills && tile.weight >= 700)).toBe(true);
        expect(tiles.every(tile => tile.size >= (width < 768 ? 16 : 19))).toBe(true);
        // The colour is the game's own status colour, unchanged.
        expect(new Set(tiles.map(tile => tile.background))).toEqual(new Set(['rgb(76, 214, 100)']));
        // The checkbox label still selects the vehicle.
        const first = page.locator('#vehicle_show_table_all tbody tr').first();
        await first.locator('.building_list_fms').click();
        await expect(first.locator('input.vehicle_checkbox')).toBeChecked();
        expect(harness.errors).toEqual([]);
    });
}

test('arrival times read short and line up at the end, while the game\'s text stays for assistive technology', async ({ context, page }) => {
    const harness = await open(context, page, { width: 1280 });
    const cells = page.locator('#vehicle_show_table_all tbody td[class*="alarm_distance"]');
    const shown = () => cells.evaluateAll(list => list.map(cell => getComputedStyle(cell, '::after').content));
    await expect.poll(shown).toEqual(['"0:10" / ""', '"1:15" / ""', '"2:20" / ""', '"3:25" / ""', '"4:30" / ""',
        '"5:35" / ""', '"6:40" / ""', '"1:04:12" / ""']);
    // The game's words stay in the cell: the accessible text and the sorting text are unchanged.
    await expect(cells.first()).toHaveText('00 minutes 10 seconds');
    await expect(cells.first()).toHaveCSS('text-align', 'end');
    const sizes = await cells.first().evaluate(cell => [getComputedStyle(cell, '::after').fontSize,
        getComputedStyle(cell.closest('table')!).fontSize]);
    expect(sizes[0]).toBe(sizes[1]);
    // German and Dutch wording, and a time the game updates later.
    await cells.first().evaluate(cell => { cell.textContent = '02 Min. 14 Sek.'; });
    await expect.poll(() => cells.first().evaluate(cell => cell.dataset.lsswTime)).toBe('2:14');
    await cells.nth(1).evaluate(cell => { cell.textContent = '00 minuten 34 seconden'; });
    await expect.poll(() => cells.nth(1).evaluate(cell => cell.dataset.lsswTime)).toBe('0:34');
    // Anything else keeps the game's text visible.
    await cells.nth(2).evaluate(cell => { cell.textContent = 'unterwegs'; });
    await expect.poll(() => cells.nth(2).evaluate(cell => cell.hasAttribute('data-lssw-time'))).toBe(false);
    await expect(cells.nth(2)).not.toHaveCSS('font-size', '0px');
    // Switching the style off returns every cell to the game's text.
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('[data-lssw-time]')).toHaveCount(0);
    await expect(cells.first()).not.toHaveCSS('font-size', '0px');
    expect(harness.errors).toEqual([]);
});

for (const width of [390, 1280]) {
    test(`picked vehicles are marked in the list and stay in view as chips in the dispatch bar (${width}px window)`, async ({ context, page }) => {
        const harness = await open(context, page, { width });
        const chips = page.locator('#container_navbar_alarm > .lssw-picked > .lssw-picked-list > button');
        await expect(page.locator('.lssw-picked')).toBeHidden();
        for (const index of [6, 1, 3]) await page.locator(`#vehicle_checkbox_${index}`).check();
        // Chips follow the list order, name the vehicle and say what they do.
        await expect(chips).toHaveText(['2Deselect Engine 12-131✕', '2Deselect Heavy rescue tanker 4x4 from the northern district✕', '2Deselect Rescue 12-191✕']);
        await expect(chips.first()).toHaveAccessibleName('Deselect Engine 12-131');
        await expect(page.locator('.lssw-picked')).toHaveAttribute('aria-label', 'Selected vehicles');
        // The chips keep one line, however many are picked; the row scrolls sideways.
        for (const index of [2, 4, 5, 7, 8]) await page.locator(`#vehicle_checkbox_${index}`).check();
        await expect(chips).toHaveCount(8);
        const tops = await chips.evaluateAll(list => new Set(list.map(chip => Math.round(chip.getBoundingClientRect().top))).size);
        expect(tops).toBe(1);
        expect(await chips.evaluateAll(list => list.every(chip => chip.getBoundingClientRect().height >= 24))).toBe(true);
        for (const index of [2, 4, 5, 7, 8]) await page.locator(`#vehicle_checkbox_${index}`).uncheck();
        // A picked row gets the tint and a bar at its start that does not depend on colour.
        const row = page.locator('#vehicle_show_table_all tbody tr').first();
        const other = page.locator('#vehicle_show_table_all tbody tr').nth(1);
        const tint = await page.evaluate(() => {
            const probe = document.createElement('i');
            probe.style.color = getComputedStyle(document.body).getPropertyValue('--lssw-on-surface');
            document.body.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        });
        await expect(row.locator('td').nth(2)).toHaveCSS('background-color', tint);
        await expect(other.locator('td').nth(2)).not.toHaveCSS('background-color', tint);
        await expect(row.locator('td').first()).toHaveCSS('box-shadow', /inset/);
        // The keyboard clears a vehicle from its chip; focus moves to the next chip, then back, then to dispatch.
        await chips.nth(1).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#vehicle_checkbox_3')).not.toBeChecked();
        await expect(page.locator('#vehicle_amount')).toHaveText('2');
        await expect(chips).toHaveText(['2Deselect Engine 12-131✕', '2Deselect Rescue 12-191✕']);
        await expect(chips.nth(1)).toBeFocused();
        await page.keyboard.press('Space');
        await expect(chips).toHaveText(['2Deselect Engine 12-131✕']);
        await expect(chips.first()).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('.lssw-picked')).toBeHidden();
        await expect(page.locator('#vehicle_show_table_all input:checked')).toHaveCount(0);
        await expect(page.locator('#container_navbar_alarm button:focus')).toHaveCount(1);
        // A selection the game makes itself, without an event, shows once its counter changes.
        await page.evaluate(() => {
            (document.getElementById('vehicle_checkbox_2') as HTMLInputElement).checked = true;
            (document.getElementById('vehicle_amount') as HTMLInputElement).value = '1';
        });
        await expect(chips).toHaveText(['2Deselect Patrol 41.08✕']);
        // Switching the style off removes the chips and the marks.
        await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
        await expect(page.locator('.lssw-picked')).toHaveCount(0);
        await expect(other.locator('td').nth(2)).not.toHaveCSS('background-color', tint);
        expect(harness.errors).toEqual([]);
    });
}

for (const theme of ['light', 'dark']) test(`clear selection deselects every picked vehicle without dispatching (${theme})`, async ({ context, page }) => {
    const harness = await open(context, page, { theme });
    const strip = page.locator('#container_navbar_alarm > .lssw-picked');
    const clear = strip.getByRole('button', { name: 'Clear selection' });
    for (const index of [1, 3, 5]) await page.locator(`#vehicle_checkbox_${index}`).check();
    await expect(clear).toBeVisible();
    // The chips sit clear of the bar's top edge (issue #84) and Clear stays outside the scrolling strip.
    const gap = await strip.evaluate(node => node.querySelector('.lssw-picked-chip')!.getBoundingClientRect().top
        - node.closest('#container_navbar_alarm')!.getBoundingClientRect().top);
    expect(gap).toBeGreaterThanOrEqual(8);
    for (const index of [2, 4, 6, 7, 8]) await page.locator(`#vehicle_checkbox_${index}`).check();
    await strip.locator('.lssw-picked-list').evaluate(list => { list.scrollLeft = list.scrollWidth; });
    await expect(clear).toBeInViewport();
    expect(await clear.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(24);
    const actions = await page.evaluate(() => window.__nativeActions ?? 0);
    await clear.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#vehicle_show_table_all input:checked')).toHaveCount(0);
    await expect(page.locator('#vehicle_amount')).toHaveText('0');
    await expect(strip).toBeHidden();
    await expect(page.locator('#container_navbar_alarm button:focus')).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(actions);
    expect(harness.errors).toEqual([]);
});

test('picked vehicle chips use the game\'s language', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable');
    await page.locator('#vehicle_checkbox_1').check();
    await expect(page.locator('.lssw-picked')).toHaveAttribute('aria-label', 'Ausgewählte Fahrzeuge');
    await expect(page.locator('.lssw-picked-list > button')).toHaveAccessibleName('Engine 12-131 abwählen');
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
        // With picked vehicles, so the marked rows and the chips are checked too.
        for (const index of [1, 3]) await page.locator(`#vehicle_checkbox_${index}`).check();
        await expect(page.locator('.lssw-picked-list > button')).toHaveCount(2);
        const results = await new AxeBuilder({ page }).include('#vehicle_list_step').include('#container_navbar_alarm')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}
