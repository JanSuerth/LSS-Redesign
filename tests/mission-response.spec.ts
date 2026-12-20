import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://game.test';
let script: string;

test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, {
        '/missions/1': 'mission.html',
    }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

async function openSim(page: Page, query: string) {
    await page.goto(`${origin}/missions/1?kind=own&vehicleTable&liveBar&${query}`);
    await page.locator('#mw-layout').selectOption('sim');
}

test('without the game switch, the response choice adds the native field only while it is off', async ({ page }) => {
    await openSim(page, 'lang=de');
    const toggle = page.locator('.mw-response > button');
    const field = page.locator('#mission-form input[name="sonderrechte"]');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toHaveAccessibleName(/Sondersignal/u);
    await expect(field).toHaveCount(0);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(field).toHaveValue('0');
    await toggle.click();
    await expect(field).toHaveCount(0);
    await toggle.click();
    await expect(field).toHaveCount(1);
    // A layout change resets the fallback choice.
    await page.locator('#mw-layout').selectOption('native');
    await expect(field).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('with the game switch, one press clicks the switch once and adds no field', async ({ page }) => {
    await page.goto(`${origin}/missions/1?kind=own&vehicleTable&liveBar&lang=nl&specialRights`);
    await page.selectOption('#mw-layout', 'native');
    const original = await page.locator('[data-field=response] #sonderrechte_switch').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    await expect(page.locator('#sonderrechte_switch, .mw-response > button')).toHaveCount(1);
    const toggle = page.locator('.mw-response > #sonderrechte_switch');
    expect(await toggle.evaluate((node, source) => node === source, original)).toBe(true);
    await expect(toggle).toHaveText(/Prio 1/u);
    await toggle.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await expect(page.locator('#mission-form input[name="sonderrechte"]')).toHaveCount(1);
    await expect(page.locator('input[data-mw-response]')).toHaveCount(0);
    await page.selectOption('#mw-layout', 'native');
    await expect(page.locator('[data-field=response] #sonderrechte_switch')).toHaveCount(1);
});

test('SimModus requirements show matching vehicles en route', async ({ page }) => {
    await page.goto(`https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&unitTables&vehicleTable&vehicleNeeds&liveBar`);
    // One vehicle en route becomes an ELW 1 (type 3), which the mission still needs twice.
    await page.locator('#mission_vehicle_driving a[vehicle_type_id]').first().evaluate(node => node.setAttribute('vehicle_type_id', '3'));
    await page.locator('#mw-layout').selectOption('sim');
    const row = page.locator('.mw-sim-left .mw-comparison > div', { hasText: 'ELW 1' });
    await expect(row.locator('.mw-pending')).toHaveText('+1 anfahrend');
    await expect(row).toHaveAttribute('data-pending', 'some');
    await expect(page.locator('.mw-sim-left .mw-comparison > div', { hasText: 'ELW 2' }).locator('.mw-pending')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the en-route count follows the vehicles en route table', async ({ page }) => {
    await page.goto(`https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&unitTables&vehicleTable&vehicleNeeds&liveBar`);
    await page.locator('#mw-layout').selectOption('sim');
    const pending = page.locator('.mw-sim-left .mw-comparison > div', { hasText: 'ELW 1' }).locator('.mw-pending');
    await expect(pending).toHaveCount(0);
    await page.locator('#mission_vehicle_driving a[vehicle_type_id]').first().evaluate(node => node.setAttribute('vehicle_type_id', '3'));
    // The game replaces rows when a vehicle is added; a row change wakes the count.
    await page.locator('#mission_vehicle_driving tbody').evaluate(body => body.append((body as HTMLTableSectionElement).rows[0].cloneNode(true)));
    await expect(pending).toHaveText('+2 anfahrend');
});

test('a field of the game that arrives later replaces the response fallback', async ({ page }) => {
    await openSim(page, 'lang=de');
    const toggle = page.locator('.mw-response > button');
    await toggle.click();
    await expect(page.locator('input[data-mw-response]')).toHaveCount(1);
    await page.locator('#mission-form').evaluate(form => form.insertAdjacentHTML('afterbegin', '<input type="hidden" id="sonderrechte" name="sonderrechte" value="1">'));
    await expect(page.locator('input[data-mw-response]')).toHaveCount(0);
    await expect(page.locator('#mission-form input[name="sonderrechte"]')).toHaveCount(1);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    // The game changes its field by property; the reflected attribute keeps the control in step.
    await page.locator('#sonderrechte').evaluate(input => input.setAttribute('value', '0'));
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#sonderrechte').evaluate(input => input.insertAdjacentHTML('beforebegin',
        '<a href="#" id="sonderrechte_switch">Priority</a>'));
    await expect(toggle).toHaveCount(0);
    await expect(page.locator('.mw-response > #sonderrechte_switch')).toBeVisible();
    await page.selectOption('#mw-layout', 'native');
    await expect(page.locator('[data-field=response] #sonderrechte_switch')).toHaveCount(1);
});

test('the German fallback follows the selection in Native and SimModus', async ({ page }) => {
    await page.goto(`${origin}/missions/1?kind=own&vehicleTable&lang=de`);
    await page.locator('#mw-layout').selectOption('native');
    await expect(page.locator('[data-field=response] > .mw-response > button')).toBeVisible();
    await page.locator('#mw-layout').selectOption('sim');
    await expect(page.locator('[data-field=response] > .mw-response > button')).toBeVisible();
});

test('en-route counts follow status changes and a replacement table without a layout reload', async ({ page }) => {
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&unitTables&vehicleTable&vehicleNeeds&liveBar');
    await page.selectOption('#mw-layout', 'sim');
    const table = page.locator('#mission_vehicle_driving');
    const pending = page.locator('.mw-sim-left .mw-comparison > div', { hasText: 'ELW 1' }).locator('.mw-pending');
    await table.evaluate(el => {
        const replacement = el.cloneNode(true) as HTMLTableElement;
        replacement.querySelector('a[vehicle_type_id]')!.setAttribute('vehicle_type_id', '3');
        el.replaceWith(replacement);
    });
    await expect(pending).toHaveText('+1 anfahrend');
    const status = table.locator('.building_list_fms').first();
    await status.evaluate(el => el.classList.replace('building_list_fms_3', 'building_list_fms_4'));
    await expect(pending).toHaveCount(0);
    await status.evaluate(el => el.classList.replace('building_list_fms_4', 'building_list_fms_3'));
    await expect(pending).toHaveText('+1 anfahrend');
    await table.locator('tbody > tr').first().evaluate(row => row.remove());
    await expect(pending).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
