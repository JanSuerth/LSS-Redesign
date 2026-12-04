import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

for (const framed of [false, true]) {
    test(`vehicle table fits long names in a ${framed ? 'framed' : 'standalone'} mission`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?kind=own&lang=de&longVehicles&theme=${framed ? 'dark' : 'light'}&sticky=fixed`);
        const view = framed ? page.frameLocator('iframe') : page;
        await expect(view.locator('body')).toHaveClass(/lssw-mission-columns/);
        const list = view.locator('#vehicle_list_step');
        const table = view.locator('#vehicle_show_table_all');
        const right = view.locator('#col_right');
        const firstVehicle = view.getByRole('checkbox', { name: 'Übungs-Löschfahrzeug 1', exact: true });
        const counter = view.locator('#vehicle_amount');

        // Model the extra type caption that LSSM v4 appends to the native vehicle label.
        await table.locator('.mission_vehicle_label').first().evaluate(label => {
            const type = document.createElement('small');
            type.textContent = ' [SonderlöschfahrzeugTyp]';
            label.append(type);
        });
        await expect(table.locator('thead th').first()).toHaveCSS('padding-top', '4px');
        expect((await right.boundingBox()).width).toBeLessThanOrEqual(480);
        await firstVehicle.check();
        await expect(counter).toHaveText('1');

        for (const width of [1440, 900, 899, 768, 390]) {
            await page.setViewportSize({ width, height: 900 });
            const listWidth = (await list.boundingBox()).width;
            expect(listWidth).toBeLessThanOrEqual(480);
            expect(listWidth).toBeLessThanOrEqual((await right.boundingBox()).width);
            expect((await table.boundingBox()).width).toBeCloseTo(listWidth, 0);
            expect(await table.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
        }
        await expect(table.locator('.mission_vehicle_label small')).toHaveText('[SonderlöschfahrzeugTyp]');
        await expect(view.getByRole('button', { name: 'Alarmieren', exact: true })).toBeInViewport();
        await expect(firstVehicle).toBeChecked();
        await expect(counter).toHaveText('1');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

for (const { framed, badModule, original } of [
    { framed: true }, { badModule: true }, { original: true },
]) {
    const scenario = framed ? 'signed layout in a frame' : badModule ? 'bundled fallback' : 'original view';
    test(`dispatching loads the next mission with ${scenario}`, async ({ context, page }) => {
        const harness = await prepare(context, { earlyMissionStart: true, badModule });
        await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?kind=own&lang=de&next`);
        const view = framed ? page.frameLocator('iframe') : page;
        await expect(view.locator('body')).toHaveClass(/lssw-mission-columns/);
        const dispatch = view.getByRole('button', { name: 'Alarmieren', exact: true });
        if (original) {
            await dispatch.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
            await expect.poll(() => harness.saved['https://game.test:ansichtsmodus']).toBe('off');
        }

        await dispatch.click();
        const title = view.locator('#missionH1');
        await expect(title).toHaveText('Verbandsübung am Trainingsplatz');
        await expect(view.locator('html')).toHaveAttribute('data-lssw-runtime', badModule ? 'bundled' : 'pages');
        await expect(title).toBeVisible();
        expect(await title.evaluate(() => window.__missionAtDomReady)).toBe(original ? 'visible' : 'hidden');
        await expect(view.locator('.lssw-mission-jumps')).toHaveCount(original ? 0 : 1);
        await expect(view.locator('#vehicle_amount')).toHaveText('0');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}
