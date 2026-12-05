import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

const germanGame = 'https://www.leitstellenspiel.de';

test('active vehicle requirements follow native selection and responding units', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&theme=dark&vehicleNeeds`);
    const table = page.getByRole('table', { name: 'Fahrzeugbedarf', exact: true });
    const disclosure = page.locator('.lssw-active-needs > summary');
    const notice = page.locator('#missing_text');
    const source = notice.locator('[data-requirement-type="vehicles"]');
    const row = label => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await expect(notice).toHaveCSS('background-color', 'rgb(74, 41, 50)');
    await expect(source).toBeHidden();
    await expect(table.getByRole('columnheader', { name: 'Noch benötigt' })).toBeVisible();
    await expect(table.locator('caption')).toHaveText('Vorschau mit ausgewählten Fahrzeugen.');
    await expect(notice.getByText('4 Einsatzkräfte.', { exact: false })).toBeVisible();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '0', '2']);
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(row('Drehleiter (DLK 23)').getByRole('cell')).toHaveText(['1', '0', '0', '1']);
    await expect(disclosure.getByRole('status')).toHaveText('3 offen');
    await disclosure.click();
    await expect(table).toBeHidden();
    await expect(disclosure.getByRole('status')).toHaveText('3 offen');
    await disclosure.click();
    await expect(table).toBeVisible();

    await page.getByRole('button', { name: 'Übungsalarm' }).click();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(disclosure.getByRole('status')).toHaveText('2 offen');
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
    await expect(table.locator('caption')).toContainText('Weitere Anforderungen stehen im Spieltext.');
    await expect(disclosure.getByRole('status')).toHaveText('Teilvorschau');
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(notice).toContainText('2 Sonderfahrzeuge.');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, false));
    await expect(table).toHaveCount(0);
    await expect(source).toBeVisible();
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, true));
    await expect(table).toBeVisible();

    // The game can replace its alert when a mission changes.
    await notice.evaluate(native => {
        const replacement = native.cloneNode(false);
        replacement.textContent = '4 Einsatzkräfte.';
        native.replaceWith(replacement);
    });
    await expect(table).toHaveCount(0);
    await expect(notice).toHaveText('4 Einsatzkräfte.');
    await notice.evaluate(native => {
        const group = document.createElement('div');
        group.dataset.requirementType = 'vehicles';
        group.textContent = 'Drehleiter (DLK 23): 1';
        native.prepend(group);
    });
    await expect(row('Drehleiter (DLK 23)').getByRole('cell')).toHaveText(['1', '0', '0', '1']);
    await expect(source).toBeHidden();
    await source.evaluate(group => {
        group.setAttribute('role', 'button');
        group.tabIndex = 0;
    });
    await expect(source).toBeVisible();
    await source.evaluate(group => {
        group.removeAttribute('role');
        group.removeAttribute('tabindex');
    });
    await expect(source).toBeHidden();

    await notice.evaluate(native => {
        const replacement = native.cloneNode(false);
        replacement.classList.add('alert-missing-vehicles');
        replacement.dataset.rawHtml = native.innerHTML;
        const group = document.createElement('div');
        group.dataset.requirementType = 'vehicles';
        group.textContent = 'Drehleiter (DLK 23): 1';
        replacement.append(group);
        native.replaceWith(replacement);
    });
    await expect(table).toHaveCount(0);
    await expect(source).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('only independent vehicle requirements get rows in the preview', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&vehicleNeeds`);
    const source = page.locator('#missing_text [data-requirement-type="vehicles"]');
    const table = page.getByRole('table', { name: 'Fahrzeugbedarf', exact: true });

    for (const text of [
        '1 Löschfahrzeug, Rüstwagen oder Gerätewagen Öl, ELW 2: 1.',
        'Löschfahrzeug, Rüstwagen oder HLF: 1, 1 ELW 2.',
        'Unbekannte Sonderanforderung, 1 ELW 2.',
    ]) {
        await source.evaluate((group, text) => { group.textContent = text; }, text);
        await expect(table.getByRole('rowheader')).toHaveText(['ELW 2']);
        await expect(source).toBeVisible();
        await expect(table.locator('caption')).toContainText('Weitere Anforderungen stehen im Spieltext.');
    }

    await source.evaluate(group => { group.textContent = '1 ELW 2, Löschfahrzeug, Rüstwagen oder HLF: 1, 1 ELW 1.'; });
    await expect(table.getByRole('rowheader')).toHaveText(['ELW 1']);
    await expect(source).toBeVisible();
    await expect(table.locator('caption')).toContainText('Weitere Anforderungen stehen im Spieltext.');

    await source.evaluate(group => {
        const emphasized = document.createElement('strong');
        emphasized.textContent = '1 Löschfahrzeug';
        group.replaceChildren(emphasized, ', 1 ELW 2.');
    });
    await expect(table.getByRole('rowheader')).toHaveText(['Löschfahrzeug', 'ELW 2']);
    await expect(source).toBeHidden();

    await source.evaluate(group => { group.textContent = '1 Löschfahrzeug, 1 Rüstwagen oder HLF, ELW 1: 1.000.'; });
    const names = ['Löschfahrzeug', 'Rüstwagen oder HLF', 'ELW 1'];
    const cells = label => table.getByRole('row').filter({
        has: page.getByRole('rowheader', { name: label, exact: true }),
    }).getByRole('cell');
    await expect(table.getByRole('rowheader')).toHaveText(names);
    await expect(cells('ELW 1').first()).toHaveText('1000');
    await expect(source).toBeHidden();

    const hlf = page.getByRole('checkbox', { name: 'Testfahrzeug 3' });
    await hlf.evaluate(input => input.setAttribute('vehicle_type_id', '30'));
    await hlf.check();
    await expect(cells('Rüstwagen oder HLF').last()).toHaveText('0');
    await expect(cells('Löschfahrzeug').last()).toHaveText('1');
    await page.getByRole('checkbox', { name: 'Testfahrzeug 6' }).check();
    await expect(cells('Löschfahrzeug').last()).toHaveText('0');
    await expect(table.getByRole('rowheader')).toHaveText(names);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('a UK mission shows its own vehicle types in a narrow light and dark frame', async ({ context, page }) => {
    const ukGame = 'https://www.missionchief.co.uk';
    const harness = await prepare(context, { gameOrigin: ukGame });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${ukGame}/frame?kind=own&lang=en&theme=auto&vehicleNeeds`);
    const view = page.frameLocator('iframe');
    const notice = view.locator('#missing_text');
    const source = notice.locator('[data-requirement-type="vehicles"]');
    await expect(view.locator('body')).toHaveClass(/lssw-mission/);
    await expect(source).toHaveText('Required vehicles 2 Fire Engines.');
    const table = view.getByRole('table', { name: 'Vehicle requirements' });
    const row = table.getByRole('row').filter({ hasText: 'Fire Engines' });
    await expect(source).toBeHidden();
    await expect(row.getByRole('cell')).toHaveText(['2', '0', '0', '2']);
    const vehicle = view.locator('#mission-form input.vehicle_checkbox').first();
    await vehicle.evaluate(input => input.setAttribute('vehicle_type_id', '16'));
    await vehicle.check();
    await expect(row.getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(notice).not.toHaveCSS('background-color', 'rgb(74, 41, 50)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(notice).toHaveCSS('background-color', 'rgb(74, 41, 50)');
    await expect(row).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('unknown editions show live native vehicle names and quantities without estimates', async ({ context, page }) => {
    const frenchGame = 'https://www.operateur112.fr';
    const harness = await prepare(context, { gameOrigin: frenchGame });
    await page.goto(`${frenchGame}/missions/1?kind=own&lang=en&vehicleNeeds`);
    const source = page.locator('#missing_text [data-requirement-type="vehicles"]');
    await source.evaluate(group => {
        group.parentElement.classList.add('alert-missing-vehicles');
        const title = document.createElement('b');
        title.textContent = 'Véhicules nécessaires';
        group.replaceChildren(title, ' 2 Fourgons pompe-tonne, 1 Véhicule de secours.');
    });
    const table = page.getByRole('table', { name: 'Véhicules nécessaires' });
    await expect(table.getByRole('rowheader')).toHaveText(['Fourgons pompe-tonne', 'Véhicule de secours']);
    await expect(table.getByRole('cell')).toHaveText(['2', '1']);
    await expect(source).toBeHidden();
    await source.evaluate(group => { group.lastChild.textContent = ' 1 Fourgon pompe-tonne.'; });
    await expect(table.getByRole('rowheader')).toHaveText(['Fourgon pompe-tonne']);
    await expect(table.getByRole('cell')).toHaveText(['1']);
    await source.evaluate(group => { group.lastChild.textContent = ' Fourgon, ambulance ou véhicule de secours.'; });
    await expect(table).toHaveCount(0);
    await expect(source).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('scheduled vehicle requirements fit a narrow dark mission frame', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${germanGame}/frame?lang=de&theme=dark&sticky=fixed&vehicleNeeds`);
    const view = page.frameLocator('iframe');
    const disclosure = view.locator('.lssw-scheduled-mission summary');
    await expect(disclosure.getByRole('status')).toHaveText('Teilvorschau');
    await disclosure.click();
    const table = view.getByRole('table', { name: 'Fahrzeugbedarf des geplanten Einsatzes' });
    await expect(table.locator('caption')).toContainText('Weitere Anforderungen stehen im Spieltext.');
    const engines = table.getByRole('row').filter({ hasText: 'Löschfahrzeuge' });
    await expect(engines.getByRole('cell')).toHaveText(['2', '1', '0', '0', '1']);
    await expect(table.getByRole('row').filter({ hasText: 'ELW 1' }).getByRole('cell').first()).toHaveText('1000');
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
