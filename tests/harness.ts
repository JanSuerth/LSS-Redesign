import type { BrowserContext, Page } from '@playwright/test';
import { readFixture } from './read-fixture.ts';
import { readFileSync } from 'node:fs';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { buildLayout } from '../scripts/build-layout.mts';

interface PrepareOptions {
    bridge?: boolean;
    holdFirstUpdate?: boolean;
    badModule?: boolean;
    initialSelection?: string;
    packageAvailable?: boolean;
    packageVersion?: string;
    pagesReleaseVersion?: string;
    earlyMissionStart?: boolean;
    gameOrigin?: string;
    moduleDelay?: number;
    recentAutomaticFailure?: boolean;
    beforeFirstResponder?: boolean;
    beforeAreas?: boolean;
    beforeMissionLayout?: boolean;
}

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
// Built from src/layout/ so tests always run the parts being edited.
const { source: layout } = buildLayout();
const moduleSource = `${layout}\n${read('src/pages-runtime.js')}`;
export const version = /const releaseVersion = '([^']+)'/.exec(layout)![1];
// Test-only, ephemeral key. Production signing material is never used.
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const sha256 = createHash('sha256').update(moduleSource).digest('hex');
const manifest = { schema: 1, version, sha256,
    signature: sign('sha256', Buffer.from(JSON.stringify([1, version, sha256])),
        { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64') };
const historical: Array<typeof manifest> = JSON.parse(read('docs/layout-catalog.json')).releases.map((release: typeof manifest) => ({
    ...release,
    signature: sign('sha256', Buffer.from(JSON.stringify([1, release.version, release.sha256])),
        { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64'),
}));
const packageUrl = 'https://updates.test/installer.user.js';
const installer = read('installer.user.js.in')
    .replaceAll('__INSTALLER_URL__', packageUrl)
    .replaceAll('__PAGES_BASE__', 'https://updates.test')
    .replaceAll('__PAGES_PUBLIC_KEY__', JSON.stringify(publicKey.export({ format: 'jwk' })))
    .replaceAll('__FALLBACK_LAYOUT_VERSION__', version);

// Retained layouts and the native overview still open settings from the fallback dock.
// In the sidebar tab, `section` picks settings, news or info; the dock shows them all at once.
export async function openView(page: Page, section?: string) {
    const tab = page.locator('#lssw-tab-view');
    const entry = tab.or(page.locator('.lssw-view > summary:visible'));
    if (await entry.getAttribute('aria-selected') !== 'true') await entry.click();
    const part = page.locator(`#lssw-view-tab-${section}`);
    if (section && await part.isVisible() && await part.getAttribute('aria-selected') !== 'true') await part.click();
}

// Turns every settings area off, the way "Original view" in the Tampermonkey menu does. The layout goes last, so the
// view stays in the sidebar until then.
export async function turnAreasOff(page: Page) {
    for (const name of ['Use the redesign', 'Use the features', 'Use the layout']) {
        await page.getByRole('checkbox', { name, exact: true }).uncheck();
    }
}

export async function prepare(context: BrowserContext, { bridge = false, holdFirstUpdate = false, badModule = false,
    initialSelection,
    packageAvailable = false, packageVersion = '1.8.7', pagesReleaseVersion = version, earlyMissionStart = false,
    gameOrigin, moduleDelay = 0, recentAutomaticFailure = false, beforeFirstResponder = false, beforeAreas = beforeFirstResponder,
    beforeMissionLayout = false }: PrepareOptions = {}) {
    const saved: Record<string, unknown> = { 'lssw-pages-release-v1': manifest, 'lssw-pages-checked-v1': Date.now() };
    if (initialSelection) saved['https://game.test:lssw-layout-selection-v1'] = historical.find(release => release.version === initialSelection);
    if (recentAutomaticFailure) saved[`lssw-pages-load-failure-v1:${gameOrigin ?? 'https://game.test'}`] = { version, at: Date.now() };
    const requests: Array<{ path: string; at: number }> = [];
    const errors: string[] = [];
    const unexpected: string[] = [];
    let releaseFirstUpdate!: () => void;
    const firstUpdate = new Promise<void>(resolve => { releaseFirstUpdate = resolve; });
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    await context.exposeBinding('__readValues', () => saved);
    await context.exposeBinding('__writeValue', async ({ frame: sender }, key, value) => {
        saved[key] = value;
        await Promise.all(context.pages().flatMap(page => page.frames()).filter(frame => frame !== sender)
            .map(frame => frame.evaluate(({ key, value }) => window.__receiveValue?.(key, value), { key, value })
                .catch(error => { if (!frame.isDetached()) throw error; })));
    });
    await context.addInitScript(({ bridge }) => {
        let values: Record<string, unknown> = {};
        const listeners = new Map();
        window.__gmReady = window.__readValues().then(saved => { values = saved; });
        window.__receiveValue = (key, value) => {
            const old = values[key];
            values[key] = value;
            for (const listener of listeners.get(key) ?? []) listener(key, old, value, true);
        };
        window.GM_getValue = (key, fallback) => values[key] ?? fallback;
        window.GM_setValue = (key, value) => {
            window.__receiveValue(key, value);
            window.__writeValue(key, value);
        };
        window.GM_addValueChangeListener = (key, listener) => {
            if (!listeners.has(key)) listeners.set(key, []);
            listeners.get(key).push(listener);
        };
        window.GM_addStyle = css => {
            const style = document.createElement('style');
            style.textContent = css;
            document.head.append(style);
            return style;
        };
        window.__menuCommands = new Map();
        // Like Tampermonkey: returns an id, and an id in the options updates that entry in place.
        const menuLabels = new Map();
        window.GM_registerMenuCommand = (label, action, options) => {
            const id = options?.id ?? menuLabels.size + 1;
            window.__menuCommands.delete(menuLabels.get(id));
            menuLabels.set(id, label);
            window.__menuCommands.set(label, action);
            return id;
        };
        window.unsafeWindow = window;
        window.__testInstaller = bridge;
        window.__transportRequests = [];
        window.GM_xmlhttpRequest = details => {
            window.__transportRequests.push({ url: details.url, at: Date.now() });
            const controller = new AbortController();
            fetch(details.url, { signal: controller.signal }).then(async response => {
                details.onload({ status: response.status, finalUrl: response.url, responseText: await response.text() });
            }).catch(() => details.onerror?.());
            return { abort: () => controller.abort() };
        };
    }, { bridge });
    await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        const fulfill = (body: string, contentType = 'application/javascript') => route.fulfill({
            body, contentType, headers: { 'access-control-allow-origin': '*' },
        });
        if (url.origin === 'https://updates.test') {
            requests.push({ path: url.pathname, at: Date.now() });
            if (url.pathname === '/installer.user.js') {
                if (holdFirstUpdate && requests.filter(item => item.path === url.pathname).length === 1) await firstUpdate;
                return fulfill(`// ==UserScript==\n// @version ${packageAvailable ? '9.0.0' : packageVersion}\n// ==/UserScript==`);
            }
            if (url.pathname === '/layout-release.json') {
                const channelRelease = [manifest, ...historical].find(release => release.version === pagesReleaseVersion);
                return fulfill(JSON.stringify(channelRelease ?? manifest), 'application/json');
            }
            if (url.pathname === `/layouts/${version}-${sha256}.js`) {
                if (moduleDelay) await new Promise(resolve => setTimeout(resolve, moduleDelay));
                return fulfill(badModule ? '/* corrupted */' : moduleSource);
            }
            const old = historical.find(release => url.pathname === `/layouts/${release.version}-${release.sha256}.js`);
            if (old) return fulfill(read(`docs/layouts/${old.version}-${old.sha256}.js`));
        }
        if (['https://game.test', 'https://other-game.test', gameOrigin].includes(url.origin)) {
            if (url.pathname === '/') return fulfill(readFixture('overview.html'), 'text/html');
            if (url.pathname === '/missions/1') return fulfill(readFixture('mission.html'), 'text/html');
            if (url.pathname === '/missions/2' && earlyMissionStart) {
                // A parser-inserted script models document-start without waiting for a preload or binding.
                const settings = JSON.stringify(saved).replaceAll('<', '\\u003c');
                return fulfill(readFixture('mission.html').replace('</body>', `
                    <script src="/layout.js"></script>
                    <script>
                        window.__fixtureStartsInstaller = true;
                        for (const [key, value] of Object.entries(${settings})) window.__receiveValue(key, value);
                        document.addEventListener('DOMContentLoaded', () => {
                            window.__missionAtDomReady = getComputedStyle(document.getElementById('missionH1')).visibility;
                        }, { once: true });
                    </script>
                    <script src="/installer.js"></script>
                    </body>`), 'text/html');
            }
            if (/^\/(buildings|vehicles)\/1$/.test(url.pathname)) return fulfill(readFixture('window.html'), 'text/html');
            if (url.pathname === '/vehicles/2') return fulfill(readFixture('vehicle.html'), 'text/html');
            if (url.pathname === '/buildings/3') return fulfill(readFixture('school.html'), 'text/html');
            if (url.pathname === '/tasks/index') return fulfill(readFixture('tasks.html'), 'text/html');
            if (url.pathname === '/aaos') return fulfill(readFixture('aaos.html'), 'text/html');
            if (url.pathname === '/settings/index') return fulfill(readFixture('settings.html'), 'text/html');
            if (url.pathname === '/verband/mitglieder') return fulfill(readFixture('alliance.html'), 'text/html');
            if (url.pathname === '/window-frame') {
                const frameOrigin = url.searchParams.get('frameOrigin') ?? '';
                const framePath = url.searchParams.get('framePath') === '/tasks/index' ? '/tasks/index' : '/buildings/1';
                return fulfill(`<!doctype html><html><title>Synthetic window host</title><link rel="stylesheet" href="/fixture/native.css"><iframe title="Game window" src="${frameOrigin}${framePath}${url.search}"></iframe></html>`, 'text/html');
            }
            if (url.pathname === '/frame') return fulfill(`<!doctype html><html><title>Synthetic frame host</title><link rel="stylesheet" href="/fixture/native.css"><iframe title="Mission" src="/missions/1${url.search}"></iframe></html>`, 'text/html');
            if (url.pathname === '/layout.js') return fulfill(layout);
            if (url.pathname === '/installer.js') {
                // Older installers: without area storage, and also without First Responder settings.
                let source = beforeAreas ? installer.replace('\n            optionSettings: true,', '') : installer;
                if (beforeFirstResponder) source = source.replace(', firstResponderSettings: true', '');
                if (beforeMissionLayout) source = source.replaceAll(/\n\s*missionLayoutSetting: true,/gu, '');
                return fulfill(source.replaceAll('__PACKAGE_VERSION__', packageVersion));
            }
            if (url.pathname === '/fixture/native.js') return fulfill(readFixture('native.js'));
            if (url.pathname === '/fixture/native.css') return fulfill(readFixture('native.css'), 'text/css');
            // The game's mission type list, cut down to what the windows read.
            if (url.pathname === '/einsaetze.json') {
                requests.push({ path: url.pathname, at: Date.now() });
                const type = (id: string, name: string, credits: number, chances = {}, additional = {}) => ({ id, name, average_credits: credits, chances, additional });
                return fulfill(JSON.stringify([
                    type('205', 'Feuer auf Bauernhof - Mittel', 5100, { platform_trucks: 75, nef: 33, patient_transport: 30 },
                        { possible_patient_min: 2, possible_patient: 4, expansion_missions_ids: [206] }),
                    type('205/a', 'Feuer auf Bauernhof - Mittel', 5500, { platform_trucks: 75, mobile_command_vehicles: 75, nef: 33, patient_transport: 30 },
                        { possible_patient_min: 2, possible_patient: 4, expansion_missions_ids: [206], followup_missions_ids: [207] }),
                    type('206', 'Feuer auf Bauernhof - Groß', 9000),
                    type('207', 'Nachlöscharbeiten', 400),
                ]), 'application/json');
            }
            if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
            // Mission state pictures, named like the game's: a synthetic dot in the state's colour.
            const state = /^\/images\/[A-Za-z]+_(rot|gelb|gruen)\.png$/.exec(url.pathname)?.[1];
            if (state) {
                const fill = { rot: '#c9302c', gelb: '#d9a00b', gruen: '#3c8d3c' }[state as 'rot' | 'gelb' | 'gruen'];
                return fulfill(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="9" fill="${fill}"/></svg>`, 'image/svg+xml');
            }
        }
        unexpected.push(route.request().url());
        return route.abort();
    });
    return { saved, requests, errors, unexpected, releaseFirstUpdate,
        upgradeInstaller: (nextVersion: string) => { packageVersion = nextVersion; } };
}
