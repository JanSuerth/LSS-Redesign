import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { expect, test } from '@playwright/test';
import { buildRelease } from '../../scripts/build-v2-release.mts';
import { installUserScript, launchWithTampermonkey, missingExtension, routeFixtures, setupHint }
    from './userscript-manager.ts';

test.skip(missingExtension, setupHint);

// Use the production identity but none of v1's network dependencies. A non-default v2 skin is a
// storage sentinel: a separate Tampermonkey installation cannot read it, even on the same origin.
const identity = readFileSync(new URL('../../installer.user.js.in', import.meta.url), 'utf8')
    .split('\n').filter(line => /^\/\/ @(name(:\S+)?|namespace)\s/u.test(line)).join('\n');
const previous = `// ==UserScript==
${identity}
// @version      1.8.18
// @match        https://game.test/*
// @run-at       document-end
// @grant        GM_setValue
// ==/UserScript==
GM_setValue('lssr2:game.test:skin', 'game');
document.documentElement.dataset.fixtureV1 = 'active';`;

test('signed v2 replaces v1 in Tampermonkey and survives an offline reload and mission frame', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const { loader, manifest, source } = await buildRelease({
        channel: 'stable', version: '2.0.1', privateKey, publicKey: publicKey.export({ format: 'jwk' }),
    });
    const stable = await buildRelease({
        channel: 'stable', version: '2.0.2', privateKey, publicKey: publicKey.export({ format: 'jwk' }),
    });
    const updated = await buildRelease({
        channel: 'nightly', version: '2.0.3', privateKey, publicKey: publicKey.export({ format: 'jwk' }),
        notes: ['A new Nightly feature.'],
    });
    let published = false;
    const requests: string[] = [];
    const server = createServer((request, response) => {
        requests.push(request.url!);
        if (request.url === '/releases?per_page=30') {
            response.end(JSON.stringify(published ? [{ tag_name: 'v2.0.3-nightly', prerelease: true }] : []));
            return;
        }
        const isStable = request.url!.startsWith('/latest/');
        if (!isStable && !published) {
            response.writeHead(404);
            response.end();
            return;
        }
        const build = isStable ? (published ? stable : { manifest, source }) : updated;
        response.writeHead(200, { 'content-type': 'application/octet-stream' });
        response.end(request.url!.endsWith('manifest.json') ? JSON.stringify(build.manifest) : build.source);
    });
    const { context, extensionId } = await launchWithTampermonkey();
    try {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const origin = 'http://127.0.0.1:' + (server.address() as import('node:net').AddressInfo).port;
        await routeFixtures(context);
        await context.route(origin + '/**', route => route.continue());
        await installUserScript(context, extensionId, previous);
        const oldPage = await context.newPage();
        await oldPage.goto('https://game.test/?lang=de&loader=extension');
        await expect(oldPage.locator('html')).toHaveAttribute('data-fixture-v1', 'active');
        await oldPage.close();

        const install = (script: string) => installUserScript(context, extensionId, script
            .replace('// @connect      github.com', '// @connect      127.0.0.1\n// @match        https://game.test/*')
            .replace('https://api.github.com/repos/JanSuerth/LSS-Redesign/', origin + '/')
            .replace('https://github.com/JanSuerth/LSS-Redesign/releases/', origin + '/'));
        await install(loader);
        const page = await context.newPage();
        await page.goto('https://game.test/?lang=de&loader=extension');
        await expect(page.locator('html')).toHaveAttribute('data-lssr-version', '2.0.1');
        await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
        await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
        await expect(page.locator('html')).not.toHaveAttribute('data-fixture-v1', 'active');
        expect(requests).toEqual(['/latest/download/manifest.json', '/latest/download/module.js']);
        const switchTo = async (target: 'stable' | 'nightly') => {
            await page.locator('#lssr-menu-link').click();
            await page.locator('#lssr-wtab-system').click();
            await page.locator('#lssr-channel').selectOption(target);
            await page.getByRole('button', { name: /^(Übernehmen|Apply)$/ }).click();
        };
        await switchTo('nightly');
        await expect(page.getByText(/Bis eine neuere Nightly|until a newer Nightly/)).toBeVisible();
        published = true;
        await install(stable.loader);
        const dashboard = await context.newPage();
        await dashboard.goto('chrome-extension://' + extensionId + '/options.html#nav=dashboard');
        await expect(dashboard.getByText('LSS-Redesign', { exact: true })).toHaveCount(1);
        await expect(dashboard.getByText('2.0.2', { exact: true }).first()).toBeVisible();
        await dashboard.close();
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'nightly');
        await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
        const note = page.locator('#lssr-wpanel-changelog li');
        await expect(note).toBeVisible();
        await expect(note).toHaveText('A new Nightly feature.');
        await page.keyboard.press('Escape');
        await switchTo('stable');
        await expect(page.getByText(/Stable ist bereit|Stable is ready/)).toBeVisible();
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-version', '2.0.2');
        await switchTo('nightly');
        await expect(page.getByText(/Nightly ist bereit|Nightly is ready/)).toBeVisible();
        server.close();
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'nightly');
        await expect(page.locator('html')).toHaveAttribute('data-lssr-version', '2.0.3');
        await page.locator('#lssr-menu-link').click();
        await page.locator('#lssr-wtab-changelog').click();
        await expect(note).toHaveText('A new Nightly feature.');
        // Chromium may reject dynamic compilation under the site's CSP. Never weaken it or hide the game.
        const outcome = page.waitForEvent('console', message =>
            message.text() === 'LSS-Redesign v2: cached release failed to start.');
        await context.route('https://game.test/tasks/index', route => route.fulfill({
            contentType: 'text/html', headers: { 'Content-Security-Policy': "script-src 'self'" },
            body: '<!doctype html><title>Tasks</title><button>Native tasks</button>',
        }));
        await page.goto('https://game.test/tasks/index');
        await outcome;
        await expect(page.locator('html')).not.toHaveAttribute('data-lssr-v2', /.+/);
        await expect(page.getByRole('button', { name: 'Native tasks' })).toBeEnabled();
        await page.goto('https://game.test/frame?lang=de&loader=extension');
        await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-lssr-v2', 'mission');
    } finally {
        if (server.listening) server.close();
        await context.close();
    }
});
