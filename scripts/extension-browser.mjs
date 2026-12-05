// Opens Chromium with the real Tampermonkey extension and the local development build installed.
//
//   npm run extension:open                         synthetic mission fixture, visible browser
//   npm run extension:open -- --url 'https://game.test/frame?lang=de'
//   npm run extension:open -- --headless --screenshot .local/extension.png --width 390
//   npm run extension:open -- --url https://www.leitstellenspiel.de/
//                                                  real game in a persistent local test profile
//
// Synthetic hosts (game.test, other-game.test) are served from tests/fixtures and every other request
// is blocked. A real game URL uses the real network: the player signs in and performs every game action.
// Screenshots and detailed page errors are limited to synthetic hosts, so no player data is written out.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { developmentScript, installUserScript, launchWithTampermonkey, routeFixtures, testOrigins }
    from '../tests/extension/userscript-manager.js';

const { values: options } = parseArgs({ options: {
    url: { type: 'string', default: 'https://game.test/missions/1?lang=en&theme=auto' },
    headless: { type: 'boolean', default: false },
    screenshot: { type: 'string' },
    width: { type: 'string', default: '1280' },
} });
const target = new URL(options.url);
const synthetic = testOrigins.includes(target.origin);
if (!synthetic && (options.screenshot || options.headless)) {
    throw new Error('Screenshots and headless runs are limited to the synthetic fixtures. Open the real game visibly instead.');
}
if (synthetic) target.searchParams.set('loader', 'extension');

// Real game sessions keep their sign-in in an ignored local profile. Fixture sessions use a temporary one.
const profile = fileURLToPath(new URL('../.local/extension-profile/', import.meta.url));
if (!synthetic) mkdirSync(profile, { recursive: true });
const { context, extensionId } = await launchWithTampermonkey({
    headless: options.headless,
    userDataDir: synthetic ? undefined : profile,
    viewport: { width: Number(options.width), height: 900 },
});
if (synthetic) await routeFixtures(context);
await installUserScript(context, extensionId, developmentScript());

const page = await context.newPage();
page.on('pageerror', error => console.error(synthetic ? `Page error: ${error.message}`
    : 'Page error on the game page (details are not printed for live pages).'));
await page.goto(target.href);
for (const other of context.pages()) if (other !== page && !other.url().startsWith('chrome://')) await other.close();

if (options.screenshot) {
    // Wait until the layout is active in the page or its mission frame, so the shot never shows native markup only.
    const deadline = Date.now() + 15000;
    const styled = async () => (await Promise.all(page.frames().map(frame => frame
        .evaluate(() => [...document.body?.classList ?? []].some(name => name.startsWith('lssw-'))).catch(() => false))))
        .some(Boolean);
    while (!await styled()) {
        if (Date.now() > deadline) throw new Error('The layout did not start within 15 seconds.');
        await page.waitForTimeout(100);
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: options.screenshot, fullPage: true });
    console.log(`Saved ${options.screenshot}.`);
}
if (options.headless || options.screenshot) {
    await context.close();
} else {
    console.log('Chromium with Tampermonkey is open. Close the browser window to finish.');
    await new Promise(resolve => context.on('close', resolve));
}
