import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

// The game's markup for the special rights button, a vehicle row's equipment load and the table's search toggle.
const vehicleRow = (id: number) => `<tr id="vehicle_element_content_${id}"><td>Logistics ${id}</td><td>
    <div class="dispatch-vehicle-equipments-container"><span class="capacity-info">
        <img src="/images/equipment_dark.png" width="20" height="20">
        <span class="capacity-used-amount">15</span> / <span class="capacity-total-amount">20</span>
    </span></div></td></tr>`;

const addGameControls = (page: Page) => page.evaluate(row => {
    document.querySelector('#vehicle_list_step')!.insertAdjacentHTML('afterbegin', `
        <a class="btn btn-success btn-xs" href="#" id="sonderrechte_switch">
            <img src="/images/icons8-megaphone.svg" style="width:15px;height:15px;" id="sonderreche_icon">
            <span id="sonderrechte_text">Priority 1</span>
        </a>`);
    const table = document.querySelector<HTMLTableElement>('#vehicle_show_table_all')!;
    table.tHead!.rows[0].insertAdjacentHTML('beforeend', `<th><div class="tablesorter-header-inner">
        <a href="#" id="show_search_all" table_id="all" class="show_hide_search"><span class="glyphicon glyphicon-search"></span></a>
    </div></th>`);
    table.tBodies[0].insertAdjacentHTML('beforeend', row);
}, vehicleRow(1));

test('mission window: icons without text are named or marked as decoration', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=light&vehicleTable');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await addGameControls(page);
    await expect(page.locator('#sonderreche_icon')).toHaveAttribute('alt', '');
    await expect(page.getByRole('link', { name: 'Priority 1', exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Equipment' })).toHaveCount(1);
    // The fixture has no icon font, so the toggle has no size; its name is what matters here.
    await expect(page.locator('#show_search_all')).toHaveAccessibleName('Search vehicles');
    // Rows of another vehicle tab arrive later.
    await page.locator('#vehicle_show_table_all tbody').evaluate((body, row) => body.insertAdjacentHTML('beforeend', row), vehicleRow(2));
    await expect(page.getByRole('img', { name: 'Equipment' })).toHaveCount(2);
    const headers = page.locator('#vehicle_show_table_all thead tr:first-child th');
    await expect(headers.nth(0)).toHaveAccessibleName('Select');
    await expect(headers.nth(1)).toHaveAccessibleName('Status');
    const results = await new AxeBuilder({ page }).include('#vehicle_list_step')
        .withRules(['image-alt', 'link-name', 'role-img-alt', 'empty-table-header']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('mission window: names of others are kept and the original view removes the layout\'s', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await addGameControls(page);
    const search = page.locator('#show_search_all');
    const equipment = page.locator('#vehicle_element_content_1 .capacity-info img');
    await expect(search).toHaveAttribute('aria-label', 'Search vehicles');
    await search.evaluate(node => node.setAttribute('aria-label', 'Filter'));
    await equipment.evaluate(node => node.setAttribute('src', '/images/other.png'));
    await expect(equipment).not.toHaveAttribute('alt');
    await expect(search).toHaveAttribute('aria-label', 'Filter');
    await equipment.evaluate(node => node.setAttribute('src', '/images/equipment.png'));
    await expect(equipment).toHaveAttribute('alt', 'Equipment');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    await expect(equipment).not.toHaveAttribute('alt');
    await expect(page.locator('#sonderreche_icon')).not.toHaveAttribute('alt');
    await expect(search).toHaveAttribute('aria-label', 'Filter');
    expect(harness.errors).toEqual([]);
});

test('mission window: icon names follow the game language', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=nl&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await addGameControls(page);
    await expect(page.locator('#show_search_all')).toHaveAttribute('aria-label', 'Voertuigen zoeken');
    await expect(page.locator('#vehicle_element_content_1 .capacity-info img')).toHaveAttribute('alt', 'Uitrusting');
    expect(harness.errors).toEqual([]);
});
