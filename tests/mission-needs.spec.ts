import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { prepare } from './harness.ts';

const germanGame = 'https://www.leitstellenspiel.de';

for (const { origin, locale } of [
    { origin: germanGame, locale: 'de' },
    { origin: 'https://www.meldkamerspel.com', locale: 'nl' },
    { origin: 'https://www.missionchief.com', locale: 'en' },
    { origin: 'https://www.missionchief.co.uk', locale: 'en' },
]) {
    test(`one requirements layout for own, shared and scheduled missions on ${origin}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: origin });
        const variants = [
            ['own', false, false], ['own', true, false], ['alliance', false, false],
            ['own', false, true], ['own', true, true], ['alliance', false, true],
        ] as const;
        let expectedColumns;
        for (const [kind, shared, scheduled] of variants) {
            const query = new URLSearchParams({ kind, lang: locale, vehicleNeeds: '', parity: '' });
            if (shared) query.set('shared', '');
            if (scheduled) query.set('scheduled', '');
            await page.goto(`${origin}/missions/1?${query}`);
            const table = page.locator('.lssw-active-needs:visible table');
            await expect(table).toBeVisible();
            await expect(table.locator('tbody td').first()).toHaveText('2');
            const columns = await table.getByRole('columnheader', { includeHidden: true }).allTextContents();
            expectedColumns ??= columns;
            expect(columns).toEqual(expectedColumns);
            await expect(page.locator('.lssw-personnel-needs:visible dd').first()).toHaveText('4');
            await expect(page.locator('.lssw-supplies:visible dd'))
                .toContainText(/(?:1[.,])?000 L\./u);
            await expect(page.locator('.lssw-scheduled-facts time')).toHaveCount(scheduled ? 1 : 0);
            if (scheduled && locale === 'nl') {
                await expect(page.locator('.lssw-scheduled-facts')).toContainText('een uur');
            }
            const reply = page.locator('#mission_reply_content');
            const hasReply = kind === 'alliance' || shared;
            await expect(reply).toHaveCount(hasReply ? 1 : 0);
            if (hasReply) {
                await reply.fill('Synthetic draft');
                await table.locator('tbody th').first().waitFor();
                await expect(reply).toHaveValue('Synthetic draft');
            }
        }
        await page.locator('#col_left').evaluate(column => column.insertAdjacentHTML('beforeend', `
            <div id="missing_text" class="alert alert-danger">
                <div data-requirement-type="vehicles"><b>Vehicles:</b> 3 response vehicles</div>
                <div data-requirement-type="personnel"><b>Personnel:</b> 2 responders</div>
                <div data-requirement-type="other"><b>Other resources:</b> 500 L. Water</div>
            </div>`));
        const visibleTables = page.locator('.lssw-active-needs:visible table');
        await expect(visibleTables).toHaveCount(1);
        await expect(visibleTables.locator('tbody td').first()).toHaveText('3');
        await expect(page.locator('.lssw-personnel-needs:visible dd')).toHaveText('2');
        await expect(page.locator('.lssw-supplies:visible dd')).toHaveText('500 L.');
        await page.locator('#missing_text').evaluate(notice => notice.remove());
        await expect(visibleTables).toHaveCount(1);
        await expect(visibleTables.locator('tbody td').first()).toHaveText('2');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('active vehicle requirements follow native selection and responding units', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&theme=dark&vehicleNeeds`);
    const table = page.getByRole('table', { name: 'Fahrzeugbedarf', exact: true });
    const disclosure = page.locator('.lssw-active-needs > summary');
    const notice = page.locator('#missing_text');
    const source = notice.locator('[data-requirement-type="vehicles"]');
    const row = (label: string) => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    // The notice keeps only a status bar; the sections inside carry their own borders.
    await expect(notice).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(notice).toHaveCSS('border-left-color', 'rgb(248, 131, 137)');
    await expect(source).toBeHidden();
    await expect(table.getByRole('columnheader', { name: 'Offen' })).toBeVisible();
    await expect(table.locator('caption')).toHaveText('Vorschau mit ausgewählten Fahrzeugen.');
    const personnel = notice.locator('.lssw-personnel-needs');
    await expect(personnel.locator('dt')).toHaveText('Einsatzkräfte');
    await expect(personnel.locator('dd')).toHaveText('4');
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '1', '0', '1']);
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(row('Drehleiter (DLK 23)').getByRole('cell')).toHaveText(['1', '0', '0', '1']);
    await expect(disclosure.getByRole('status')).toHaveText('2 offen');
    await disclosure.click();
    await expect(table).toBeHidden();
    await expect(disclosure.getByRole('status')).toHaveText('2 offen');
    await disclosure.click();
    await expect(table).toBeVisible();

    await page.getByRole('button', { name: 'Übungsalarm' }).click();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '1', '1', '0']);
    await expect(disclosure.getByRole('status')).toHaveText('1 offen');
    await expect(page.locator('#vehicle_amount')).toHaveText('1');
    const duplicate = page.getByRole('checkbox', { name: 'Testfahrzeug 2' });
    await duplicate.evaluate((checkbox: HTMLInputElement) => { checkbox.value = '42'; });
    await duplicate.check();
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '1', '1', '0']);
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(page.locator('#vehicle_amount')).toHaveText('2');

    await page.locator('#mission_vehicle_driving tr').evaluate(row => row.remove());
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '0', '1', '0']);
    await duplicate.uncheck();
    await expect(row('ELW 2').getByRole('cell')).toHaveText(['1', '0', '0', '1']);

    // Unknown vehicle wording stays visible alongside the supported estimates.
    await source.evaluate(group => group.append(' 2 Sonderfahrzeuge.'));
    await expect(source).toBeHidden();
    await expect(disclosure.getByRole('status')).toHaveText('3 offen · 1 ungeprüft');
    await expect(row('ELW 1').getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await expect(row('Sonderfahrzeuge').getByRole('cell')).toHaveText(['2', '–', '–', '?']);
    await expect(row('Sonderfahrzeuge').getByRole('cell').last()).toHaveAttribute('title', 'Ungeprüft: Fahrzeugtyp unbekannt');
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
        const replacement = native.cloneNode(false) as HTMLElement;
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
    const cells = (label: string) => table.getByRole('row').filter({
        has: page.getByRole('rowheader', { name: label, exact: true }),
    }).getByRole('cell');
    await expect(table.getByRole('rowheader')).toHaveText(names);
    await expect(cells('ELW 1').first()).toHaveText('1000');
    await expect(source).toBeHidden();

    const hlf = page.getByRole('checkbox', { name: 'Testfahrzeug 3' });
    await hlf.evaluate(input => input.setAttribute('vehicle_type_id', '30'));
    await hlf.check();
    await expect(cells('Rüstwagen oder HLF').last()).toHaveText('0');
    await expect(cells('Löschfahrzeug').last()).toHaveText('0');
    await page.getByRole('checkbox', { name: 'Testfahrzeug 6' }).check();
    await expect(cells('Löschfahrzeug').last()).toHaveText('0');
    await expect(table.getByRole('rowheader')).toHaveText(names);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

// The Police hostname is the same game and uses the main edition's vehicle types (issue #16).
for (const origin of [germanGame, 'https://polizei.leitstellenspiel.de']) test(`German Autobahnpolizei coverage uses the requested vehicle type on ${new URL(origin).hostname}`, async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: origin });
    await page.goto(`${origin}/missions/1?kind=own&lang=de&theme=light&vehicleNeeds`);
    const notice = page.locator('#missing_text');
    await notice.evaluate(box => {
        box.innerHTML = '<div data-requirement-type="vehicles"><b>Fehlende Fahrzeuge:</b> 1 ELW 1, 1 FuStW (AP)</div>';
        const driving = document.querySelector('#mission_vehicle_driving tr')!;
        driving.querySelector('td')!.setAttribute('vehicle_type_id', '184');
        document.querySelector('#mission_vehicle_at_mission tr')!.remove();
    });
    const table = page.getByRole('table', { name: 'Fahrzeugbedarf' });
    const patrol = table.getByRole('row').filter({ hasText: 'FuStW (AP)' });
    await expect(patrol.getByRole('cell')).toHaveText(['1', '1', '0', '0']);
    await expect(notice.getByRole('status')).toHaveText('1 offen');
    await page.locator('#mission-form input.vehicle_checkbox').first().check();
    await expect(notice.getByRole('status')).toHaveText('0 offen');
    await expect(notice).toHaveCSS('border-left-color', 'rgb(40, 115, 88)');
    await page.locator('#mission_vehicle_driving [vehicle_type_id]').evaluate(cell => cell.setAttribute('vehicle_type_id', '32'));
    await expect(patrol.getByRole('cell')).toHaveText(['1', '0', '0', '1']);
    await expect(notice.getByRole('status')).toHaveText('1 offen');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

