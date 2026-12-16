import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ page }) => {
    await page.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await page.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

const mission = 'https://game.test/missions/1?kind=own&lang=en&vehicleTable&';
const keys = 'aria-keyshortcuts';
const load = '.missing_vehicles_load';
const gameShortcuts = (page: Page) => page.addScriptTag({ content: 'function checkCombinations() {}' });

test('SimModus annotates the native controls and proxies without adding any gameplay handler', async ({ page }) => {
    await page.goto(mission + 'firstResponder=own');
    await gameShortcuts(page);
    const alarm = page.locator('#alert_btn');
    const original = await alarm.elementHandle();
    const title = await alarm.getAttribute('title');
    await page.selectOption('#mw-layout', 'sim');
    for (const [selector, key] of [
        ['#alert_btn', 'X'], ['.alert_next', 'S'], ['.alert_next_alliance', 'E'],
        ['.mw-navigation [data-mw-nav=next]', 'D'], ['.mw-quick [data-mw-action=share]', 'W'],
    ]) {
        const button = page.locator(selector).first();
        await expect(button).toHaveAttribute(keys, key);
        expect((await button.getAttribute('title'))?.endsWith('(' + key + ')')).toBe(true);
        await page.keyboard.press(key.toLowerCase());
    }
    await page.locator('#mission-form').evaluate(form => form.prepend(Object.assign(document.createElement('a'), {
        href: '#', className: 'missing_vehicles_load', textContent: 'Load more',
    })));
    await expect(page.locator(load)).toHaveAttribute(keys, 'N');
    await expect(page.locator(load)).toHaveAttribute('title', 'Load more (N)');
    await page.locator(load).evaluate(el => {
        el.setAttribute('title', 'Load additional vehicles');
        el.setAttribute('aria-keyshortcuts', 'L');
    });
    await expect(page.locator(load)).toHaveAttribute('title', 'Load additional vehicles (L)');
    await expect(page.locator('[data-mw-action=load]').first()).toHaveAttribute(keys, 'L');
    await page.locator(load).evaluate(el => el.setAttribute('aria-disabled', 'true'));
    await expect(page.locator('[data-mw-action=load]').first()).not.toHaveAttribute(keys, /.+/, { timeout: 1000 });
    await page.keyboard.press('n');
    await page.selectOption('#mw-layout', 'native');
    expect(await alarm.evaluate((el, node) => el === node, original)).toBe(true);
    expect(await alarm.getAttribute('title')).toBe(title);
    await expect(page.locator(load)).toHaveAttribute('title', 'Load additional vehicles');
    await expect(page.locator(load)).toHaveAttribute(keys, 'L');
    await expect(page.locator('.mw-stage [aria-keyshortcuts]')).toHaveCount(1);
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('native shortcut overrides are preserved across layout changes and mirrored on navigation', async ({ page }) => {
    await page.goto(mission + 'liveBar');
    await gameShortcuts(page);
    await page.locator('#mission_previous_mission_btn').evaluate(el => el.setAttribute('aria-keyshortcuts', 'Alt+P'));
    const dispatch = page.locator('#mission_alarm_btn');
    await dispatch.evaluate(el => {
        el.setAttribute('aria-keyshortcuts', 'G');
        el.setAttribute('title', 'Dispatch (G)');
    });
    for (let i = 0; i < 2; i++) {
        await page.selectOption('#mw-layout', 'sim');
        const prev = page.locator('.mw-navigation [data-mw-nav=previous]');
        await expect(prev).toHaveAttribute(keys, 'Alt+P');
        await expect(prev).toHaveAttribute('title', 'Previous (Alt+P)');
        await expect(dispatch).toHaveAttribute('title', 'Dispatch (G)');
        await expect(page.locator('#alert_btn')).toHaveAttribute(keys, 'G');
        await page.selectOption('#mw-layout', 'native');
        await expect(prev).toHaveAttribute('title', 'Previous');
        await expect(prev).not.toHaveAttribute(keys);
        await expect(dispatch).toHaveAttribute(keys, 'G');
        await expect(dispatch).toHaveAttribute('title', 'Dispatch (G)');
    }
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('without native shortcut support only the configured non-sharing First Responder key is shown', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true');
        localStorage.setItem('lssr2:game.test:firstResponder.hotkey', '"j"');
    });
    await page.goto(mission + 'firstResponder=own');
    await page.selectOption('#mw-layout', 'sim');
    await expect(page.locator('.mw-stage [aria-keyshortcuts]')).toHaveCount(1);
    const fr = page.locator('.lssr-first-responder button').first();
    await expect(fr).toHaveAttribute(keys, 'J');
    await expect(fr).toHaveAttribute('title', /\(J\)$/);
    await page.selectOption('#mw-layout', 'native');
    await expect(fr).not.toHaveAttribute(keys);
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);
});
