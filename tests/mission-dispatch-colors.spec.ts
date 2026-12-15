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
