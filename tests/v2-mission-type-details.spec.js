import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mjs';

const origin = 'https://www.leitstellenspiel.de';
const path = '/missions/1?kind=own&lang=de&missionType=1&overlays=a&creditEvent';
const catalog = [
    { id: '1', average_credits: 9999 },
    { id: '1/a', average_credits: 1250, chances: { nef: 25, patient_transport: 50, firetrucks: 75 },
        additional: { possible_patient_min: 1, possible_patient: 3, expansion_missions_ids: [2, 8], followup_missions_ids: [2] } },
    { id: '2', name: 'Synthetischer Einsatz' },
];
let script;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    const files = { '/missions/1': ['mission.html', 'text/html'], '/fixture/native.js': ['native.js', 'text/javascript'],
        '/fixture/native.css': ['native.css', 'text/css'] };
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/frame') return route.fulfill({ contentType: 'text/html', body: '<iframe title="Mission"></iframe>' });
        const file = files[url.pathname];
        if (!file) return route.fulfill({ status: 404 });
        return route.fulfill({ contentType: file[1], body: readFileSync(new URL('./fixtures/' + file[0], import.meta.url)) });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('mission type details load on keyboard activation, preserve native controls and use the exact variant', async ({ context, page }) => {
    let requests = 0;
    await context.route('**/einsaetze.json', route => { requests++; return route.fulfill({ json: catalog }); });
    await page.goto(origin + path);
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
    await page.locator('iframe').evaluate((node, url) => { node.src = url; }, path + '&theme=dark');
    const frame = page.frameLocator('iframe');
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
