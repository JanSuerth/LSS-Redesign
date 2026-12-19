import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { acceptsTabs, dock, positions, prepareTabs, removeNode, reorder } from '../src/v2/modules/mission-window/editor-model.ts';
import type { Group, Item, Layout } from '../src/v2/modules/mission-window/types.ts';
import { normalizePresets } from '../src/v2/modules/mission-window/presets.ts';
import { trackTemplate } from '../src/v2/modules/mission-window/tree.ts';
import { fulfillFixture } from './read-fixture.ts';

test('moving a tab preserves its name and icon and disallows a third tab level', () => {
    const a: Item = { kind: 'panel', panel: 'info' };
    const b: Item = { kind: 'panel', panel: 'help' };
    const c: Item = { kind: 'panel', panel: 'log' };
    const root: Group = { kind: 'tabs', children: [a, b], names: ['A', 'B'], icons: ['1', '2'] };
    const layout: Layout = { name: 'Test', id: 'test', root, navigation: 'header' };
    reorder(root, 1, 0);
    expect(root).toMatchObject({ children: [b, a], names: ['B', 'A'], icons: ['2', '1'] });
    dock(layout, c, a, 'bottom');
    dock(layout, { ...a }, c, 'tabs');
    dock(layout, { ...a }, c, 'left');
    const target = positions(layout.root).find(p => p.node === c)!;
    expect(acceptsTabs(target)).toBe(false);
    const original = structuredClone(layout);
    dock(layout, { ...a }, c, 'tabs');
    expect(layout).toEqual(original);
    removeNode(layout, b);
    expect(layout.root.kind).toBe('column');
});

test('tab identity, presentation and track limits follow the slot through reorder, insertion and removal', () => {
    const a: Item = { kind: 'panel', panel: 'info' };
    const b: Item = { kind: 'panel', panel: 'help' };
    const c: Item = { kind: 'panel', panel: 'missing' };
    const group: Group = { kind: 'tabs', children: [a, b], initial: 1, tabMode: 'individual',
        modes: ['icons', 'labels'], sizes: ['auto', '1fr'], limits: ['240px', 'auto'], measured: [220, 0] };
    const layout: Layout = { name: 'Layout', id: 'own-test', root: group, navigation: 'footer' };
    prepareTabs(group, true);
    reorder(group, 1, 0);
    expect(group).toMatchObject({ initial: 0, modes: ['labels', 'icons'], sizes: ['1fr', 'auto'],
        limits: ['auto', '240px'], measured: [0, 220], tabIds: ['1', '0'] });
    dock(layout, c, b, 'tabs');
    expect(group.modes).toEqual(['labels', 'responsive', 'icons']);
    expect(group.tabIds?.[2]).toBe('0');
    removeNode(layout, b);
    expect(group).toMatchObject({ initial: 0, children: [c, a], limits: ['auto', '240px'], measured: [0, 220] });
    const restore = (root: unknown) => normalizePresets({ version: 1, personal: [{ ...layout, root }] }).personal;
    expect(restore(group)).toEqual([layout]);
    for (const invalid of [{ limits: ['-1px'] }, { tabIds: ['a', 'a'] }, { measured: [-1, 200] },
        { initial: 2 }, { tabMode: 'bad' }, { modes: ['unknown'] }]) {
        expect(restore({ ...group, ...invalid })).toEqual([]);
    }
});

test('docking along a capped row preserves each sibling’s size, limit and ordering', () => {
    const a: Item = { kind: 'panel', panel: 'info' };
    const b: Item = { kind: 'panel', panel: 'help' };
    const c: Item = { kind: 'panel', panel: 'missing' };
    const row: Group = { kind: 'row', children: [a, b], sizes: ['200px', '2fr'], limits: ['auto', '320px'] };
    const layout: Layout = { name: 'Test', id: 'test', root: row, navigation: 'header' };
    dock(layout, c, b, 'left');
    expect(row).toMatchObject({ children: [a, c, b], sizes: ['200px', '1fr', '2fr'], limits: ['auto', 'auto', '320px'] });
    dock(layout, a, b, 'right');
    expect(row).toMatchObject({ children: [c, b, a], sizes: ['1fr', '2fr', '200px'], limits: ['auto', '320px', 'auto'] });
    dock(layout, a, b, 'left');
    expect(row).toMatchObject({ children: [c, a, b], sizes: ['1fr', '200px', '2fr'], limits: ['auto', 'auto', '320px'] });
});

