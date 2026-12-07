import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { openView, prepare } from './harness.js';

// SimModus mission window, step 1 of issue #131: the choice, the exclusive mount and the way back.
const origin = 'https://game.test';
const missionUrl = (theme = 'light') =>
    `${origin}/missions/1?kind=own&lang=de&theme=${theme}&unitTables&vehicleTable&aaoGrid&gameFrame&distance`;
const choose = (page, value) => page.evaluate(value => GM_setValue(`${location.origin}:einsatzfensterModus`, value), value);
// The mission window without our notice, to compare with the game's original markup.
const nativeMarkup = page => page.locator('#iframe-inside-container').evaluate(node => {
    const copy = node.cloneNode(true);
    copy.querySelector('.lssw-sim-notice')?.remove();
    return copy.innerHTML;
});

test('SimModus leaves the game window untouched and shows a way back', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:ansichtsmodus`] = 'off';
    await page.goto(missionUrl());
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/u);
    const original = await nativeMarkup(page);

    harness.saved[`${origin}:ansichtsmodus`] = 'layout';
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const body = page.locator('body');
    await expect(body).toHaveClass(/(^|\s)lssw-sim(\s|$)/u);
    await expect(body).not.toHaveClass(/lssw-mission/u);
    const notice = page.locator('.lssw-sim-notice');
    await expect(notice).toContainText('SimModus-Vorschau');
    expect(await nativeMarkup(page)).toBe(original);
    await expect(page.locator('.lssw-briefing, #lssw-distance-panel, #lssw-first-responder-status')).toHaveCount(0);

    await notice.getByRole('button', { name: 'Zurück zum Standard-Einsatzfenster' }).click();
    await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    await expect(body).not.toHaveClass(/lssw-sim/u);
    await expect(notice).toHaveCount(0);
    await expect(page.locator('#missionH1')).toBeFocused();
    expect(harness.saved[`${origin}:einsatzfensterModus`]).toBe('standard');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('switching windows while open restores the native window and keeps its state', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto(missionUrl());
    const body = page.locator('body');
    await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    const counter = page.locator('#vehicle_amount');
    const vehicle = page.locator('#mission-form input.vehicle_checkbox').first();
    await vehicle.check();
    await expect(counter).toHaveText('1');
    const markers = () => page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
        let count = 0;
        while (walker.nextNode()) count += 1;
        return count;
    });
    const comments = await markers();

    for (let round = 0; round < 2; round += 1) {
        await choose(page, 'sim');
        await expect(body).toHaveClass(/(^|\s)lssw-sim(\s|$)/u);
        await expect(body).not.toHaveClass(/lssw-mission/u);
        await expect(page.locator('.lssw-sim-notice')).toHaveCount(1);
        // The standard window moved native nodes; they are back in the game's own columns.
        await expect(page.locator('#col_left #group_max_distance')).toHaveCount(1);
        await expect(page.locator('.lssw-pane-units, .lssw-briefing')).toHaveCount(0);
        await expect(vehicle).toBeChecked();
        await expect(counter).toHaveText('1');
        await choose(page, 'standard');
        await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('.lssw-sim-notice')).toHaveCount(0);
        await expect(vehicle).toBeChecked();
    }
    expect(await markers()).toBe(comments);
    // Without mission styling, neither window runs.
    await choose(page, 'sim');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(body).not.toHaveClass(/lssw-sim|lssw-mission/u);
    await expect(page.locator('.lssw-sim-notice')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('an unknown saved value falls back to the standard window', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'classic';
    await page.goto(missionUrl());
    await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    await expect(page.locator('.lssw-sim-notice')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
});

test.describe('view menu', () => {
    test.use({ locale: 'en-US' });

    test('the mission window choice is saved per game address', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        const group = page.getByRole('group', { name: 'Mission windows' });
        const select = group.getByRole('combobox', { name: 'Mission window view' });
        await expect(select).toHaveValue('standard');
        await expect(select.locator('option')).toHaveText(['Standard', 'Sim mode (preview)']);
        await select.selectOption('sim');
        await expect.poll(() => harness.saved[`${origin}:einsatzfensterModus`]).toBe('sim');
        expect(harness.saved['https://other-game.test:einsatzfensterModus']).toBeUndefined();
        // Key details and the collapsible requirements belong to the standard window.
        await expect(group.getByRole('checkbox', { name: 'Show key details in the header' })).toBeDisabled();
        await expect(group.getByRole('checkbox', { name: 'Restyle mission windows' })).toBeEnabled();
        await group.getByRole('checkbox', { name: 'Restyle mission windows' }).uncheck();
        await expect(select).toBeDisabled();
        await group.getByRole('checkbox', { name: 'Restyle mission windows' }).check();
        await select.selectOption('standard');
        await expect(group.getByRole('checkbox', { name: 'Show key details in the header' })).toBeEnabled();
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('an installer that cannot store the choice shows no select and keeps the standard window', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, beforeMissionLayout: true });
        harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        await expect(page.getByRole('group', { name: 'Mission windows' })).toBeVisible();
        await expect(page.getByRole('combobox', { name: 'Mission window view' })).toHaveCount(0);
        await page.goto(missionUrl());
        await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('.lssw-sim-notice')).toHaveCount(0);
        expect(harness.errors).toEqual([]);
    });
});

for (const theme of ['light', 'dark']) {
    for (const width of [390, 1280]) {
        test(`axe: SimModus notice, ${theme}, ${width} px`, async ({ context, page }) => {
            const harness = await prepare(context);
            harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
            await page.setViewportSize({ width, height: 800 });
            await page.goto(missionUrl(theme));
            await expect(page.locator('.lssw-sim-notice')).toBeVisible();
            const results = await new AxeBuilder({ page }).include('.lssw-sim-notice')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations).toEqual([]);
            const box = await page.locator('.lssw-sim-notice').boundingBox();
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            expect(harness.errors).toEqual([]);
        });
    }
}
