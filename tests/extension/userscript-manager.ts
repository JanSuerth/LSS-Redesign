import { readFixture } from '../read-fixture.ts';
// Runs the layout inside a real Tampermonkey extension in Chromium.
// Isolated sessions resolve no host names from browser start. Fixtures are served on the test origins,
// the local install endpoint is the only other allowed request, and everything else is aborted.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { chromium, type BrowserContext, type Page, type Worker, type ViewportSize } from '@playwright/test';

// The extension worker exposes only these Chrome APIs to the test helpers.
interface BrowserWindow extends ViewportSize { id: number; focused: boolean }
declare const chrome: {
    windows: {
        getAll(filter?: { windowTypes: string[] }): Promise<BrowserWindow[]>;
        create(options: { focused: boolean; url: string }): Promise<BrowserWindow>;
        update(id: number, options: Partial<ViewportSize> & { state?: string; focused?: boolean; drawAttention?: boolean }): Promise<BrowserWindow>;
    };
    tabs: { create(options: { windowId: number; url: string }): Promise<unknown> };
};

interface LaunchOptions {
    headless?: boolean;
    userDataDir?: string;
    viewport?: ViewportSize | null;
    extensions?: string[];
}

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));
export const extensionPath = fileURLToPath(new URL('.local/extensions/tampermonkey/', root));
export const testOrigins = ['https://game.test', 'https://other-game.test'];
export const missingExtension = !existsSync(join(extensionPath, 'manifest.json'));
export const setupHint = 'Run `npm run extension:setup` to download Tampermonkey into .local/extensions/.';
const installUrls = new Set<string>();

/**
 * The local development build, extended to match the synthetic fixture hosts.
 * @param {'v1' | 'v2'} [version] v2 bundles src/v2/; only one version is installed at a time.
 */
export function developmentScript(version: 'v1' | 'v2' = 'v1') {
    const testMatches = testOrigins.map(origin => `// @match        ${origin}/*`).join('\n');
    if (version === 'v2') {
        execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-v2.mts', root))], { stdio: 'ignore' });
        return read('.local/lss-redesign-v2.dev.user.js').toString('utf8').replace('// @run-at', `${testMatches}\n// @run-at`);
    }
    execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-dev.mts', root))], { stdio: 'ignore' });
    const source = read('.local/lss-redesign.dev.user.js').toString('utf8');
    // The game renders mission markup on the server; the fixture builds it in a deferred script.
    // Starting after the fixture's ready marker keeps the game's order instead of racing the fixture.
    const start = 'lssRedesignWhenReady();';
    if (!source.trimEnd().endsWith(start)) throw new Error('Unexpected development build ending.');
    const waitForFixture = `(function startWhenFixtureIsReady() {
    if (!/^https:\\/\\/(other-)?game\\.test$/.test(location.origin) || document.documentElement.dataset.fixtureReady) ${start}
    else setTimeout(startWhenFixtureIsReady, 10);
})();`;
    return `${source.trimEnd().slice(0, -start.length)}${waitForFixture}\n`.replace('// @run-at', `${testMatches}\n// @run-at`);
}

// A visible browser must not take the keyboard focus from the player's other programs. On macOS, Chromium
// activates itself for its start-up window and for windows and tabs opened over the DevTools protocol, and
// Playwright's persistent launch always opens a start-up window. Visible runs therefore start without one and open
// their window and tabs through the extension's tabs API instead, which leaves the active app alone. Playwright then
// skips its own arguments, so these mirror its defaults that matter here (no keychain prompt, no first-run pages,
// component extensions or background updates, no throttling of a window behind other windows).
const quietArgs = [
    '--no-startup-window',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-default-apps',
    '--disable-component-extensions-with-background-pages',
    '--disable-search-engine-choice-screen',
    '--disable-sync',
    '--disable-infobars',
    '--disable-component-update',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-hang-monitor',
    '--disable-breakpad',
    '--disable-popup-blocking',
    '--password-store=basic',
    '--use-mock-keychain',
    '--no-service-autorun',
    '--metrics-recording-only',
];
const quietWorkers = new WeakMap<BrowserContext, Worker>();

/**
 * Starts Chromium with Tampermonkey. Without userDataDir, the profile is temporary and removed on close, and host
 * name resolution is disabled from start-up so nothing reaches the network. A visible browser opens in the
 * background: use openPage() for further tabs. `extensions` lists further unpacked extensions, such as a theme.
 */