for (const { gameOrigin, requirement, combinedType, first, second, coverage } of [
    { gameOrigin: germanGame, requirement: '2 ELW 1, 1 ELW 2', combinedType: 129, first: 'ELW 1', second: 'ELW 2', coverage: ['1', '0'] },
    { gameOrigin: germanGame, requirement: '1 Löschfahrzeug, 2 Rüstwagen', combinedType: 90, first: 'Löschfahrzeug', second: 'Rüstwagen', coverage: ['0', '1'] },
    { gameOrigin: 'https://www.missionchief.com', requirement: '2 Battalion chief units, 1 Mobile Command Vehicle', combinedType: 12,
        first: 'Battalion chief units', second: 'Mobile Command Vehicle', coverage: ['1', '0'] },
    { gameOrigin: 'https://www.missionchief.com', requirement: '2 Firetrucks, 1 Platform Truck', combinedType: 13,
        first: 'Firetrucks', second: 'Platform Truck', coverage: ['1', '0'] },
    { gameOrigin: 'https://www.missionchief-australia.com', requirement: '1 Support Vehicle, 1 MCV or SES Mobile Command', combinedType: 11,
        first: 'Support Vehicle', second: 'MCV or SES Mobile Command', coverage: ['1', '0'] },
    { gameOrigin: 'https://www.missionchief.co.uk', requirement: '1 Fire Officer, 1 ICCU or Ambulance Control Unit', combinedType: 31,
        first: 'Fire Officer', second: 'ICCU or Ambulance Control Unit', coverage: ['1', '0'] },
]) {
    test(`one vehicle follows the local coverage rule for ${first} and ${second}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin });
        await page.goto(`${gameOrigin}/missions/1?kind=own&lang=en&vehicleNeeds`);
        await page.locator('#missing_text').evaluate((box, { requirement, combinedType }) => {
            const group = box.querySelector('[data-requirement-type="vehicles"]')!;
            const title = document.createElement('b');
            title.textContent = 'Required vehicles:';
            group.replaceChildren(title, ' ', requirement);
            document.querySelector('#mission_vehicle_driving tr')!.remove();
            document.querySelector('#mission-form input.vehicle_checkbox')!.setAttribute('vehicle_type_id', String(combinedType));
        }, { requirement, combinedType });
        const table = page.locator('#missing_text .lssw-active-needs table');
        const remaining = (label: string) => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) })
            .getByRole('cell').last();
        await page.locator('#mission-form input.vehicle_checkbox').first().check();
        await expect(remaining(first)).toHaveText(coverage[0]);
        await expect(remaining(second)).toHaveText(coverage[1]);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('Dutch dual-purpose vehicles cover each documented role once', async ({ context, page }) => {
    const origin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin: origin });
    await page.goto(`${origin}/missions/1?kind=own&lang=nl&vehicleNeeds`);
    const needs = page.locator('#missing_text [data-requirement-type="vehicles"]');
    await needs.evaluate(group => {
        group.innerHTML = '<b>Missende voertuigen:</b> 1 Tankautospuit, 2 Waterongevallenvoertuigen / Oppervlaktereddingsteams, 2 OvD-B\'s, 1 HOvD';
        document.querySelector('#mission_vehicle_driving tr')!.remove();
        const [surfaceRescue, chief] = document.querySelectorAll('#mission-form input.vehicle_checkbox');
        surfaceRescue.setAttribute('vehicle_type_id', '50');
        chief.setAttribute('vehicle_type_id', '19');
    });
    const active = page.locator('.lssw-active-needs');
    await page.locator('#mission-form input.vehicle_checkbox').first().check();
    await page.locator('#mission-form input.vehicle_checkbox').nth(1).check();
    await expect(active.locator('tbody td:last-child')).toHaveText(['0', '1', '1', '0']);
    await expect(active.getByRole('status')).toHaveText('2 nog nodig');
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
    await expect(row.getByRole('cell')).toHaveText(['2', '2']);
    const breakdown = view.getByRole('button', { name: 'En route and selected' });
    await expect(breakdown).toHaveAttribute('aria-expanded', 'false');
    await breakdown.press('Enter');
    await expect(breakdown).toHaveAttribute('aria-expanded', 'true');
    await expect(row.getByRole('cell')).toHaveText(['2', '0', '0', '2']);
    const vehicle = view.locator('#mission-form input.vehicle_checkbox').first();
    await vehicle.evaluate(input => input.setAttribute('vehicle_type_id', '16'));
    await vehicle.check();
    await expect(row.getByRole('cell')).toHaveText(['2', '0', '1', '1']);
    await breakdown.press('Enter');
    await expect(row.getByRole('cell')).toHaveText(['2', '1']);
    await expect(notice).toHaveCSS('border-left-color', 'rgb(182, 56, 63)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(notice).toHaveCSS('border-left-color', 'rgb(248, 131, 137)');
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
        group.parentElement!.classList.add('alert-missing-vehicles');
        const title = document.createElement('b');
        title.textContent = 'Véhicules nécessaires';
        group.replaceChildren(title, ' 2 Fourgons pompe-tonne, 1 Véhicule de secours.');
    });
    const list = page.locator('.lssw-active-needs table');
    await expect(list.getByRole('rowheader')).toHaveText(['Fourgons pompe-tonne', 'Véhicule de secours']);
    await expect(list.locator('tbody td:nth-child(2)')).toHaveText(['2', '1']);
    await expect(source).toBeHidden();
    await source.evaluate(group => { group.lastChild!.textContent = ' 1 Fourgon pompe-tonne.'; });
    await expect(list.getByRole('rowheader')).toHaveText(['Fourgon pompe-tonne']);
    await expect(list.locator('tbody td:nth-child(2)')).toHaveText(['1']);
    await source.evaluate(group => { group.lastChild!.textContent = ' Fourgon, ambulance ou véhicule de secours.'; });
    await expect(list).toHaveCount(0);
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
    // One row cannot be checked, so the verified total stays visible next to the unchecked count.
    await expect(disclosure.getByRole('status')).toHaveText('1.001 offen · 1 ungeprüft');
    const table = view.getByRole('table', { name: 'Fahrzeugbedarf', exact: true });
    await expect(table.locator('caption')).toContainText('Fahrzeuge vor Ort sind eingerechnet.');
    const engines = table.getByRole('row').filter({ hasText: 'Löschfahrzeuge' });
    await expect(engines.getByRole('cell')).toHaveText(['2', '1']);
    await view.getByRole('button', { name: 'Anfahrt und Auswahl' }).click();
    await expect(engines.getByRole('cell')).toHaveText(['2', '0', '0', '1']);
    await expect(table.getByRole('row').filter({ hasText: 'ELW 1' }).getByRole('cell').first()).toHaveText('1000');
    await expect(table.getByRole('rowheader', { name: 'Sonderfahrzeuge' })).toBeVisible();
    await view.getByRole('checkbox', { name: 'Testfahrzeug 6' }).check();
    await expect(engines.getByRole('cell')).toHaveText(['2', '0', '1', '0']);
    await expect(table).toHaveCSS('background-color', 'rgb(36, 44, 55)');
    expect(await table.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const frame = page.frames().find(frame => frame.url().includes('/missions/'))!;
    await frame.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, false));
    await expect(table).toHaveCount(0);
    await expect(view.locator('#col_left')).toContainText('Benötigte Löschfahrzeuge: 2');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Dutch vehicle, trained personnel and supply sections keep their order and reflow independently', async ({ context, page }) => {
    const gameOrigin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin });
    await page.goto(`${gameOrigin}/missions/1?kind=own&lang=nl&theme=dark&vehicleNeeds`);
    const notice = page.locator('#missing_text');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await notice.evaluate(box => {
        document.querySelector('.mission_header_info')!.after(box);
        box.innerHTML = `
            <div data-requirement-type="vehicles"><b>Missende voertuigen:</b> 2 Tankautospuiten, 1 Slangenwagen, watertankwagen of gelijkwaardige haakarmbak, 3 Noodhulpeenheden</div>
            <div data-requirement-type="personnel"><b>Missende personeel:</b> <span>18x Handcrew, 2x Verzorger</span></div>
            <div data-requirement-type="other"><b>We missen:</b> 8.000 L. water, 1.500 L. SVM</div>`;
        box.insertAdjacentHTML('afterend', `
            <div id="mission_water_holder_fixture"><div class="progress" role="progressbar" aria-label="water">Nog nodig: 8.000 L.</div></div>
            SVM benodigd: 1.500 L.
            <div id="mission_foam_holder_fixture"><div class="progress" role="progressbar" aria-label="SVM" aria-valuenow="0">Nog nodig: 1.500 L.</div></div>`);
        window.__nativePersonnel = box.querySelector('[data-requirement-type="personnel"] span')!;
        window.__nativeFoam = document.querySelector('#mission_foam_holder_fixture [role="progressbar"]')!;
    });
    const vehicle = notice.locator('.lssw-active-needs');
    const staffSource = notice.locator('[data-requirement-type="personnel"]');
    const personnel = notice.locator('.lssw-personnel-needs');
    const other = notice.locator('[data-requirement-type="other"]');
    const readouts = notice.locator('.lssw-supply-readouts');
    await expect(vehicle.getByRole('rowheader')).toHaveText([
        'Tankautospuiten', 'Slangenwagen, watertankwagen of gelijkwaardige haakarmbak', 'Noodhulpeenheden',
    ]);
    await expect(personnel.locator('dt')).toHaveText(['Handcrew', 'Verzorger']);
    await expect(personnel.locator('dd')).toHaveText(['18', '2']);
    const [vehicleBox, personnelBox, resourcesBox] = await Promise.all([
        vehicle.boundingBox(), personnel.boundingBox(), readouts.boundingBox(),
    ]);
    expect(vehicleBox!.width).toBe(personnelBox!.width);
    expect(personnelBox!.y).toBeGreaterThanOrEqual(vehicleBox!.y + vehicleBox!.height);
    expect(resourcesBox!.y).toBeGreaterThanOrEqual(personnelBox!.y + personnelBox!.height);
    const firstVehicle = vehicle.getByRole('rowheader').first();
    const secondVehicle = vehicle.getByRole('rowheader').nth(1);
    // Wide windows place requirements side by side, row by row.
    const rows = vehicle.locator('tbody tr');
    const [first, second, third] = await Promise.all([0, 1, 2].map(index => rows.nth(index).boundingBox()));
    expect(second!.x).toBeGreaterThan(first!.x + first!.width);
    expect(Math.abs(second!.y - first!.y)).toBeLessThan(2);
    expect(third!.y).toBeGreaterThan(first!.y);
    expect(Math.abs(third!.x - first!.x)).toBeLessThan(2);
    await expect(other).toBeHidden();
    await expect(staffSource).toBeHidden();
    await expect(readouts.getByRole('progressbar')).toHaveCount(2);
    // The game's bare total before the foam bar moves with it; water has none and keeps its name.
    await expect(readouts.locator('strong')).toHaveText(['water', 'SVM benodigd: 1.500 L.']);
    const strayTotals = () => notice.evaluate(box => [...box.parentElement!.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE && (node as Text).data.includes('benodigd')).length);
    expect(await strayTotals()).toBe(0);

    // Wider fonts (e.g. on Linux) must wrap the number headers instead of overflowing the fixed columns.
    await page.addStyleTag({ content: '.lssw-mission-needs :is(th, td) { font-family: Verdana, "DejaVu Sans", sans-serif !important; letter-spacing: .04em !important; }' });
    expect(await notice.evaluate(box => box.scrollWidth <= box.clientWidth)).toBe(true);
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(readouts).toBeVisible();
    expect((await secondVehicle.boundingBox())!.y).toBeGreaterThan((await firstVehicle.boundingBox())!.y);
    expect((await readouts.boundingBox())!.y).toBeGreaterThan((await personnel.boundingBox())!.y);
    expect(await notice.evaluate(box => box.scrollWidth <= box.clientWidth)).toBe(true);
    await staffSource.locator('span').evaluate(node => {
        node.textContent = '12x Handcrew, 2x Verzorger';
        window.__nativeFoam.setAttribute('aria-valuenow', '1250');
    });
    await expect(personnel.locator('dd')).toHaveText(['12', '2']);
    const foam = readouts.getByRole('progressbar', { name: 'SVM' });
    await expect(foam).toHaveAttribute('aria-valuenow', '1250');
    expect(await foam.evaluate(bar => bar === window.__nativeFoam)).toBe(true);
    expect(await staffSource.locator('span').evaluate(node => node === window.__nativePersonnel)).toBe(true);
    await staffSource.locator('span').evaluate(node => { node.textContent = 'Alleen inzetbaar met aanvullende opleiding.'; });
    await expect(staffSource).toBeVisible();
    await expect(personnel).toHaveCount(0);
    await staffSource.locator('span').evaluate(node => { node.textContent = '12x Handcrew, 2x Verzorger'; });
    await expect(personnel.locator('dd')).toHaveText(['12', '2']);

    await other.evaluate(source => source.append(', extra materiaal'));
    await expect(other).toBeVisible();
    await expect(readouts).toHaveCount(0);
    await expect(page.locator('#missing_text ~ #mission_foam_holder_fixture')).toBeVisible();
    // Restored in the game's order: the total directly before its bar.
    expect(await page.locator('#mission_foam_holder_fixture').evaluate(holder => (holder.previousSibling as Text).data.trim())).toBe('SVM benodigd: 1.500 L.');
    await other.evaluate(source => source.lastChild!.remove());
    await expect(foam).toBeVisible();

    await foam.evaluate(bar => {
        const holder = bar.parentElement!;
        const replacement = holder.cloneNode(true) as HTMLElement;
        replacement.firstElementChild!.setAttribute('aria-valuenow', '1400');
        holder.replaceWith(replacement);
    });
    await expect(foam).toHaveAttribute('aria-valuenow', '1400');

    await notice.evaluate(box => box.append(' Aanvullende informatie.'));
    await expect(notice).toContainText('Aanvullende informatie.');
    await notice.evaluate(box => { box.dataset.rawHtml = box.innerHTML; });
    await expect(vehicle).toHaveCount(0);
    await expect(personnel).toHaveCount(0);
    await expect(other).toBeVisible();
    await expect(page.locator('#missing_text ~ #mission_foam_holder_fixture')).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Dutch remaining vehicle counts and the border follow checked and en-route units', async ({ context, page }) => {
    const gameOrigin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin });
    await page.goto(`${gameOrigin}/missions/1?kind=own&lang=nl&theme=dark&vehicleNeeds`);
    const notice = page.locator('#missing_text');
    await notice.evaluate(box => {
        box.innerHTML = '<div data-requirement-type="vehicles"><b>Missende voertuigen:</b> 2 Tankautospuiten.</div>';
        const driving = document.querySelector('#mission_vehicle_driving tr')!;
        driving.querySelector('td')!.setAttribute('vehicle_type_id', '0');
        const available = document.querySelectorAll<HTMLInputElement>('#mission-form input.vehicle_checkbox');
        available[0].setAttribute('vehicle_type_id', '1');
        available[1].setAttribute('vehicle_type_id', '0');
        available[1].value = '42';
    });
    const vehicle = notice.locator('.lssw-active-needs');
    const summary = vehicle.getByRole('status');
    const remaining = vehicle.locator('tbody td:last-child');
    const [available, sameAsDriving] = await page.locator('#mission-form input.vehicle_checkbox').all();
    const green = 'rgb(121, 203, 168)';
    const red = 'rgb(248, 131, 137)';
    await expect(summary).toHaveText('1 nog nodig');
    await expect(remaining).toHaveText('1');
    await expect(notice).toHaveCSS('border-left-color', red);
    await sameAsDriving.check();
    await expect(summary).toHaveText('1 nog nodig');
    await available.check();
    await expect(summary).toHaveText('0 nog nodig');
    await expect(vehicle.locator('tbody tr')).not.toHaveAttribute('data-open');
    await expect(notice).toHaveCSS('border-left-color', green);

    await notice.evaluate(box => box.insertAdjacentHTML('beforeend',
        '<div data-requirement-type="personnel"><b>Missende personeel:</b> 2x Handcrew</div>'));
    await expect(vehicle).toHaveCSS('border-top-color', green);
    await expect(notice).toHaveCSS('border-left-color', red);
    await notice.locator('[data-requirement-type="personnel"]').evaluate(group => group.remove());
    await expect(notice).toHaveCSS('border-left-color', green);
    await notice.locator('[data-requirement-type="vehicles"]').evaluate(group => group.append(' 1 Onbekend voertuig.'));
    await expect(summary).toHaveText('0 nog nodig · 1 onbekend');
    await expect(remaining).toHaveText(['0', '?']);
    await expect(notice).toHaveCSS('border-left-color', red);
    await notice.locator('[data-requirement-type="vehicles"]').evaluate(group => group.lastChild!.remove());
    await expect(notice).toHaveCSS('border-left-color', green);

    await available.uncheck();
    await expect(summary).toHaveText('1 nog nodig');
    await expect(notice).toHaveCSS('border-left-color', red);
    await available.check();
    await expect(notice).toHaveCSS('border-left-color', green);
    await page.locator('#mission_vehicle_driving tr').evaluate(row => {
        document.querySelectorAll<HTMLInputElement>('#mission-form input.vehicle_checkbox')[1].checked = false;
        row.remove();
    });
    await expect(summary).toHaveText('1 nog nodig');
    await expect(notice).toHaveCSS('border-left-color', red);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

for (const { gameOrigin, lang, label, type, range } of [
    { gameOrigin: germanGame, lang: 'de', label: 'Feuerwehrleute', type: 1, range: '11–19' },
    { gameOrigin: 'https://www.meldkamerspel.com', lang: 'nl', label: 'Handcrew', type: 86, range: '11–13' },
    { gameOrigin: 'https://www.missionchief.com', lang: 'en', label: 'HazMat', type: 9, range: '14–19' },
    { gameOrigin: 'https://www.missionchief.co.uk', lang: 'en', label: 'Armed Response Personnel (In Armed Vehicles)', type: 13, range: '16–19' },
]) {
    test(`checked and en-route vehicles project eligible personnel on ${gameOrigin}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin });
        await page.goto(`${gameOrigin}/missions/1?kind=own&lang=${lang}&vehicleNeeds`);
        await page.locator('#missing_text').evaluate((notice, { label, type }) => {
            notice.querySelector('[data-requirement-type="personnel"]')!.innerHTML =
                `<b>Required personnel:</b> 20x ${label}, 2x Unknown qualification`;
            const checkbox = document.querySelector('#mission-form input.vehicle_checkbox')!;
            checkbox.setAttribute('vehicle_type_id', String(type));
            const driving = document.querySelector('#mission_vehicle_driving')!;
            driving.querySelector('tbody')!.replaceChildren();
        }, { label, type });
        const personnel = page.locator('.lssw-personnel-needs');
        const counts = personnel.locator('dd');
        await expect(counts).toHaveText(['20', '2']);
        const checkbox = page.locator('#mission-form input.vehicle_checkbox').first();
        await checkbox.check();
        await expect(counts).toHaveText([`20 → ${range}`, '2']);

        await checkbox.evaluate((input: HTMLInputElement, type) => {
            const driving = document.querySelector<HTMLTableElement>('#mission_vehicle_driving')!;
            driving.createTHead().insertRow().insertCell().textContent = 'Crew';
            const row = driving.tBodies[0].insertRow();
            row.setAttribute('vehicle_id', input.value);
            row.setAttribute('vehicle_type_id', String(type));
            row.insertCell().setAttribute('sortvalue', '2');
        }, type);
        await expect(counts).toHaveText(['20 → 18', '2']);
        await checkbox.uncheck();
        await expect(counts).toHaveText(['20 → 18', '2']);
        await page.locator('#mission_vehicle_driving tbody tr').evaluate(row => row.remove());
        await expect(counts).toHaveText(['20', '2']);
        expect(harness.errors).toEqual([]);
    });
}

