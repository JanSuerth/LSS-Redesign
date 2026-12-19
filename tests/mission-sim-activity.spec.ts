import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let source: string;
test.beforeAll(async () => { source = await buildV2(); });

for (const [lang, width, theme, send] of [
    ['de', 1280, 'light', 'Senden'], ['nl', 960, 'dark', 'Verzenden'], ['en', 640, 'light', 'Send'],
] as const) {
    test(`SimModus aligns units, actions and log with the editor in ${lang}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
        await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
        await page.goto(`https://game.test/missions/1?kind=own&lang=${lang}&unitTables&vehicleTable&shared&theme=${theme}`);
        await page.selectOption('#mw-layout', 'sim');
        const reply = await page.locator('#mission_reply_content').elementHandle();
        for (const editor of [false, true]) {
            if (editor) await page.locator('#mw-edit').click();
            if (editor) await page.locator('.lssr-mw-editor .mwe-advanced').click();
            const frame = page.locator((editor ? '.lssr-mw-editor' : '.mw-host') + ' .mw-sim-frame');
            const tabs = frame.locator(':scope > .mw-tabs > .mw-tabbar > button');
            await tabs.nth(0).click();
            const units = frame.locator('.mw-units');
            await expect(units.locator('.mw-unit-filter')).toHaveCount(1);
            const left = await units.locator('tbody tr:visible td[data-mwa-column=crew]').evaluateAll(cells =>
                cells.map(cell => Math.round(cell.getBoundingClientRect().left)));
            expect(left.length).toBeGreaterThanOrEqual(3);
            expect(new Set(left).size).toBe(1);

            if (editor && lang === 'en') {
                const dialog = page.locator('.lssr-mw-editor');
                await dialog.locator('.mwe-card[data-panel=assigned]').getByRole('button', { name: /^Properties/u }).press('Enter');
                const vehicle = dialog.locator('.mwe-line:has(select[aria-label=Vehicle])');
                await vehicle.locator('button').first().click();
                await dialog.locator('.mwe-section select[aria-label=Station]').selectOption('hidden');
                await expect(units.locator('td[data-mwa-column=station]')).toHaveCount(0);
                const rows = units.locator('tbody tr:visible');
                expect(await rows.evaluateAll(items => items.every(row =>
                    row.querySelector('[data-mwa-column=vehicle]')!.getBoundingClientRect().left <
                    row.querySelector('[data-mwa-column=status]')!.getBoundingClientRect().left))).toBe(true);
            }
            await tabs.nth(3).click();
            const actions = frame.locator('.mw-action-list');
            await expect(actions.locator('details[data-category]')).toHaveCount(5);
            await expect(actions.locator('.mw-action-row')).toHaveCount(10);
            await expect(actions.locator('[data-entry=finish] .mw-action-meta small').first()).not.toBeEmpty();
            expect(await actions.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
            if (editor) await expect(actions.locator('[data-entry=finish]')).toHaveJSProperty('inert', true);

            await tabs.nth(4).click();
            const log = frame.locator('.mw-live[data-panel=log]');
            const field = log.locator('.mission_reply_content input');
            await expect(field).toBeVisible();
            await expect(log.locator('li a').first()).toBeVisible();
            if (editor) {
                const submit = log.locator('.input-group-addon button');
                await expect(submit).toHaveText(send);
                const tool = await page.locator('.mwe-tool').boundingBox();
                expect(tool!.y + tool!.height).toBeLessThan((await submit.boundingBox())!.y);
                expect(await log.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
                await expect(log.locator('form,[id]')).toHaveCount(0);
                await expect(log.locator('[data-mwe-node=new_mission_reply]')).toHaveJSProperty('inert', true);
            } else await field.fill('Draft');
        }
        expect(await reply!.evaluate(el => el === document.getElementById('mission_reply_content'))).toBe(true);
        await expect(page.locator('#mission_reply_content')).toHaveValue('Draft');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('SimModus reclaims hidden station and owner tracks without moving native controls on resize', async ({ page }) => {
    await page.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
    await page.goto('https://game.test/missions/1?kind=own&lang=de&unitTables');
    await page.addStyleTag({ content: '@media (max-width:767px) { .hidden-xs {display:none!important} }' });
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar > button').first().click();
    const units = page.locator('.mw-host .mw-units');
    const station = units.locator('td[data-mwa-column=station]').first();
    const owner = units.locator('td[data-mwa-column=owner] a').first();
    const original = await owner.elementHandle();
    for (const width of [768, 767, 754, 768]) {
        await page.setViewportSize({ width, height: 800 });
        await expect(station).toBeVisible({ visible: width >= 768 });
        await expect(owner).toBeVisible({ visible: width >= 768 });
        const rows = units.locator('tbody tr[data-mwa-group=driving]');
        const gaps = await rows.evaluateAll(items => items.map(row => {
            const rect = (key: string) => row.querySelector('[data-mwa-column=' + key + ']')!.getBoundingClientRect();
            return [rect('eta').left - rect('vehicle').right, row.getBoundingClientRect().right - rect('crew').right];
        }));
        expect(gaps.length).toBeGreaterThan(0);
        for (const [stationGap, ownerAndActions] of gaps) {
            if (width < 768) {
                expect(stationGap).toBeLessThan(1);
                expect(ownerAndActions).toBeLessThanOrEqual(45);
            } else {
                expect(stationGap).toBeGreaterThan(50);
                expect(ownerAndActions).toBeGreaterThan(90);
            }
        }
    }
    expect(await owner.evaluate((node, before) => node === before, original)).toBe(true);
});
