import { expect, test } from '@playwright/test';
import { developmentScript, installUserScript, launchWithTampermonkey, missingExtension, routeFixtures, setupHint, testOrigins }
    from './userscript-manager.ts';

// The v2 development build (src/v2/) alone in real Tampermonkey: it starts its modules and leaves v1 out.
test.describe.configure({ mode: 'serial' });
test.skip(missingExtension, setupHint);

let context: import('@playwright/test').BrowserContext;
let extensionId: string;
let network: Awaited<ReturnType<typeof routeFixtures>>;
const errors: string[] = [];

test.beforeAll(async () => {
    ({ context, extensionId } = await launchWithTampermonkey());
    network = await routeFixtures(context);
    context.on('page', page => page.on('pageerror', error => {
        if (testOrigins.some(origin => page.url().startsWith(origin))) errors.push(error.message);
    }));
    // v1 first: installing v2 over it must replace it, as in a test profile that ran v1 before.
    await installUserScript(context, extensionId, developmentScript('v1'));
    await installUserScript(context, extensionId, developmentScript('v2'));
});

test.afterAll(async () => {
    await context?.close();
});

test.afterEach(() => {
    expect(errors).toEqual([]);
    expect(network.blocked.filter(url => !/^https:\/\/([a-z]+\.)?tampermonkey\.net\//.test(url))).toEqual([]);
});

test('v2 starts its modules on the overview', async () => {
    const page = await context.newPage();
    await page.goto('https://game.test/?lang=de&theme=dark&loader=extension');
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-lssr-v2', 'overview');
    await expect(root).toHaveAttribute('data-lssr-desktop', 'tiled');
    // v2 replaced v1, so none of v1's classes appear.
    expect(await page.evaluate(() => [...document.body.classList].some(name => name.startsWith('lssw-')))).toBe(false);
    await page.close();
});

test('v2 runs in a same-origin mission frame without the overview modules', async () => {
    const page = await context.newPage();
    await page.goto('https://game.test/frame?lang=de&loader=extension');
    const frame = page.frameLocator('iframe').locator('html');
    await expect(frame).toHaveAttribute('data-lssr-v2', 'mission');
    await expect(frame).not.toHaveAttribute('data-lssr-desktop', /.*/u);
    await page.close();
});

test('the desktop layout is stored in Tampermonkey and applies live in every open game tab', async () => {
    const page = await context.newPage();
    const other = await context.newPage();
    await page.goto('https://game.test/?lang=en&loader=extension');
    await other.goto('https://game.test/?lang=en&loader=extension');
    await expect(other.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    await page.locator('#lssr-desktop .lssr-edit').click();
    await page.getByRole('button', { name: 'Move Map or open its menu' }).click();
    await page.getByRole('menuitem', { name: 'Remove Map' }).click();
    await page.locator('#lssr-desktop-editor button').last().click();
    await expect(other.locator('#lssr-parked #map_outer')).toBeAttached();
    // Tampermonkey's storage, not the page's: the layout survives a reload without local storage.
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('lssr2:')))).toEqual([]);
    await other.reload();
    await expect(other.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    // The game's own arrangement without the map: the four other panels.
    await expect(other.locator('.lssr-stack')).toHaveCount(4);
    // Back to the default for the tests that follow.
    await other.getByRole('button', { name: 'LSSR' }).click();
    await other.getByRole('button', { name: 'Apply: Game default' }).click();
    await expect(other.locator('#lssr-desktop .lssr-stack')).toHaveCount(5);
    await page.close();
    await other.close();
});

test('mission layouts switch in Tampermonkey and the editor never dispatches', async () => {
    const page = await context.newPage();
    await page.goto('https://game.test/frame?lang=de&loader=extension');
    const frame = page.frameLocator('iframe');
    const chooser = frame.locator('#mw-layout');
    await expect(chooser).toHaveValue('native');
    await chooser.selectOption('overview');
    await frame.locator('#mw-edit').click();
    await frame.locator('.lssr-mw-editor').locator('.mwe-advanced').click();
    await expect(frame.locator('.mwe-scenario')).toHaveValue('full');
    await frame.locator('.mwe-cancel').click();
    await page.reload();
    await expect(chooser).toHaveValue('overview');
    await chooser.selectOption('native');
    expect(await chooser.evaluate(() => window.__nativeActions)).toBe(0);
    await page.close();
});
