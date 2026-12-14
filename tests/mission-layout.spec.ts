import { test, expect } from '@playwright/test';
import { prepare } from './harness.ts';

for (const framed of [false, true]) {
    test(`vehicle table fits long names in a ${framed ? 'framed' : 'standalone'} mission`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?kind=own&lang=de&longVehicles&theme=${framed ? 'dark' : 'light'}&sticky=fixed`);
        const view = framed ? page.frameLocator('iframe') : page;
        await expect(view.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        const list = view.locator('#vehicle_list_step');
        const table = view.locator('#vehicle_show_table_all');
        const left = view.locator('#col_left');
        const right = view.locator('#col_right');
        const columns = right.locator('..');
        const vehicleLabel = table.locator('.mission_vehicle_label').first();
        const stationName = table.locator('tbody a').first();
        const firstVehicle = view.getByRole('checkbox', { name: 'Übungs-Löschfahrzeug 1', exact: true });
        const counter = view.locator('#vehicle_amount');

        await right.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
        await expect(view.locator('body')).not.toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        const originalWidth = (await list.boundingBox())!.width;
        await right.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
        await expect(view.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        expect((await list.boundingBox())!.width).toBe(originalWidth);

        // Model the extra type caption that LSSM v4 appends to the native vehicle label.
        await vehicleLabel.evaluate(label => {
            const type = document.createElement('small');
            type.textContent = ' [SonderlöschfahrzeugTyp]';
            label.append(type);
        });
        await expect(table.locator('thead th').first()).toHaveCSS('padding-top', '4px');
        await firstVehicle.check();
        await expect(counter).toHaveText('1');

        const frameInset = 1440 - await list.evaluate(() => innerWidth);
        for (const width of [1440, 1200, 1199, 900, 390]) {
            await page.setViewportSize({ width: width + frameInset, height: 900 });
            const columnWidth = (await columns.boundingBox())!.width;
            const leftBox = (await left.boundingBox())!;
            const rightBox = (await right.boundingBox())!;
            const listWidth = (await list.boundingBox())!.width;
            if (width >= 1200) {
                expect(rightBox.y).toBeCloseTo(leftBox.y, 0);
                expect(leftBox.width).toBeCloseTo(columnWidth / 2, 0);
                expect(rightBox.width).toBeCloseTo(columnWidth / 2, 0);
            } else {
                expect(rightBox.y).toBeGreaterThan(leftBox.y);
                expect(leftBox.width).toBeCloseTo(columnWidth, 0);
                expect(rightBox.width).toBeCloseTo(columnWidth, 0);
            }
            expect(listWidth).toBeCloseTo(rightBox.width - 30, 0);
            expect((await table.boundingBox())!.width).toBeCloseTo(listWidth, 0);
            expect(await table.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
            for (const name of [vehicleLabel, stationName]) {
                expect(await name.evaluate(element => {
                    const bounds = element.closest('td')!.getBoundingClientRect();
                    const text = document.createRange();
                    text.selectNodeContents(element);
                    return [...text.getClientRects()].every(line => line.left >= bounds.left - 1 && line.right <= bounds.right + 1);
                })).toBe(true);
            }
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
        await expect(view.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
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
        await expect(view.locator('body')).toHaveClass(original ? /^(?!(.*\s)?lssw-mission(\s|$))/u : /(^|\s)lssw-mission(\s|$)/u);
        await expect(view.locator('#vehicle_amount')).toHaveText('0');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}
