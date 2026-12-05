// Runs the layout inside a real Tampermonkey extension in Chromium.
// Fixtures are served on https://game.test; every other web request is aborted.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
export const extensionPath = fileURLToPath(new URL('.local/extensions/tampermonkey/', root));
export const testOrigins = ['https://game.test', 'https://other-game.test'];
export const missingExtension = !existsSync(join(extensionPath, 'manifest.json'));
export const setupHint = 'Run `npm run extension:setup` to download Tampermonkey into .local/extensions/.';

/** The local development build, extended to match the synthetic fixture hosts. */
export function developmentScript() {
    execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-dev.mjs', root))], { stdio: 'ignore' });
    const source = read('.local/lss-redesign.dev.user.js').toString('utf8');
    const testMatches = testOrigins.map(origin => `// @match        ${origin}/*`).join('\n');
    // The game renders mission markup on the server; the fixture builds it in a deferred script.
    // Starting after the fixture's ready marker keeps the game's order instead of racing the fixture.
    const start = "lssRedesignStart('local');";
    if (!source.trimEnd().endsWith(start)) throw new Error('Unexpected development build ending.');
    const waitForFixture = `(function startWhenFixtureIsReady() {
    if (!/^https:\\/\\/(other-)?game\\.test$/.test(location.origin) || document.documentElement.dataset.fixtureReady) ${start}
    else setTimeout(startWhenFixtureIsReady, 10);
})();`;
    return `${source.trimEnd().slice(0, -start.length)}${waitForFixture}\n`.replace('// @run-at', `${testMatches}\n// @run-at`);
}

export async function launchWithTampermonkey({ headless = true, userDataDir, viewport = { width: 1280, height: 900 } } = {}) {
    if (missingExtension) throw new Error(setupHint);
    const context = await chromium.launchPersistentContext(userDataDir ?? mkdtempSync(join(tmpdir(), 'lssw-extension-')), {
        channel: 'chromium',
        headless,
        viewport,
        args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    const worker = context.serviceWorkers().find(item => item.url().startsWith('chrome-extension://'))
        ?? await context.waitForEvent('serviceworker');
    const extensionId = new URL(worker.url()).host;
    await allowUserScripts(context, extensionId);
    return { context, extensionId };
}

/** MV3 userscript managers need Chrome's per-extension "Allow user scripts" switch. */
async function allowUserScripts(context, extensionId) {
    const page = await context.newPage();
    await page.goto(`chrome://extensions/?id=${extensionId}`);
    const toggle = page.locator('#allow-user-scripts cr-toggle');
    if (await toggle.getAttribute('aria-pressed') !== 'true') await toggle.click();
    await page.waitForFunction(() => document.querySelector('extensions-manager')?.shadowRoot
        ?.querySelector('extensions-detail-view')?.shadowRoot
        ?.querySelector('#allow-user-scripts')?.shadowRoot?.querySelector('cr-toggle')?.checked);
    await page.close();
}

/** Serves synthetic fixtures for the test origins and blocks every other web request. */
export async function routeFixtures(context) {
    const files = {
        '/': ['tests/fixtures/overview.html', 'text/html'],
        '/missions/1': ['tests/fixtures/mission.html', 'text/html'],
        '/fixture/native.js': ['tests/fixtures/native.js', 'text/javascript'],
        '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'],
    };
    const blocked = [];
    await context.route(url => /^https?:/.test(url.href) && url.hostname !== '127.0.0.1', route => {
        const url = new URL(route.request().url());
        if (testOrigins.includes(url.origin)) {
            if (url.pathname === '/frame') {
                return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Synthetic frame host</title>'
                    + `<link rel="stylesheet" href="/fixture/native.css"><iframe title="Mission" src="/missions/1${url.search}"></iframe></html>` });
            }
            if (files[url.pathname]) {
                const [path, contentType] = files[url.pathname];
                return route.fulfill({ contentType, body: read(path) });
            }
            if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
        }
        blocked.push(url.href);
        return route.abort();
    });
    return { blocked };
}

/** Installs a userscript through Tampermonkey's own install page, like a player would. */
export async function installUserScript(context, source) {
    const server = createServer((request, response) => {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
        response.end(source);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
        const page = await context.newPage();
        const scriptUrl = `http://127.0.0.1:${server.address().port}/lss-redesign.dev.user.js`;
        let prompt;
        // Tampermonkey intercepts real network navigations to *.user.js, not Playwright-fulfilled ones.
        // Right after start-up it may not intercept yet, so the navigation is retried a few times.
        for (let attempt = 0; !prompt && attempt < 5; attempt++) {
            await page.goto(scriptUrl).catch(() => {});
            prompt = await waitForPage(context, url => url.includes('/ask.html'), 3000).catch(() => undefined);
        }
        if (!prompt) throw new Error('Tampermonkey did not open its install page.');
        // The first button is "Install", "Update" or "Reinstall" in the extension's UI language.
        await prompt.locator('input[type=button]').first().click();
        await prompt.waitForEvent('close', { timeout: 10000 }).catch(() => prompt.close());
        if (!page.isClosed()) await page.close();
    } finally {
        server.close();
    }
}

async function waitForPage(context, matches, timeout = 15000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const page = context.pages().find(item => matches(item.url()));
        if (page) return page;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Tampermonkey did not open its install page.');
}
