import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const mission = 'https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&vehicleTable&unitTables&patients=16';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
    await page.setViewportSize({ width: 960, height: 760 });
});

test('SimModus rail follows requests, care and treatment without opening a native control', async ({ page }) => {
    await page.goto(mission + '&theme=dark');
    await page.locator('#missing_text [data-requirement-type=personnel]').evaluate(el => {
        el.innerHTML = '<b>Benötigtes Personal</b> 1 Betreuungshelfer.';
    });
    await page.locator('.alert:has(#tooltip-affected_people) .col-md-11').evaluate(el => {
        el.children[1].textContent = 'Benötigtes Personal: 3 Betreuungshelfer';
    });
    await page.selectOption('#mw-layout', 'sim');
    const rail = page.locator('#mw-area .mw-sim-rail');
    const missing = rail.locator('[data-rail=missing]');
    const care = rail.locator('[data-rail=care]');
    const patients = rail.locator('[data-rail=patients]');
    await expect(missing).toHaveAccessibleName('Nachforderungen · 4');
    await expect(care.locator('b')).toHaveText('1');
    await expect(patients.locator('b')).toHaveText('16');
    await page.locator('#missing_text').evaluate(el => el.setAttribute('hidden', ''));
    await expect(missing.locator('b')).toHaveCount(0);
    await expect(care.locator('b')).toHaveCount(0);
    await page.locator('.mission_patient').first().evaluate(card => {
        card.querySelector('.alert')?.remove();
        card.querySelector('.progress-bar')!.classList.add('progress-striped-inner-active');
    });
    await expect(patients).toHaveAccessibleName('Patienten mit offenem Bedarf · 15');
    await patients.focus();
    await page.setViewportSize({ width: 1280, height: 760 });
    await expect(page.locator('#mw-area .mw-sim-left')).toBeFocused();
    await page.setViewportSize({ width: 960, height: 760 });
    await expect(patients).toBeFocused();
    await patients.press('Enter');
    await expect(page.locator('.mw-panel[data-panel=patients]')).toBeFocused();
    await expect(page.locator('.mw-sim-left')).toBeHidden();
    await expect(page.locator('[data-counter=patients]')).toHaveText('15');
    await patients.focus();
    await page.locator('.mission_patient').evaluateAll(nodes => nodes.forEach(node => node.remove()));
    await expect(patients).toBeHidden();
    await expect(care).toBeFocused();
    await page.selectOption('#mw-layout', 'native');
    await expect(rail).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('open actions count each radio request and a live refresh prompt once', async ({ page }) => {
    await page.goto(mission);
    await page.selectOption('#mw-layout', 'sim');
    const counter = page.locator('[data-counter=openActions]');
    await expect(counter).toHaveText('1');
    await page.locator('#col_left').evaluate(el => {
        el.insertAdjacentHTML('beforeend', '<div id="mission_reload_request_sample"><a href="/missions/1">Refresh</a></div>');
    });
    await expect(counter).toHaveText('2');
    await page.locator('#vehicle_row_11 .building_list_fms').evaluate(el =>
        el.classList.replace('building_list_fms_4', 'building_list_fms_5'));
    await expect(counter).toHaveText('3');
    await page.locator('#mission_reload_request_sample').evaluate(el => el.setAttribute('hidden', ''));
    await expect(counter).toHaveText('2');
    await page.locator('.building_list_fms_5').evaluateAll(nodes => {
        for (const node of nodes) node.classList.replace('building_list_fms_5', 'building_list_fms_4');
    });
    await expect(counter).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the editor rail uses the selected scenario and does not change the live count', async ({ page }) => {
    await page.goto(mission);
    await page.selectOption('#mw-layout', 'sim');
    await page.click('#mw-edit');
    const editor = page.locator('.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    await expect(editor.locator('[data-rail=patients] b')).toHaveText('1');
    await expect(editor.locator('[data-rail=missing] b')).toHaveCount(1);
    await expect(editor.locator('[data-counter=openActions]')).toHaveText('2');
    await page.selectOption('.mwe-scenario', 'small');
    await expect(editor.locator('[data-rail=patients]')).toBeHidden();
    await expect(editor.locator('[data-rail=missing] b')).toHaveCount(0);
    await expect(page.locator('#mw-area [data-rail=patients] b')).toHaveText('16');
});

test('Help reveals its own tab and the narrow rail resets after widening', async ({ page }) => {
    await page.goto(mission);
    await page.selectOption('#mw-layout', 'sim');
    const help = page.locator('#mw-area [data-rail=help]');
    const left = page.locator('#mw-area .mw-sim-left');
    await help.press('Enter');
    await left.getByRole('tab', { name: 'Voraussetzungen' }).click();
    await page.keyboard.press('Escape');
    await expect(help).toBeFocused();
    // Widening while the shortcut itself has focus must not activate a different tab.
    await page.setViewportSize({ width: 1280, height: 760 });
    const requirements = left.getByRole('tab', { name: 'Voraussetzungen' });
    await expect(requirements).toBeFocused();
    await expect(requirements).toHaveAttribute('aria-selected', 'true');
    await page.setViewportSize({ width: 960, height: 760 });
    await expect(help).toBeFocused();
    await help.press('Enter');
    await expect(left.locator('.mw-panel[data-panel=help]')).toBeVisible();
    await expect(left.getByRole('tab', { name: 'Hilfe' })).toBeFocused();
    await page.setViewportSize({ width: 1280, height: 760 });
    await expect(help).toHaveAttribute('aria-expanded', 'false');
    await page.setViewportSize({ width: 960, height: 760 });
    await expect(left).toBeHidden();
    await expect(help).toBeFocused();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
