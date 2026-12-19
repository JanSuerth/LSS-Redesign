import { fulfillFixture } from './read-fixture.ts';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';

const origin = 'https://www.leitstellenspiel.de';
const path = '/missions/1?kind=own&lang=de&missionType=1&overlays=a&creditEvent';
const catalog = [
    { id: '1', average_credits: 9999 },
    { id: '1/a', average_credits: 1250, chances: { nef: 25, patient_transport: 50, firetrucks: 75 },
        additional: { possible_patient_min: 1, possible_patient: 3, expansion_missions_ids: [2, 8], followup_missions_ids: [2] } },
    { id: '2', name: 'Synthetischer Einsatz' },
];
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/frame') return route.fulfill({ contentType: 'text/html', body: '<iframe title="Mission"></iframe>' });
        return fulfillFixture(route, url.pathname, { '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('mission type details load on keyboard activation, preserve native controls and use the exact variant', async ({ context, page }) => {
    let requests = 0;
    await context.route('**/einsaetze.json', route => { requests++; return route.fulfill({ json: catalog }); });
    await page.goto(origin + path);
    await page.getByRole('tab', { name: 'Hilfe' }).click();
    const summary = page.locator('.lssr-type-details summary');
    await expect(summary).toHaveText('Angaben zum Einsatztyp');
    const nativeHelp = await page.locator('#mission_help').elementHandle();
    expect(requests).toBe(0);
    await summary.press('Enter');
    const details = page.locator('.lssr-type-details');
    await expect(details).toContainText('1.250 ×2');
    await expect(details).toContainText('1–3 · NEF 25 % · Transport 50 %');
    await expect(details).toContainText('LF 75 %');
    const links = details.getByRole('link', { name: 'Synthetischer Einsatz' });
    await expect(links).toHaveCount(2);
    await expect(links.first()).toHaveAttribute('href', '/einsaetze/2');
    expect((await new AxeBuilder({ page }).include('.lssr-type-details').analyze()).violations).toEqual([]);
    await page.locator('#mission_general_info').evaluate(node => { node.dataset.additiveOverlays = 'b'; });
    await expect(details).toContainText('Für diesen Einsatztyp sind keine Angaben verfügbar.');
    await expect(links).toHaveCount(0);
    expect(await nativeHelp.evaluate(node => node === document.querySelector('#mission_help'))).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(requests).toBe(1);
});

test('mission frames follow skin changes and tolerate an unavailable catalog', async ({ page }) => {
    await page.goto(origin + '/frame');
    await page.locator('iframe').evaluate((node, url) => { (node as HTMLImageElement).src = url; }, path + '&theme=dark');
    const frame = page.frameLocator('iframe');
    await frame.getByRole('tab', { name: 'Hilfe' }).click();
    const summary = frame.locator('.lssr-type-details summary');
    await expect(summary).toBeVisible();
    await summary.press('Space');
    await expect(frame.locator('.lssr-type-details')).toContainText('Für diesen Einsatztyp sind keine Angaben verfügbar.');
    const body = frame.locator('body');
    await body.evaluate(node => { node.dataset.lssrSkin = 'game'; });
    await expect(summary).toHaveCount(0);
    await body.evaluate(node => { node.dataset.lssrSkin = 'sim'; });
    await expect(summary).toBeVisible();
    await expect(frame.locator('details[open].lssr-type-details')).toHaveCount(0);
});

test('catalog separates generation conditions from response quantities and resets stale facts', async ({ context, page }) => {
    const variant = { ...catalog[1], requirements: { firetrucks: 3, water_needed: 2000, foam_needed: 50 },
        additional: { ...catalog[1].additional, personnel_educations: { Atemschutz: 4 } },
        prerequisites: { main_building: 8, fire_stations: 5 }, generated_by: 'Testwache', mission_categories: ['fire'] };
    let loads = 0;
    await context.route('**/einsaetze.json', route => { loads++; return route.fulfill({ json: [variant, catalog[2]] }); });
    await page.goto(origin + path);
    await page.getByRole('tab', { name: 'Hilfe' }).click();
    const info = page.locator('.mw-live[data-panel=info]');
    const help = page.locator('.mw-live[data-panel=help]');
    const conditions = page.locator('.mw-live[data-panel=requirements]');
    expect(loads).toBe(0);
    await page.locator('.lssr-type-details summary').click();
    await expect(info).toContainText('Testwache');
    await expect(info.locator('[data-field=credits]')).toContainText('1.250');
    await expect(help.locator('.mw-catalog').first()).toContainText('3 × LF (75 %)');
    await expect(help.locator('[data-field=personnel]')).toContainText('4 × Atemschutz');
    await expect(help.locator('[data-field=supplies]')).toContainText('2000 × Wasser');
    await expect(help.locator('[data-field=supplies]')).toContainText('50 × Schaummittel');
    await expect(conditions).toContainText('5 × Feuerwachen');
    await expect(conditions).not.toContainText('LF');
    await expect(conditions).not.toContainText('8 ×');
    await page.locator('#mission_general_info').evaluate(node => { node.dataset.additiveOverlays = 'b'; });
    await expect(info).not.toContainText('Testwache');
    await expect(conditions.locator('.mw-catalog')).toHaveCount(0);
    expect(loads).toBe(1);
});

