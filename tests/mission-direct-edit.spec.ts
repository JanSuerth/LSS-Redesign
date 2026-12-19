import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const mission = 'https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&distance&gameFrame&vehicleNeeds';
let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

for (const width of [1280, 828]) {
    test('first mission: find AAO, change its presentation and return to the same selection at ' + width, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 828 ? 600 : 800 });
        await page.goto(mission + (width === 828 ? '&theme=dark' : ''));
        const original = page.locator('#mission_aao_no_category .aao_btn').first();
        const unit = page.locator('#mission-form input.vehicle_checkbox').first();
        const node = await original.elementHandle();
        await expect(original).toBeInViewport();
        await expect(unit).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.mw-live[data-panel=vehicles] .mw-filters label').first()).toBeInViewport({ ratio: 1 });
        await expect(page.locator('#mw-edit span')).toBeVisible();
        await unit.check();
        await page.locator('#mw-edit').click();
        const dialog = page.locator('dialog.lssr-mw-editor');
        await expect(dialog.locator('.mwe-pages, .mwe-scenario, .mwe-entry')).toHaveCount(0);
        const done = dialog.getByRole('button', { name: 'Fertig', exact: true });
        await expect(done).toBeInViewport({ ratio: 1 });
        const before = (await dialog.locator('.mwe-tool').boundingBox())!;
        await dialog.locator('.mwe-card[data-panel=aao]').click();
        if (width === 828) expect((await dialog.locator('.mwe-tool').boundingBox())!.y).toBe(before.y);
        await expect(dialog.locator('.mwe-preview-tag')).toContainText('Alarmierung aus');
        await expect(dialog.locator('[data-mwe-node=alert_btn]')).toHaveCSS('animation-name', 'none');
        await expect(dialog.locator('.lssr-first-responder')).toHaveCount(0);
        await dialog.getByRole('button', { name: 'Zurück', exact: true }).click();
        await expect(dialog.locator('.mwe-guide')).toBeVisible();
        await dialog.locator('.mwe-card[data-panel=aao]').click();
        const appearance = dialog.getByRole('combobox', { name: 'Darstellung' });
        await appearance.selectOption({ label: 'Mehrere Zeilen' });
        await expect(dialog.locator('[data-panel=aao].mwe-data')).toHaveAttribute('data-mw-expanded');
        await expect(dialog.locator('.aao_btn').first()).toBeInViewport({ ratio: 1 });
        await expect(dialog.locator('.aao_btn').last()).toBeInViewport({ ratio: 1 });
        await expect(done).toBeInViewport({ ratio: 1 });
        await done.click();
        await expect(dialog).toHaveCount(0);
        await expect(page.locator('#mw-layout')).toHaveValue(/^own-/);
        await expect(page.locator('.mw-live[data-panel=aao]')).toHaveAttribute('data-mw-expanded');
        expect(await node!.evaluate(button => button === document.querySelector('#mission_aao_no_category .aao_btn'))).toBe(true);
        await expect(unit).toBeChecked();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        await page.reload();
        await expect(page.locator('.mw-live[data-panel=aao]')).toHaveAttribute('data-mw-expanded');
        await page.selectOption('#mw-layout', 'native');
        await expect(page.locator('.mw-live[data-panel=aao]')).toHaveAttribute('data-view', 'native');
    });
}

