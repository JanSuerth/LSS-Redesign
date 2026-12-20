import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname,
        { '/': 'overview.html', '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('saving an older mission draft offers a copy and preserves the other tab’s changes', async ({ context, page }) => {
    const url = 'https://game.test/missions/1?kind=own&lang=en&vehicleTable&gameFrame';
    const edit = async (target: Page) => {
        await target.locator('#mw-edit').click();
        await target.locator('.mwe-advanced').click();
        await target.locator('.mwe-pages button').last().click();
        return target.locator('.mwe-section select').first();
    };
    await page.goto(url);
    await edit(page);
    page.once('dialog', dialog => dialog.accept('Test'));
    await page.locator('.mwe-save').click();
    const other = await context.newPage();
    await other.goto(url);
    const previous = await edit(page);
    await expect(previous).toHaveValue('footer');
    await (await edit(other)).selectOption('header');
    await other.locator('.mwe-save').click();
    const saved = () => page.evaluate(() => JSON.parse(localStorage['lssr2:game.test:mission.presets']).personal
        .map((layout: { navigation: string }) => layout.navigation));
    expect(await saved()).toEqual(['header']);
    page.once('dialog', dialog => dialog.dismiss());
    await page.locator('.mwe-save').click();
    expect(await saved()).toEqual(['header']);
    await expect(previous).toBeVisible();
    page.once('dialog', dialog => dialog.accept());
    await page.locator('.mwe-save').click();
    expect(await saved()).toEqual(['header', 'footer']);
    await other.close();
});

test('saving and overwriting a desktop preset uses the visible draft without committing it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 860 });
    await page.goto('https://game.test/?lang=en');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const settings = page.getByRole('dialog', { name: 'LSS-Redesign' });
    const save = async (name: string) => {
        await button('+ Save current layout').click();
        await settings.getByRole('textbox', { name: 'Name' }).fill(name);
        await settings.getByRole('button', { name: 'Save', exact: true }).click();
    };
    await button('LSSR').click();
    await save('Existing');
    await page.keyboard.press('Escape');
    await page.locator('.lssr-edit').click();
    await button('Move Map or open its menu').click();
    await page.getByRole('menuitem', { name: 'Remove Map', exact: true }).click();
    const map = page.locator('#lssr-tile-map');
    await expect(map).toBeHidden();
    await button('LSSR').click();
    await save('New');
    await button('More actions for “Existing”').click();
    await button('Overwrite with current').click();
    await page.keyboard.press('Escape');
    await page.locator('#lssr-desktop-editor').getByRole('button', { name: 'Cancel' }).click();
    await expect(map).toBeVisible();
    await button('LSSR').click();
    for (const name of ['New', 'Existing']) {
        await button('Apply: Game default').click();
        await expect(map).toBeVisible();
        await button('Apply: ' + name).click();
        await expect(map).toBeHidden();
    }
});
