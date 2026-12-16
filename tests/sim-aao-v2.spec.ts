import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { trackTemplate } from '../src/v2/modules/mission-window/tree.ts';
import { fulfillFixture } from './read-fixture.ts';

test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
});

test('SimModus AAO filters track availability without replacing native buttons', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&gameFrame');
    const first = page.locator('#mission_aao_no_category .aao_btn').first();
    const original = await first.elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const match = rules.getByRole('radio', { name: 'Passend' });
    const all = rules.getByRole('radio', { name: 'Alle' });
    await expect(match).toBeChecked();
    await expect(rules.locator('label small')).toHaveText(['11', '18']);
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(11);
    await first.locator('.label').evaluate(mark => mark.setAttribute('class', 'label label-danger'));
    await expect(rules.locator('label small')).toHaveText(['10', '18']);
    await expect(first).toBeHidden();
    await all.check();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(18);
    const search = rules.locator('input[type=search]');
    await search.fill('specialist');
    const hotkey = rules.locator('[accesskey=k]');
    await expect(hotkey).toBeVisible();
    await match.check();
    await expect(rules.locator('.mw-aao-empty')).toBeVisible();
    await all.check();
    await expect(rules.locator('.mw-aao-empty')).toBeHidden();
    await search.fill('');
    await rules.getByRole('button', { name: /^\+\d+ weitere$/ }).click();
    await expect(rules).toHaveAttribute('data-mw-expanded');
    await rules.getByRole('button', { name: 'Erste Zeile anzeigen' }).click();
    await expect(rules).not.toHaveAttribute('data-mw-expanded');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await hotkey.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await page.selectOption('#mw-layout', 'native');
    expect(await first.evaluate((node, source) => node === source, original)).toBe(true);
    await expect(rules.locator('[data-filter=match]')).toHaveAttribute('type', 'checkbox');
});

test('compact AAO adapts the overflow count to available width, matching rules and searches', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&gameFrame&theme=dark&patients=16');
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const group = rules.locator('#mission-aao-group');
    const more = rules.locator('button[aria-controls="mission-aao-group"]');
    const missing = () => group.evaluate(strip => {
        const { left, right } = strip.getBoundingClientRect();
        return [...strip.querySelectorAll('.aao_btn')].filter(button => {
            const box = button.getBoundingClientRect();
            return box.width && (box.left < left - .5 || box.right > right + .5);
        }).length;
    });
    await expect(more).toHaveText(/^\+\d+ weitere$/);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const matching = await missing();
    await rules.locator('[data-filter=all]').check();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(18);
    expect(await missing()).toBeGreaterThan(matching);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const panel = page.locator('.mw-panel[data-panel=aao]');
    const height = () => panel.evaluate(node => node.clientHeight);
    const folded = await height();
    await more.press('Enter');
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(more).toHaveText('Erste Zeile anzeigen');
    await expect.poll(missing).toBe(0);
    await expect.poll(height).toBeGreaterThan(folded);
    expect(await height()).toBeLessThanOrEqual(216);
    await expect(rules.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
    await more.press('Space');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(height).toBe(folded);
    const narrow = await missing();
    await page.setViewportSize({ width: 1680, height: 880 });
    await expect.poll(missing).toBeLessThan(narrow);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const search = rules.locator('[data-filter=search]');
    await search.fill('specialist');
    await expect(more).toBeHidden();
    await expect(rules.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
    await search.clear();
    await expect(more).toHaveText(/^\+\d+ weitere$/);
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await rules.locator('[data-filter=match]').check();
    await expect(more).toBeHidden();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(11);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('compact AAO counts clipped rules in the active native category and preserves focus and actions', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoCategories&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const group = page.locator('#mission-aao-group');
    const more = page.locator('button[aria-controls="mission-aao-group"]');
    const rules = group.locator('.tab-pane.active .aao_btn');
    await expect(more).toHaveText(/^\+\d+ more$/);
    await expect(more).toHaveAccessibleDescription('Show all dispatch rules');
    const clipped = await rules.evaluateAll(nodes => nodes.filter(button =>
        button.getBoundingClientRect().right > button.closest('.row')!.getBoundingClientRect().right + .5).length);
    expect(clipped).toBeGreaterThan(0);
    await expect(more).toHaveText('+' + clipped + ' more');
    await rules.last().focus();
    await expect(rules.last()).toBeInViewport({ ratio: 1 });
    await rules.last().press('Enter');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await group.locator('.tab-pane').evaluateAll(tabs => {
        tabs[0].classList.remove('active', 'in');
        tabs[1].classList.add('active', 'in');
    });
    await expect(more).toBeHidden();
});

test('expanding compact AAO preserves a manually sized row', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoGrid&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const panel = page.locator('.mw-panel[data-panel=aao]');
    const template = trackTemplate({
        kind: 'column', sizes: ['auto', '108px', '1fr'], children: [
            { kind: 'row', children: [{ kind: 'panel', panel: 'dispatch', simMode: true }] },
            { kind: 'panel', panel: 'aao', view: 'compact', simMode: true },
            { kind: 'panel', panel: 'vehicles', simMode: true },
        ],
    });
    await panel.evaluate((node, value) => node.parentElement!.style.gridTemplateRows = value, template);
    await expect(panel).toHaveCSS('height', '108px');
    await panel.getByRole('button', { name: /^\+\d+ more$/ }).click();
    await expect(panel.locator('.mw-live')).toHaveAttribute('data-mw-expanded');
    await expect(panel).toHaveCSS('height', '108px');
    await panel.locator('[data-filter=all]').check();
    await expect(panel.locator('[accesskey=k]')).toBeVisible();
    await panel.locator('[accesskey=k]').focus();
    await expect(panel.locator('[accesskey=k]')).toBeFocused();
    await expect(panel.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
});