test('expert: continue the same draft in advanced editing and cancel without changing the layout', async ({ page }) => {
    await page.goto(mission + '&theme=dark');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mw-edit').click();
    const dialog = page.locator('dialog.lssr-mw-editor');
    await dialog.locator('.mwe-card[data-panel=aao]').click();
    await dialog.getByRole('combobox', { name: 'Darstellung' }).selectOption('wrapped');
    await dialog.getByRole('button', { name: 'Erweiterte Bearbeitung' }).click();
    await expect(dialog.locator('.mwe-scenario')).toBeVisible();
    await expect(dialog.locator('.mwe-section')).toContainText('AAO');
    await dialog.getByRole('button', { name: 'Einfach bearbeiten' }).click();
    await expect(dialog.getByRole('combobox', { name: 'Darstellung' })).toHaveValue('wrapped');
    await dialog.locator('.mwe-cancel').click();
    await expect(page.locator('#mw-layout')).toHaveValue('sim');
    await expect(page.locator('.mw-live[data-panel=aao]')).not.toHaveAttribute('data-mw-expanded');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('direct edit supports keyboard resize, undo, redo and finishing without an empty copy', async ({ page }) => {
    await page.goto(mission);
    await page.locator('#mw-edit').click();
    const dialog = page.locator('dialog.lssr-mw-editor');
    const divider = dialog.locator('[data-kind=row] > .mwe-divider').first();
    const before = (await divider.boundingBox())!.x;
    await divider.press('ArrowRight');
    expect((await divider.boundingBox())!.x).toBeGreaterThan(before);
    await page.keyboard.press('Control+z');
    expect((await divider.boundingBox())!.x).toBeCloseTo(before, 0);
    await page.keyboard.press('Control+y');
    expect((await divider.boundingBox())!.x).toBeGreaterThan(before);
    await page.keyboard.press('Control+z');
    await dialog.locator('.mwe-save').click();
    await expect(page.locator('#mw-layout')).toHaveValue('native');
});

test('direct edit exposes accessible controls', async ({ page }) => {
    await page.goto(mission);
    await page.locator('#mw-edit').click();
    await page.locator('.mwe-card[data-panel=aao]').click();
    const scan = await new AxeBuilder({ page }).include('dialog.lssr-mw-editor')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations.map(v => [v.id, v.nodes.map(node => node.target)])).toEqual([]);
});

test('drag in the simple preview, keep the draft on Escape and save it once', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 600 });
    await page.goto(mission);
    await page.locator('#mw-edit').click();
    const dialog = page.locator('dialog.lssr-mw-editor');
    const card = dialog.locator('.mwe-card[data-panel=missing]');
    await card.hover();
    const grip = (await card.locator('[draggable=true]').boundingBox())!;
    await page.mouse.move(grip.x + 10, grip.y + 10);
    await page.mouse.down();
    await page.mouse.move(grip.x + 8, grip.y - 20, { steps: 6 });
    const target = dialog.locator('.mwe-card[data-panel=info] [data-zone=tabs]');
    const box = (await target.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(dialog.getByRole('tab', { name: 'Nachforderungen' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(dialog.locator('.mwe-preview-tag')).toContainText('Kopie');
    await expect(dialog.locator('.mwe-save')).toBeInViewport({ ratio: 1 });
    await dialog.locator('.mwe-save').click();
    await expect(page.getByRole('tab', { name: 'Nachforderungen' })).toBeVisible();
    await page.locator('#mw-edit').click();
    await dialog.locator('.mwe-card[data-panel=aao]').click();
    await dialog.getByRole('combobox', { name: 'Darstellung' }).selectOption('wrapped');
    await dialog.locator('.mwe-save').click();
    await expect(page.locator('#mw-layout option:not([value=original])')).toHaveCount(5);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

for (const [width, height] of [[828, 600], [1366, 768], [1847, 616]]) {
    test('Native AAO grows even when the next row is at its minimum at ' + width, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(mission + '&patients=16');
        await page.locator('#mw-edit').click();
        const card = page.locator('dialog .mwe-card[data-panel=aao]');
        const divider = card.locator('..').locator(':scope > .mwe-divider').first();
        const initial = (await card.boundingBox())!.height;
        const box = (await divider.boundingBox())!;
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + 60, { steps: 10 });
        await page.mouse.up();
        expect((await card.boundingBox())!.height).toBe(initial + 60);
        await page.locator('.mwe-save').click();
        await page.reload();
        const live = page.locator('.mw-panel[data-panel=aao]');
        await expect(live).toHaveCSS('height', (initial + 60) + 'px');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('Native opens on AAO and keeps the vehicle list in place while switching lower tabs', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(mission + '&patients=16');
    const rules = page.locator('.mw-panel[data-panel=aao]');
    const vehicles = page.locator('.mw-panel[data-panel=vehicles]');
    await expect(rules).toBeInViewport({ ratio: 1 });
    const first = (await rules.boundingBox())!;
    expect(first.y).toBeLessThan((await page.locator('.mw-panel[data-panel=missing]').boundingBox())!.y);
    const list = await vehicles.boundingBox();
    for (const name of ['Personen', 'Aktionen', 'Protokoll']) {
        const tab = page.getByRole('tab', { name: new RegExp('^' + name) });
        await tab.click();
        await expect(tab).toHaveAttribute('aria-selected', 'true');
        expect(await vehicles.boundingBox()).toEqual(list);
        expect(await rules.boundingBox()).toEqual(first);
    }
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});
