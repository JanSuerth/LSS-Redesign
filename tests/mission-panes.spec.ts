import AxeBuilder from '@axe-core/playwright';
import { test, expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

// The mission frame as the game sizes it, with a long vehicle list and many vehicles at the mission (synthetic names).
const missionUrl = (theme = 'light', path = 'missions/1') =>
    `https://game.test/${path}?kind=own&lang=de&theme=${theme}&unitTables&vehicleTable&aaoGrid&manyVehicles&gameFrame&distance`;
const open = async (context: BrowserContext, page: Page, { width = 1280, height = 800, theme = 'light' } = {}) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width, height });
    await page.goto(missionUrl(theme));
    await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    return harness;
};
const top = (locator: Locator) => locator.evaluate(node => Math.round(node.getBoundingClientRect().top));

test('the header stays and each list scrolls in its own area', async ({ context, page }) => {
    const harness = await open(context, page);
    await expect(page.locator('body')).toHaveClass(/lssw-mission-panes/);
    const container = page.locator('#iframe-inside-container');
    const units = page.locator('#col_left > .lssw-pane-units');
    const vehicles = page.locator('#vehicle_list_step > .tab-content');
    // The window itself has nothing to scroll; both lists do.
    expect(await container.evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    for (const list of [units, vehicles]) expect(await list.evaluate(node => node.scrollHeight > node.clientHeight + 100)).toBe(true);
    // Both areas end above the dispatch bar.
    const barTop = await top(page.locator('#container_navbar_alarm'));
    for (const list of [units, vehicles]) expect((await list.boundingBox())!.y + (await list.boundingBox())!.height).toBeLessThanOrEqual(barTop);

    const title = page.locator('#missionH1');
    const titleTop = await top(title);
    const rulesTop = await top(page.locator('#mission-aao-group'));
    const tabsTop = await top(page.locator('#tabs'));
    await vehicles.hover();
    await page.mouse.wheel(0, 1500);
    await expect.poll(() => vehicles.evaluate(node => node.scrollTop)).toBeGreaterThan(500);
    await units.hover();
    await page.mouse.wheel(0, 800);
    await expect.poll(() => units.evaluate(node => node.scrollTop)).toBeGreaterThan(200);
    // Nothing else moved: the header, the dispatch rules and the vehicle categories stay where they were.
    expect(await top(title)).toBe(titleTop);
    expect(await top(page.locator('#mission-aao-group'))).toBe(rulesTop);
    expect(await top(page.locator('#tabs'))).toBe(tabsTop);
    expect(await container.evaluate(node => node.scrollTop)).toBe(0);
    // The table heading stays at the top of its list.
    expect(await top(page.locator('#vehicle_show_table_all > thead'))).toBe(await top(vehicles));
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('a focused vehicle scrolls into view below the table heading', async ({ context, page }) => {
    const harness = await open(context, page);
    const checkbox = page.locator('#vehicle_checkbox_30');
    await checkbox.focus();
    await expect(checkbox).toBeFocused();
    const head = (await page.locator('#vehicle_show_table_all > thead').boundingBox())!;
    const box = (await checkbox.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(await top(page.locator('#container_navbar_alarm')));
    // Shift+Tab walks back through the list, each vehicle in view.
    await page.keyboard.press('Shift+Tab');
    const previous = page.locator(':focus');
    const previousBox = (await previous.boundingBox())!;
    expect(previousBox.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    expect(await page.locator('#iframe-inside-container').evaluate(node => node.scrollTop)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the dispatch rules collapse, and the choice is kept for the next mission', async ({ context, page }) => {
    const harness = await open(context, page);
    const toggle = page.getByRole('button', { name: 'AAO', exact: true });
    const rules = page.locator('#mission-aao-group');
    const units = page.locator('#col_left > .lssw-pane-units');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-controls', 'mission-aao-group');
    await expect(rules).toBeVisible();
    const openHeight = (await units.boundingBox())!.height;
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(rules).toBeHidden();
    await expect(toggle).toBeFocused();
    // The vehicles at the mission take the room.
    expect((await units.boundingBox())!.height).toBeGreaterThan(openHeight + 100);
    await page.reload();
    await expect(page.getByRole('button', { name: 'AAO', exact: true })).toHaveAttribute('aria-expanded', 'false');
    await expect(rules).toBeHidden();
    await page.getByRole('button', { name: 'AAO', exact: true }).press('Space');
    await expect(rules).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('lssw-aao-collapsed'))).toBeNull();
    expect(harness.errors).toEqual([]);
});

test('below 1200px and in low windows the window scrolls as before', async ({ context, page }) => {
    const harness = await open(context, page, { width: 1199 });
    const container = page.locator('#iframe-inside-container');
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission-panes/);
    expect(await container.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
    // The areas do not take part in the layout; the collapse toggle still works.
    await expect(page.locator('#col_left > .lssw-pane').first()).toHaveCSS('display', 'contents');
    await expect(page.getByRole('button', { name: 'AAO', exact: true })).toBeVisible();
    // Widening the open window switches the areas on, a low window switches them off again.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('body')).toHaveClass(/lssw-mission-panes/);
    await page.setViewportSize({ width: 1280, height: 340 });
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission-panes/);
    expect(harness.errors).toEqual([]);
});

test('switching the mission window style off restores the game\'s column', async ({ context, page }) => {
    const harness = await open(context, page);
    const childIds = () => page.locator('#col_left').evaluate(left => [...left.children].map(node => node.id || node.tagName).join(','));
    await expect(page.locator('#col_left > .lssw-pane')).toHaveCount(2);
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('.lssw-pane, .lssw-rules-box, .lssw-rules-toggle')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission-panes/);
    await expect(page.locator('#col_left > #mission-aao-group')).toBeVisible();
    await expect(page.locator('#col_left > #mission_vehicle_at_mission')).toHaveCount(1);
    const restored = await childIds();
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
    await expect(page.locator('body')).toHaveClass(/lssw-mission-panes/);
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('.lssw-pane')).toHaveCount(0);
    expect(await childIds()).toBe(restored);
    expect(harness.errors).toEqual([]);
});

test('in the mission frame the areas follow the frame', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(missionUrl('dark', 'frame'));
    const view = page.frameLocator('iframe');
    await expect(view.locator('body')).toHaveClass(/lssw-mission-panes/);
    expect(await view.locator('#iframe-inside-container').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    expect(harness.errors).toEqual([]);
});

test('the maximum distances open from a gear above the vehicle list', async ({ context, page }) => {
    const harness = await open(context, page);
    const gear = page.getByRole('button', { name: 'Maximale Entfernung: 100 km, Luftfahrzeuge 100 km' });
    const panel = page.locator('#lssw-distance-panel');
    await expect(gear).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await expect(page.locator('#col_left #group_max_distance')).toHaveCount(0);
    // The game's copies for extra small screens stay in place.
    await expect(page.locator('#col_right > #group_max_distance.visible-xs')).toHaveCount(1);
    expect((await gear.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    await gear.focus();
    await page.keyboard.press('Enter');
    await expect(gear).toHaveAttribute('aria-expanded', 'true');
    const link = panel.getByRole('link', { name: '200 km' }).first();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', /distance_max=200/u);
    // The list makes room and still ends above the dispatch bar, with nothing for the window to scroll.
    const list = page.locator('#vehicle_list_step > .tab-content');
    await expect.poll(async () => (await list.boundingBox())!.y + (await list.boundingBox())!.height)
        .toBeLessThanOrEqual(await top(page.locator('#container_navbar_alarm')));
    expect(await page.locator('#iframe-inside-container').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    // Escape inside the panel closes it and returns to the gear.
    await link.focus();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(gear).toBeFocused();
    // Switching the style off puts the choices back at the foot of the left column.
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('.lssw-distance-toggle, #lssw-distance-panel')).toHaveCount(0);
    expect(await page.locator('#col_left').evaluate(left => [...left.children].slice(-3).map(node => node.id || node.tagName)))
        .toEqual(['group_max_distance', 'BR', 'group_aircraft_max_distance']);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('needs and notes above the columns collapse into one box that remembers the choice', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${missionUrl()}&vehicleNeeds`);
    const toggle = page.getByRole('button', { name: /^Bedarf und Hinweise/u });
    const content = page.locator('#lssw-briefing-content');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(content.locator('#missing_text')).toHaveCount(1);
    // The header repeats the needs' own count, so it stays readable while the box is closed.
    const count = (await page.locator('.lssw-active-needs > summary .lssw-summary-badge').textContent())!;
    await expect(toggle.locator('.lssw-summary-badge')).toHaveText(count.trim());
    // Like the game's notice the box stands out: yellow while needs are unchecked, with the sort in its header.
    await expect(page.locator('.lssw-briefing')).toHaveAttribute('data-state', 'unchecked');
    await expect(page.locator('.lssw-briefing-head .lssw-need-sort').getByRole('combobox', { name: 'Bedarf sortieren' })).toBeVisible();
    await expect(page.locator('.lssw-briefing #missing_text')).toHaveCSS('border-inline-start-width', '0px');
    // Open, the box leaves too little room for the vehicle rows, so the window scrolls; closed, the lists scroll.
    await expect(page.locator('body')).not.toHaveClass(/(^|\s)lssw-mission-panes(\s|$)/u);
    await toggle.click();
    await expect(content).toBeHidden();
    await expect(page.locator('.lssw-need-sort')).toBeHidden();
    await expect(toggle.locator('.lssw-summary-badge')).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission-panes(\s|$)/u);
    // The game's message slots stay outside the box.
    await expect(page.locator('.lssw-briefing #flash_insert_point, .lssw-briefing #infoBox')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: /^Bedarf und Hinweise/u })).toHaveAttribute('aria-expanded', 'false');
    // The open needs strip leads back to the needs and opens the box for that.
    const back = page.locator('.lssw-open-strip').getByRole('button', { name: 'Zum Bedarf' });
    await expect(back).toBeVisible();
    await back.click();
    await expect(content).toBeVisible();
    await expect(page.locator('.lssw-active-needs > summary')).toBeFocused();
    // Switching the style off returns the nodes in their order, without the box.
    const order = () => page.locator('#iframe-inside-container').evaluate(node => [...node.children].map(child => child.id || child.className).join(','));
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('.lssw-briefing')).toHaveCount(0);
    expect(await order()).toContain('missing_text');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    test(`axe: scrolling mission lists, ${theme}, have no WCAG A/AA violations`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`${missionUrl(theme)}&vehicleNeeds`);
        await page.getByRole('button', { name: 'AAO', exact: true }).click();
        await page.locator('.lssw-distance-toggle').click();
        const results = await new AxeBuilder({ page }).include('.lssw-briefing').include('#col_left').include('#mission-form')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}
