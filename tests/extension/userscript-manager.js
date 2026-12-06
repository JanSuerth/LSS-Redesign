// Runs the layout inside a real Tampermonkey extension in Chromium.
// Isolated sessions resolve no host names from browser start. Fixtures are served on the test origins,
// the local install endpoint is the only other allowed request, and everything else is aborted.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
export const extensionPath = fileURLToPath(new URL('.local/extensions/tampermonkey/', root));
export const testOrigins = ['https://game.test', 'https://other-game.test'];
export const missingExtension = !existsSync(join(extensionPath, 'manifest.json'));
export const setupHint = 'Run `npm run extension:setup` to download Tampermonkey into .local/extensions/.';
const installUrls = new Set();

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

/**
 * Starts Chromium with Tampermonkey. Without userDataDir, Playwright uses a temporary profile that it
 * removes on close, and host name resolution is disabled from start-up so nothing reaches the network.
 */
export async function launchWithTampermonkey({ headless = true, userDataDir, viewport = { width: 1280, height: 900 } } = {}) {
    if (missingExtension) throw new Error(setupHint);
    const isolated = !userDataDir;
    const context = await chromium.launchPersistentContext(userDataDir ?? '', {
        channel: 'chromium',
        headless,
        viewport,
        chromiumSandbox: true,
        args: [
            `--disable-extensions-except=${extensionPath}`,
            `--load-extension=${extensionPath}`,
            ...isolated ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [],
        ],
    });
    try {
        const worker = context.serviceWorkers().find(item => item.url().startsWith('chrome-extension://'))
            ?? await context.waitForEvent('serviceworker');
        const extensionId = new URL(worker.url()).host;
        await allowUserScripts(context, extensionId);
        return { context, extensionId };
    } catch (error) {
        await context.close();
        throw error;
    }
}

/** MV3 userscript managers need Chrome's per-extension "Allow user scripts" switch. */
async function allowUserScripts(context, extensionId) {
    const page = await context.newPage();
    await page.goto(`chrome://extensions/?id=${extensionId}`);
    const toggle = page.locator('#allow-user-scripts cr-toggle');
    // Read the checked property: a persistent profile keeps the switch on, and clicking would turn it off.
    await toggle.waitFor();
    if (!await toggle.evaluate(node => node.checked)) await toggle.click();
    await page.waitForFunction(() => document.querySelector('extensions-manager')?.shadowRoot
        ?.querySelector('extensions-detail-view')?.shadowRoot
        ?.querySelector('#allow-user-scripts')?.shadowRoot?.querySelector('cr-toggle')?.checked);
    await page.close();
}

/** Serves synthetic fixtures for the test origins and aborts every other web request except the install URL. */
export async function routeFixtures(context) {
    const files = {
        '/': ['tests/fixtures/overview.html', 'text/html'],
        '/missions/1': ['tests/fixtures/mission.html', 'text/html'],
        '/fixture/native.js': ['tests/fixtures/native.js', 'text/javascript'],
        '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'],
    };
    const blocked = [];
    await context.route(url => /^https?:/.test(url.href) && !installUrls.has(url.href), route => {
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
            // Mission state pictures, named like the game's.
            if (/^\/images\/[A-Za-z]+_(rot|gelb|gruen)\.png$/.test(url.pathname)) {
                return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>' });
            }
        }
        blocked.push(url.href);
        return route.abort();
    });
    return { blocked };
}

/** Installs a userscript through Tampermonkey's own install page, like a player would. */
export async function installUserScript(context, extensionId, source) {
    const server = createServer((request, response) => {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
        response.end(source);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const scriptUrl = `http://127.0.0.1:${server.address().port}/lss-redesign.dev.user.js`;
    const promptUrl = `chrome-extension://${extensionId}/ask.html`;
    const earlierPrompts = new Set(context.pages().filter(item => item.url().startsWith(promptUrl)));
    installUrls.add(scriptUrl);
    try {
        const page = await context.newPage();
        let prompt;
        // Tampermonkey intercepts real network navigations to *.user.js, not Playwright-fulfilled ones.
        // Right after start-up it may not intercept yet, so the navigation is retried a few times.
        for (let attempt = 0; !prompt && attempt < 5; attempt++) {
            await page.goto(scriptUrl).catch(() => {});
            prompt = await waitForPage(context, item => item.url().startsWith(promptUrl) && !earlierPrompts.has(item), 3000)
                .catch(() => undefined);
        }
        if (!prompt) throw new Error('Tampermonkey did not open its install page.');
        // Tampermonkey closes its prompt once the script is saved. A prompt that stays open is a failure.
        const closed = prompt.waitForEvent('close', { timeout: 10000 });
        // The first button is "Install", "Update" or "Reinstall" in the extension's UI language.
        await prompt.locator('input[type=button]').first().click();
        await closed.catch(() => { throw new Error('Tampermonkey did not confirm the installation.'); });
        if (!page.isClosed()) await page.close();
    } finally {
        installUrls.delete(scriptUrl);
        server.close();
    }
}

async function waitForPage(context, matches, timeout = 15000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const page = context.pages().find(matches);
        if (page) return page;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Tampermonkey did not open its install page.');
}
