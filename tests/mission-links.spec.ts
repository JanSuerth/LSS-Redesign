import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

// The game's Bootstrap link blue on its striped rows, with a vehicle list, a highlighted row and an arrived vehicle.
const addGameTables = (page: Page) => page.evaluate(() => {
    document.head.insertAdjacentHTML('beforeend', `<style>
        a { color: #337ab7; text-decoration: none; }
        .table-striped > tbody > tr:nth-of-type(odd) { background: #f9f9f9; }
        .dark:not(.bright) .table-striped > tbody > tr:nth-of-type(odd) { background: #222b36; }
        .table > tbody > tr.success { background: #dff0d8; }
        .table td { color: #333; font-size: 14px; }
        .dark:not(.bright) .table > tbody > tr:not(.success) > td { color: #eee; }
    </style>`);
    const list = document.querySelector<HTMLTableElement>('#vehicle_show_table_all')!;
    list.classList.add('table', 'table-striped');
    list.tBodies[0].innerHTML = `
        <tr><td>Engine 1</td><td><a class="mission_building_label" href="/buildings/7">North station</a></td></tr>
        <tr><td>Engine 2</td><td><a class="mission_building_label" href="/buildings/8">South station</a></td></tr>
        <tr class="success"><td>Engine 3</td><td><a class="mission_building_label" href="/buildings/9">East station</a></td></tr>`;
    document.querySelector('#col_left')!.insertAdjacentHTML('beforeend', `
        <table id="mission_vehicle_at_mission" class="table table-striped"><tbody>
            <tr><td><a href="/vehicles/4">Command 1</a> <small>(Command vehicle)</small></td>
                <td><a href="/profile/5">Synthetic player</a></td></tr>
        </tbody></table>`);
});

const style = (locator: Locator) => locator.evaluate(node => {
    const { color, textDecorationLine } = getComputedStyle(node);
    return { color, line: textDecorationLine };
});

test('mission window: links in the vehicle tables are readable and a link inside text is underlined', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await addGameTables(page);
    const station = page.getByRole('link', { name: 'North station' });
    const vehicle = page.getByRole('link', { name: 'Command 1' });
    const owner = page.getByRole('link', { name: 'Synthetic player' });
    expect(await style(station)).toEqual({ color: 'rgb(36, 87, 130)', line: 'none' });
    expect(await style(page.getByRole('link', { name: 'East station' }))).toEqual({ color: 'rgb(36, 87, 130)', line: 'none' });
    expect(await style(vehicle)).toEqual({ color: 'rgb(36, 87, 130)', line: 'underline' });
    expect(await style(owner)).toEqual({ color: 'rgb(36, 87, 130)', line: 'none' });
    const results = await new AxeBuilder({ page }).include('#vehicle_show_table_all').include('#mission_vehicle_at_mission')
        .withRules(['color-contrast', 'link-in-text-block']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
    // The original view keeps the game's links.
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    expect(await style(station)).toEqual({ color: 'rgb(51, 122, 183)', line: 'none' });
    expect(await style(vehicle)).toEqual({ color: 'rgb(51, 122, 183)', line: 'none' });
    expect(harness.errors).toEqual([]);
});

test('mission window, dark: plain rows get the light link colour and highlighted rows keep the game\'s', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=dark');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await addGameTables(page);
    expect(await style(page.getByRole('link', { name: 'North station' }))).toEqual({ color: 'rgb(196, 221, 255)', line: 'none' });
    expect(await style(page.getByRole('link', { name: 'East station' }))).toEqual({ color: 'rgb(51, 122, 183)', line: 'none' });
    expect(await style(page.getByRole('link', { name: 'Command 1' }))).toEqual({ color: 'rgb(196, 221, 255)', line: 'underline' });
    const results = await new AxeBuilder({ page }).include('#vehicle_show_table_all tbody tr:not(.success)')
        .include('#mission_vehicle_at_mission').withRules(['color-contrast', 'link-in-text-block']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('mission window: the button that loads missing vehicles is at least 24 px tall', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await page.evaluate(() => {
        document.head.insertAdjacentHTML('beforeend', '<style>.btn-xs { padding: 1px 5px; font-size: 12px; line-height: 1.5; border: 1px solid; } .btn-block { display: block; }</style>');
        document.querySelector('#vehicle_list_step')!.insertAdjacentHTML('afterbegin',
            '<a href="/missions/1/missing_vehicles" class="btn btn-xs btn-warning missing_vehicles_load btn-block">Load missing vehicles</a>');
    });
    const height = await page.locator('.missing_vehicles_load').evaluate(node => node.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(24);
    expect(harness.errors).toEqual([]);
});