export async function launchWithTampermonkey({ headless = true, userDataDir, viewport = { width: 1280, height: 900 }, extensions = [] }: LaunchOptions = {}) {
    if (missingExtension) throw new Error(setupHint);
    const isolated = !userDataDir;
    const temporary = !headless && isolated ? mkdtempSync(join(tmpdir(), 'lss-extension-')) : undefined;
    const profile = userDataDir ?? temporary ?? '';
    const args = [
        `--disable-extensions-except=${[extensionPath, ...extensions].join(',')}`,
        `--load-extension=${[extensionPath, ...extensions].join(',')}`,
        ...isolated ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [],
    ];
    const context = await chromium.launchPersistentContext(profile, {
        channel: 'chromium',
        headless,
        viewport,
        chromiumSandbox: true,
        ...headless ? { args } : {
            ignoreDefaultArgs: true,
            args: [...quietArgs, `--user-data-dir=${resolve(profile)}`, ...args],
        },
    });
    if (temporary) context.on('close', () => rmSync(temporary, { recursive: true, force: true }));
    try {
        const extension = (item: Worker) => item.url().startsWith(`chrome-extension://`);
        const worker = context.serviceWorkers().find(extension)
            ?? await context.waitForEvent('serviceworker', { predicate: extension });
        const extensionId = new URL(worker.url()).host;
        if (!headless) quietWorkers.set(context, worker);
        await allowUserScripts(context, extensionId);
        return { context, extensionId };
    } catch (error) {
        await context.close();
        throw error;
    }
}

/**
 * Opens a tab. In a visible browser, the extension's tabs API opens it without activating the browser; if the
 * extension's service worker is gone, Playwright opens it instead, which may bring the browser to the front.
 */
export async function openPage(context: BrowserContext) {
    const worker = quietWorkers.get(context);
    if (!worker) return context.newPage();
    const opened = context.waitForEvent('page', { predicate: page => !page.url().startsWith('chrome-extension://'), timeout: 10000 });
    try {
        await worker.evaluate(async () => {
            const [window] = await chrome.windows.getAll({ windowTypes: ['normal'] });
            if (window) await chrome.tabs.create({ windowId: window.id, url: 'about:blank' });
            else await chrome.windows.create({ focused: false, url: 'about:blank' });
        });
    } catch {
        opened.catch(() => {});
        quietWorkers.delete(context);
        return context.newPage();
    }
    const page = await opened;
    await page.waitForLoadState();
    return page;
}

/**
 * Sizes the visible window so the page gets this size in CSS pixels, without activating the browser. The page follows
 * the window, so the player can still resize it by hand. The screen can limit the size: returns the page's size.
 */
export async function resizeWindow(context: BrowserContext, page: Page, { width, height }: ViewportSize) {
    const worker = quietWorkers.get(context);
    const inner = () => page.evaluate(() => [window.innerWidth, window.innerHeight]);
    if (worker) {
        // Twice, because the browser's own bars and the screen's limits are only known after a resize.
        for (let pass = 0; pass < 2; pass++) {
            const [innerWidth, innerHeight] = await inner();
            if (innerWidth === width && innerHeight === height) break;
            await worker.evaluate(async ({ dx, dy }) => {
                const [window] = await chrome.windows.getAll({ windowTypes: ['normal'] });
                if (window) await chrome.windows.update(window.id, { state: 'normal', width: window.width + dx, height: window.height + dy });
            }, { dx: width - innerWidth, dy: height - innerHeight });
            await page.waitForTimeout(300);
        }
    }
    const [innerWidth, innerHeight] = await inner();
    return { width: innerWidth, height: innerHeight };
}

/**
 * Asks the player to look at the browser. By default the Dock icon bounces and the player keeps the focus; with
 * focus, the window comes to the front, which may interrupt typing in another program.
 */
export async function requestAttention(context: BrowserContext, page: Page, { focus = false } = {}) {
    const worker = quietWorkers.get(context);
    const raise = async (focused: boolean) => worker?.evaluate(async focusWindow => {
        const [window] = await chrome.windows.getAll({ windowTypes: ['normal'] });
        if (window) await chrome.windows.update(window.id, focusWindow ? { focused: true } : { drawAttention: true });
        return Boolean(window);
    }, focused).catch(() => false);
    if (!focus) return raise(false);
    await page.bringToFront();
    await raise(true);
    return true;
}