test('flexible tracks respect measured, fixed, minimum and maximum dimensions', () => {
    const children: Item[] = ['info', 'help', 'missing'].map(panel => ({ kind: 'panel', panel: panel as Item['panel'] }));
    const group: Group = { kind: 'row', children, sizes: ['auto', '75%', '1fr'], measured: [246, 0, 0],
        limits: ['auto', '300px', 'auto'] };
    expect(trackTemplate(group, 1200)).toBe('246px 300px minmax(154px,100fr)');
    expect(trackTemplate(group, 500)).toBe('246px 154px 154px');
    // Free space released by a capped large fraction must still reach a smaller neighbour.
    group.sizes = ['246px', '99fr', '1fr'];
    expect(trackTemplate(group, 1200)).toBe('246px 300px minmax(154px,100fr)');
});

test.describe('mission editor', () => {
    let source: string;
    test.beforeAll(async () => { source = await buildV2(); });
    test.beforeEach(async ({ context, page }) => {
        await context.route('https://game.test/**', route =>
            fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
        await context.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
        await page.goto('https://game.test/missions/1?lang=en&theme=dark');
        await page.locator('#mw-edit').click();
    });

    test('a divider at its limit does not fill the undo history or discard redo', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const divider = dialog.locator('[data-kind=row] > .mwe-divider').first();
        const undo = dialog.locator('.mwe-controls button').first();
        const start = (await divider.boundingBox())!;
        await divider.dblclick();
        await expect(undo).toBeDisabled({ timeout: 1000 });
        await page.mouse.move(start.x + 2, start.y + 100);
        await page.mouse.down();
        await page.mouse.move(2, start.y + 100, { steps: 4 });
        await page.mouse.up();
        const edge = (await divider.boundingBox())!.x;
        expect(edge).toBeLessThan(start.x);
        await divider.press('ArrowLeft');
        await divider.press('ArrowRight');
        expect((await divider.boundingBox())!.x).toBeGreaterThan(edge);
        await undo.click();
        await divider.press('ArrowLeft');
        await expect(dialog.locator('.mwe-controls button').nth(1)).toBeEnabled();
        await undo.click();
        expect((await divider.boundingBox())!.x).toBeCloseTo(start.x, 0);
        await expect(undo).toBeDisabled();
    });

    test('scenario changes preserve the draft and active section, and reopening resets the sample', async ({ page }) => {
        const dialog = page.locator('dialog.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const info = dialog.locator('.mwe-card[data-panel=info]');
        const scenario = dialog.locator('.mwe-scenario');
        await expect(scenario.locator('option')).toHaveCount(7);
        await expect(scenario).toHaveValue('full');
        await info.getByRole('button', { name: /^Properties/u }).click();
        await dialog.getByLabel('Address', { exact: true }).selectOption('hidden');
        await expect(info).not.toContainText('Example Way');
        await scenario.selectOption('small');
        await expect(dialog.locator('.mwe-card[data-panel=missing]')).toContainText('N/A');
        await expect(dialog.locator('.mwe-pages button[aria-pressed=true]')).toHaveText('Properties');
        await scenario.press('Control+z');
        await expect(info).toContainText('Example Way');
        await scenario.press('Control+y');
        await expect(info).not.toContainText('Example Way');
        await scenario.selectOption('mass');
        await expect(dialog.locator('.mwe-card[data-panel=patients]')).toContainText('Patient 16');
        await scenario.selectOption('scheduled');
        await expect(dialog.locator('.mwe-preview-head')).toContainText('15:00');
        await scenario.press('Escape');
        await expect(dialog).toBeVisible();
        await dialog.locator('.mwe-cancel').click();
        await page.locator('#mw-edit').click();
        await dialog.locator('.mwe-advanced').click();
        await expect(scenario).toHaveValue('full');
        await expect(info).toContainText('Example Way');
    });

    test('cancelling placement keeps focus and repeated Escape presses inside the editor', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const origin = dialog.locator('.mwe-library button[data-panel=info]');
        await dialog.evaluate(element => {
            document.addEventListener('keydown', () => element.setAttribute('data-leaked', 'true'));
            element.addEventListener('keydown', event => {
                if (event instanceof KeyboardEvent && event.key === 'Escape' && event.defaultPrevented) {
                    element.dataset.handled = String(Number(element.dataset.handled ?? 0) + 1);
                }
            });
        });
        await origin.click();
        await dialog.locator('.mwe-notice button').click();
        await expect(origin).toBeFocused();
        await origin.click();
        await dialog.locator('.mwe-card[data-panel=missing] [data-zone=left]').focus();
        for (let i = 0; i < 3; i++) {
            await page.keyboard.press('Escape');
            await expect(origin).toBeFocused();
            await expect(dialog.locator('.mwe-targets')).toHaveCount(0);
        }
        await dialog.locator('.mwe-card[data-panel=info] .mwe-bar button').last().click();
        await expect(dialog.locator(':focus')).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveAttribute('data-handled', '4');
        await expect(dialog).not.toHaveAttribute('data-leaked', 'true');
        await expect(dialog).toBeVisible();
    });

    test('two-step docking and a named save preserve the copy without duplicating interactive panels', async ({ page }) => {
        const dialog = page.locator('dialog.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        await expect(dialog.locator('.mwe-library button[data-panel=dispatch]')).toBeDisabled();
        await dialog.locator('.mwe-library button[data-panel=info]').click();
        await dialog.locator('.mwe-card[data-panel=missing] [data-zone=left]').click();
        await expect(dialog.locator('.mwe-targets')).toHaveCount(0);
        await expect(dialog.locator('.mwe-card[data-panel=info]')).toHaveCount(2);
        page.once('dialog', prompt => prompt.accept('Two panels'));
        await dialog.locator('.mwe-save').click();
        await expect(dialog).toHaveCount(0);
        await expect(page.locator('#mw-area .mw-panel[data-panel=info]')).toHaveCount(2);
        await page.locator('#mw-layout').selectOption('native');
        await expect(page.locator('#mw-area .mw-panel[data-panel=info]')).toHaveCount(1);
    });

    test('keyboard movement and resizing persist across presets and clamp to a narrower window', async ({ page }) => {
        const tool = page.locator('.mwe-tool');
        await page.locator('.mwe-advanced').click();
        const before = (await tool.boundingBox())!;
        await tool.locator('.mwe-handle').press('ArrowLeft');
        await tool.locator('.mwe-corner').press('ArrowDown');
        const moved = (await tool.boundingBox())!;
        expect(moved.x).toBeLessThan(before.x);
        expect(moved.height).toBeGreaterThan(before.height);
        await tool.locator('.mwe-cancel').click();
        await page.locator('#mw-layout').selectOption('sim');
        await page.locator('#mw-edit').click();
        await page.locator('.mwe-advanced').click();
        expect(await tool.boundingBox()).toEqual(moved);
        await page.setViewportSize({ width: 560, height: 360 });
        await expect.poll(() => tool.evaluate(el => {
            const rect = el.getBoundingClientRect();
            return rect.right <= innerWidth && rect.bottom <= innerHeight;
        })).toBe(true);
        await expect(tool.locator('.mwe-save')).toBeInViewport();
        await page.setViewportSize({ width: 1280, height: 800 });
        await expect.poll(() => tool.boundingBox()).toEqual(moved);
    });

    test('SimModus initially leaves the dispatch buttons visible on short screens', async ({ page }) => {
        await page.locator('.mwe-cancel').click();
        await page.setViewportSize({ width: 1024, height: 600 });
        await page.goto('https://game.test/missions/1?lang=de&theme=light');
        await page.locator('#mw-layout').selectOption('sim');
        await page.locator('#mw-edit').click();
        await page.locator('.mwe-advanced').click();
        const alarm = (await page.locator('.mwe-preview [data-mwe-node=alert_btn]').boundingBox())!;
        expect((await page.locator('.mwe-tool').boundingBox())!.y).toBeGreaterThanOrEqual(alarm.y + alarm.height);
    });

    test('docking below a fixed panel keeps its chosen height and the limit field fits its hint', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const info = dialog.locator('.mwe-card[data-panel=info]');
        await info.locator('.mwe-bar button').nth(1).evaluate(node => (node as HTMLButtonElement).click());
        await dialog.locator('select[aria-label=Height]').selectOption('px');
        const height = dialog.locator('input[aria-label=Height]');
        await height.fill('120');
        await height.press('Tab');
        await expect(info).toHaveCSS('height', '120px');
        const available = await dialog.locator('input[placeholder="No limit"]').first().evaluate(input => {
            const style = getComputedStyle(input);
            const ctx = document.createElement('canvas').getContext('2d')!;
            ctx.font = style.font;
            return input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
                - ctx.measureText((input as HTMLInputElement).placeholder).width;
        });
        expect.soft(available).toBeGreaterThanOrEqual(16);
        await dialog.locator('.mwe-pages button').first().click();
        await dialog.locator('.mwe-library button[data-panel=info]').click();
        await info.locator('[data-zone=bottom]').evaluate(node => (node as HTMLButtonElement).click());
        await expect(info).toHaveCount(2);
        await expect(info.first()).toHaveCSS('height', '120px', { timeout: 1000 });
        const first = (await info.first().boundingBox())!;
        expect((await info.last().boundingBox())!.y).toBeGreaterThanOrEqual(first.y + first.height);
    });

    test('dragging a panel into a new tab, renaming it and keyboard resizing remain in the draft', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const source = dialog.locator('.mwe-card[data-panel=missing] .mwe-bar button').first();
        const rect = (await source.boundingBox())!;
        await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await page.mouse.down();
        await page.mouse.move(rect.x + 15, rect.y - 20, { steps: 6 });
        const target = dialog.locator('.mwe-card[data-panel=info] [data-zone=tabs]');
        const drop = (await target.boundingBox())!;
        await page.mouse.move(drop.x + drop.width / 2, drop.y + drop.height / 2, { steps: 8 });
        await page.mouse.up();
        const newTab = dialog.getByRole('tab', { name: 'Missing requirements' });
        await expect(newTab).toHaveAttribute('aria-selected', 'true');
        await dialog.locator('.mwe-pages button').last().click();
        const input = dialog.getByLabel('Tab name 2', { exact: true }).first();
        await input.fill('My tab');
        await input.press('Tab');
        await expect(dialog.getByRole('tab', { name: 'My tab' })).toBeVisible();
        const divider = dialog.locator('[data-kind=row] > .mwe-divider').first();
        const original = (await divider.boundingBox())!;
        await divider.press('ArrowLeft');
        expect((await divider.boundingBox())!.x).toBeLessThan(original.x);
        await dialog.locator('.mwe-cancel').click();
        await expect(page.getByRole('tab', { name: 'My tab' })).toHaveCount(0);
    });

    test('assigned groups can move independently while sharing column settings', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const cards = dialog.locator('.mwe-card[data-panel=assigned]');
        await cards.getByRole('button', { name: /^Properties/u }).click();
        await dialog.getByRole('button', { name: 'Place groups separately' }).click();
        await expect(cards).toHaveCount(3);
        await dialog.locator('.mwe-section select[aria-label=Player]').selectOption('hidden');
        await cards.nth(1).getByRole('button', { name: /^Properties/u }).click();
        await expect(dialog.locator('.mwe-section select[aria-label=Player]')).toHaveValue('hidden');
        await dialog.getByRole('button', { name: 'Combine assigned units' }).click();
        await expect(cards).toHaveCount(1);
        await expect(dialog.locator('.mwe-section select[aria-label=Player]')).toHaveValue('hidden');
    });

    test('a personal SimModus keeps its styling, saved column widths and narrow rail through re-editing', async ({ page }) => {
        await page.locator('.mwe-cancel').click();
        await page.locator('#mw-layout').selectOption('sim');
        const live = page.locator('#iframe-inside-container > .mw-stage');
        const dialog = page.locator('dialog.lssr-mw-editor');
        await page.locator('#mw-edit').click();
        await dialog.locator('.mwe-advanced').click();
        await dialog.locator('.mw-sim-left .mw-panel[data-panel=info] .mwe-bar button').nth(1).click();
        await dialog.locator('select[aria-label=Width]').selectOption('px');
        const width = dialog.locator('input[aria-label=Width]');
        await width.fill('348');
        await width.press('Tab');
        await expect(dialog.locator('.mw-sim-left')).toHaveCSS('width', '348px');
        page.once('dialog', prompt => prompt.accept('My Sim'));
        await dialog.locator('.mwe-save').click();
        await expect(live).toHaveAttribute('data-sim-mode', '');
        await expect(live.locator('.mw-sim-left')).toHaveCSS('width', '348px');
        await expect(live.locator('.mw-sim-state')).toBeVisible();
        await page.reload();
        await expect(live.locator('.mw-sim-left')).toHaveCSS('width', '348px');
        await page.locator('#mw-edit').click();
        await expect(dialog.locator('.mw-sim-left')).toHaveCSS('width', '348px');
        await dialog.locator('.mwe-cancel').click();
        await page.setViewportSize({ width: 900, height: 720 });
        await expect(live.locator('.mw-sim-rail')).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(live.locator('.mw-sim-left')).toHaveCSS('width', '348px');
        await page.locator('#mw-layout').selectOption('sim');
        await expect(live.locator('.mw-sim-left')).toHaveCSS('width', '400px');
    });

    test('a shortcut panel can be docked outside Actions without copying actions or invoking them', async ({ page }) => {
        await page.locator('.mwe-cancel').click();
        await page.locator('#mw-layout').selectOption('sim');
        await page.locator('#mw-edit').click();
        const dialog = page.locator('dialog.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        await dialog.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
        const actions = dialog.locator('.mw-panel[data-panel=actions]');
        await actions.locator('.mwe-bar button').nth(1).evaluate((b: HTMLButtonElement) => b.click());
        const position = dialog.locator('select:has(option[value=panel])');
        await position.selectOption('panel');
        const panel = dialog.locator('.mw-panel[data-panel=shortcuts]');
        await expect(panel).toBeVisible();
        await expect(panel.locator('.mw-quick button')).toHaveCount(4);
        await expect(dialog.locator('.mission_header_info .mw-quick')).toHaveCount(0);
        await panel.locator('.mwe-bar button').first().evaluate((b: HTMLButtonElement) => b.click());
        await dialog.locator('.mwe-edges button[data-zone=bottom]').click();
        await expect(dialog.locator('.mw-tree > .mw-split > .mw-panel[data-panel=shortcuts]')).toBeVisible();
        page.once('dialog', prompt => prompt.accept('Docked'));
        await dialog.locator('.mwe-save').click();
        const buttons = page.locator('#mw-area .mw-panel[data-panel=shortcuts] .mw-quick button');
        await expect(buttons).toHaveCount(4);
        await expect(page.locator('#mw-area .mw-sim-left #missionH1')).toBeVisible();
        await expect(page.locator('#mw-area .mw-panel[data-panel=actions] .mw-quick')).toHaveCount(0);
        await page.locator('#mw-edit').click();
        await dialog.locator('.mwe-advanced').click();
        await panel.locator('.mwe-bar button').nth(1).evaluate((b: HTMLButtonElement) => b.click());
        await position.selectOption('footer');
        await expect(panel).toHaveCount(0);
        await expect(dialog.locator('.mwe-preview > .mw-navigation .mw-quick button')).toHaveCount(4);
        await dialog.locator('.mwe-cancel').click();
        await expect(buttons).toHaveCount(4);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });

    test('the SimModus tab bar preserves selected identities after editing and adapts to width', async ({ page }) => {
        await page.locator('.mwe-cancel').click();
        await page.locator('#mw-layout').selectOption('sim');
        const bar = page.locator('#mw-area .mw-tabs[data-mw-path="1"] > .mw-tabbar');
        const vehicles = bar.getByRole('tab', { name: 'Vehicles' });
        await expect(vehicles).toHaveAttribute('aria-selected', 'true');
        await expect(vehicles.locator('.mw-tab-label')).toBeVisible();
        await page.setViewportSize({ width: 1100, height: 900 });
        await expect(vehicles.locator('.mw-tab-label')).toBeHidden();
        await expect(vehicles.locator('.mw-icon')).toBeVisible();
        await page.locator('#mw-edit').click();
        await page.locator('.lssr-mw-editor .mwe-advanced').click();
        page.once('dialog', prompt => prompt.accept('Custom'));
        await page.locator('.mwe-save').click();
        await bar.getByRole('tab', { name: 'People' }).click();
        await page.locator('#mw-edit').click();
        await page.locator('.lssr-mw-editor .mwe-advanced').click();
        await page.locator('.mwe-pages button').last().click();
        const options = page.locator('.mwe-section [data-group="1"]');
        const name = options.getByLabel('Tab name 3', { exact: true });
        await name.fill('Care');
        await name.press('Tab');
        await options.getByLabel('Tab style 3', { exact: true }).selectOption('labels');
        await options.getByRole('button', { name: 'Move up' }).nth(2).click();
        await page.locator('.mwe-save').click();
        await expect(bar.getByRole('tab', { name: 'Care' })).toHaveAttribute('aria-selected', 'true');
        await expect(bar.getByRole('tab', { name: 'Care' }).locator('.mw-tab-label')).toBeVisible();
        await expect(bar.getByRole('tab', { name: 'Care' }).locator('.mw-icon')).toHaveCount(0);
    });

    test('docking recalculates the entire automatic track and undo restores its measurement', async ({ page }) => {
        const dialog = page.locator('.lssr-mw-editor');
        await dialog.locator('.mwe-advanced').click();
        const info = dialog.locator('.mw-panel[data-panel=info]');
        const initial = (await info.boundingBox())!.height;
        await dialog.locator('.mwe-library button[data-panel=info]').click();
        await info.locator('[data-zone=top]').click();
        const stack = info.first().locator('..');
        expect((await stack.boundingBox())!.height).toBeGreaterThan(initial * 1.8);
        await dialog.locator('.mwe-scenario').press('Control+z');
        await expect(info).toHaveCount(1);
        await expect(info).toHaveCSS('height', initial + 'px');
        await dialog.locator('.mwe-scenario').press('Control+y');
        await expect(info).toHaveCount(2);
        expect((await stack.boundingBox())!.height).toBeGreaterThan(initial * 1.8);
    });

    test('editor measurements survive scenario and window changes without following mission data', async ({ page }) => {
        const panel = page.locator('dialog .mw-panel[data-panel=info]');
        await page.locator('.lssr-mw-editor .mwe-advanced').click();
        await panel.getByRole('button', { name: /^Properties/u }).click();
        const section = page.locator('.mwe-section');
        const limit = section.getByLabel('Maximum width (px)');
        await limit.fill('260');
        await limit.press('Tab');
        await expect(panel).toHaveCSS('width', '260px');
        const measured = await section.locator('input[aria-label=Height]').inputValue();
        expect(Number(measured)).toBeGreaterThan(84);
        await page.locator('.mwe-scenario').selectOption('small');
        await expect(panel).toHaveCSS('height', measured + 'px');
        page.once('dialog', prompt => prompt.accept('Fixed'));
        await page.locator('.mwe-save').click();
        const live = page.locator('#mw-area .mw-panel[data-panel=info]');
        await expect(live).toHaveCSS('width', '260px');
        await expect(live).toHaveCSS('height', measured + 'px');
        await page.setViewportSize({ width: 1024, height: 768 });
        await page.locator('#amount_of_people').evaluate(node => { node.textContent = ''; });
        await expect(live).toHaveCSS('width', '260px');
        await expect(live).toHaveCSS('height', measured + 'px');
    });

    for (const theme of ['dark', 'light']) {
        test(`SimModus preview uses the live chrome and dispatch styles in ${theme} theme`, async ({ page }) => {
            await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true'));
            await page.goto(`https://game.test/missions/1?kind=own&lang=en&vehicleTable&firstResponder=own&theme=${theme}`);
            await page.selectOption('#mw-layout', 'sim');
            const live = page.locator('#iframe-inside-container > .mw-stage');
            const editor = page.locator('dialog.lssr-mw-editor');
            const preview = editor.locator('.mw-stage');
            const sourceAlarm = live.locator('#alert_btn');
            await expect(sourceAlarm).toHaveCSS('animation-name', 'mw-alarm-orbit');
            const background = (selector: string) => live.locator(selector).evaluate(node => getComputedStyle(node).backgroundColor);
            const glow = await sourceAlarm.evaluate(node => getComputedStyle(node).boxShadow);
            const colors = await Promise.all(['#alert_btn', '.alert_next_alliance:visible', '.lssr-first-responder button:first-child']
                .map(background));
            expect(new Set(colors).size).toBe(3);
            await page.locator('#mw-edit').click();
            await editor.locator('.mwe-advanced').click();

            await expect(preview).toHaveAttribute('data-sim-mode', '');
            await expect(preview.locator('.mission_header_info > .mw-navigation [data-mw-nav=next]')).toBeVisible();
            await expect(preview.locator('.mw-sim-left .mw-panel[data-panel=missing] .mw-comparison')).toBeVisible();
            const strip = preview.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar');
            await expect(strip).toBeVisible();
            await expect(strip).toHaveCSS('background-color', await background('.mw-sim-frame > .mw-tabs > .mw-tabbar'));
            await expect(strip.getByRole('tab', { name: /^Vehicles/u })).toHaveAttribute('aria-selected', 'true');
            await expect(preview.locator('.mw-live[data-panel=vehicles][data-sim-mode] .mw-columns td[data-mw-column=status]')).toHaveCount(5);
            await expect(preview.locator('.mw-live[data-panel=aao][data-sim-mode] > .mw-filters')).toBeVisible();
            await expect(editor.locator('#alert_btn, #mission-form, #container_navbar_alarm')).toHaveCount(0);

            const bar = preview.locator('.mw-live[data-panel=dispatch][data-sim-mode] > [data-mwe-node=container_navbar_alarm]');
            const alarm = bar.locator('[data-mwe-node=alert_btn]');
            await expect(alarm).toHaveCSS('background-color', colors[0]);
            await expect(alarm).toHaveCSS('box-shadow', glow);
            await expect(alarm).toHaveCSS('animation-name', 'mw-alarm-orbit');
            await expect(bar.locator('.alert_next_alliance')).toHaveCSS('background-color', colors[1]);
            await expect(bar.locator('.lssr-first-responder button').first()).toHaveCSS('background-color', colors[2]);
            expect(await alarm.evaluate(node => node.closest<HTMLElement>('[inert]')?.inert)).toBe(true);
            await alarm.click({ force: true });
            expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
            expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);

            const divider = preview.locator('.mw-sim-frame > .mwe-divider');
            const left = preview.locator('.mw-sim-left');
            const width = (await left.boundingBox())!.width;
            await divider.press('ArrowLeft');
            expect((await left.boundingBox())!.width).toBeLessThan(width);
            await editor.locator('.mwe-scenario').press('Control+z');
            expect((await left.boundingBox())!.width).toBe(width);

            await page.setViewportSize({ width: 800, height: 720 });
            await expect(preview.locator('.mw-sim-left')).toBeHidden();
            const rail = preview.locator('.mw-sim-rail');
            await rail.getByRole('button', { name: 'Mission information' }).click();
            await expect(preview.locator('.mw-sim-left .mw-panel[data-panel=info]')).toBeVisible();
            await rail.getByRole('button', { name: 'Mission information' }).press('Escape');
            await expect(preview.locator('.mw-sim-left')).toBeHidden();
        });
    }

    test('Native, Compact and Overview share the live tabs, panel headings and navigation placement', async ({ page }) => {
        await page.locator('.mwe-cancel').click();
        const live = page.locator('#iframe-inside-container > .mw-stage');
        const preview = page.locator('dialog .mw-stage');
        const selection = page.locator('#mw-layout');
        for (const preset of ['native', 'compact', 'overview']) {
            await selection.selectOption(preset);
            const info = '.mw-panel[data-panel=info]';
            const livePanel = live.locator(info);
            const nav = preset === 'overview' ? '.mission_header_info > .mw-navigation' : '#mw-area > .mw-navigation';
            const panelHeight = await livePanel.evaluate(node => getComputedStyle(node).height);
            const titleHeight = await livePanel.locator('.mw-panel-title').evaluate(node => getComputedStyle(node).height);
            const tabColor = await live.locator('.mw-tabbar:visible').first().evaluate(node => getComputedStyle(node).backgroundColor);
            await page.locator('#mw-edit').click();
            await page.locator('.mwe-advanced').click();
            await expect(preview).not.toHaveAttribute('data-sim-mode');
            await expect(preview.locator(info)).toHaveCSS('height', panelHeight);
            await expect(preview.locator(info + ' > .mw-panel-title')).toHaveCSS('height', titleHeight);
            await expect(preview.locator('.mw-tabbar:visible').first()).toHaveCSS('background-color', tabColor);
            await expect(preview.locator(nav.replace('#mw-area', '[data-mwe-node=mw-area]'))).toBeVisible();
            await page.locator('.mwe-cancel').click();
        }
    });

    test('preview and floating tools have accessible names and keyboard reachable content', async ({ page }) => {
        await page.locator('.mwe-advanced').click();
        const scan = await new AxeBuilder({ page }).include('dialog.lssr-mw-editor')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(scan.violations).toEqual([]);
    });
});
