import { expect, test, type Page } from '@playwright/test';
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

async function openSuggestions(page: Page, options = 'theme=light') {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.vehicleSuggestion', 'true'));
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&' + options);
}

test('repeating a completed suggestion preserves manually chosen vehicles in SimModus', async ({ page }) => {
    await openSuggestions(page);
    const manual = page.locator('.vehicle_checkbox').first();
    await manual.check();
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await suggest.click();
    const picked = page.locator('.mw-picked');
    await expect(picked.locator('button')).toHaveCount(4);
    await expect(picked.locator('[data-suggested]')).toHaveCount(3);
    await expect(picked.locator('.mw-pick-reason')).toHaveCount(3);
    for (const [index, need] of ['ELW 2', 'ELW 1', 'Drehleiter (DLK 23)'].entries()) {
        const remove = page.getByRole('button', { name: 'Testfahrzeug ' + (index + 2) });
        const row = picked.locator('[data-suggested]').filter({ has: remove });
        await expect(row.locator('.mw-pick-reason')).toContainText(need);
    }
    await expect(picked.locator('.mw-gap')).toHaveCount(0);
    await suggest.click();
    await expect(picked.locator('.mw-pick-reason')).toHaveCount(0);
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await expect(manual).toBeChecked();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus loads a missing vehicle once and waits for another suggestion before selecting it', async ({ page }) => {
    await openSuggestions(page, 'theme=dark');
    const form = page.locator('#mission-form');
    const secondElw = form.locator('.vehicle_checkbox[value="3"]');
    await secondElw.evaluate(box => {
        const row = box.closest('tr')!;
        const body = row.parentElement!;
        const form = box.closest('form')!;
        row.remove();
        const load = document.createElement('a');
        load.className = 'missing_vehicles_load';
        load.href = '/missions/1/missing_vehicles';
        load.textContent = 'Mehr laden';
        load.addEventListener('click', event => {
            event.preventDefault();
            form.dataset.loads = String(Number(form.dataset.loads ?? 0) + 1);
            body.append(row);
            load.remove();
        });
        form.prepend(load);
    });
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    const gap = page.locator('.mw-picked .mw-gap');
    const checked = form.locator('.vehicle_checkbox:checked');
    await expect(gap).toHaveCount(0);
    await suggest.click();
    await expect(checked).toHaveCount(3);
    await expect(gap).toHaveCount(1);
    await expect(gap).toContainText(/1\s*×?\s*ELW 1/);
    const load = gap.getByRole('button');
    await load.evaluate(button => (button as HTMLElement).click());
    await expect(form).not.toHaveAttribute('data-loads');
    await load.click();
    await expect(form).toHaveAttribute('data-loads', '1');
    await expect(load).toHaveCount(0);
    await expect(gap).toContainText('ELW 1');
    await expect(suggest).toBeFocused();
    await expect(secondElw).not.toBeChecked();
    await expect(checked).toHaveCount(3);
    await suggest.click();
    await expect(secondElw).toBeChecked();
    await expect(checked).toHaveCount(4);
    await expect(gap).toHaveCount(0);
    await expect(page.locator('.mw-picked .mw-pick-reason')).toHaveCount(4);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('a known shortage without a load control can be filled manually without marking it as suggested', async ({ page }) => {
    await openSuggestions(page, 'vehicleTable');
    await page.locator('#mission-form .vehicle_checkbox').evaluateAll(boxes => {
        [3, 34, 3, 2].forEach((type, index) => boxes[index].setAttribute('vehicle_type_id', String(type)));
    });
    const ladder = page.locator('#mission-form .vehicle_checkbox[value="4"]');
    await ladder.evaluate(box => box.setAttribute('disabled', ''));
    await page.selectOption('#mw-layout', 'sim');
    const picked = page.locator('.mw-picked');
    const gap = picked.locator('.mw-gap');
    await page.locator('[data-mw-action=suggest]').click();
    await expect(gap).toContainText('Drehleiter (DLK 23)');
    await expect(gap.getByRole('button')).toHaveCount(0);
    await ladder.evaluate(box => box.removeAttribute('disabled'));
    await ladder.check();
    await expect(gap).toHaveCount(0);
    await expect(picked.locator('[data-suggested]')).toHaveCount(3);
    await expect(picked.locator('.mw-pick-reason').filter({ hasText: 'Drehleiter' })).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('partial availability preserves suggestions and undo restores their reasons and gaps', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.clearSelection', 'true'));
    await openSuggestions(page);
    const engines = page.locator('#mission-form .vehicle_checkbox[vehicle_type_id="3"]');
    await engines.evaluateAll(boxes => boxes.forEach(box => box.setAttribute('disabled', '')));
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    const gap = page.locator('.mw-picked .mw-gap');
    const reasons = page.locator('.mw-picked .mw-pick-reason');
    await suggest.click();
    await expect(gap).toContainText('2 × ELW 1');
    await expect(reasons).toHaveCount(2);
    await suggest.click();
    await expect(reasons).toHaveCount(2);
    await engines.first().evaluate(box => box.removeAttribute('disabled'));
    await expect(gap).toContainText('1 verfügbar');
    await suggest.click();
    await expect(gap).toContainText('1 × ELW 1');
    await expect(reasons).toHaveCount(3);
    await page.locator('[data-mw-action=clear]').click();
    await expect(gap).toHaveCount(0);
    await expect(page.locator('[data-mw-action=clear]')).toBeDisabled();
    await page.locator('[data-mw-action=undo]').click();
    await expect(reasons).toHaveCount(3);
    await expect(gap).toContainText('1 × ELW 1');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
