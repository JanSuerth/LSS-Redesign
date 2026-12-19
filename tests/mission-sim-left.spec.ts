import { expect, test } from '@playwright/test';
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

test('SimModus keeps empty requests and care in place in the small preview', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 780 });
    await page.goto(origin + '/missions/1?kind=own&lang=de');
    await page.selectOption('#mw-layout', 'sim');
    await page.click('#mw-edit');
    await page.locator('.lssr-mw-editor .mwe-advanced').click();
    const left = page.locator('.lssr-mw-editor .mw-sim-left');
    await expect(left.locator('.mw-pending')).toHaveText('+1 anfahrend');
    await page.selectOption('.mwe-scenario', 'small');
    await expect(left.locator('[data-panel=missing] .mw-empty')).toHaveText('Nachforderungen N/A');
    await expect(left.locator('[data-panel=missing] .mw-empty')).toBeVisible();
    await expect(left.locator('[data-panel=care] .mw-empty')).toBeVisible();
    await expect.poll(() => left.evaluate(el => {
        const panels = el.querySelectorAll(':scope > .mw-panel, :scope > .mw-tabs');
        return Array.from(panels).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
            .map(panel => panel.getAttribute('data-panel') ?? 'tabs');
    })).toEqual(['info', 'missing', 'tabs', 'care', 'situation']);
});

test('the narrow SimModus drawer wraps long live metadata and preserves the original notice', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 730 });
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&unitTables&vehicleTable&theme=dark');
    await page.locator('#mission_general_info').evaluate(el => el.setAttribute('data-address', 'Musterweg'));
    await page.locator('#mission_vehicle_driving a[vehicle_type_id]').first().evaluate(el => el.setAttribute('vehicle_type_id', '3'));
    const original = await page.locator('#missing_text').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-rail button').first().click();
    const left = page.locator('.mw-sim-left');
    const address = 'Beispielstraße'.repeat(12);
    await page.locator('#mission_general_info').evaluate((el, value) => el.setAttribute('data-address', value), address);
    await expect(left.locator('[data-field=address]')).toHaveText(address);
    await expect(left.locator('.mw-pending')).toHaveText('+1 anfahrend');
    await expect(left.locator('.mw-tab-label').first()).toBeVisible();
    expect(await left.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await left.locator('.mw-original-notice').press('Enter');
    await expect(left.locator('#missing_text')).toBeVisible();
    expect(await left.locator('#missing_text').evaluate((el, saved) => el === saved, original)).toBe(true);
});
