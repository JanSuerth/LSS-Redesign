import { expect, test } from '@playwright/test';
import { developmentScript, installUserScript, launchWithTampermonkey, missingExtension, routeFixtures, setupHint, testOrigins }
    from './userscript-manager.ts';

test.describe.configure({ mode: 'serial' });
test.skip(missingExtension, setupHint);

let context: import('@playwright/test').BrowserContext;
let extensionId: string;
let network: Awaited<ReturnType<typeof routeFixtures>>;
const errors: string[] = [];

test.beforeAll(async () => {
    ({ context, extensionId } = await launchWithTampermonkey());
    network = await routeFixtures(context);
    // Only errors on the game fixtures count; Tampermonkey's own pages are out of scope.
    context.on('page', page => page.on('pageerror', error => {
        if (testOrigins.some(origin => page.url().startsWith(origin))) errors.push(error.message);
    }));
    await installUserScript(context, extensionId, developmentScript());
});

test.afterAll(async () => {
    await context?.close();
});

test.afterEach(() => {
    expect(errors).toEqual([]);
    // Tampermonkey's own welcome page and analytics are blocked and ignored.
    expect(network.blocked.filter(url => !/^https:\/\/([a-z]+\.)?tampermonkey\.net\//.test(url))).toEqual([]);
});

for (const framed of [false, true]) {
    test(`mission layout runs in Tampermonkey (${framed ? 'frame' : 'standalone'})`, async () => {
        const page = await context.newPage();
        // Every frame painted before the layout took over: the game's own window must stay hidden in all of them.
        await page.addInitScript(() => {
            window.__nativeFramesShown = 0;
            const watch = () => {
                const body = document.body;
                if (body?.matches('.lssw-mission, .lssw-sim')) return;
                const heading = document.getElementById('missionH1');
                if (heading && getComputedStyle(heading).visibility !== 'hidden') window.__nativeFramesShown += 1;
                requestAnimationFrame(watch);
            };
            requestAnimationFrame(watch);
        });
        await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?lang=en&theme=auto&loader=extension`);
        const view = framed ? page.frameLocator('iframe') : page;
        const facts = view.locator('.lssw-scheduled-facts');
        await expect(facts).toBeVisible();
        const countdown = facts.locator('span');
        const before = Number(await countdown.textContent());
        await expect.poll(async () => Number(await countdown.textContent())).toBeLessThan(before);
        const frame = framed ? page.frames().find(item => item.url().includes('/missions/'))! : page.mainFrame();
        expect(await countdown.evaluate(node => node === window.__nativeCountdown)).toBe(true);
        expect(await frame.evaluate(() => window.__nativeFramesShown)).toBe(0);
        await view.getByRole('button', { name: 'Native dispatch control', exact: true }).click();
        expect(await frame.evaluate(() => window.__nativeActions)).toBe(1);
        await page.close();
    });
}

test('overview layout runs in Tampermonkey and survives a reload', async () => {
    const page = await context.newPage();
    await page.goto('https://game.test/?lang=en&loader=extension');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    const view = page.getByRole('tab', { name: 'LSSR', exact: true });
    const pane = page.getByRole('tabpanel', { name: 'LSSR', exact: true });
    await view.click();
    await expect(pane.getByRole('checkbox', { name: 'Map layout with sidebar' })).toBeChecked();
    await pane.getByRole('tab', { name: "What's new", exact: true }).click();
    await expect(pane.locator('.lssw-changelog-header')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Missions', selected: true })).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions ?? 0)).toBe(0);
    await page.close();
});
