import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

const mission = 'https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&vehicleTable&unitTables&patients=16';

test('free fleet marks matches independently of filtering and tracks the native load link', async ({ page }) => {
    await page.goto(mission);
    const box = page.locator('#mission-form .vehicle_checkbox').first();
    const original = await box.elementHandle();
    const label = await box.getAttribute('aria-label');
    await box.evaluate(el => {
        el.setAttribute('vehicle_type_id', '3');
        el.closest('tr')!.dataset.distance = '1.25';
        document.querySelector('#mission-form')!.prepend(Object.assign(document.createElement('a'), {
            className: 'missing_vehicles_load', href: '#', textContent: 'More',
        }));
    });
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-free button').first().click();
    const match = page.locator('tr[data-mw-fit]');
    await expect(match).toHaveAttribute('data-mw-station', /1,25 km$/);
    await expect(box).toHaveAccessibleName(/Passend/);
    await expect(page.locator('.mw-loaded')).toContainText('8 Fahrzeuge geladen');
    await page.locator('.mw-free input').fill('Patrol');
    await expect(page.locator('.mw-loaded')).toContainText('8 Fahrzeuge geladen');
    await page.locator('.missing_vehicles_load').evaluate(el => el.setAttribute('hidden', ''));
    await expect(page.locator('.mw-loaded')).toBeHidden();
    await page.locator('#missing_text').evaluate(el => el.setAttribute('hidden', ''));
    await expect(match).toHaveCount(0);
    await page.locator('#missing_text').evaluate(el => {
        const next = el.cloneNode(true) as HTMLElement;
        next.hidden = false;
        el.replaceWith(next);
    });
    await expect(match).toHaveCount(1);
    await page.selectOption('#mw-layout', 'native');
    expect(await box.evaluate((el, node) => el === node, original)).toBe(true);
    expect(await box.getAttribute('aria-label')).toBe(label);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('matching vehicles have a vehicle label in English', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:language', '"en"'));
    await page.goto(mission);
    const box = page.locator('#mission-form .vehicle_checkbox').first();
    await box.evaluate(el => el.setAttribute('vehicle_type_id', '3'));
    await page.selectOption('#mw-layout', 'sim');
    await expect(box).toHaveAccessibleName(/ · Matching$/);
    await expect(page.locator('.mw-free').getByRole('button', { name: 'Matching' })).toBeVisible();
});

for (const width of [960, 1280]) {
    test('patient shortcut follows live treatment and opens the correct tab at ' + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(mission + (width === 960 ? '&theme=dark' : '&theme=light'));
        await page.selectOption('#mw-layout', 'sim');
        if (width === 960) await page.locator('.mw-sim-rail button').first().click();
        await expect(page.locator('#amount_of_people')).toBeHidden();
        await expect(page.locator('[data-panel=situation] [data-field=personnel]')).toBeVisible();
        const shortcut = page.locator('.mw-patient-link');
        await expect(shortcut.locator('b')).toHaveText(['16', '0', '16']);
        await expect(page.locator('[data-counter=assigned]')).toHaveText('5');
        const badge = page.locator('[data-counter=patients]');
        await expect(badge).toHaveText('16');
        await page.locator('.mission_patient').first().evaluate(card => {
            card.querySelector('.alert')?.remove();
            card.querySelector('.progress-bar')!.classList.add('progress-striped-inner-active');
        });
        await expect(shortcut.locator('b')).toHaveText(['16', '1', '15']);
        await expect(badge).toHaveText('15');
        await expect(badge).toHaveAttribute('title', /15\/16$/);
        await shortcut.press('Enter');
        await expect(page.locator('.mw-panel[data-panel=patients]')).toBeFocused();
        await expect(page.locator('.mw-panel[data-panel=patients]')).toBeVisible();
        await page.selectOption('#mw-layout', 'native');
        await expect(shortcut).toHaveCount(0);
        await expect(page.locator('.mission_patient')).toHaveCount(16);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('editor uses its own example patients and crew, independent of the active mission', async ({ page }) => {
    await page.goto(mission);
    await page.selectOption('#mw-layout', 'sim');
    await page.click('#mw-edit');
    const editor = page.locator('.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    await expect(editor.locator('.mw-patient-link b')).toHaveText(['3', '1', '1']);
    await expect(editor.locator('[data-counter=patients]')).toHaveText('1');
    await expect(editor.locator('.mw-unit-summary')).toContainText('6 Einsatzkräfte');
    await page.selectOption('.mwe-scenario', 'scheduled');
    await expect(editor.locator('.mw-patient-link')).toHaveCount(0);
    await expect(editor.locator('.mw-unit-warning')).toHaveCount(1);
    await expect(page.locator('#mw-area .mw-patient-link b')).toHaveText(['16', '0', '16']);
});