/**
 * Whether a window of this browser has the system focus, so the player works in it. Pages cannot tell: Playwright
 * emulates document.hasFocus(). Null when the extension's service worker is gone.
 */
export async function windowFocused(context: BrowserContext) {
    const worker = quietWorkers.get(context);
    if (!worker) return null;
    return worker.evaluate(async () => (await chrome.windows.getAll()).some(window => window.focused)).catch(() => null);
}

/** MV3 userscript managers need Chrome's per-extension "Allow user scripts" switch. */
async function allowUserScripts(context: BrowserContext, extensionId: string) {
    const page = await openPage(context);
    await page.goto(`chrome://extensions/?id=${extensionId}`);
    const toggle = page.locator('#allow-user-scripts cr-toggle');
    // Read the checked property: a persistent profile keeps the switch on, and clicking would turn it off.
    await toggle.waitFor();
    // A DOM click needs no rendered frame, so a background window that the system does not draw (behind other
    // windows or on a locked screen) is set up the same way.
    if (!await toggle.evaluate((node: HTMLInputElement) => node.checked)) await toggle.evaluate((node: HTMLElement) => node.click());
    await page.waitForFunction(() => document.querySelector('extensions-manager')?.shadowRoot
        ?.querySelector('extensions-detail-view')?.shadowRoot
        ?.querySelector('#allow-user-scripts')?.shadowRoot?.querySelector<HTMLInputElement>('cr-toggle')?.checked);
    await page.close();
}

/** Serves synthetic fixtures for the test origins and aborts every other web request except the install URL. */
export async function routeFixtures(context: BrowserContext) {
    const files: Record<string, [string, string]> = {
        '/': ['overview.html', 'text/html'],
        '/fixture/native.js': ['native.js', 'text/javascript'],
        '/fixture/native.css': ['native.css', 'text/css'],
    };
    const blocked: string[] = [];
    await context.route(url => /^https?:/.test(url.href) && !installUrls.has(url.href), route => {
        const url = new URL(route.request().url());
        if (testOrigins.includes(url.origin)) {
            if (url.pathname === '/frame') {
                return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Synthetic frame host</title>'
                    + `<link rel="stylesheet" href="/fixture/native.css"><iframe title="Mission" src="/missions/1${url.search}"></iframe></html>` });
            }
            // The game's mission page loads its scripts in the head, which blocks parsing. Tampermonkey starts a
            // document-start script asynchronously, so the delayed script models the time it has in the game.
            if (url.pathname === '/fixture/assets.js') {
                return new Promise(resolve => setTimeout(resolve, 150))
                    .then(() => route.fulfill({ contentType: 'text/javascript', body: '' }));
            }
            if (url.pathname === '/missions/1') {
                return route.fulfill({ contentType: 'text/html', body: read('tests/fixtures/mission.html').toString('utf8')
                    .replace('<script src="/fixture/native.js" defer>', '<script src="/fixture/assets.js"></script>\n$&') });
            }
            if (files[url.pathname]) {
                const [path, contentType] = files[url.pathname];
                return route.fulfill({ contentType, body: readFixture(path) });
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
export async function installUserScript(context: BrowserContext, extensionId: string, source: string) {
    const server = createServer((request, response) => {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
        response.end(source);
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const scriptUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/lss-redesign.dev.user.js`;
    const promptUrl = `chrome-extension://${extensionId}/ask.html`;
    const earlierPrompts = new Set(context.pages().filter(item => item.url().startsWith(promptUrl)));
    installUrls.add(scriptUrl);
    try {
        const page = await openPage(context);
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
        await prompt.locator('input[type=button]').first().evaluate((node: HTMLElement) => node.click());
        await closed.catch(() => { throw new Error('Tampermonkey did not confirm the installation.'); });
        if (!page.isClosed()) await page.close();
    } finally {
        installUrls.delete(scriptUrl);
        server.close();
    }
}

async function waitForPage(context: BrowserContext, matches: (page: Page) => boolean, timeout = 15000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const page = context.pages().find(matches);
        if (page) return page;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Tampermonkey did not open its install page.');
}
