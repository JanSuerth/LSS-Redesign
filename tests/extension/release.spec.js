import { generateKeyPairSync } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { expect, test } from '@playwright/test';
import { buildRelease } from '../../scripts/build-v2-release.mjs';
import { installUserScript, launchWithTampermonkey, missingExtension, routeFixtures, setupHint }
    from './userscript-manager.js';

test.skip(missingExtension, setupHint);

test('signed v2 starts through Tampermonkey and survives an offline reload and mission frame', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const { loader, manifest, source } = await buildRelease({
        channel: 'beta', version: '2.0.1', privateKey, publicKey: publicKey.export({ format: 'jwk' }),
    });
    const requests = [];
    const server = createServer((request, response) => {
        requests.push(request.url);
        response.writeHead(200, { 'content-type': 'application/octet-stream' });
        response.end(request.url.endsWith('manifest.json') ? JSON.stringify(manifest) : source);
    });
    const { context, extensionId } = await launchWithTampermonkey();
    try {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const origin = 'http://127.0.0.1:' + server.address().port;
        await routeFixtures(context);
        await context.route(origin + '/**', route => route.continue());
        await installUserScript(context, extensionId, loader
            .replace('// @connect      github.com', '// @connect      127.0.0.1\n// @match        https://game.test/*')
            .replace('https://github.com/JanSuerth/LSS-Redesign/releases/', origin + '/'));
        const page = await context.newPage();
        await page.goto('https://game.test/?lang=de&loader=extension');
        await expect(page.locator('html')).toHaveAttribute('data-lssr-version', '2.0.1');
        await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
        expect(requests).toEqual(['/download/beta/manifest.json', '/download/beta/module.js']);
        server.close();
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-lssr-channel', 'beta');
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
