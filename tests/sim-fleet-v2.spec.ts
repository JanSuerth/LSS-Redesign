import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test.beforeEach(async ({ context }) => {
    await context.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
});

test('SimModus plus and minus use the original control once and restore the free row', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&distance&gameFrame');
    const box = page.locator('#mission-form input.vehicle_checkbox').first();
    const original = await box.elementHandle();
    const previous = await box.getAttribute('aria-label');
    await box.evaluate(node => node.addEventListener('change', () => node.setAttribute('data-changes',
        String(Number(node.getAttribute('data-changes')) + 1))));
    await page.selectOption('#mw-layout', 'sim');
    await expect(box).toHaveAccessibleName('Engine 12-131 vormerken');
    await expect(box).toHaveCSS('appearance', 'none');
    await box.focus();
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    await expect(box).toHaveAttribute('data-changes', '1');
    await expect(box).toBeHidden();
    const picked = page.locator('.mw-picked');
    await expect(picked).toContainText('Engine 12-131');
    await picked.getByRole('button', { name: /Engine 12-131/ }).click();
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAttribute('data-changes', '2');
    await expect(box).toBeVisible();
    await expect(picked).toBeEmpty();
    const search = page.getByPlaceholder('Fahrzeug oder Wache suchen');
    await search.fill('industrial park');
    await expect(page.locator('#mission-form .vehicle_checkbox:visible')).toHaveCount(1);
    await search.fill('NO SUCH STATION');
    await expect(page.getByText('Keine passenden Fahrzeuge')).toBeVisible();
    await search.fill('');
    await box.click();
    await expect(box).toHaveAttribute('data-changes', '3');
    await page.selectOption('#mw-layout', 'native');
    expect(await box.evaluate((node, source) => node === source, original)).toBe(true);
    expect(await box.getAttribute('aria-label')).toBe(previous);
    await expect(box).toBeChecked();
    await expect(box).toBeVisible();
    await expect(page.locator('[data-mw-station]')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('repeating a completed suggestion preserves manually chosen vehicles in SimModus', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.vehicleSuggestion', 'true'));
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds');
    const manual = page.locator('.vehicle_checkbox').first();
    await manual.check();
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await suggest.click();
    await expect(page.locator('.mw-picked button')).toHaveCount(4);
    await suggest.click();
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await expect(manual).toBeChecked();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
