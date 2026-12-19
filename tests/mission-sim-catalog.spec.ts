import { expect, test, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://www.leitstellenspiel.de';
const longName = 'SyntheticLongName'.repeat(7);
const types = [
    { id: '1', requirements: { firetrucks: 3, water_needed: 2000, foam_needed: 100 }, chances: { firetrucks: 75 },
        prerequisites: { fire_stations: 5, ambulance_extensions: 2, [longName]: 1 },
        additional: { personnel_educations: { [longName]: 4 }, possible_patient: 4, possible_patient_min: 1,
            expansion_missions_ids: [2], followup_missions_ids: [2] } },
    { id: '2', name: longName },
];

let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        return fulfillFixture(route, url.pathname, { '/missions/1': 'mission.html' });
    });
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

async function fitsSidebar(sidebar: Locator) {
    await expect.poll(() => sidebar.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
}

for (const [width, theme] of [[1280, 'light'], [960, 'dark']] as const) {
    test(`SimModus loads and fits the grouped catalog at ${width}px in the ${theme} theme`, async ({ page }, testInfo) => {
        let requests = 0;
        await page.route('**/einsaetze.json', route => {
            requests++;
            return route.fulfill({ json: types });
        });
        await page.setViewportSize({ width, height: 900 });
        await page.goto(origin + '/missions/1?kind=own&lang=en&missionType=1&theme=' + theme);
        await page.selectOption('#mw-layout', 'sim');
        const sidebar = page.locator('.mw-host .mw-sim-left');
        const helpRail = page.locator('.mw-host .mw-sim-rail button[aria-label="Mission help"]');
        if (width < 1000) await helpRail.click();

        const help = sidebar.locator('.mw-live[data-panel=help]');
        const requirements = sidebar.locator('.mw-live[data-panel=requirements]');
        const tabs = sidebar.locator('.mw-tabs').getByRole('tab');
        const nativeHelp = await help.locator('#mission_help').elementHandle();
        await expect(help.locator('.mw-catalog')).toHaveCount(0);
        await tabs.nth(1).click();
        await expect(requirements.getByRole('button', { name: 'Load mission type details' })).toBeVisible();
        expect(requests).toBe(0);
        await requirements.getByRole('button', { name: 'Load mission type details' }).press('Enter');
        await expect(requirements.locator('.mw-catalog-list > li')).toHaveCount(3);
        await expect(requirements.locator('[data-field=conditions]')).toContainText(longName);
        await fitsSidebar(sidebar);
        await requirements.screenshot({ path: testInfo.outputPath('requirements.png') });

        await tabs.nth(0).click();
        await expect(help.locator('[data-field=supplies] li')).toHaveCount(2);
        await expect(help.locator('[data-field=personnel] li')).toContainText(longName);
        await expect(help.locator('[data-field=followups] a')).toHaveAttribute('href', '/einsaetze/2');
        await expect(help.locator('#mission_help')).toHaveAttribute('href', '/einsaetze/1');
        expect(await nativeHelp.evaluate(el => el === document.getElementById('mission_help'))).toBe(true);
        await fitsSidebar(sidebar);
        await help.screenshot({ path: testInfo.outputPath('help.png') });
        const { violations } = await new AxeBuilder({ page }).include('.mw-catalog-group').analyze();
        expect(violations).toEqual([]);

        await page.locator('#mission_general_info').evaluate(el => { el.dataset.missionType = '3'; });
        await expect(help.locator('.mw-catalog')).toHaveCount(0);
        await expect(requirements.locator('.mw-catalog')).toHaveCount(0);
        expect(requests).toBe(1);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('the SimModus editor previews compact, table and compare catalog views', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto(origin + '/missions/1?kind=own&lang=en&missionType=1&theme=dark');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mw-edit').click();
    const editor = page.locator('.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    const sidebar = editor.locator('.mw-sim-left');
    const help = sidebar.locator('.mwe-card[data-panel=help]');
    const requirements = sidebar.locator('.mwe-card[data-panel=requirements]');
    const view = editor.getByRole('combobox', { name: 'Appearance' });

    await expect(help.locator('[data-field=supplies] li')).toHaveCount(2);
    await help.getByRole('button', { name: /^Properties/u }).click();
    await view.selectOption('compare');
    const tables = help.locator('.mw-compare');
    await expect(tables).toHaveCount(2);
    await expect(tables.first().locator('th')).toHaveText(['Vehicles', 'Required', 'Chance', 'On scene', 'En route', 'Remaining']);
    await expect(tables.first().getByRole('columnheader', { name: 'Remaining' })).toBeVisible();
    await expect(help.locator('[data-field=supplies] th')).toHaveText(['Supplies', 'Required']);
    const positions = await tables.evaluateAll(elements => elements.map(table =>
        [...table.querySelectorAll('th')].map(cell => cell.getBoundingClientRect().right)));
    expect(positions[0]).toEqual(positions[1]);
    await fitsSidebar(sidebar);
    await page.mouse.move(0, 0);
    await help.screenshot({ path: testInfo.outputPath('compare.png') });

    await sidebar.locator('.mw-tabs').getByRole('tab').nth(1).click();
    await expect(requirements.locator('[data-field=stations] li')).toHaveCount(1);
    await requirements.getByRole('button', { name: /^Properties/u }).click();
    await view.selectOption('table');
    await expect(requirements.locator('[data-field=stations] th')).toHaveText(['Stations', 'Required']);
    await fitsSidebar(sidebar);
});

test('German game locale with an underscore keeps credits, help and prerequisites available', async ({ page }) => {
    await page.route('**/einsaetze.json', route => route.fulfill({ json: [{ ...types[0], average_credits: 1250 }] }));
    await page.goto(origin + '/missions/1?kind=own&lang=de&missionType=1');
    await page.evaluate(() => { document.documentElement.lang = 'de_DE'; });
    await page.selectOption('#mw-layout', 'sim');
    const left = page.locator('.mw-host .mw-sim-left');
    await left.getByRole('tab').nth(1).click();
    await left.locator('[data-panel=requirements] .mw-catalog-load').click();
    await expect(left.locator('[data-field=credits]')).toContainText('1.250');
    await expect(left.locator('[data-panel=requirements] .mw-catalog-list > li')).toHaveCount(3);
    await left.getByRole('tab').first().click();
    await expect(left.locator('[data-panel=help] [data-field=supplies] li')).toHaveCount(2);
});
