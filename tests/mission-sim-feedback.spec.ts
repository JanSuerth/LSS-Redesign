import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const mission = 'https://game.test/missions/1?kind=own&lang=en&vehicleTable&aaoGrid';
let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

for (const [width, theme] of [[1280, 'light'], [760, 'dark']] as const) {
    test(`SimModus keeps native messages below the header and restores replaced slots at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 710 });
        await page.goto(mission + '&theme=' + theme);
        const host = page.locator('#iframe-inside-container');
        await host.evaluate(root => {
            root.insertAdjacentHTML('beforeend', '<div id="infoBox"><div class="alert alert-success">'
                + '<button type="button" class="close" data-dismiss="alert">Dismiss</button>Received</div></div>');
            root.querySelector('#infoBox button')!.addEventListener('click', event => {
                root.setAttribute('data-dismissals', String(Number(root.getAttribute('data-dismissals')) + 1));
                (event.target as Element).closest('.alert')!.remove();
            });
        });
        const original = await page.locator('#infoBox button').elementHandle();
        await page.selectOption('#mw-layout', 'sim');
        const strip = page.locator('.mw-stage > .mw-feedback');
        await expect(strip).toHaveAttribute('aria-live', 'polite');
        const confirmation = strip.locator('#infoBox .alert');
        await expect(confirmation).toBeInViewport({ ratio: 1 });
        await expect(confirmation).not.toHaveAttribute('aria-live');
        expect(await confirmation.locator('button').evaluate((node, old) => node === old, original)).toBe(true);
        const top = (await page.locator('.mw-stage > .mission_header_info').boundingBox())!;
        const box = (await strip.boundingBox())!;
        expect(Math.abs(top.y + top.height - box.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(top.width - box.width)).toBeLessThanOrEqual(1);
        await confirmation.locator('button').press('Enter');
        await expect(host).toHaveAttribute('data-dismissals', '1');
        await host.evaluate(root => {
            root.insertAdjacentHTML('afterbegin', '<div id="flash_insert_point"><div class="alert alert-warning">Check selection</div></div>');
            root.querySelector('#infoBox')!.outerHTML = '<div id="infoBox"><div class="alert alert-success"><a href="#details">Details</a></div></div>';
        });
        const warning = strip.locator('.alert-warning');
        await expect(warning).toHaveAttribute('aria-live', 'assertive');
        await expect(strip.getByRole('link', { name: 'Details' })).toBeVisible();
        await expect(strip.locator('.alert-success button')).toHaveCount(0);
        const scan = await new AxeBuilder({ page }).include('.mw-feedback').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        expect(scan.violations.map(v => v.id)).toEqual([]);
        await warning.getByRole('button', { name: 'Close message' }).press('Enter');
        await expect(warning).toBeHidden();
        await expect(page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar [aria-selected=true]')).toBeFocused();
        await warning.evaluate(el => { el.textContent = 'New warning'; });
        await expect(warning).toBeVisible();
        await page.selectOption('#mw-layout', 'native');
        await expect(strip).toHaveCount(0);
        await expect(host.locator(':scope > #infoBox a')).toHaveText('Details');
        await expect(host.locator(':scope > #flash_insert_point .alert')).not.toHaveAttribute('aria-live');
        await expect(host.locator('.mw-note-close')).toHaveCount(0);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('SimModus pauses the confirmation countdown and never auto-hides an error or action', async ({ page }) => {
    await page.clock.install();
    await page.goto(mission);
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#iframe-inside-container').evaluate(root => {
        root.insertAdjacentHTML('afterbegin', '<div id="infoBox"><div class="alert alert-success">Saved</div>'
            + '<div class="alert alert-danger" role="alert">Unavailable</div>'
            + '<div class="alert alert-success"><a href="#more">Review</a></div></div>');
    });
    const saved = page.locator('.mw-feedback .alert').first();
    await expect(saved).toHaveAttribute('data-mw-running', 'active');
    await page.clock.fastForward(2500);
    await saved.locator('button').focus();
    await expect(saved).toHaveAttribute('data-mw-running', 'paused');
    await page.clock.fastForward(6500);
    await expect(saved).toBeVisible();
    await page.locator('#mw-edit').focus();
    await page.clock.fastForward(1800);
    await expect(saved).toBeVisible();
    await page.clock.fastForward(800);
    await expect(saved).toBeHidden();
    await expect(page.getByRole('alert').filter({ hasText: 'Unavailable' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Review', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Show confirmation' }).press('Enter');
    await expect(saved).toBeVisible();
    await expect(saved.locator('button')).toBeFocused();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
