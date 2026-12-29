import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let source: string;
test.beforeAll(async () => { source = await buildV2(); });

async function open(page: Page, width: number, theme: string) {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&unitTables&vehicleTable&scheduled&theme=' + theme);
    await page.evaluate(() => {
        clearInterval(window.__countdownTimer);
        document.getElementById('mission_countdown_start_in_sample')!.textContent = '00:03:00';
        const table = document.querySelector<HTMLTableElement>('#mission_vehicle_at_mission')!;
        const foot = table.tBodies[0].insertRow().insertCell();
        foot.colSpan = 6;
        foot.append(Object.assign(document.createElement('a'), { href: '#', textContent: 'More' }));
        document.querySelector('#vehicle_row_3 [vehicle_type_id]')!.setAttribute('vehicle_type_id', '28');
        document.querySelector('#vehicle_row_11 [vehicle_type_id]')!.setAttribute('vehicle_type_id', '32');
    });
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar > button').first().click();
}

for (const [width, theme] of [[1280, 'light'], [754, 'dark']] as const) {
    test('SimModus shows live crew and counts each vehicle once at ' + width, async ({ page }) => {
        await open(page, width, theme);
        const units = page.locator('.mw-host .mw-units');
        const summary = units.locator('.mw-unit-summary');
        await expect(summary).toHaveText(/3 .*2 .*17 /);
        await expect(units.locator('tbody tr[data-mwa-group]')).toHaveCount(5);
        await expect(units.locator('tbody tr[data-mwa-footer] a')).toBeVisible();
        const warning = units.locator('.mw-unit-warning');
        await expect(warning).toBeVisible();
        const crew = units.locator('#vehicle_row_1 [data-mwa-column=crew]');
        const full = units.locator('#vehicle_row_11 [data-mwa-column=crew]');
        await expect(full).toHaveText('2');
        await expect(full).toHaveAttribute('data-mwa-max', '2');
        await expect(full).not.toHaveAttribute('data-mwa-low');
        await expect(crew).toHaveText('1');
        await expect(crew).toHaveAttribute('data-mwa-low', '');
        expect(await crew.evaluate(el => getComputedStyle(el, '::after').content)).toContain('/9');
        expect(await crew.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
        expect(await units.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
        await units.screenshot({ path: test.info().outputPath('units.png') });
        await page.locator('#vehicle_row_1 .building_list_fms').evaluate(el =>
            el.classList.replace('building_list_fms_3', 'building_list_fms_5'));
        await expect(summary).toHaveText(/2 .*3 .*17 /);
        await crew.evaluate(el => { el.firstChild!.nodeValue = '10'; });
        await expect(crew).not.toHaveAttribute('data-mwa-max');
        await expect(crew).not.toHaveAttribute('data-mwa-low');
        await expect(summary).toHaveText(/2 .*3 .*26 /);
        await crew.evaluate(el => { el.textContent = '–'; });
        await expect(summary).not.toContainText('26');
        await page.locator('#mission_countdown_start_in_sample').evaluate(el => { el.textContent = '00:00'; });
        await expect(warning).toBeHidden();
        const type = units.locator('#vehicle_row_11 [vehicle_type_id]');
        await type.evaluate(el => el.removeAttribute('vehicle_type_id'));
        await expect(full).not.toHaveAttribute('data-mwa-max');
        await expect(full).not.toHaveAttribute('title');
        await full.evaluate(el => el.setAttribute('title', 'Native'));
        await units.locator('#vehicle_row_11 a[href^="/vehicles/"]').evaluate(el => el.setAttribute('vehicle_type_id', '32'));
        await expect(full).toHaveAttribute('data-mwa-max', '2');
        await expect(full).toHaveAttribute('title', 'Native');
        const original = await full.elementHandle();
        await page.selectOption('#mw-layout', 'native');
        expect(await original!.evaluate(el => el.isConnected && !el.hasAttribute('data-mwa-max')
            && !el.hasAttribute('aria-label') && el.getAttribute('title') === 'Native' && el.textContent === '2')).toBe(true);
        await expect(page.locator('.mw-unit-summary,.mw-unit-warning')).toHaveCount(0);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('the native More link only occupies its own row in a vertical group list', async ({ page }) => {
    await open(page, 1280, 'light');
    await page.selectOption('#mw-layout', 'overview');
    const footer = page.locator('#mw-area tr[data-mwa-footer]');
    await expect(footer.getByRole('link', { name: 'More' })).toBeVisible();
    expect(await footer.evaluate(row => row.clientHeight <= row.firstElementChild!.clientHeight + 1)).toBe(true);
});
