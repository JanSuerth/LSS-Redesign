import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/': 'overview.html' }));
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.goto('https://game.test/?lang=en');
    await page.getByRole('button', { name: 'LSSR' }).click();
    await page.getByRole('tab', { name: 'Mission window' }).click();
});

test('mission tiles, list order and the active choice survive reopening the settings', async ({ page }) => {
    const settings = page.locator('.mw-settings');
    const cards = settings.locator('.mw-card');
    const compact = settings.locator('[data-layout="compact"]');
    await expect(settings.locator('.mw-preview')).toHaveCount(4);
    await expect(settings.locator('[data-active]')).toHaveAttribute('data-layout', 'native');
    await compact.getByRole('button', { name: 'Activate' }).click();
    await settings.getByRole('button', { name: 'List', exact: true }).click();
    await expect(settings.locator('.mw-preview')).toHaveCount(0);
    await compact.locator('[aria-expanded]').click();
    await expect(compact.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    await compact.getByRole('button', { name: 'Move up' }).click();
    await expect(cards.nth(1)).toHaveAttribute('data-layout', 'compact');
    await page.reload();
    await page.getByRole('button', { name: 'LSSR' }).click();
    await page.getByRole('tab', { name: 'Mission window' }).click();
    await expect(cards.nth(1)).toHaveAttribute('data-active', '');
    await expect(settings.locator('.mw-preview')).toHaveCount(0);
    await settings.getByRole('button', { name: 'Tiles' }).click();
    await expect(settings.locator('.mw-preview')).toHaveCount(4);
    await expect(cards.nth(1)).toHaveAttribute('data-layout', 'compact');
    await expect(settings.locator('[data-active]')).toHaveAttribute('data-layout', 'compact');
});

test('mission layout code and JSON imports protect bundled layouts, with confirmation before deleting the active copy', async ({ page }) => {
    const settings = page.locator('.mw-settings');
    const button = (name: string) => settings.getByRole('button', { name, exact: true });
    const native = settings.locator('[data-layout="native"]');
    await native.locator('[aria-expanded]').click();
    await button('Export').click();
    const code = await settings.getByLabel('Layout code').inputValue();
    const [download] = await Promise.all([page.waitForEvent('download'), button('Download JSON').click()]);
    const json = JSON.parse(readFileSync(await download.path(), 'utf8'));
    await button('Import').click();
    await settings.getByLabel('Layout code').fill(code);
    await button('Import code').click();
    await expect(button('Overwrite')).toHaveCount(0);
    page.once('dialog', dialog => dialog.accept('Study'));
    await button('Rename').click();
    const copy = settings.getByRole('group', { name: 'Study', exact: true });
    await expect(copy).toBeVisible();
    await expect(native).toHaveAttribute('data-active', '');
    await button('Import').click();
    await settings.getByLabel('Mission layout file').setInputFiles({
        name: 'example.json', mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ ...json, name: 'Study', navigation: 'header', edition: 'other.test' })),
    });
    await button('Overwrite').click();
    const imported = settings.getByText(/another game edition/u);
    await expect(imported).toBeVisible();
    await expect(imported).toContainText('Resource suggestion');
    await expect(imported).toContainText('Reply templates');
    await copy.getByRole('button', { name: 'Activate' }).click();
    await copy.locator('[aria-expanded]').click();
    page.once('dialog', dialog => dialog.dismiss());
    await button('Delete').click();
    await expect(copy).toHaveAttribute('data-active', '');
    page.once('dialog', dialog => dialog.accept());
    await button('Delete').click();
    await expect(copy).toHaveCount(0);
    await expect(native).toHaveAttribute('data-active', '');
});

test('tile editing uses a draft, then saves a named copy that survives a backup and restore', async ({ page }) => {
    const settings = page.locator('.mw-settings');
    const tile = settings.locator('[data-layout="sim"] .mw-preview');
    await tile.scrollIntoViewIfNeeded();
    await expect(tile.locator('.mw-sample').first()).toBeVisible();
    await tile.click();
    await page.locator('.mwe-cancel').click();
    await expect(settings.locator('.mw-card')).toHaveCount(4);
    await expect(settings.locator('[data-active]')).toHaveAttribute('data-layout', 'native');

    await tile.click();
    await page.locator('.mwe-advanced').click();
    let suggestion = '';
    page.once('dialog', async dialog => {
        suggestion = dialog.defaultValue();
        await dialog.accept('Live test');
    });
    await page.locator('.mwe-save').click();
    expect(suggestion).toBe('SimModus (copy)');
    const active = settings.locator('[data-active]');
    await expect(active).toHaveAttribute('aria-label', 'Live test');
    const window = page.locator('#lssr-window');
    const backup = window.getByRole('tab', { name: 'Backup' });
    const layout = window.getByRole('tab', { name: 'Mission window' });
    await backup.click();
    const [download] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Download backup' }).click()]);
    await layout.click();
    await active.locator('[aria-expanded]').click();
    page.once('dialog', dialog => dialog.accept());
    await active.getByRole('button', { name: 'Delete' }).click();
    await expect(active).toHaveAttribute('data-layout', 'native');
    await backup.click();
    await window.getByLabel('Backup file').setInputFiles(await download.path());
    await window.getByRole('button', { name: 'Restore', exact: true }).click();
    await layout.click();
    await expect(active).toHaveAttribute('aria-label', 'Live test');
    await expect(settings.locator('.mw-card')).toHaveCount(5);
});
