// Opens Chromium with the real Tampermonkey extension and the local development build installed.
//
//   npm run extension:open                         synthetic mission fixture, visible browser
//   npm run extension:open -- --url https://game.test/frame?lang=de
//   npm run extension:open -- --url https://www.leitstellenspiel.de/
//                                                  real game in a persistent local test profile
//   npm run extension:open -- --headless --screenshot .local/extension.png
//
// Synthetic hosts (game.test, other-game.test) are served from tests/fixtures and every other request
// is blocked. A real game URL uses the real network: the player signs in and performs every game action.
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
if (synthetic) target.searchParams.set('loader', 'extension');

// Real game sessions keep their sign-in in an ignored local profile. Fixture sessions start clean.
const profile = new URL('../.local/extension-profile/', import.meta.url);
if (!synthetic) mkdirSync(profile, { recursive: true });
const { context } = await launchWithTampermonkey({
    headless: options.headless,
    userDataDir: synthetic ? undefined : fileURLToPath(profile),
    viewport: { width: Number(options.width), height: 900 },
});
if (synthetic) await routeFixtures(context);
await installUserScript(context, developmentScript());

const page = await context.newPage();
page.on('pageerror', error => console.error(`Page error: ${error.message}`));
await page.goto(target.href);
for (const other of context.pages()) if (other !== page && !other.url().startsWith('chrome://')) await other.close();

if (options.screenshot) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: options.screenshot, fullPage: true });
    console.log(`Saved ${options.screenshot}.`);
}
if (options.headless || options.screenshot) {
    await context.close();
} else {
    console.log('Chromium with Tampermonkey is open. Close the browser window to finish.');
    await new Promise(resolve => context.on('close', resolve));
}