test('the mission sort control reorders each requirements section and restores game order', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&vehicleNeeds`);
    await page.locator('#missing_text').evaluate(notice => {
        notice.querySelector('[data-requirement-type="vehicles"]')!.innerHTML =
            '<b>Fahrzeuge:</b> 2 ELW 1, 3 Drehleitern, 5 Löschfahrzeuge';
        notice.querySelector('[data-requirement-type="personnel"]')!.innerHTML =
            '<b>Personal:</b> 2 Feuerwehrleute, 5 Polizisten';
        notice.insertAdjacentHTML('beforeend', '<div data-requirement-type="other"><b>Ressourcen:</b> 800 L. Wasser, 100 L. Schaummittel</div>');
    });
    const sort = page.locator('.lssw-need-sort select');
    const vehicles = page.locator('.lssw-active-needs tbody th');
    const staff = page.locator('.lssw-personnel-needs dt');
    const supplies = page.locator('.lssw-supplies dt');
    await expect(vehicles).toHaveText(['ELW 1', 'Drehleitern', 'Löschfahrzeuge']);
    await sort.selectOption('name');
    await expect(vehicles).toHaveText(['Drehleitern', 'ELW 1', 'Löschfahrzeuge']);
    await expect(staff).toHaveText(['Feuerwehrleute', 'Polizisten']);
    await expect(supplies).toHaveText(['Schaummittel', 'Wasser']);
    await sort.selectOption('amount');
    await expect(vehicles).toHaveText(['Löschfahrzeuge', 'Drehleitern', 'ELW 1']);
    await expect(staff).toHaveText(['Polizisten', 'Feuerwehrleute']);
    await expect(supplies).toHaveText(['Wasser', 'Schaummittel']);
    await sort.selectOption('game');
    await expect(vehicles).toHaveText(['ELW 1', 'Drehleitern', 'Löschfahrzeuge']);
    await page.locator('#missing_text').evaluate(notice => notice.insertAdjacentHTML('afterend',
        '<div id="mission_water_holder_fixture"><div class="progress-bar-missing">Noch benötigt: 900 L.</div></div>'));
    const mixed = page.locator('.lssw-supplies .lssw-supply-readouts :is(strong, dt)');
    await sort.selectOption('amount');
    await expect(mixed).toHaveText(['Wasser', 'Schaummittel']);
    await page.locator('.lssw-supplies .progress-bar-missing').evaluate(bar => {
        bar.textContent = 'Noch benötigt: 60 L.';
    });
    await expect(mixed).toHaveText(['Schaummittel', 'Wasser']);
    expect(harness.errors).toEqual([]);
});

test('open vehicle needs stay in view in the dispatch bar while the vehicle list scrolls', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: germanGame });
    // Below 1200px the window scrolls; from 1200px the vehicle list scrolls on its own under the needs.
    await page.setViewportSize({ width: 1199, height: 400 });
    await page.goto(`${germanGame}/missions/1?kind=own&lang=de&theme=dark&vehicleNeeds&vehicleTable`);
    const strip = page.getByRole('group', { name: 'Noch offen' });
    const summary = page.locator('.lssw-active-needs > summary');
    await expect(summary).toBeVisible();
    // A long list, as in the game: copies of the last row without their form controls.
    await page.locator('#mission-form table[id^="vehicle_show_table_"] tbody').evaluate((body: HTMLTableSectionElement) => {
        for (let index = 0; index < 60; index++) {
            const row = body.rows[body.rows.length - 1].cloneNode(true) as HTMLElement;
            row.querySelectorAll('input').forEach(input => input.remove());
            body.append(row);
        }
    });
    await expect(strip).toBeHidden();
    // Scrolling past the needs table shows the strip at the start of the fixed dispatch bar, without shifting the list.
    const form = page.locator('#mission-form');
    const before = await form.evaluate(node => node.getBoundingClientRect().top + window.scrollY);
    await form.evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY + 900));
    await expect(strip).toBeVisible();
    expect(await form.evaluate(node => node.getBoundingClientRect().top + window.scrollY)).toBe(before);
    await expect(strip.getByRole('listitem').first()).toHaveText(/^\d+ \S/);
    await expect(page.locator('#container_navbar_alarm > .lssw-open-strip')).toBeVisible();
    const barBox = (await page.locator('#container_navbar_alarm').boundingBox())!;
    const stripBox = (await strip.boundingBox())!;
    expect(stripBox.y).toBeGreaterThanOrEqual(barBox.y);
    expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(barBox.y + barBox.height + 0.5);
    // Picked vehicles follow below it, above the game's buttons.
    await page.locator('#vehicle_checkbox_1').evaluate((box: HTMLElement) => box.click());
    await expect(page.locator('.lssw-picked')).toBeVisible();
    expect(await page.locator('#container_navbar_alarm').evaluate(bar => [...bar.children].slice(0, 2).map(node => node.className)))
        .toEqual(['lssw-open-strip', 'lssw-picked']);
    const scan = await new AxeBuilder({ page }).include('.lssw-open-strip')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(scan.violations.map(({ id }) => id)).toEqual([]);
    const back = strip.getByRole('button', { name: 'Zum Bedarf' });
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(summary).toBeFocused();
    await expect(strip).toBeHidden();
    // The strip leaves with the requirements feature.
    const frame = page.mainFrame();
    await frame.evaluate(() => GM_setValue(`${location.origin}:einsatzFahrzeugbedarf`, false));
    await expect(page.locator('.lssw-open-strip')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});
