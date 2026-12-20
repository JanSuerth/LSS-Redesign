import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://game.test';
const otherEdition = 'https://other.test';
const mission = '/missions/1?kind=alliance&vehicleTable&lang=en';
let script: string;

test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin && url.origin !== otherEdition) return route.abort();
        if (url.pathname === '/host') {
            return route.fulfill({
                contentType: 'text/html',
                body: `<iframe width="580" height="800" title="Mission" src="${mission}&theme=dark"></iframe>`,
            });
        }
        return fulfillFixture(route, url.pathname, { '/': 'overview.html', '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('the original mission window is an edition preference and preserves the active layout', async ({ page }) => {
    const settings = page.getByRole('region', { name: 'Mission layouts' });
    const original = settings.getByRole('checkbox', { name: 'Use the original mission window' });
    const openSettings = async (edition: string) => {
        await page.goto(edition + '/?lang=en');
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.getByRole('tab', { name: 'Mission window' }).click();
    };

    await page.goto(origin + mission);
    await expect(page.locator('#mw-layout')).toHaveValue('native');
    await openSettings(origin);
    await expect(original).toBeVisible();
    await expect(original).not.toBeChecked();
    await settings.locator('[data-layout="compact"]').getByRole('button', { name: 'Activate' }).click();
    await original.check();
    expect(await page.evaluate(() => localStorage.getItem('lssr2:game.test:mission.original'))).toBe('true');

    await openSettings(otherEdition);
    await expect(original).toBeVisible();
    await expect(original).not.toBeChecked();
    await page.goto(otherEdition + mission);
    await expect(page.locator('#mw-layout')).toHaveValue('native');

    for (const framed of [false, true]) {
        await page.goto(origin + (framed ? '/host' : mission));
        const view = framed ? page.frameLocator('iframe') : page;
        await expect(view.locator('html')).toHaveAttribute('data-lssr-v2', 'mission');
        await expect(view.locator('#mw-layout, #mw-area, #mw-style')).toHaveCount(0);
        const form = view.locator('#col_right #mission-form');
        await form.locator('input.vehicle_checkbox').first().check();
        const dispatch = view.getByRole('button', { name: 'Dispatch', exact: true });
        expect(await dispatch.evaluate(() => window.__nativeActions)).toBe(0);
        await dispatch.click();
        expect(await dispatch.evaluate(() => window.__nativeActions)).toBe(1);
    }

    await openSettings(origin);
    await expect(original).toBeChecked();
    await expect(settings.locator('[data-active]')).toHaveAttribute('data-layout', 'compact');
    await original.uncheck();
    await page.goto(origin + mission);
    await expect(page.locator('#mw-layout')).toHaveValue('compact');
});

for (const framed of [false, true]) {
    test(`the layout picker switches to Original and back with confirmation (${framed ? 'frame' : 'page'})`, async ({ page }) => {
        await page.goto(origin + (framed ? '/host' : mission));
        const view = framed ? page.frameLocator('iframe') : page;
        const layout = view.locator('#mw-layout');
        const form = view.locator('#col_right #mission-form');
        const back = view.getByRole('button', { name: 'Return to redesigned layout' });
        const originalPrompt = 'Switch to the original mission window? The mission will reload and you may lose your vehicle selection.';
        const redesignPrompt = 'Return to the redesigned layout? The mission will reload and you may lose your vehicle selection.';
        const checkDialog = (message: string, accept: boolean) => page.once('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            expect(dialog.message()).toBe(message);
            await (accept ? dialog.accept() : dialog.dismiss());
        });

        await expect(layout.locator('option').last()).toHaveText('Original');
        await layout.selectOption('compact');
        checkDialog(originalPrompt, false);
        await layout.selectOption('original');
        await expect(layout).toHaveValue('compact');
        await expect(back).toHaveCount(0);

        checkDialog(originalPrompt, true);
        await layout.selectOption('original');
        await expect(back).toBeVisible();
        await expect(view.locator('#mw-layout, #mw-area, #mw-style')).toHaveCount(0);
        const vehicle = form.locator('input.vehicle_checkbox').first();
        await vehicle.check();

        checkDialog(redesignPrompt, false);
        await back.click();
        await expect(vehicle).toBeChecked();

        checkDialog(redesignPrompt, true);
        await back.click();
        await expect(layout).toHaveValue('compact');
        await expect(back).toHaveCount(0);
        await expect(page).toHaveURL(origin + (framed ? '/host' : mission));
    });
}
