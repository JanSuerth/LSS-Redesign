import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const mission = 'https://www.leitstellenspiel.de/missions/1?kind=own';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('SimModus remembers the free fleet filter but never a search or a temporary fallback', async ({ page }) => {
    const url = mission + '&lang=de&vehicleNeeds';
    await page.goto(url);
    await page.selectOption('#mw-layout', 'sim');
    const tools = page.locator('.mw-free');
    const fits = tools.getByRole('button', { name: 'Passend', exact: true });
    const all = tools.getByRole('button', { name: 'Alle', exact: true });
    await expect(fits).toHaveAttribute('aria-pressed', 'true');
    await all.click();
    await tools.getByRole('searchbox').fill('synthetic search');
    await page.reload();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await expect(tools.getByRole('searchbox')).toHaveValue('');
    await fits.click();
    await page.goto(mission + '&lang=de&vehicleTable');
    await expect(fits).toBeHidden();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await all.click();
    await page.goto(url);
    await expect(fits).toHaveAttribute('aria-pressed', 'true');
    await tools.getByRole('button', { name: 'Filter', exact: true }).click();
    await page.locator('[data-filter=matching]').uncheck();
    await page.reload();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('synthetic search');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('explicit grouping overrides the automatic threshold for this session and layout only', async ({ page }) => {
    await page.goto(mission + '&lang=en&patients=3');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button[data-mw-tab="2"]').click();
    const list = page.locator('#patient_full_view');
    const tools = page.locator('.mwp-controls');
    await expect(list).not.toHaveAttribute('data-mwp-grouped');
    await tools.getByRole('button', { name: 'Groups', exact: true }).click();
    await expect(list).toHaveAttribute('data-mwp-grouped');
    await tools.getByRole('searchbox').fill('sample');
    await expect(list).not.toHaveAttribute('data-mwp-grouped');
    await page.reload();
    await expect(list).toHaveAttribute('data-mwp-grouped');
    await page.selectOption('#mw-layout', 'overview');
    await expect(list).not.toHaveAttribute('data-mwp-grouped');
    await page.selectOption('#mw-layout', 'sim');
    await expect(list).toHaveAttribute('data-mwp-grouped');
    await tools.getByRole('button', { name: 'Individuals', exact: true }).click();
    await page.goto(mission + '&lang=en&patients=32');
    await expect(list).not.toHaveAttribute('data-mwp-grouped');
    await expect(list.locator('.mission_patient:visible')).toHaveCount(32);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus reopens mission help from cache only and keeps other layouts unchanged', async ({ page }) => {
    let requests = 0;
    await page.route('**/einsaetze.json', route => {
        requests++;
        return route.fulfill({ json: [{ id: '1', average_credits: 1200, requirements: { firetrucks: 2 } }] });
    });
    await page.goto(mission + '&lang=en&missionType=1');
    await page.selectOption('#mw-layout', 'sim');
    const details = page.locator('.lssr-type-details');
    const summary = details.locator('summary');
    const vehicles = page.locator('[data-panel=help] [data-field=vehicles] .mw-catalog');
    await expect(details).not.toHaveAttribute('open');
    expect(requests).toBe(0);
    await summary.press('Enter');
    await expect(vehicles).toContainText('2');
    expect(requests).toBe(1);
    await page.reload();
    await expect(details).toHaveAttribute('open');
    await expect(vehicles).toContainText('2');
    await page.selectOption('#mw-layout', 'native');
    await expect(details).not.toHaveAttribute('open');
    await page.selectOption('#mw-layout', 'sim');
    await expect(details).toHaveAttribute('open');
    await page.evaluate(() => localStorage.removeItem('lssr2:www.leitstellenspiel.de:missionTypes'));
    await page.reload();
    await expect(page.locator('#mw-layout')).toHaveValue('sim');
    await expect(details).not.toHaveAttribute('open');
    await expect(vehicles).toHaveCount(0);
    expect(requests).toBe(1);
    await summary.click();
    await expect(vehicles).toContainText('2');
    expect(requests).toBe(2);
    await summary.click();
    await expect(details).not.toHaveAttribute('open');
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('lssr2.mission.sim.type-details'))).toBe('closed');
    await page.reload();
    await expect(details).not.toHaveAttribute('open');
    expect(requests).toBe(2);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('blocked session storage leaves vehicle filters and patient grouping usable', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
    });
    await page.goto(mission + '&lang=de&vehicleNeeds&patients=3');
    await page.selectOption('#mw-layout', 'sim');
    const all = page.locator('.mw-free').getByRole('button', { name: 'Alle', exact: true });
    await all.click();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button[data-mw-tab="2"]').click();
    await page.locator('.mwp-controls').getByRole('button', { name: 'Gruppen', exact: true }).click();
    await expect(page.locator('#patient_full_view')).toHaveAttribute('data-mwp-grouped');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
