import { expect, test } from '@playwright/test';
import { developmentScript, installUserScript, launchWithTampermonkey, missingExtension, routeFixtures, setupHint, testOrigins }
    from './userscript-manager.js';

// The v2 development build (src/v2/) alone in real Tampermonkey: it starts its modules and leaves v1 out.
test.describe.configure({ mode: 'serial' });
test.skip(missingExtension, setupHint);

let context;
let extensionId;
let network;
const errors = [];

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
    await expect(root).toHaveAttribute('data-lssr-desktop', 'skeleton');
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
