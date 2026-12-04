import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

const germanGame = 'https://www.leitstellenspiel.de';

test('active vehicle requirements follow native selection and responding units', async ({ context, page }) => {
    const harness = await prepare(context, { germanEdition: true });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&vehicleNeeds`);
    const table = page.getByRole('table', { name: 'Fahrzeugbedarf', exact: true });
    const notice = page.locator('#missing_text');
    const source = notice.locator('[data-requirement-type="vehicles"]');
    const row = label => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await expect(source).toBeHidden();
    await expect(notice.getByText('4 Einsatzkräfte.', { exact: false })).toBeVisible();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '0', '2']);
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(row('Drehleiter (DLK 23)').getByRole('cell')).toHaveText(['1', '0', '0', '1']);

    await page.getByRole('button', { name: 'Übungsalarm' }).click();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(page.locator('#vehicle_amount')).toHaveText('1');
    const duplicate = page.getByRole('checkbox', { name: 'Testfahrzeug 2' });
    await duplicate.evaluate(checkbox => { checkbox.value = '42'; });
    await duplicate.check();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(page.locator('#vehicle_amount')).toHaveText('2');

    await page.locator('#mission_vehicle_driving tr').evaluate(row => row.remove());
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '0', '1', '0']);
    await duplicate.uncheck();
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '0', '0', '1']);

    // Unknown vehicle wording stays visible alongside the supported estimates.
    await source.evaluate(group => group.append(' 2 Sonderfahrzeuge.'));
    await expect(source).toBeVisible();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(notice).toContainText('2 Sonderfahrzeuge.');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, false));
    await expect(table).toHaveCount(0);
    await expect(source).toBeVisible();
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, true));
    await expect(table).toBeVisible();

    // LSSM v4 mounts its own table in place of the native alert.
    await notice.evaluate(native => {
        const replacement = document.createElement('div');
        replacement.className = 'alert alert-missing-vehicles';
        replacement.textContent = 'LSSM vehicle requirements';
        native.replaceWith(replacement);
    });
    await expect(table).toHaveCount(0);
    await expect(page.getByText('LSSM vehicle requirements')).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('scheduled vehicle requirements fit a narrow dark mission frame', async ({ context, page }) => {
    const harness = await prepare(context, { germanEdition: true });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${germanGame}/frame?lang=de&theme=dark&sticky=fixed&vehicleNeeds`);
    const view = page.frameLocator('iframe');
    const disclosure = view.locator('.lssw-scheduled-mission summary');
    await disclosure.click();
    const table = view.getByRole('table', { name: 'Fahrzeugbedarf des geplanten Einsatzes' });
    const engines = table.getByRole('row').filter({ hasText: 'Löschfahrzeuge' });
    await expect(engines.getByRole('cell')).toHaveText(['2', '1', '0', '0', '1']);
    await expect(view.locator('.lssw-scheduled-requirements').getByText('Sonderfahrzeuge')).toBeVisible();
    await view.getByRole('checkbox', { name: 'Testfahrzeug 6' }).check();
    await expect(engines.getByRole('cell')).toHaveText(['2', '1', '0', '1', '0']);
    await expect(table).toHaveCSS('background-color', 'rgb(36, 44, 55)');
    expect(await table.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const frame = page.frames().find(frame => frame.url().includes('/missions/'));
    await frame.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, false));
    await expect(table).toHaveCount(0);
    await expect(view.locator('#col_left')).toContainText('Benötigte Löschfahrzeuge: 2');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});
