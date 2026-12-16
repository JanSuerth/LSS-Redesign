import { expect, test, type Locator } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const mission = 'https://game.test/missions/1?kind=own&lang=en&vehicleTable';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

const orbit = (button: Locator) => button.evaluate(node => [null, '::before', '::after'].some(pseudo =>
    getComputedStyle(node, pseudo).animationName.includes('mw-alarm-orbit')));
const background = (button: Locator) => button.evaluate(node => getComputedStyle(node).backgroundColor);

test('only the primary dispatch button glows across layout changes, with distinct FR and alliance colors', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true'));
    await page.goto(mission + '&firstResponder=own&theme=dark');
    await page.selectOption('#mw-layout', 'sim');
    const primary = page.locator('#alert_btn');
    const alliance = page.locator('.alert_next_alliance:visible');
    const fr = page.locator('.lssr-first-responder button').first();
    // Vehicle four is already selected by the native fixture.
    await expect.poll(() => orbit(primary)).toBe(true);
    for (const other of [page.locator('#mission_alarm_btn'), alliance, fr]) {
        expect(await orbit(other)).toBe(false);
    }
    expect(new Set(await Promise.all([primary, alliance, fr].map(background))).size).toBe(3);
    const combined = page.locator('.lssr-first-responder button[aria-describedby]');
    expect(await background(combined)).toBe(await background(fr));
    expect(await fr.evaluate(node => getComputedStyle(node).backgroundColor)).toBe(
        await fr.evaluate(node => {
            const probe = document.createElement('span');
            probe.style.color = 'var(--lssr-responder)';
            node.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        }));
    await combined.hover();
    expect(await combined.evaluate(node => getComputedStyle(node).boxShadow)).toContain(await background(alliance));
    await primary.evaluate(node => node.setAttribute('disabled', ''));
    await expect.poll(() => orbit(primary)).toBe(false);
    await primary.evaluate(node => node.removeAttribute('disabled'));
    await expect.poll(() => orbit(primary)).toBe(true);
    await page.selectOption('#mw-layout', 'native');
    await expect.poll(() => orbit(primary)).toBe(true);
    await page.locator('input.vehicle_checkbox').nth(3).uncheck();
    await expect.poll(() => orbit(primary)).toBe(false);
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual(['select:4']);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('fallback dispatch follows selection and respects reduced motion', async ({ page }) => {
    await page.goto(mission);
    await expect(page.locator('#mw-layout')).toBeVisible();
    const fallback = page.locator('#mission_alarm_btn');
    const box = page.locator('input.vehicle_checkbox').first();
    expect(await orbit(fallback)).toBe(false);
    await box.check();
    await expect.poll(() => orbit(fallback)).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => orbit(fallback)).toBe(false);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => orbit(fallback)).toBe(true);
    await box.evaluate(node => node.setAttribute('disabled', ''));
    await expect.poll(() => orbit(fallback)).toBe(false);
    await box.evaluate(node => node.removeAttribute('disabled'));
    await expect.poll(() => orbit(fallback)).toBe(true);
    await box.uncheck();
    await expect.poll(() => orbit(fallback)).toBe(false);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus draws v1 icons on the dispatch controls and the header navigation without adding nodes', async ({ page }) => {
    await page.addInitScript(() => {
        for (const key of ['vehicleSuggestion', 'clearSelection', 'firstResponder']) localStorage.setItem(`lssr2:game.test:feature.${key}`, 'true');
    });
    await page.goto(mission + '&firstResponder=own&theme=dark&liveBar');
    await page.selectOption('#mw-layout', 'sim');
    const mask = (selector: string, pseudo = '::before') => page.locator(selector).first().evaluate((node, part) =>
        getComputedStyle(node, part).maskImage, pseudo);
    for (const [selector, path] of [['[data-mw-action=suggest]', 'M48,64a8'], ['[data-mw-action=clear]', 'M225,80.4'],
        ['#mission_alarm_btn', 'M120,16V8a8'], ['.alert_next_alliance', 'M244.8,150.4'], ['.lssr-first-responder button', 'M213.85,125']] as const) {
        await expect.poll(() => mask(selector)).toContain(encodeURIComponent(path));
    }
    const native = await page.locator('#mission_alarm_btn').evaluate(node => node.querySelectorAll('svg').length);
    expect(native).toBe(0);
    const next = page.locator('.mission_header_info .mw-navigation [data-mw-nav=next]');
    await expect(next).toContainText('Next');
    expect(await next.evaluate(node => getComputedStyle(node, '::after').maskImage)).toContain('data:image/svg');
    await expect(page.locator('.mission_header_info .mw-navigation [data-mw-nav=previous]')).toBeVisible();
});