test('resource preview preserves manual selections and unknown personnel in both estimates', async ({ page }) => {
    await page.addInitScript(() => {
        const prefix = 'lssr2:www.leitstellenspiel.de:';
        localStorage.setItem(prefix + 'feature.vehicleSuggestion', 'true');
        const root = { kind: 'column', children: [
            { kind: 'panel', panel: 'dispatch', suggestMode: 'preview' },
            { kind: 'panel', panel: 'missing', view: 'table' },
            { kind: 'panel', panel: 'vehicles' },
            { kind: 'panel', panel: 'selection' },
        ] };
        localStorage.setItem(prefix + 'mission.presets', JSON.stringify({ version: 1, active: 'own-needs',
            personal: [{ name: 'Needs', id: 'own-needs', root, navigation: 'footer' }] }));
    });
    await page.goto(origin + '/missions/1?kind=own&lang=de&vehicleNeeds');
    const boxes = page.locator('#mission-form input.vehicle_checkbox');
    await boxes.first().check();
    const original = await page.locator('#missing_text').innerText();
    const comparison = page.locator('.mw-comparison tbody');
    await expect(comparison.locator('tr').filter({ hasText: 'ELW 1' }).locator('td')).toHaveText(['ELW 1', '2', '1', '1']);
    await expect(comparison.locator('tr').last().locator('td').last()).toHaveText('?');
    const suggest = page.locator('[data-mw-action=suggest]');
    page.once('dialog', dialog => dialog.dismiss());
    await suggest.click();
    await expect(page.locator('.vehicle_checkbox:checked')).toHaveCount(1);
    page.once('dialog', dialog => dialog.accept());
    await suggest.click();
    await expect(page.locator('.vehicle_checkbox:checked')).toHaveCount(4);
    await expect(boxes.first()).toBeChecked();
    await expect(comparison.locator('tr').filter({ hasText: 'ELW 1' }).locator('td')).toHaveText(['ELW 1', '2', '2', '0']);
    await expect(page.locator('.mw-live[data-panel=selection] small')).toContainText('?');
    expect(await page.locator('#missing_text').innerText()).toBe(original);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('conditional needs stay unconfirmed until requested and align with personnel columns', async ({ context, page }) => {
    await context.route('**/einsaetze.json', route => route.fulfill({ json: [{ ...catalog[1],
        requirements: { firetrucks: 9 }, additional: { personnel_educations: { Atemschutz: 2 } } }] }));
    await page.addInitScript(() => {
        const root = { kind: 'row', children: [{ kind: 'panel', panel: 'help', view: 'compare' }, { kind: 'panel', panel: 'missing' }] };
        localStorage.setItem('lssr2:www.leitstellenspiel.de:mission.presets', JSON.stringify({ version: 1, active: 'own-help',
            personal: [{ name: 'Help', id: 'own-help', root, navigation: 'header' }] }));
    });
    await page.goto(origin + path + '&unitTables&vehicleNeeds');
    await page.locator('.lssr-type-details summary').click();
    const tables = page.locator('.mw-compare');
    const cells = tables.first().locator('tbody td');
    await expect(cells).toHaveText(['LF', '9', '75 %', '2', '3', '?']);
    const positions = await tables.evaluateAll(nodes => nodes.map(table =>
        [...table.querySelectorAll('th')].map(cell => cell.getBoundingClientRect().right)));
    expect(positions[0]).toEqual(positions[1]);
    await page.locator('#missing_text [data-requirement-type=vehicles]').evaluate(node => {
        node.replaceChildren(Object.assign(document.createElement('b'), { textContent: 'Fahrzeuge' }), ' 2 Löschfahrzeuge');
    });
    await expect(cells.last()).toHaveText('2');
    await page.locator('#missing_text').evaluate(node => { node.setAttribute('hidden', ''); });
    await expect(cells.last()).toHaveText('?');
});
