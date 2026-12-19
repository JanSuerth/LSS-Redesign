import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let source: string;
const fixture = 'https://www.leitstellenspiel.de/missions/1';

test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

for (const [theme, width] of [['light', 1280], ['dark', 760]] as const) {
    test(`SimModus care compares observed and required values in ${theme} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.vehicleSuggestion', 'true'));
        await page.goto(`${fixture}?kind=own&lang=de&theme=${theme}&patients&unitTables&vehicleNeeds`);
        const notice = page.locator('.alert:has(#tooltip-affected_people)');
        const native = await notice.elementHandle();
        await notice.locator('.col-md-11').evaluate(node => {
            node.children[0].textContent = '12 Betroffene und 4 Einsatzkräfte.';
            node.children[1].textContent = 'Benötigtes Personal: 3 Betreuungshelfer und 1 Verpflegungshelfer';
            const supplies = document.createElement('div');
            supplies.textContent = 'Benötigte Fahrzeuge: 2 ELW 1 und 7 Betreuungsübungsausstattungsanhänger';
            node.append(supplies);
            const personnel = document.querySelector('#missing_text [data-requirement-type=personnel]')!;
            personnel.innerHTML = '<b>Benötigtes Personal</b> 1 Betreuungshelfer.';
        });
        const assigned = page.locator('#mission_vehicle_at_mission a[vehicle_type_id]').first();
        const driving = page.locator('#mission_vehicle_driving a[vehicle_type_id]').first();
        await assigned.evaluate(node => node.setAttribute('vehicle_type_id', '3'));
        await driving.evaluate(node => node.setAttribute('vehicle_type_id', '3'));
        await page.selectOption('#mw-layout', 'sim');
        if (width < 1000) await page.locator('.mw-sim-rail').getByRole('button', { name: 'Zu betreuende Personen' }).click();
        const panel = page.locator('.mw-live[data-panel=care]');
        await expect(panel.locator('.mwp-care-value')).toHaveText(['12', '4', '16']);
        await expect(panel.getByRole('columnheader', { name: 'Erfüllt / Soll' })).toBeVisible();
        await expect(panel.getByRole('columnheader', { name: 'Vorschlag', exact: true })).toBeVisible();
        await expect(panel.locator('td[data-care-field=suggest]').getByRole('button', { name: 'Vorschlag · Betreuungshelfer', exact: true })).toBeVisible();
        await expect(panel.locator('th[data-care-field=fulfilled]')).toHaveCSS('white-space', 'nowrap');
        await expect(panel.locator('thead')).toHaveCSS('position', 'static');
        const header = panel.locator('.mwp-care thead tr');
        const { height, lines } = await header.evaluate(row => ({
            height: row.getBoundingClientRect().height,
            lines: [...row.querySelectorAll('th')].map(cell => {
                const text = document.createRange();
                text.selectNodeContents(cell);
                return text.getClientRects().length;
            }),
        }));
        expect(height).toBeLessThan(35);
        expect(lines).toEqual([1, 1, 1]);
        await expect(panel.locator('td[data-care-field=fulfilled]')).toHaveText(['– / 3', '– / 1', '1 / 2', '– / 7']);
        await expect(panel.locator('progress')).toHaveJSProperty('value', 1);
        for (const selector of ['.mw-sim-left', '.mw-live[data-panel=care]', '.mwp-care']) {
            const overflow = await page.locator(selector).evaluate(node => node.scrollWidth - node.clientWidth);
            expect(overflow).toBeLessThanOrEqual(1);
        }

        await assigned.evaluate(node => node.setAttribute('vehicle_type_id', '1'));
        await expect(panel.getByRole('row', { name: /ELW 1/u })).toContainText('0 / 2');
        await assigned.evaluate(node => node.removeAttribute('vehicle_type_id'));
        await expect(panel.getByRole('row', { name: /ELW 1/u })).toContainText('– / 2');
        await expect(notice).toBeHidden();
        await panel.locator('.mwp-care-original > summary').click();
        await expect(notice).toBeVisible();
        await expect(notice).toContainText('Benötigtes Personal: 3 Betreuungshelfer und 1 Verpflegungshelfer');
        expect(await page.locator('.mw-sim-left').evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
        await panel.locator('.mwp-care-original > summary').click();
        await notice.evaluate(node => {
            const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Native fixture control' });
            button.addEventListener('click', () => { button.dataset.clicked = 'true'; });
            node.append(button);
        });
        const button = panel.getByRole('button', { name: 'Native fixture control' });
        await button.click();
        await expect(button).toHaveAttribute('data-clicked', 'true');
        expect(await notice.evaluate((node, initial) => node === initial, native)).toBe(true);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('the SimModus editor shows care counts, known and unknown comparisons, and the original sample', async ({ page }) => {
    await page.goto(`${fixture}?kind=own&lang=en&patients`);
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mw-edit').click();
    const editor = page.locator('dialog.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    const preview = editor.locator('.mwe-card[data-panel=care] .mwe-data[data-panel=care]');
    await expect(preview.locator('[data-field=summary] .mwp-care-value')).toHaveText(['4', '2', '6']);
    await expect(preview.locator('[data-field=list] .mwp-care th')).toHaveText(['Requirement', 'Met / required']);
    await expect(preview.locator('td[data-care-field=fulfilled]')).toHaveText(['– / 4', '1 / 2', '0 / 1']);
    await expect(preview.locator('.mwp-care-original > .alert')).toBeAttached();
    await expect(editor.locator('#tooltip-affected_people')).toHaveCount(0);
    await editor.getByRole('button', { name: 'Properties · People requiring care' }).click();
    await editor.getByRole('combobox', { name: 'Appearance', exact: true }).selectOption('table');
    await editor.getByRole('combobox', { name: 'On scene', exact: true }).selectOption('collapsed');
    await editor.getByRole('combobox', { name: 'En route', exact: true }).selectOption('hidden');
    await expect(preview.locator('.mwp-care th')).toHaveText(['Requirement', 'Required', 'Missing']);
    await expect(preview.locator('.mwp-line button[aria-expanded=false]')).toHaveJSProperty('inert', true);
    await editor.locator('.mwe-scenario').selectOption('mass');
    await expect(preview.locator('.mwp-care-value')).toHaveText(['12', '2', '14']);
    await editor.locator('.mwe-scenario').selectOption('small');
    await expect(preview.locator('.mw-empty')).toBeAttached();
});

test('split radio requests count once for care, including changes to the transferred vehicle', async ({ page }) => {
    const root = { kind: 'column', children: [
        { kind: 'panel', panel: 'care', view: 'table' },
        { kind: 'panel', panel: 'assigned', group: 'requests' },
        { kind: 'panel', panel: 'assigned', group: 'driving' },
        { kind: 'panel', panel: 'assigned', group: 'scene' },
    ] };
    await page.addInitScript(root => {
        const id = 'own-care';
        localStorage.setItem('lssr2:www.leitstellenspiel.de:mission.presets', JSON.stringify({
            version: 1, active: id, personal: [{ id, name: 'Care', root, navigation: 'footer' }],
        }));
    }, root);
    await page.goto(`${fixture}?kind=own&lang=de&patients&unitTables`);
    const vehicle = page.locator('.mw-transfer #vehicle_row_12 a[vehicle_type_id]');
    await expect(vehicle).toBeAttached();
    const row = page.locator('#vehicle_row_12');
    await expect(row.locator('[data-mwa-column=crew]')).toHaveText('9');
    await expect(row.locator('[data-mwa-column=vehicle]')).toContainText('LF 20');
    await page.locator('#tooltip-affected_people').evaluate(node => {
        node.closest('.alert')!.querySelector('.col-md-11 > div:nth-child(2)')!.textContent = 'Benötigte Fahrzeuge: 3 Löschfahrzeuge';
    });
    const scene = page.locator('.mwp-care tbody tr').filter({ hasText: 'Löschfahrzeuge' }).locator('td[data-care-field=scene]');
    await expect(scene).toHaveText('2');
    await vehicle.evaluate(node => node.setAttribute('vehicle_type_id', '9999'));
    await expect(scene).toHaveText('1');
    await vehicle.evaluate(node => node.setAttribute('vehicle_type_id', '1'));
    await expect(scene).toHaveText('2');
    await page.locator('#vehicle_row_12 .building_list_fms').evaluate(node => {
        node.classList.replace('building_list_fms_5', 'building_list_fms_4');
    });
    await expect(vehicle).toHaveCount(0);
    await expect(scene).toHaveText('2');
});
