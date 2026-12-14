import { test, expect, type Locator } from '@playwright/test';
import { prepare } from './harness.ts';

test('radio messages line up in fixed columns with requests to speak first', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/?theme=light&radioMessages');
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();
    await page.locator('#lssw-tab-radio').click();
    const rows = page.locator('#radio_panel_body li.radio_message:visible');
    await expect(rows).toHaveCount(5);

    // Status, vehicle and mission link share their columns across rows, whatever the vehicle name's length.
    const columns = await rows.evaluateAll(items => items.map(item => {
        const box = (node: Element | null) => node?.getBoundingClientRect();
        const status = box(item.querySelector('.building_list_fms'))!;
        const vehicle = box(item.querySelector('a'))!;
        const mission = box(item.querySelector('a ~ a'));
        const text = [...item.childNodes].find(node => node.nodeType === 3 && node.textContent!.trim())!;
        const range = document.createRange(); range.selectNodeContents(text);
        return { status: Math.round(status.left), vehicle: Math.round(vehicle.left), text: Math.round(range.getBoundingClientRect().left), mission: mission && Math.round(mission.right), height: status.height };
    }));
    expect(new Set(columns.map(column => column.status)).size).toBe(1);
    expect(new Set(columns.map(column => column.vehicle)).size).toBe(1);
    expect(new Set(columns.map(column => column.text)).size).toBe(1);
    expect(new Set(columns.filter(column => column.mission).map(column => column.mission)).size).toBe(1);
    expect(columns.every(column => column.height === 22)).toBe(true);
    // A long vehicle name wraps inside its column: nothing is cut off and the other columns stay put.
    const long = rows.nth(2).locator('a').first();
    expect(await long.evaluate(node => node.scrollWidth <= node.clientWidth && node.getBoundingClientRect().height > 20)).toBe(true);

    // Without a locate icon, the status text still lands in its own column, not in the locate column.
    await rows.nth(3).locator('img.vehicle_search').evaluate(node => node.remove());
    const textLeft = (item: Locator) => item.evaluate(node => {
        const text = [...node.childNodes].find(child => child.nodeType === 3 && child.textContent!.trim())!;
        const range = document.createRange(); range.selectNodeContents(text);
        return Math.round(range.getBoundingClientRect().left);
    });
    expect(await textLeft(rows.nth(3))).toBe(await textLeft(rows.nth(1)));

    // A longer mission label (other game languages) widens the column for every row instead of overflowing.
    await rows.locator('a ~ a').evaluateAll(links => links.forEach(link => { link.textContent = 'Naar de inzetlocatie'; }));
    const widened = await rows.evaluateAll(items => items.map(item => {
        const text = [...item.childNodes].find(node => node.nodeType === 3 && node.textContent!.trim())!;
        const range = document.createRange(); range.selectNodeContents(text);
        const mission = item.querySelector('a ~ a');
        return { text: Math.round(range.getBoundingClientRect().left), fits: !mission || mission.scrollWidth <= mission.clientWidth };
    }));
    expect(widened.every(row => row.fits)).toBe(true);
    // A long station button (an available vehicle) leaves a short callsign on one line.
    await rows.nth(0).locator('a ~ a').evaluate(link => { link.textContent = 'BW 01-32 Loppersum Noord'; });
    await rows.nth(0).locator('a').first().evaluate(link => { link.textContent = '01-3232'; });
    expect(await rows.nth(0).locator('a').first().evaluate(link => link.getBoundingClientRect().height)).toBeLessThan(20);
    expect(new Set(widened.map(row => row.text)).size).toBe(1);

    // Requests to speak come first with their own heading; an empty list takes no room. The drawn names are
    // hidden from assistive technology, which gets them as the lists' names instead.
    const important = page.locator('#radio_messages_important');
    expect(await important.evaluate(node => getComputedStyle(node, '::before').content)).toBe('"Requests to speak" / ""');
    expect(await page.locator('#radio_messages').evaluate(node => getComputedStyle(node, '::before').content)).toBe('"Messages" / ""');
    await expect(page.getByRole('list', { name: 'Requests to speak' })).toHaveCount(1);
    await expect(page.getByRole('list', { name: 'Messages' })).toHaveCount(1);
    await important.locator('li:visible').evaluate(node => node.remove());
    await expect(important).toBeHidden();
    expect(await page.locator('#radio_messages').evaluate(node => getComputedStyle(node, '::before').content)).toBe('none');

    // The alliance radio switch uses the soft off style.
    await expect(page.locator('#alliance_radio_off')).toHaveCSS('background-color', 'rgb(251, 233, 236)');

    // Original view hands the lists back without our names.
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('#radio_messages')).not.toHaveAttribute('aria-label');
    await expect(important).not.toHaveAttribute('aria-label');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('radio section names follow the game language', async ({ context, page }) => {
    await prepare(context);
    await page.goto('https://game.test/?lang=nl&radioMessages');
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();
    await page.locator('#lssw-tab-radio').click();
    expect(await page.locator('#radio_messages_important').evaluate(node => getComputedStyle(node, '::before').content)).toBe('"Spraakaanvragen" / ""');
    await expect(page.locator('#radio_messages_important')).toHaveAttribute('aria-label', 'Spraakaanvragen');
});
